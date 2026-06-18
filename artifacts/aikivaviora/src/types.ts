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

export interface ChartData {
  type: "price_history" | "top_coins" | "coin_comparison" | "market_summary";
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

export interface ChatResponse {
  answerMarkdown: string;
  logs: LogEntry[];
  chartData: ChartData | null;
  sources: Source[];
  warnings: string[];
  modelInfo: ModelInfo;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  sources?: Source[];
  modelInfo?: ModelInfo;
}

export interface McpMetrics {
  totalCalls: number;
  successCalls: number;
  failedCalls: number;
  avgDurationMs: number;
  lastProvider: string;
}
