import { useState, useCallback, useEffect } from "react";
import { Header } from "./components/Header";
import { ChatPanel } from "./components/ChatPanel";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { LogsPanel } from "./components/LogsPanel";
import { sendChatMessage } from "./lib/api";
import { saveMessages, loadMessages, saveLogs, loadLogs, saveMetrics, loadMetrics, clearMessages, clearLogs } from "./lib/storage";
import type { Message, LogEntry, ChartData, McpMetrics } from "./types";
import { randomUUID } from "./lib/uuid";

export default function App() {
  const [messages, setMessages] = useState<Message[]>(() => loadMessages());
  const [logs, setLogs] = useState<LogEntry[]>(() => loadLogs());
  const [metrics, setMetrics] = useState<McpMetrics>(() => loadMetrics());
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => { saveMessages(messages); }, [messages]);
  useEffect(() => { saveLogs(logs); }, [logs]);
  useEffect(() => { saveMetrics(metrics); }, [metrics]);

  const updateMetrics = useCallback((newLogs: LogEntry[], provider: string) => {
    const mcpLogs = newLogs.filter((l) => l.phase === "mcp_call" || l.phase === "mcp_response");
    const calls = newLogs.filter((l) => l.phase === "mcp_response").length;
    const success = newLogs.filter((l) => l.phase === "mcp_response" && l.status === "success").length;
    const failed = newLogs.filter((l) => l.status === "error").length;
    const durations = mcpLogs.filter((l) => l.durationMs !== null).map((l) => l.durationMs as number);
    const avg = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;

    setMetrics((prev) => {
      const updated: McpMetrics = {
        totalCalls: prev.totalCalls + calls,
        successCalls: prev.successCalls + success,
        failedCalls: prev.failedCalls + failed,
        avgDurationMs: avg || prev.avgDurationMs,
        lastProvider: provider || prev.lastProvider,
      };
      return updated;
    });
  }, []);

  const handleSend = useCallback(async (message: string) => {
    if (isLoading) return;

    const userMsg: Message = {
      id: randomUUID(),
      role: "user",
      content: message,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const history = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const response = await sendChatMessage(message, history);

      const assistantMsg: Message = {
        id: randomUUID(),
        role: "assistant",
        content: response.answerMarkdown,
        timestamp: new Date().toISOString(),
        sources: response.sources,
        modelInfo: response.modelInfo,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setLogs((prev) => [...prev, ...response.logs]);
      updateMetrics(response.logs, response.modelInfo.usedProvider);

      if (response.chartData) {
        setChartData(response.chartData);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Неизвестная ошибка";
      const errMsg: Message = {
        id: randomUUID(),
        role: "assistant",
        content: `⚠️ **Ошибка:** ${msg}\n\nПроверьте, что сервер запущен и хотя бы один API ключ добавлен в секреты Replit.`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages, updateMetrics]);

  const handleClearChat = useCallback(() => {
    setMessages([]);
    clearMessages();
  }, []);

  const handleClearLogs = useCallback(() => {
    setLogs([]);
    setMetrics({ totalCalls: 0, successCalls: 0, failedCalls: 0, avgDurationMs: 0, lastProvider: "—" });
    clearLogs();
  }, []);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh", overflow: "hidden" }}>
      <Header />
      <div
        style={{
          flex: 1,
          display: "flex",
          overflow: "hidden",
          minHeight: 0,
        }}
      >
        <ChatPanel
          messages={messages}
          isLoading={isLoading}
          onSend={handleSend}
          onClear={handleClearChat}
        />
        <AnalyticsPanel chartData={chartData} isLoading={isLoading} />
        <LogsPanel logs={logs} metrics={metrics} onClear={handleClearLogs} />
      </div>
    </div>
  );
}
