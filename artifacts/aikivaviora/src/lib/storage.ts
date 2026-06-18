import type { Message, LogEntry, McpMetrics } from "../types";

const KEYS = {
  messages: "aikivaviora_messages",
  logs: "aikivaviora_logs",
  metrics: "aikivaviora_metrics",
  provider: "aikivaviora_provider",
};

export function saveMessages(messages: Message[]): void {
  try {
    localStorage.setItem(KEYS.messages, JSON.stringify(messages.slice(-50)));
  } catch {}
}

export function loadMessages(): Message[] {
  try {
    const raw = localStorage.getItem(KEYS.messages);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLogs(logs: LogEntry[]): void {
  try {
    localStorage.setItem(KEYS.logs, JSON.stringify(logs.slice(-200)));
  } catch {}
}

export function loadLogs(): LogEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.logs);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMetrics(metrics: McpMetrics): void {
  try {
    localStorage.setItem(KEYS.metrics, JSON.stringify(metrics));
  } catch {}
}

export function loadMetrics(): McpMetrics {
  try {
    const raw = localStorage.getItem(KEYS.metrics);
    return raw ? JSON.parse(raw) : { totalCalls: 0, successCalls: 0, failedCalls: 0, avgDurationMs: 0, lastProvider: "—" };
  } catch {
    return { totalCalls: 0, successCalls: 0, failedCalls: 0, avgDurationMs: 0, lastProvider: "—" };
  }
}

export function clearAll(): void {
  try {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function clearMessages(): void {
  try {
    localStorage.removeItem(KEYS.messages);
  } catch {}
}

export function clearLogs(): void {
  try {
    localStorage.removeItem(KEYS.logs);
    localStorage.removeItem(KEYS.metrics);
  } catch {}
}
