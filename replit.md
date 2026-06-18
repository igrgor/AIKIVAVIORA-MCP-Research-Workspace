# AIKIVAVIORA MCP Research Workspace

Russian-language 3-panel crypto research web app powered by real MCP servers and a multi-provider AI model router.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at `/api`)
- `pnpm --filter @workspace/aikivaviora run dev` — run the React frontend (port from `$PORT`, proxied at `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env secrets: `DEEPSEEK_API_KEY`, `TAVILY_API_KEY` (and optionally `QWEN_API_KEY`, `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `COINGECKO_API_KEY`)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite, dark emerald-gold theme, recharts, react-markdown
- API: Express 5 (port 8080)
- MCP: Tavily MCP (`tavily_search` tool) + CoinGecko MCP (`execute` tool with session handshake)
- Model router: DeepSeek → Qwen → OpenAI → OpenRouter (first available key wins)
- Validation: Zod, drizzle-zod (no DB used — all in-memory)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/aikivaviora/` — React frontend (3-panel layout: Chat, Analytics, MCP Logs)
  - `src/components/ChatPanel.tsx` — left panel, message list + quick prompts
  - `src/components/AnalyticsPanel.tsx` — center panel, recharts visualizations
  - `src/components/LogsPanel.tsx` — right panel, live MCP call log
  - `src/components/Header.tsx` — status bar showing AI provider + MCP health
  - `src/lib/api.ts` — typed fetch wrapper for `/api/chat` and `/api/healthz`
- `artifacts/api-server/src/` — Express backend
  - `routes/chat.ts` — main orchestrator: classify → MCP calls → model call → response
  - `lib/mcpClient.ts` — Tavily + CoinGecko MCP clients (session-based)
  - `lib/modelRouter.ts` — multi-provider AI router
  - `lib/agentRouter.ts` — query classifier (coin extraction, intent detection)
  - `lib/logFactory.ts` — structured log entry builder with secret masking
  - `lib/cache.ts` — 30s in-process TTL cache for CoinGecko responses

## Architecture decisions

- **MCP-first**: All market data via CoinGecko MCP (`execute` tool with `async function run(client){...}` pattern); all search via Tavily MCP (`tavily_search`). Falls back gracefully with honest error logs — no silent REST substitution.
- **Session handshake**: CoinGecko MCP requires `initialize` → get `mcp-session-id` header → tool call with that header. Tavily is stateless (Bearer token only).
- **Response wrapping**: CoinGecko MCP `execute` returns `{"result": [...]}` — must unwrap `.result`.
- **Model router**: Tries providers in order; first key present wins. DeepSeek is default.
- **30-second cache**: CoinGecko responses cached in-process to respect rate limits.

## Product

- 3-panel Russian UI: chat left, charts center, MCP logs right
- Real-time crypto prices and market data via CoinGecko MCP
- Real-time news search via Tavily MCP
- Live MCP call log panel showing every planning/MCP/model step
- Charts: top-10 rankings, price history (7-day line), coin comparison (bar chart)
- Disclaimer: "Не является финансовым советом" on all investment-adjacent answers

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- CoinGecko MCP requires `Accept: application/json, text/event-stream` header — without it you get "Not Acceptable" 400.
- CoinGecko MCP requires a 2-step session handshake: `initialize` → extract `mcp-session-id` response header → subsequent requests include that header.
- CoinGecko `execute` tool takes `async function run(client) {...}` — not the tool name from the SDK docs.
- CoinGecko `execute` response is `{result: {content: [{text: '{"result": [...]}'}]}}` — double-unwrap needed.
- Tavily MCP is stateless — no session needed, just `Authorization: Bearer <TAVILY_API_KEY>`.
- Do NOT `pnpm dev` at workspace root — run via workflows only.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
