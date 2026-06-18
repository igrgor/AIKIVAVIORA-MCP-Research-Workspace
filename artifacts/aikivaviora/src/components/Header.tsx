import { useEffect, useState } from "react";
import { fetchHealth } from "../lib/api";

interface HealthStatus {
  status?: string;
  providers?: { activeProvider?: string | null; availableProviders?: string[] };
  mcpServers?: {
    tavily?: { configured?: boolean };
    coingecko?: { configured?: boolean };
  };
}

export function Header() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetchHealth().then((h) => setHealth(h || null));
    const interval = setInterval(() => fetchHealth().then((h) => setHealth(h || null)), 30_000);
    return () => clearInterval(interval);
  }, []);

  const dot = (ok: boolean) => (
    <span
      style={{
        display: "inline-block",
        width: "6px",
        height: "6px",
        borderRadius: "50%",
        background: ok ? "hsl(160 60% 50%)" : "hsl(0 60% 50%)",
        boxShadow: ok ? "0 0 4px hsl(160 60% 50% / 0.6)" : "none",
        flexShrink: 0,
      }}
    />
  );

  const activeProvider = health?.providers?.activeProvider ?? null;
  const tavilyOk = health?.mcpServers?.tavily?.configured ?? false;
  const coingeckoOk = health?.mcpServers?.coingecko?.configured ?? false;

  return (
    <div
      style={{
        height: "48px",
        flexShrink: 0,
        background: "hsl(153 30% 5%)",
        borderBottom: "1px solid hsl(153 20% 12%)",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        gap: "16px",
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
        <span
          style={{
            fontSize: "1.1rem",
            color: "hsl(45 85% 55%)",
            fontWeight: 800,
            letterSpacing: "-0.02em",
            textShadow: "0 0 20px hsl(45 85% 55% / 0.4)",
          }}
        >
          ⬡ AIKIVAVIORA
        </span>
        <span
          style={{
            fontSize: "0.62rem",
            color: "hsl(160 60% 45%)",
            background: "hsl(160 60% 45% / 0.1)",
            border: "1px solid hsl(160 60% 45% / 0.3)",
            padding: "1px 6px",
            borderRadius: "3px",
          }}
        >
          MCP Research
        </span>
      </div>

      {/* Status indicators */}
      <div style={{ display: "flex", gap: "12px", alignItems: "center", flex: 1, minWidth: 0, overflow: "hidden" }}>
        {health ? (
          <>
            <StatusBadge
              icon={dot(!!activeProvider)}
              label={activeProvider ? `AI: ${activeProvider}` : "AI: нет ключа"}
            />
            <StatusBadge
              icon={dot(tavilyOk)}
              label={tavilyOk ? "Tavily MCP" : "Tavily !"}
            />
            <StatusBadge
              icon={dot(coingeckoOk)}
              label={coingeckoOk ? "CoinGecko MCP" : "CoinGecko (публ.)"}
            />
          </>
        ) : (
          <span style={{ fontSize: "0.68rem", color: "hsl(120 8% 35%)" }}>
            Подключение к серверу...
          </span>
        )}
      </div>

      {/* Disclaimer */}
      <div
        style={{
          fontSize: "0.6rem",
          color: "hsl(120 8% 35%)",
          flexShrink: 0,
          textAlign: "right",
          lineHeight: 1.3,
        }}
      >
        Не является финансовым советом
      </div>
    </div>
  );
}

function StatusBadge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
      {icon}
      <span style={{ fontSize: "0.68rem", color: "hsl(120 8% 50%)", whiteSpace: "nowrap" }}>
        {label}
      </span>
    </div>
  );
}
