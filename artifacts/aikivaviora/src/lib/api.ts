import type { ChatResponse, Message } from "../types";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function sendChatMessage(
  message: string,
  history: Pick<Message, "role" | "content">[]
): Promise<ChatResponse> {
  const res = await fetch(`${BASE}../api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      history: history.slice(-6).map((h) => ({ role: h.role, content: h.content })),
      mode: "research",
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export async function fetchHealth() {
  try {
    const res = await fetch(`${BASE}../api/healthz`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function exportMarkdown(title: string, query: string, answer: string, sources: { title: string; url: string }[]): string {
  const now = new Date().toLocaleString("ru-RU");
  const sourcesSection = sources.length
    ? `\n## Источники\n\n${sources.map((s, i) => `${i + 1}. [${s.title}](${s.url})`).join("\n")}`
    : "";
  return `# ${title}\n\n**Дата:** ${now}\n\n## Запрос\n\n${query}\n\n## Ответ\n\n${answer}${sourcesSection}\n\n---\n\n*⚠️ Данный материал носит исключительно образовательный характер. Не является финансовым советом.*\n`;
}

export function downloadFile(content: string, filename: string, mimeType = "text/plain"): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
