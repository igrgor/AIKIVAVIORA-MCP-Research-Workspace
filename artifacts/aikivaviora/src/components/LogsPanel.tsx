import { useState, useRef, useEffect } from "react";
import type { LogEntry, McpMetrics } from "../types";

interface Props {
  logs: LogEntry[];
  metrics: McpMetrics;
  onClear: () => void;
}

const PHASE_ICONS: Record<string, string> = {
  planning: "◆",
  mcp_call: "→",
  mcp_response: "←",
  model_call: "⬡",
  chart_update: "📊",
  export: "↓",
  error: "✕",
  done: "✓",
};

const PHASE_COLORS: Record<string, string> = {
  planning: "hsl(45 85% 55%)",
  mcp_call: "hsl(200 70% 55%)",
  mcp_response: "hsl(160 60% 50%)",
  model_call: "hsl(280 60% 60%)",
  chart_update: "hsl(200 60% 55%)",
  export: "hsl(120 8% 55%)",
  error: "hsl(0 65% 55%)",
  done: "hsl(160 60% 50%)",
};

const SERVER_COLORS: Record<string, string> = {
  tavily: "hsl(200 70% 55%)",
  coingecko: "hsl(45 85% 55%)",
};

function JsonBlock({ data }: { data: unknown }) {
  const [expanded, setExpanded] = useState(false);
  if (data === null || data === undefined) return null;
  const json = typeof data === "string" ? data : JSON.stringify(data, null, 2);
  if (!json || json === "null") return null;

  return (
    <div style={{ marginTop: "4px" }}>
      <button
        onClick={() => setExpanded((e) => !e)}
        style={{
          fontSize: "0.62rem",
          padding: "1px 6px",
          borderRadius: "3px",
          background: "hsl(153 20% 11%)",
          border: "1px solid hsl(153 20% 16%)",
          color: "hsl(120 8% 45%)",
          cursor: "pointer",
          marginBottom: "3px",
        }}
      >
        {expanded ? "▲ Свернуть" : "▼ JSON"}
      </button>
      {expanded && (
        <pre
          className={`json-block ${expanded ? "expanded" : ""}`}
          style={{
            background: "hsl(153 22% 6%)",
            border: "1px solid hsl(153 20% 12%)",
            borderRadius: "4px",
            padding: "6px 8px",
            color: "hsl(160 50% 55%)",
          }}
        >
          {json}
        </pre>
      )}
    </div>
  );
}

