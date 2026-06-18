import OpenAI from "openai";
import type { ModelInfo, HistoryMessage } from "./types.js";

export interface ModelResponse {
  content: string;
  modelInfo: ModelInfo;
}

const PROVIDERS = ["deepseek", "qwen", "openai", "openrouter"] as const;
type Provider = (typeof PROVIDERS)[number];

function getClient(provider: Provider): { client: OpenAI; model: string } | null {
  switch (provider) {
    case "deepseek": {
      const key = process.env.DEEPSEEK_API_KEY;
      if (!key) return null;
      return {
        client: new OpenAI({ apiKey: key, baseURL: "https://api.deepseek.com/v1" }),
        model: process.env.MODEL_NAME || "deepseek-chat",
      };
    }
    case "qwen": {
      const key = process.env.QWEN_API_KEY;
      if (!key) return null;
      return {
        client: new OpenAI({
          apiKey: key,
          baseURL: "https://dashscope.aliyuncs.com/compatible-mode/v1",
        }),
        model: process.env.MODEL_NAME || "qwen-plus",
      };
    }
    case "openai": {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return null;
      return {
        client: new OpenAI({ apiKey: key }),
        model: process.env.MODEL_NAME || "gpt-4o-mini",
      };
    }
    case "openrouter": {
      const key = process.env.OPENROUTER_API_KEY;
      if (!key) return null;
      return {
        client: new OpenAI({
          apiKey: key,
          baseURL: "https://openrouter.ai/api/v1",
          defaultHeaders: {
            "HTTP-Referer": "https://aikivaviora.replit.app",
            "X-Title": "AIKIVAVIORA MCP Research",
          },
        }),
        model: process.env.OPENROUTER_TEXT_MODEL || "openai/gpt-4o-mini",
      };
    }
  }
}

export function getActiveProvider(): { provider: Provider; model: string } | null {
  const override = process.env.MODEL_PROVIDER as Provider | undefined;
  const order: Provider[] = override ? [override, ...PROVIDERS.filter((p) => p !== override)] : [...PROVIDERS];

  for (const p of order) {
    const info = getClient(p);
    if (info) return { provider: p, model: info.model };
  }
  return null;
}

export async function callModel(
  systemPrompt: string,
  userMessage: string,
  history: HistoryMessage[]
): Promise<ModelResponse> {
  const warnings: string[] = [];

  const override = process.env.MODEL_PROVIDER as Provider | undefined;
  const order: Provider[] = override ? [override, ...PROVIDERS.filter((p) => p !== override)] : [...PROVIDERS];

  for (const provider of order) {
    const info = getClient(provider);
    if (!info) {
      warnings.push(`Провайдер ${provider}: ключ не найден, пропуск.`);
      continue;
    }

    try {
      const messages: OpenAI.ChatCompletionMessageParam[] = [
        { role: "system", content: systemPrompt },
        ...history.map((h) => ({ role: h.role as "user" | "assistant", content: h.content })),
        { role: "user", content: userMessage },
      ];

      const completion = await info.client.chat.completions.create({
        model: info.model,
        messages,
        max_tokens: 2048,
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content || "";

      return {
        content,
        modelInfo: {
          usedProvider: provider,
          usedModel: info.model,
          warnings,
        },
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      warnings.push(`Провайдер ${provider}: ошибка — ${msg.slice(0, 100)}`);
    }
  }

  return {
    content:
      "⚠️ Ни один AI-провайдер не доступен. Проверьте, что хотя бы один API ключ добавлен в секреты Replit (DEEPSEEK_API_KEY, OPENAI_API_KEY и т.д.).",
    modelInfo: {
      usedProvider: "none",
      usedModel: "none",
      warnings,
    },
  };
}
