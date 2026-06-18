import type { LogEntry, McpCallResult, TavilySearchResult, CoinGeckoMarketItem, CoinGeckoPriceHistory } from "./types.js";
import { makeLog, maskSecrets } from "./logFactory.js";
import { cacheGet, cacheSet } from "./cache.js";

const TAVILY_MCP_URL = process.env.TAVILY_MCP_URL || "https://mcp.tavily.com/mcp/";
const COINGECKO_MCP_URL = process.env.COINGECKO_MCP_URL || "https://mcp.api.coingecko.com/mcp";
const TAVILY_API_KEY = process.env.TAVILY_API_KEY || "";
const COINGECKO_API_KEY = process.env.COINGECKO_API_KEY || "";

const COINGECKO_TTL = 30_000;

let _cgIdCounter = 1;
function nextId() {
  return _cgIdCounter++;
}

async function parseSseOrJson(res: Response): Promise<{ result?: unknown; error?: { message: string } }> {
  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();

  if (contentType.includes("text/event-stream")) {
    const dataLine = text.split("\n").find((l) => l.startsWith("data:"));
    if (dataLine) {
      return JSON.parse(dataLine.slice(5).trim());
    }
    throw new Error("Empty SSE stream");
  }

  return JSON.parse(text);
}

async function mcpInitSession(
  endpoint: string,
  headers: Record<string, string>
): Promise<string | null> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...headers,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: nextId(),
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "aikivaviora", version: "1.0" },
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`MCP init HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const sessionId = res.headers.get("mcp-session-id") || null;
  await parseSseOrJson(res);
  return sessionId;
}

async function mcpToolCall(
  endpoint: string,
  headers: Record<string, string>,
  sessionId: string | null,
  toolName: string,
  args: Record<string, unknown>
): Promise<{ result?: unknown; error?: { message: string } }> {
  const reqHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    ...headers,
  };
  if (sessionId) {
    reqHeaders["mcp-session-id"] = sessionId;
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: reqHeaders,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: nextId(),
      method: "tools/call",
      params: { name: toolName, arguments: args },
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  return parseSseOrJson(res);
}

export async function tavilySearch(
  query: string,
  logs: LogEntry[]
): Promise<{ results: TavilySearchResult[]; logs: LogEntry[] }> {
  if (!TAVILY_API_KEY) {
    logs.push(
      makeLog("error", "skipped", "Tavily API ключ не настроен — поиск пропущен", {
        mcpServer: "tavily",
      })
    );
    return { results: [], logs };
  }

  const startTime = Date.now();
  const reqPayload = { query, max_results: 5 };

  logs.push(
    makeLog("mcp_call", "pending", `Tavily MCP: поиск по запросу "${query.slice(0, 50)}"`, {
      mcpServer: "tavily",
      toolName: "tavily_search",
      request: maskSecrets(reqPayload) as Record<string, unknown>,
    })
  );

  try {
    const authHeaders = { Authorization: `Bearer ${TAVILY_API_KEY}` };

    const data = await mcpToolCall(
      TAVILY_MCP_URL,
      authHeaders,
      null,
      "tavily_search",
      reqPayload
    );

    const duration = Date.now() - startTime;

    if (data.error) {
      throw new Error(data.error.message);
    }

    const content = (data.result as { content?: { text?: string }[] })?.content;
    let results: TavilySearchResult[] = [];

    if (content && Array.isArray(content) && content[0]?.text) {
      try {
        const parsed = JSON.parse(content[0].text);
        results = (parsed.results || []).map((r: Record<string, unknown>) => ({
          title: String(r.title || ""),
          url: String(r.url || ""),
          content: String(r.content || ""),
          score: typeof r.score === "number" ? r.score : undefined,
        }));
      } catch {
        results = [];
      }
    }

    logs.push(
      makeLog("mcp_response", "success", `Tavily MCP: получено ${results.length} результатов`, {
        mcpServer: "tavily",
        toolName: "tavily_search",
        response: maskSecrets({ resultsCount: results.length, firstTitle: results[0]?.title }) as Record<string, unknown>,
        durationMs: duration,
      })
    );

    return { results, logs };
  } catch (err) {
    const duration = Date.now() - startTime;
    const msg = err instanceof Error ? err.message : String(err);

    logs.push(
      makeLog("error", "error", `Tavily MCP: ошибка — ${msg.slice(0, 150)}`, {
        mcpServer: "tavily",
        toolName: "tavily_search",
        durationMs: duration,
        response: { error: msg } as Record<string, unknown>,
      })
    );

    return { results: [], logs };
  }
}

async function cgExecute<T>(
  code: string,
  logs: LogEntry[],
  cacheKey: string,
  pendingMsg: string,
  successMsg: (data: T) => string,
  parseResult: (text: string) => T,
  toolLabel: string
): Promise<T | null> {
  const cached = cacheGet<T>(cacheKey);
  if (cached) {
    logs.push(makeLog("mcp_response", "success", `CoinGecko: ${successMsg(cached)} (кэш)`, { mcpServer: "coingecko", toolName: toolLabel }));
    return cached;
  }

  const startTime = Date.now();
  logs.push(makeLog("mcp_call", "pending", pendingMsg, { mcpServer: "coingecko", toolName: toolLabel }));

  try {
    const extraHeaders = COINGECKO_API_KEY ? { "x-cg-pro-api-key": COINGECKO_API_KEY } : {};
    const sessionId = await mcpInitSession(COINGECKO_MCP_URL, extraHeaders);
    const data = await mcpToolCall(COINGECKO_MCP_URL, extraHeaders, sessionId, "execute", { code });

    const duration = Date.now() - startTime;

    if (data.error) throw new Error(data.error.message);

    const result = data.result as { content?: { text?: string }[]; isError?: boolean };
    if (result?.isError) {
      const errText = result.content?.[0]?.text || "unknown error";
      throw new Error(`CoinGecko execute error: ${errText.slice(0, 200)}`);
    }

    const text = result?.content?.[0]?.text;
    if (!text) throw new Error("Пустой ответ от CoinGecko MCP");

    const parsed = parseResult(text);
    cacheSet(cacheKey, parsed, COINGECKO_TTL);

    logs.push(makeLog("mcp_response", "success", successMsg(parsed), { mcpServer: "coingecko", toolName: toolLabel, durationMs: duration }));

    return parsed;
  } catch (err) {
    const duration = Date.now() - startTime;
    const msg = err instanceof Error ? err.message : String(err);
    logs.push(makeLog("error", "error", `CoinGecko MCP: ошибка (${toolLabel}) — ${msg.slice(0, 150)}`, {
      mcpServer: "coingecko",
      toolName: toolLabel,
      durationMs: duration,
      response: { error: msg } as Record<string, unknown>,
    }));
    return null;
  }
}

export async function coingeckoGetMarkets(
  logs: LogEntry[],
  perPage = 10
): Promise<{ coins: CoinGeckoMarketItem[]; logs: LogEntry[] }> {
  const code = `async function run(client) {
  const data = await client.coins.markets.get({
    vs_currency: "usd",
    order: "market_cap_desc",
    per_page: ${perPage},
    page: 1,
    sparkline: false,
    price_change_percentage: "24h"
  });
  return data;
}`;

  const result = await cgExecute<CoinGeckoMarketItem[]>(
    code,
    logs,
    `coingecko_markets_${perPage}`,
    `CoinGecko MCP: запрос топ-${perPage} монет`,
    (coins) => `получено ${coins.length} монет`,
    (text) => { const p = JSON.parse(text); return Array.isArray(p) ? p : (p.result ?? []); },
    "get_coins_markets"
  );

  return { coins: result || [], logs };
}

export async function coingeckoGetCoinPrice(
  coinId: string,
  logs: LogEntry[]
): Promise<{ coin: CoinGeckoMarketItem | null; logs: LogEntry[] }> {
  const code = `async function run(client) {
  const data = await client.coins.markets.get({
    vs_currency: "usd",
    ids: "${coinId}",
    order: "market_cap_desc",
    per_page: 1,
    page: 1,
    sparkline: false,
    price_change_percentage: "24h"
  });
  return data;
}`;

  const result = await cgExecute<CoinGeckoMarketItem[]>(
    code,
    logs,
    `coingecko_coin_${coinId}`,
    `CoinGecko MCP: цена монеты ${coinId}`,
    (coins) => `данные по ${coinId}: $${coins[0]?.current_price ?? "?"}`,
    (text) => { const p = JSON.parse(text); return Array.isArray(p) ? p : (p.result ?? []); },
    "get_coins_markets"
  );

  const coin = result?.[0] || null;
  return { coin, logs };
}

export async function coingeckoGetPriceHistory(
  coinId: string,
  days: number,
  logs: LogEntry[]
): Promise<{ history: CoinGeckoPriceHistory | null; logs: LogEntry[] }> {
  const code = `async function run(client) {
  const data = await client.coins.marketChart.get("${coinId}", {
    vs_currency: "usd",
    days: "${days}",
    interval: "daily"
  });
  return data;
}`;

  const result = await cgExecute<CoinGeckoPriceHistory>(
    code,
    logs,
    `coingecko_history_${coinId}_${days}`,
    `CoinGecko MCP: история цены ${coinId} (${days} дн.)`,
    (h) => `история ${coinId}: ${h?.prices?.length ?? 0} точек`,
    (text) => { const p = JSON.parse(text); return (p.result ?? p) as CoinGeckoPriceHistory; },
    "get_coins_market_chart"
  );

  return { history: result, logs };
}

export type { McpCallResult };
