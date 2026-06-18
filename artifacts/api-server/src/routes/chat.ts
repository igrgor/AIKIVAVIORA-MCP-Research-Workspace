import { Router, type IRouter } from "express";
import { classifyQuery } from "../lib/agentRouter.js";
import { tavilySearch, coingeckoGetMarkets, coingeckoGetCoinPrice, coingeckoGetPriceHistory } from "../lib/mcpClient.js";
import { callModel } from "../lib/modelRouter.js";
import { makeLog } from "../lib/logFactory.js";
import type { LogEntry, ChartData, CoinInfo, AgentResult, Source, HistoryMessage } from "../lib/types.js";

const router: IRouter = Router();

const INVESTMENT_DISCLAIMER =
  "\n\n---\n⚠️ **Дисклеймер:** Данный материал носит исключительно образовательный и информационный характер. Это не является финансовым советом или рекомендацией к покупке или продаже активов. Инвестиции в криптовалюты сопряжены с высоким риском.";

function buildSystemPrompt(
  hasCoinData: boolean,
  hasNews: boolean,
  coinDataSummary: string,
  newsSummary: string
): string {
  return `Ты AIKIVAVIORA — учебный AI-ассистент по криптовалютам. Отвечай ТОЛЬКО на русском языке.

Структура ответа:
1. Краткий вывод (1-2 предложения)
2. Рыночные данные (если есть)
3. Объяснение / контекст (если есть новости)
4. Риски и ограничения
5. Источники (если есть)

Правила:
- Всегда отвечай по-русски
- Используй Markdown форматирование
- Если данных нет — честно скажи об этом
- Не давай прямых советов "купить/продать"
- Если вопрос об инвестициях — добавь дисклеймер

${hasCoinData ? `\n## Рыночные данные от CoinGecko:\n${coinDataSummary}` : ""}
${hasNews ? `\n## Новости и контекст от Tavily:\n${newsSummary}` : ""}
${!hasCoinData && !hasNews ? "\nДанные от MCP-серверов недоступны. Отвечай на основе общих знаний, честно указав это." : ""}`;
}

router.post("/chat", async (req, res) => {
  const logs: LogEntry[] = [];
  const warnings: string[] = [];

  try {
    const { message, history = [], mode = "chat" } = req.body as {
      message: string;
      history: HistoryMessage[];
      mode: string;
    };

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      res.status(400).json({ error: "Сообщение не может быть пустым" });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({ error: "Сообщение слишком длинное (максимум 2000 символов)" });
      return;
    }

    logs.push(makeLog("planning", "success", `Анализирую запрос: "${message.slice(0, 80)}"...`));

    const decision = classifyQuery(message);

    logs.push(
      makeLog("planning", "success",
        `План: ${[
          decision.useCoinGecko ? "CoinGecko MCP (рыночные данные)" : null,
          decision.useTavily ? "Tavily MCP (поиск/новости)" : null,
        ].filter(Boolean).join(" + ")}`,
        { request: { queryType: decision.queryType, coins: decision.coinIds } as unknown as Record<string, unknown> }
      )
    );

    let coinDataSummary = "";
    let newsSummary = "";
    let chartData: ChartData | null = null;
    const sources: Source[] = [];

    if (decision.useCoinGecko) {
      if (decision.queryType === "top" || decision.coinIds.length === 0) {
        const { coins } = await coingeckoGetMarkets(logs, 10);
        if (coins.length > 0) {
          const coinInfos: CoinInfo[] = coins.map((c) => ({
            id: c.id,
            name: c.name,
            symbol: c.symbol.toUpperCase(),
            currentPrice: c.current_price,
            marketCap: c.market_cap,
            priceChangePercent24h: c.price_change_percentage_24h,
            volume24h: c.total_volume,
            rank: c.market_cap_rank,
            image: c.image,
          }));
          chartData = { type: "top_coins", title: "Топ криптовалют по капитализации", topCoins: coinInfos };
          coinDataSummary = coins
            .slice(0, 10)
            .map((c) => `${c.market_cap_rank}. ${c.name} (${c.symbol.toUpperCase()}): $${c.current_price.toLocaleString()} (${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h?.toFixed(2)}% за 24ч)`)
            .join("\n");
        }
      } else if (decision.coinIds.length >= 2 && decision.queryType === "comparison") {
        const results = await Promise.all(
          decision.coinIds.slice(0, 3).map((id) => coingeckoGetCoinPrice(id, logs))
        );
        const coins = results.map((r) => r.coin).filter(Boolean) as NonNullable<typeof results[0]["coin"]>[];
        if (coins.length > 0) {
          const coinInfos: CoinInfo[] = coins.map((c) => ({
            id: c.id,
            name: c.name,
            symbol: c.symbol.toUpperCase(),
            currentPrice: c.current_price,
            marketCap: c.market_cap,
            priceChangePercent24h: c.price_change_percentage_24h,
            volume24h: c.total_volume,
            rank: c.market_cap_rank,
            image: c.image,
          }));
          chartData = { type: "coin_comparison", title: `Сравнение: ${coins.map((c) => c.name).join(" vs ")}`, comparisonCoins: coinInfos };
          coinDataSummary = coins.map((c) => `${c.name}: $${c.current_price.toLocaleString()} | Капитализация: $${(c.market_cap / 1e9).toFixed(2)}B | 24ч: ${c.price_change_percentage_24h >= 0 ? "+" : ""}${c.price_change_percentage_24h?.toFixed(2)}%`).join("\n");
        }
      } else if (decision.coinIds.length > 0) {
        const primaryCoin = decision.coinIds[0];
        const { coin } = await coingeckoGetCoinPrice(primaryCoin, logs);
        if (coin) {
          const coinInfo: CoinInfo = {
            id: coin.id, name: coin.name, symbol: coin.symbol.toUpperCase(),
            currentPrice: coin.current_price, marketCap: coin.market_cap,
            priceChangePercent24h: coin.price_change_percentage_24h,
            volume24h: coin.total_volume, rank: coin.market_cap_rank, image: coin.image,
          };
          coinDataSummary = `${coin.name}: $${coin.current_price.toLocaleString()} | 24ч: ${coin.price_change_percentage_24h >= 0 ? "+" : ""}${coin.price_change_percentage_24h?.toFixed(2)}% | Кап: $${(coin.market_cap / 1e9).toFixed(2)}B`;

          const { history: priceHistory } = await coingeckoGetPriceHistory(primaryCoin, 7, logs);
          if (priceHistory?.prices?.length) {
            const points = priceHistory.prices.filter((_, i) => i % Math.ceil(priceHistory.prices.length / 30) === 0);
            chartData = {
              type: "price_history",
              title: `Динамика цены ${coin.name} (7 дней)`,
              priceHistory: points.map(([ts, p]) => ({
                time: new Date(ts).toLocaleDateString("ru-RU", { month: "short", day: "numeric" }),
                price: Math.round(p * 100) / 100,
              })),
              topCoins: [coinInfo],
            };
          } else {
            chartData = { type: "price_history", title: `${coin.name}`, priceHistory: [], topCoins: [coinInfo] };
          }
        }
      }
    }

    if (decision.useTavily) {
      const { results } = await tavilySearch(decision.tavilyQuery, logs);
      if (results.length > 0) {
        newsSummary = results.map((r, i) => `${i + 1}. **${r.title}**\n   ${r.content.slice(0, 200)}...`).join("\n\n");
        sources.push(...results.slice(0, 5).map((r) => ({ title: r.title, url: r.url, snippet: r.content.slice(0, 150) })));
      }
    }

    logs.push(makeLog("model_call", "pending", "Генерирую ответ через AI-провайдер..."));
    const startModel = Date.now();

    const systemPrompt = buildSystemPrompt(!!coinDataSummary, !!newsSummary, coinDataSummary, newsSummary);
    const { content, modelInfo } = await callModel(systemPrompt, message, history);

    const modelDuration = Date.now() - startModel;
    logs.push(makeLog("model_call", "success",
      `Ответ сгенерирован за ${modelDuration}мс (${modelInfo.usedProvider}/${modelInfo.usedModel})`,
      { durationMs: modelDuration }
    ));

    if (modelInfo.warnings.length > 0) warnings.push(...modelInfo.warnings);

    const finalAnswer = decision.isInvestmentQuery ? content + INVESTMENT_DISCLAIMER : content;

    if (chartData) {
      logs.push(makeLog("chart_update", "success", `График обновлён: ${chartData.title}`));
    }

    logs.push(makeLog("done", "success", "Запрос обработан успешно"));

    const result: AgentResult = {
      answerMarkdown: finalAnswer,
      logs,
      chartData,
      sources,
      warnings,
      modelInfo,
    };

    res.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logs.push(makeLog("error", "error", `Критическая ошибка сервера: ${msg.slice(0, 100)}`));
    req.log?.error({ err }, "Chat route error");
    res.status(500).json({ error: "Внутренняя ошибка сервера", logs });
  }
});

export default router;
