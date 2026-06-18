import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from "recharts";
import type { ChartData, CoinInfo } from "../types";

interface Props {
  chartData: ChartData | null;
  isLoading: boolean;
}

const GOLD = "hsl(45, 85%, 55%)";
const EMERALD = "hsl(160, 60%, 45%)";
const MUTED = "hsl(153, 20%, 25%)";

function PriceTag({ value, change }: { value: number; change: number | null }) {
  const isPos = (change ?? 0) >= 0;
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end" }}>
      <span style={{ fontWeight: 700, color: GOLD, fontSize: "0.9rem" }}>
        ${value >= 1 ? value.toLocaleString("en-US", { maximumFractionDigits: 2 }) : value.toPrecision(4)}
      </span>
      {change !== null && (
        <span style={{ fontSize: "0.7rem", color: isPos ? EMERALD : "#f87171" }}>
          {isPos ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
        </span>
      )}
    </span>
  );
}

function CoinCard({ coin, rank }: { coin: CoinInfo; rank?: number }) {
  const isPos = (coin.priceChangePercent24h ?? 0) >= 0;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        padding: "8px 10px",
        borderRadius: "8px",
        background: "hsl(153 25% 8%)",
        border: "1px solid hsl(153 20% 13%)",
        marginBottom: "6px",
      }}
    >
      {rank && (
        <span style={{ width: "20px", fontSize: "0.7rem", color: "hsl(120 8% 40%)", flexShrink: 0 }}>
          #{rank}
        </span>
      )}
      {coin.image && (
        <img src={coin.image} alt={coin.name} style={{ width: "24px", height: "24px", borderRadius: "50%", flexShrink: 0 }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: "0.8rem", color: "hsl(120 10% 88%)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {coin.name}
        </div>
        <div style={{ fontSize: "0.65rem", color: "hsl(120 8% 45%)" }}>
          {coin.symbol}
          {coin.marketCap && ` · $${(coin.marketCap / 1e9).toFixed(1)}B`}
        </div>
      </div>
      <PriceTag value={coin.currentPrice} change={coin.priceChangePercent24h ?? null} />
    </div>
  );
}

function PriceHistoryChart({ chartData }: { chartData: ChartData }) {
  const data = chartData.priceHistory || [];
  const coin = chartData.topCoins?.[0];

  if (data.length === 0 && coin) {
    return (
      <div style={{ textAlign: "center", padding: "20px 0" }}>
        <CoinCard coin={coin} />
        <div style={{ fontSize: "0.75rem", color: "hsl(120 8% 40%)", marginTop: "10px" }}>
          Исторические данные недоступны
        </div>
      </div>
    );
  }

  const min = Math.min(...data.map((d) => d.price));
  const max = Math.max(...data.map((d) => d.price));

  return (
    <div>
      {coin && <CoinCard coin={coin} />}
      <div style={{ marginTop: "12px" }}>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(153 20% 12%)" />
            <XAxis
              dataKey="time"
              tick={{ fill: "hsl(120 8% 40%)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[min * 0.99, max * 1.01]}
              tick={{ fill: "hsl(120 8% 40%)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              width={55}
              tickFormatter={(v) => v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v.toFixed(2)}`}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(153 25% 9%)",
                border: "1px solid hsl(45 85% 55% / 0.3)",
                borderRadius: "6px",
                color: "hsl(120 10% 88%)",
                fontSize: "0.75rem",
              }}
              formatter={(v: number) => [`$${v.toLocaleString()}`, "Цена"]}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke={GOLD}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: GOLD }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TopCoinsChart({ chartData }: { chartData: ChartData }) {
  const coins = chartData.topCoins || [];
  const barData = coins.slice(0, 10).map((c) => ({
    name: c.symbol,
    cap: c.marketCap ? Math.round(c.marketCap / 1e9) : 0,
    change: c.priceChangePercent24h ?? 0,
  }));

  return (
    <div>
      <div style={{ marginBottom: "12px" }}>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={barData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(153 20% 12%)" />
            <XAxis dataKey="name" tick={{ fill: "hsl(120 8% 40%)", fontSize: 9 }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: "hsl(120 8% 40%)", fontSize: 9 }} tickLine={false} axisLine={false} width={40} tickFormatter={(v) => `$${v}B`} />
            <Tooltip
              contentStyle={{ background: "hsl(153 25% 9%)", border: "1px solid hsl(153 20% 18%)", borderRadius: "6px", fontSize: "0.72rem" }}
              formatter={(v: number) => [`$${v}B`, "Кап."]}
            />
            <Bar dataKey="cap" radius={[3, 3, 0, 0]}>
              {barData.map((entry, i) => (
                <Cell key={i} fill={entry.change >= 0 ? EMERALD : "#f87171"} opacity={0.85} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ maxHeight: "260px", overflowY: "auto" }}>
        {coins.map((coin, i) => (
          <CoinCard key={coin.id} coin={coin} rank={coin.rank ?? i + 1} />
        ))}
      </div>
    </div>
  );
}

function ComparisonChart({ chartData }: { chartData: ChartData }) {
  const coins = chartData.comparisonCoins || [];
  return (
    <div>
      {coins.map((coin) => (
        <div key={coin.id} style={{ marginBottom: "12px" }}>
          <CoinCard coin={coin} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginTop: "6px", marginLeft: "4px" }}>
            {coin.marketCap && (
              <div style={{ background: "hsl(153 22% 8%)", border: "1px solid hsl(153 20% 13%)", borderRadius: "6px", padding: "6px 8px" }}>
                <div style={{ fontSize: "0.6rem", color: "hsl(120 8% 40%)" }}>КАПИТАЛИЗАЦИЯ</div>
                <div style={{ fontSize: "0.75rem", color: GOLD, fontWeight: 600 }}>${(coin.marketCap / 1e9).toFixed(2)}B</div>
              </div>
            )}
            {coin.volume24h && (
              <div style={{ background: "hsl(153 22% 8%)", border: "1px solid hsl(153 20% 13%)", borderRadius: "6px", padding: "6px 8px" }}>
                <div style={{ fontSize: "0.6rem", color: "hsl(120 8% 40%)" }}>ОБЪЁМ 24Ч</div>
                <div style={{ fontSize: "0.75rem", color: EMERALD, fontWeight: 600 }}>${(coin.volume24h / 1e9).toFixed(2)}B</div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsPanel({ chartData, isLoading }: Props) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        background: "hsl(153 26% 6%)",
        borderRight: "1px solid hsl(153 20% 11%)",
        overflow: "hidden",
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
            ГРАФИКИ И АНАЛИТИКА
          </div>
          <div style={{ fontSize: "0.65rem", color: "hsl(120 8% 45%)" }}>
            {chartData ? chartData.title : "Ожидание данных"}
          </div>
        </div>
        {chartData && (
          <div
            style={{
              fontSize: "0.65rem",
              padding: "2px 8px",
              borderRadius: "10px",
              background: "hsl(160 60% 40% / 0.15)",
              border: "1px solid hsl(160 60% 40% / 0.3)",
              color: "hsl(160 60% 55%)",
            }}
          >
            {chartData.type === "price_history" ? "📈 Цена"
              : chartData.type === "top_coins" ? "🏆 Топ"
              : chartData.type === "coin_comparison" ? "⚖️ Сравнение"
              : "📊 Рынок"}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px" }}>
        {isLoading && !chartData && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "200px", color: "hsl(45 85% 55%)", gap: "10px" }}>
            <div style={{ fontSize: "1.5rem", animation: "spin 2s linear infinite" }}>⬡</div>
            <div style={{ fontSize: "0.8rem" }}>Получаю данные из MCP...</div>
          </div>
        )}

        {!chartData && !isLoading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "200px", gap: "12px" }}>
            <div style={{ fontSize: "2.5rem", opacity: 0.3 }}>📊</div>
            <div style={{ fontSize: "0.8rem", color: "hsl(120 8% 40%)", textAlign: "center", maxWidth: "200px", lineHeight: 1.5 }}>
              Пока нет данных для графика. Задайте вопрос о цене, топе или сравнении криптовалют.
            </div>
          </div>
        )}

        {chartData && (
          <>
            {chartData.type === "price_history" && <PriceHistoryChart chartData={chartData} />}
            {chartData.type === "top_coins" && <TopCoinsChart chartData={chartData} />}
            {chartData.type === "coin_comparison" && <ComparisonChart chartData={chartData} />}
          </>
        )}
      </div>
    </div>
  );
}
