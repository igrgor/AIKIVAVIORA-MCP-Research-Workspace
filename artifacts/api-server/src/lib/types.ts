export type LogPhase =
  | "planning"
  | "mcp_call"
  | "mcp_response"
  | "model_call"
  | "chart_update"
  | "export"
  | "error"
  | "done";

export type LogStatus = "pending" | "success" | "error" | "skipped";

export interface LogEntry {
  id: string;
  timestamp: string;
  phase: LogPhase;
  mcpServer: string | null;
  toolName: string | null;
  request: Record<string, unknown> | string | null;
  response: Record<string, unknown> | string | null;
  durationMs: number | null;
  status: LogStatus;
  messageRu: string;
}

export interface PricePoint {
  time: string;
  price: number;
}

export interface CoinInfo {
  id: string;
  name: string;
  symbol: string;
  currentPrice: number;
  marketCap: number | null;
  priceChangePercent24h: number | null;
  volume24h: number | null;
  rank: number | null;
  image: string | null;
}

export type ChartType = "price_history" | "top_coins" | "coin_comparison" | "market_summary";

export interface ChartData {
  type: ChartType;
  title: string;
  priceHistory?: PricePoint[];
  topCoins?: CoinInfo[];
  comparisonCoins?: CoinInfo[];
}

export interface Source {
  title: string;
  url: string;
  snippet: string | null;
}

export interface ModelInfo {
  usedProvider: string;
  usedModel: string;
  warnings: string[];
}

export interface AgentResult {
  answerMarkdown: string;
  logs: LogEntry[];
  chartData: ChartData | null;
  sources: Source[];
  warnings: string[];
  modelInfo: ModelInfo;
}

export interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export interface McpCallResult {
  success: boolean;
  data: unknown;
  durationMs: number;
  error?: string;
}

export interface TavilySearchResult {
  title: string;
  url: string;
  content: string;
  score?: number;
}

export interface CoinGeckoMarketItem {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  market_cap: number;
  price_change_percentage_24h: number;
  total_volume: number;
  market_cap_rank: number;
  image: string;
}

export interface CoinGeckoPriceHistory {
  prices: [number, number][];
}