function LogItem({ entry }: { entry: LogEntry }) {
  const color = PHASE_COLORS[entry.phase] || "hsl(120 8% 55%)";
  const icon = PHASE_ICONS[entry.phase] || "·";
  const isError = entry.status === "error";

  return (
    <div
      className="log-entry-new"
      style={{
        padding: "7px 10px",
        borderRadius: "6px",
        marginBottom: "4px",
        background: isError ? "hsl(0 30% 8%)" : "hsl(153 22% 8%)",
        border: `1px solid ${isError ? "hsl(0 50% 20%)" : "hsl(153 20% 13%)"}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "6px" }}>
        <span style={{ color, fontSize: "0.75rem", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap", marginBottom: "2px" }}>
            {entry.mcpServer && (
              <span
                style={{
                  fontSize: "0.6rem",
                  padding: "1px 5px",
                  borderRadius: "3px",
                  background: `${SERVER_COLORS[entry.mcpServer] || color}22`,
                  color: SERVER_COLORS[entry.mcpServer] || color,
                  border: `1px solid ${SERVER_COLORS[entry.mcpServer] || color}44`,
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                }}
              >
                {entry.mcpServer.toUpperCase()}
              </span>
            )}
            {entry.toolName && (
              <span style={{ fontSize: "0.6rem", color: "hsl(120 8% 40%)" }}>{entry.toolName}</span>
            )}
            {entry.durationMs !== null && (
              <span style={{ fontSize: "0.6rem", color: "hsl(120 8% 35%)", marginLeft: "auto" }}>
                {entry.durationMs}мс
              </span>
            )}
          </div>
          <div style={{ fontSize: "0.73rem", color: isError ? "hsl(0 60% 70%)" : "hsl(120 8% 72%)", lineHeight: 1.4 }}>
            {entry.messageRu}
          </div>
          {entry.request && <JsonBlock data={entry.request} />}
          {entry.response && <JsonBlock data={entry.response} />}
          <div style={{ fontSize: "0.6rem", color: "hsl(120 8% 30%)", marginTop: "3px" }}>
            {new Date(entry.timestamp).toLocaleTimeString("ru-RU")}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricsBar({ metrics }: { metrics: McpMetrics }) {
  const successRate = metrics.totalCalls > 0
    ? Math.round((metrics.successCalls / metrics.totalCalls) * 100)
    : 0;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "6px",
        padding: "8px",
        background: "hsl(153 22% 7%)",
        borderRadius: "8px",
        border: "1px solid hsl(153 20% 12%)",
        marginBottom: "10px",
      }}
    >
      <Metric label="MCP вызовов" value={String(metrics.totalCalls)} />
      <Metric label="Успешных" value={`${metrics.successCalls} (${successRate}%)`} color="hsl(160 60% 50%)" />
      <Metric label="Ошибок" value={String(metrics.failedCalls)} color={metrics.failedCalls > 0 ? "hsl(0 60% 55%)" : undefined} />
      <Metric label="Ср. время" value={metrics.avgDurationMs > 0 ? `${Math.round(metrics.avgDurationMs)}мс` : "—"} />
      <div style={{ gridColumn: "1 / -1" }}>
        <Metric label="Провайдер" value={metrics.lastProvider} color="hsl(45 85% 55%)" />
      </div>
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div style={{ fontSize: "0.58rem", color: "hsl(120 8% 35%)", marginBottom: "1px" }}>{label.toUpperCase()}</div>
      <div style={{ fontSize: "0.75rem", fontWeight: 600, color: color || "hsl(120 10% 80%)" }}>{value}</div>
    </div>
  );
}

export function LogsPanel({ logs, metrics, onClear }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (autoScroll) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs, autoScroll]);

  return (
    <div
      style={{
        width: "28%",
        minWidth: "260px",
        maxWidth: "340px",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "hsl(153 28% 6%)",
        borderLeft: "1px solid hsl(153 20% 11%)",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "14px 16px 10px",
          borderBottom: "1px solid hsl(153 20% 11%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ fontSize: "0.75rem", color: "hsl(45 85% 55%)", fontWeight: 700, letterSpacing: "0.08em" }}>
            MCP ЛОГИ
          </div>
          <div style={{ fontSize: "0.65rem", color: "hsl(120 8% 45%)" }}>
            {logs.length} записей · {autoScroll ? "автопрокрутка" : "пауза"}
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            onClick={() => setAutoScroll((a) => !a)}
            style={{
              fontSize: "0.65rem",
              padding: "3px 7px",
              borderRadius: "4px",
              background: "transparent",
              border: `1px solid ${autoScroll ? "hsl(160 60% 40% / 0.4)" : "hsl(153 20% 18%)"}`,
              color: autoScroll ? "hsl(160 60% 50%)" : "hsl(120 8% 45%)",
              cursor: "pointer",
            }}
          >
            {autoScroll ? "⏸" : "▶"}
          </button>
          <button
            onClick={onClear}
            style={{
              fontSize: "0.65rem",
              padding: "3px 7px",
              borderRadius: "4px",
              background: "transparent",
              border: "1px solid hsl(153 20% 18%)",
              color: "hsl(120 8% 45%)",
              cursor: "pointer",
            }}
          >
            Очистить
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "10px" }}>
        <MetricsBar metrics={metrics} />

        {logs.length === 0 && (
          <div style={{ textAlign: "center", color: "hsl(120 8% 35%)", fontSize: "0.78rem", marginTop: "20px", lineHeight: 1.6 }}>
            <div style={{ fontSize: "1.5rem", marginBottom: "8px", opacity: 0.3 }}>◈</div>
            Логи появятся здесь когда вы отправите запрос. Вы сможете видеть каждый шаг: планирование, MCP вызовы и ответы.
          </div>
        )}

        {logs.map((entry) => (
          <LogItem key={entry.id} entry={entry} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Legend */}
      <div
        style={{
          padding: "8px 10px",
          borderTop: "1px solid hsl(153 20% 11%)",
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
          flexShrink: 0,
        }}
      >
        {[
          { phase: "planning", label: "План" },
          { phase: "mcp_call", label: "MCP" },
          { phase: "mcp_response", label: "Ответ" },
          { phase: "error", label: "Ошибка" },
        ].map(({ phase, label }) => (
          <span
            key={phase}
            style={{
              fontSize: "0.62rem",
              color: PHASE_COLORS[phase],
              display: "flex",
              alignItems: "center",
              gap: "3px",
            }}
          >
            <span>{PHASE_ICONS[phase]}</span>
            <span style={{ color: "hsl(120 8% 40%)" }}>{label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
