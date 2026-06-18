import { randomUUID } from "crypto";
import type { LogEntry, LogPhase, LogStatus } from "./types.js";

export function makeLog(
  phase: LogPhase,
  status: LogStatus,
  messageRu: string,
  extras: Partial<Omit<LogEntry, "id" | "timestamp" | "phase" | "status" | "messageRu">> = {}
): LogEntry {
  return {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    phase,
    status,
    messageRu,
    mcpServer: null,
    toolName: null,
    request: null,
    response: null,
    durationMs: null,
    ...extras,
  };
}

export function maskSecrets(obj: unknown): unknown {
  if (typeof obj === "string") {
    return obj
      .replace(/(api[_-]?key|token|secret|auth|authorization)[^\s&"']*/gi, "[MASKED]")
      .replace(/Bearer\s+[^\s"']+/gi, "Bearer [MASKED]");
  }
  if (typeof obj !== "object" || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(maskSecrets);
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (/key|token|secret|auth|password/i.test(k)) {
      result[k] = "[MASKED]";
    } else {
      result[k] = maskSecrets(v);
    }
  }
  return result;
}
