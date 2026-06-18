import { Router, type IRouter } from "express";
import { getActiveProvider } from "../lib/modelRouter.js";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const activeProvider = getActiveProvider();

  const availableProviders: string[] = [];
  if (process.env.DEEPSEEK_API_KEY) availableProviders.push("deepseek");
  if (process.env.QWEN_API_KEY) availableProviders.push("qwen");
  if (process.env.OPENAI_API_KEY) availableProviders.push("openai");
  if (process.env.OPENROUTER_API_KEY) availableProviders.push("openrouter");

  res.json({
    status: "ok",
    providers: {
      activeProvider: activeProvider?.provider ?? null,
      availableProviders,
    },
    mcpServers: {
      tavily: {
        configured: !!process.env.TAVILY_API_KEY,
        endpoint: process.env.TAVILY_MCP_URL || "https://mcp.tavily.com/mcp/",
      },
      coingecko: {
        configured: !!process.env.COINGECKO_API_KEY,
        endpoint: process.env.COINGECKO_MCP_URL || "https://mcp.api.coingecko.com/mcp",
      },
    },
  });
});

export default router;
