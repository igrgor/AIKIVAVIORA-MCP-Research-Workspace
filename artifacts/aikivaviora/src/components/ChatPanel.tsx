import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import type { Message, Source, ModelInfo } from "../types";
import { exportMarkdown, downloadFile } from "../lib/api";

const QUICK_PROMPTS = [
  "Что происходит с Bitcoin сегодня?",
  "Покажи топ-10 криптовалют",
  "Сравни Bitcoin и Ethereum",
  "Последние новости про Solana",
  "Почему вырос Ethereum?",
  "Какие монеты сейчас в тренде?",
  "Найди новости про XRP",
  "Покажи капитализацию рынка криптовалют",
];

interface Props {
  messages: Message[];
  isLoading: boolean;
  onSend: (message: string) => void;
  onClear: () => void;
}

function MessageBubble({ msg }: { msg: Message }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownloadMd = () => {
    if (msg.role !== "assistant") return;
    const md = exportMarkdown(
      "AIKIVAVIORA — Исследование",
      "Запрос пользователя",
      msg.content,
      msg.sources || []
    );
    downloadFile(md, `aikivaviora-${Date.now()}.md`, "text/markdown");
  };

  const handleDownloadTxt = () => {
    if (msg.role !== "assistant") return;
    downloadFile(msg.content, `aikivaviora-${Date.now()}.txt`, "text/plain");
  };

  if (msg.role === "user") {
    return (
      <div className="flex justify-end mb-3">
        <div
          style={{
            background: "hsl(153 25% 12%)",
            border: "1px solid hsl(45 85% 55% / 0.3)",
            borderRadius: "12px 12px 2px 12px",
            padding: "10px 14px",
            maxWidth: "85%",
            color: "hsl(120 10% 90%)",
            fontSize: "0.875rem",
            lineHeight: 1.5,
          }}
        >
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col mb-4">
      <div
        style={{
          background: "hsl(153 25% 9%)",
          border: "1px solid hsl(153 20% 16%)",
          borderRadius: "2px 12px 12px 12px",
          padding: "12px 14px",
          color: "hsl(120 10% 88%)",
          fontSize: "0.85rem",
        }}
      >
        <div className="markdown-body">
          <ReactMarkdown>{msg.content}</ReactMarkdown>
        </div>

        {msg.sources && msg.sources.length > 0 && (
          <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid hsl(153 20% 14%)" }}>
            <div style={{ fontSize: "0.7rem", color: "hsl(45 60% 40%)", marginBottom: "4px", fontWeight: 600 }}>
              ИСТОЧНИКИ
            </div>
            {msg.sources.map((s, i) => (
              <a
                key={i}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "block", fontSize: "0.72rem", color: "hsl(160 60% 45%)", marginBottom: "2px" }}
              >
                {i + 1}. {s.title}
              </a>
            ))}
          </div>
        )}

        {msg.modelInfo && (
          <div style={{ marginTop: "8px", fontSize: "0.68rem", color: "hsl(120 8% 40%)" }}>
            {msg.modelInfo.usedProvider}/{msg.modelInfo.usedModel}
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
          <button
            onClick={handleCopy}
            style={{
              fontSize: "0.68rem",
              padding: "3px 8px",
              borderRadius: "4px",
              background: "hsl(153 20% 14%)",
              border: "1px solid hsl(153 20% 20%)",
              color: "hsl(120 8% 60%)",
              cursor: "pointer",
            }}
          >
            {copied ? "✓ Скопировано" : "Копировать"}
          </button>
          <button
            onClick={handleDownloadMd}
            style={{
              fontSize: "0.68rem",
              padding: "3px 8px",
              borderRadius: "4px",
              background: "hsl(153 20% 14%)",
              border: "1px solid hsl(153 20% 20%)",
              color: "hsl(120 8% 60%)",
              cursor: "pointer",
            }}
          >
            ↓ MD
          </button>
          <button
            onClick={handleDownloadTxt}
            style={{
              fontSize: "0.68rem",
              padding: "3px 8px",
              borderRadius: "4px",
              background: "hsl(153 20% 14%)",
              border: "1px solid hsl(153 20% 20%)",
              color: "hsl(120 8% 60%)",
              cursor: "pointer",
            }}
          >
            ↓ TXT
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChatPanel({ messages, isLoading, onSend, onClear }: Props) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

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
        borderRight: "1px solid hsl(153 20% 12%)",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "14px 16px 10px",
          borderBottom: "1px solid hsl(153 20% 12%)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
        }}
      >
        <div>
          <div style={{ fontSize: "0.75rem", color: "hsl(45 85% 55%)", fontWeight: 700, letterSpacing: "0.08em" }}>
            ЧАТ
          </div>
          <div style={{ fontSize: "0.65rem", color: "hsl(120 8% 45%)" }}>AIKIVAVIORA Research</div>
        </div>
        <button
          onClick={onClear}
          title="Очистить чат"
          style={{
            fontSize: "0.68rem",
            padding: "3px 8px",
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

      {/* Messages */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
        {messages.length === 0 && (
          <div style={{ color: "hsl(120 8% 50%)", fontSize: "0.8rem", lineHeight: 1.6, marginBottom: "16px" }}>
            <div
              style={{
                color: "hsl(45 85% 55%)",
                fontWeight: 600,
                marginBottom: "8px",
                fontSize: "0.85rem",
              }}
            >
              ⬡ AIKIVAVIORA
            </div>
            Здравствуйте! Я AIKIVAVIORA MCP Research Workspace — учебный AI-консультант по криптовалютам. Получаю рыночные данные через CoinGecko MCP и новости через Tavily MCP.
          </div>
        )}

        {messages.length === 0 && (
          <div style={{ marginBottom: "12px" }}>
            <div style={{ fontSize: "0.68rem", color: "hsl(45 60% 40%)", marginBottom: "6px", fontWeight: 600, letterSpacing: "0.06em" }}>
              БЫСТРЫЕ ЗАПРОСЫ
            </div>
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => onSend(p)}
                disabled={isLoading}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "7px 10px",
                  marginBottom: "4px",
                  borderRadius: "6px",
                  background: "hsl(153 22% 9%)",
                  border: "1px solid hsl(153 18% 15%)",
                  color: "hsl(120 8% 70%)",
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  lineHeight: 1.4,
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = "hsl(45 85% 55% / 0.4)")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "hsl(153 18% 15%)")}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.id} msg={msg} />
        ))}

        {isLoading && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 0", color: "hsl(45 85% 55%)", fontSize: "0.8rem" }}>
            <span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>◌</span>
            Обрабатываю запрос...
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "10px 12px",
          borderTop: "1px solid hsl(153 20% 12%)",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "8px",
            alignItems: "flex-end",
            background: "hsl(153 22% 9%)",
            border: "1px solid hsl(153 20% 16%)",
            borderRadius: "10px",
            padding: "8px 10px",
            transition: "border-color 0.15s",
          }}
          onFocus={() => {}}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKey}
            placeholder="Задайте вопрос о криптовалютах..."
            disabled={isLoading}
            rows={1}
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              resize: "none",
              color: "hsl(120 10% 88%)",
              fontSize: "0.85rem",
              lineHeight: 1.5,
              fontFamily: "inherit",
              minHeight: "22px",
              maxHeight: "120px",
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              background: input.trim() && !isLoading ? "hsl(45 85% 55%)" : "hsl(153 20% 16%)",
              border: "none",
              color: input.trim() && !isLoading ? "hsl(153 30% 5%)" : "hsl(120 8% 40%)",
              cursor: input.trim() && !isLoading ? "pointer" : "not-allowed",
              fontSize: "1rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              transition: "background 0.15s",
            }}
          >
            ↑
          </button>
        </div>
        <div style={{ fontSize: "0.65rem", color: "hsl(120 8% 35%)", marginTop: "5px", textAlign: "center" }}>
          Enter — отправить · Shift+Enter — перенос
        </div>
      </div>
    </div>
  );
}
