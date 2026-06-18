# REPLIT AGENT FINAL TASK — AIKIVAVIORA MCP Research Workspace

## 0. How to use this file

Read this whole file first.
Do not start coding immediately.
First return an architecture review, missing dependencies, implementation risks, and a phase-by-phase plan.
Wait for user approval before coding.

Main rule: this project must run on Replit Free / Starter conditions as a lightweight demo-first application. Paid providers and image generation must be optional and disabled by default.

---

# 1. PROJECT_CHARTER

```json
{
  "project_name": "AIKIVAVIORA MCP Research Workspace",
  "version": "1.0-replit-mvp-final",
  "language_of_interface": "ru",
  "primary_goal": "Build a demonstration and personal research web app that shows how an AI agent works with remote MCP servers for cryptocurrency intelligence.",
  "educational_goal": "Submit as a homework project demonstrating MCP usage, chat interface, MCP logs, and test scenarios.",
  "internal_goal": "Create a reusable lightweight workspace foundation for future AIKIVAVIORA research modules.",
  "domain": "Cryptocurrency Intelligence",
  "deployment_target": "Replit Free / Starter friendly",
  "core_value": "Not just answer questions, but visibly show agent planning, MCP calls, raw responses, timing, errors, and final reasoning in Russian.",
  "non_investment_disclaimer": "This is not financial advice and not an investment service. It is an educational and research demo."
}
```

---

# 2. HARD CONSTRAINTS

```json
{
  "must_do": [
    "Use Tavily MCP for web/news/search data.",
    "Use CoinGecko MCP for crypto market data.",
    "Use MCP server communication, not direct CoinGecko REST API or Tavily REST API.",
    "Store all API keys in Replit Secrets / environment variables.",
    "Make the interface fully Russian.",
    "Show chat on the left, charts/analytics in the center, MCP logs on the right.",
    "Show MCP logs with planning steps, MCP server name, tool name, request params, response preview/full response, duration, status, and errors.",
    "Keep the first version lightweight and free-plan friendly.",
    "Implement graceful fallback if a provider, MCP server, or API key is missing.",
    "Use a dark emerald-gold AIKIVAVIORA visual style. Do not copy exact names/buttons from reference screenshots."
  ],
  "should_do": [
    "Use React + TypeScript frontend.",
    "Use Node.js + TypeScript backend.",
    "Use official MCP Client SDK and Streamable HTTP transport where possible.",
    "Implement provider/model router abstraction.",
    "Implement MCP registry abstraction.",
    "Implement local session memory using browser localStorage for MVP.",
    "Implement export to Markdown and TXT.",
    "Implement chart panel for crypto prices, rankings, and comparisons.",
    "Add simple observability metrics: number of MCP calls, success/fail count, average duration."
  ],
  "can_do": [
    "Add optional splash screen only if it does not delay MVP completion.",
    "Add optional image generation through OpenRouter image models only if explicitly enabled by environment variable.",
    "Add local LLM support placeholders for Ollama and LM Studio, but do not make them mandatory for Replit deployment."
  ],
  "forbidden": [
    "Do not use direct REST API instead of MCP for Tavily/CoinGecko data.",
    "Do not require paid services by default.",
    "Do not enable image generation by default.",
    "Do not hardcode API keys.",
    "Do not create a complex enterprise architecture that cannot run on Replit Free.",
    "Do not present answers as financial advice.",
    "Do not block app startup if optional image/local providers are missing.",
    "Do not silently fake MCP success."
  ]
}
```

---

# 3. TECH_STACK

```json
{
  "frontend": {
    "framework": "React",
    "language": "TypeScript",
    "styling": "CSS modules or plain CSS",
    "charts": "lightweight chart library such as recharts or chart.js; choose the easiest stable option for Replit",
    "markdown": "render assistant responses with Markdown support"
  },
  "backend": {
    "runtime": "Node.js",
    "language": "TypeScript",
    "server": "Express or lightweight Node server",
    "streaming": "not required for MVP; normal request/response is acceptable"
  },
  "mcp": {
    "client": "official MCP Client SDK if available in the environment",
    "transport": "Streamable HTTP",
    "servers": ["Tavily MCP", "CoinGecko MCP"]
  },
  "storage": {
    "mvp": "browser localStorage for chat history and user settings",
    "future": "database optional, not required now"
  }
}
```

---

# 4. ENVIRONMENT VARIABLES / REPLIT SECRETS

```json
{
  "recommended_for_mvp": {
    "DEEPSEEK_API_KEY": "Primary recommended text provider for this user.",
    "QWEN_API_KEY": "Secondary text provider.",
    "OPENAI_API_KEY": "Fallback text provider only. OpenAI is text-only in this project.",
    "TAVILY_API_KEY": "Needed for Tavily MCP if the MCP endpoint requires it. Store only in Secrets.",
    "COINGECKO_API_KEY": "Optional demo key. If absent, use public CoinGecko MCP mode if supported."
  },
  "reserved_fallback": {
    "OPENROUTER_API_KEY": "Reserve provider for text fallback and optional image router. Do not require for MVP."
  },
  "local_optional_not_for_replit_required": {
    "OLLAMA_BASE_URL": "Optional local provider URL, e.g. http://localhost:11434. Not required on Replit.",
    "LM_STUDIO_BASE_URL": "Optional local provider URL, e.g. http://localhost:1234/v1. Not required on Replit."
  },
  "model_config": {
    "MODEL_PROVIDER": "deepseek | qwen | openai | openrouter | ollama | lmstudio",
    "MODEL_NAME": "Provider-specific text model name.",
    "OPENROUTER_TEXT_MODEL": "Optional reserved text fallback model.",
    "IMAGE_GENERATION_ENABLED": "false by default",
    "OPENROUTER_IMAGE_MODEL_1": "optional image model name",
    "OPENROUTER_IMAGE_MODEL_2": "optional image model name",
    "OPENROUTER_IMAGE_MODEL_3": "optional image model name"
  },
  "mcp_endpoints": {
    "TAVILY_MCP_URL": "https://mcp.tavily.com/mcp/",
    "COINGECKO_MCP_URL": "https://mcp.api.coingecko.com/mcp"
  }
}
```

---

# 5. MODEL ROUTER SPEC

```json
{
  "goal": "Abstract text model access so the app can switch between DeepSeek, Qwen, OpenAI, OpenRouter, Ollama, and LM Studio later without rewriting business logic.",
  "mvp_rule": "Implement at least one working text provider based on available environment variables. If multiple providers are implemented, use fallback order.",
  "preferred_fallback_order": [
    "deepseek",
    "qwen",
    "openai",
    "openrouter"
  ],
  "local_optional_providers": [
    "ollama",
    "lmstudio"
  ],
  "provider_behavior": {
    "deepseek": "Primary recommended text model provider if key exists.",
    "qwen": "Secondary text model provider if key exists.",
    "openai": "Text-only fallback model. Do not use it for image generation.",
    "openrouter": "Reserved fallback for text. Also optional image router provider if IMAGE_GENERATION_ENABLED=true.",
    "ollama": "Local-only optional provider. Do not require in Replit.",
    "lmstudio": "Local-only optional OpenAI-compatible provider. Do not require in Replit."
  },
  "response_contract": {
    "answer_markdown": "Russian answer in Markdown.",
    "used_provider": "Provider actually used.",
    "used_model": "Model actually used.",
    "warnings": "Missing key/fallback messages if any."
  }
}
```

---

# 6. OPTIONAL IMAGE ROUTER SPEC

```json
{
  "enabled_by_default": false,
  "provider": "openrouter",
  "purpose": "Optional visual generation for report covers, illustrations, and conceptual images, not for factual market charts.",
  "important_rule": "Do not use image models to draw price charts or factual analytics. Price charts must be generated from CoinGecko MCP data in the chart panel.",
  "fallback_order": [
    "OPENROUTER_IMAGE_MODEL_1",
    "OPENROUTER_IMAGE_MODEL_2",
    "OPENROUTER_IMAGE_MODEL_3"
  ],
  "ui_behavior": "Hide image generation UI when IMAGE_GENERATION_ENABLED is false.",
  "free_plan_behavior": "Do not call image generation automatically. User must explicitly request image generation and the flag must be enabled."
}
```

---

# 7. MCP REGISTRY SPEC

```json
{
  "mcp_registry": [
    {
      "id": "tavily",
      "name": "Tavily MCP",
      "endpoint_env": "TAVILY_MCP_URL",
      "auth_env": "TAVILY_API_KEY",
      "enabled": true,
      "purpose": ["web search", "crypto news", "market explanation", "fresh external context"],
      "expected_tools": ["search or equivalent Tavily MCP search tool"],
      "fallback_behavior": "If unavailable, show error in MCP logs and answer with available CoinGecko data only."
    },
    {
      "id": "coingecko",
      "name": "CoinGecko MCP",
      "endpoint_env": "COINGECKO_MCP_URL",
      "auth_env": "COINGECKO_API_KEY",
      "enabled": true,
      "purpose": ["prices", "market cap", "volume", "top coins", "trending coins", "historical data", "coin comparison"],
      "expected_tools": ["tools exposed by CoinGecko MCP for markets/prices/trending/history"],
      "fallback_behavior": "If unavailable, show error in MCP logs and answer with Tavily search context only."
    }
  ]
}
```

Important correction: do not use old travel-related tool names such as `search-flight` or `trivago-search-suggestions`. This is a crypto project, not a flights/hotels project.

---

# 8. AGENT ROUTING LOGIC

```json
{
  "routing_examples": [
    {
      "user_query": "Какая сейчас цена биткоина?",
      "use_mcp": ["coingecko"],
      "reason": "Needs market data."
    },
    {
      "user_query": "Покажи топ-10 криптовалют",
      "use_mcp": ["coingecko"],
      "reason": "Needs market ranking."
    },
    {
      "user_query": "Последние новости про Solana",
      "use_mcp": ["tavily"],
      "reason": "Needs fresh news/search."
    },
    {
      "user_query": "Почему вырос Ethereum?",
      "use_mcp": ["coingecko", "tavily"],
      "reason": "Needs price/market data and news explanation."
    },
    {
      "user_query": "Сравни Bitcoin и Ethereum",
      "use_mcp": ["coingecko", "tavily"],
      "reason": "Needs market comparison and optionally current context."
    },
    {
      "user_query": "Стоит ли покупать XRP?",
      "use_mcp": ["coingecko", "tavily"],
      "reason": "Needs data and news, but final answer must include non-financial-advice disclaimer."
    }
  ],
  "answer_rules": [
    "Answer in Russian.",
    "Use clear structure: short conclusion, data, explanation, risks/limitations, sources.",
    "Always state if data is unavailable or incomplete.",
    "For investment-like questions, do not give direct buy/sell commands. Provide educational analysis only."
  ]
}
```

---

# 9. UI SPEC

```json
{
  "theme": {
    "mode": "dark",
    "style": "AIKIVAVIORA emerald-gold",
    "background": "dark green/near black",
    "accent": "gold",
    "visual_feel": "premium research console, readable for beginners"
  },
  "layout": {
    "left_panel": {
      "name": "Чат",
      "width": "25-30%",
      "content": ["welcome message", "quick prompt buttons", "conversation", "input at bottom"]
    },
    "center_panel": {
      "name": "Графики и аналитика",
      "width": "40-50%",
      "content": ["price chart", "top coins table", "comparison cards", "market summary", "export buttons"]
    },
    "right_panel": {
      "name": "MCP логи",
      "width": "25-30%",
      "content": ["timeline", "planning steps", "MCP request blocks", "MCP response JSON blocks", "errors", "metrics"]
    }
  },
  "welcome_message": "Здравствуйте! Я AIKIVAVIORA MCP Research Workspace — учебный и внутренний AI-консультант по криптовалютам. Я могу искать новости через Tavily MCP, получать рыночные данные через CoinGecko MCP, сравнивать монеты, строить графики и показывать весь процесс работы MCP в логах.",
  "quick_buttons": [
    "Что происходит с Bitcoin сегодня?",
    "Покажи топ-10 криптовалют",
    "Сравни Bitcoin и Ethereum",
    "Последние новости про Solana",
    "Почему вырос Ethereum?",
    "Какие монеты сейчас в тренде?",
    "Найди новости про XRP",
    "Покажи капитализацию рынка криптовалют"
  ],
  "responsive_rule": "On narrow screens stack panels vertically: chat, analytics, logs."
}
```

---

# 10. LOGGING CONTRACT

```json
{
  "log_entry_schema": {
    "id": "string",
    "timestamp": "ISO datetime",
    "phase": "planning | mcp_call | mcp_response | model_call | chart_update | export | error | done",
    "mcp_server": "tavily | coingecko | null",
    "tool_name": "string or null",
    "request": "object or string",
    "response": "object or string",
    "duration_ms": "number or null",
    "status": "pending | success | error | skipped",
    "message_ru": "short Russian explanation for user"
  },
  "display_rules": [
    "Show newest or timeline-ordered logs clearly.",
    "Large JSON responses must be collapsible or shown in fixed-height scroll blocks.",
    "Errors must be visually separated and also summarized in chat.",
    "Do not expose secrets in logs. Mask keys/tokens."
  ],
  "metrics": [
    "total_mcp_calls",
    "successful_mcp_calls",
    "failed_mcp_calls",
    "average_duration_ms",
    "last_provider_used"
  ]
}
```

---

# 11. DATA / CHART SPEC

```json
{
  "charts": [
    {
      "id": "price_history",
      "title": "Динамика цены",
      "source": "CoinGecko MCP historical/market data",
      "type": "line_chart"
    },
    {
      "id": "top_coins",
      "title": "Топ криптовалют",
      "source": "CoinGecko MCP market ranking data",
      "type": "table_or_bar_chart"
    },
    {
      "id": "coin_comparison",
      "title": "Сравнение монет",
      "source": "CoinGecko MCP data plus Tavily MCP context if needed",
      "type": "cards/table"
    }
  ],
  "empty_state": "Пока нет данных для графика. Задайте вопрос о цене, топе или сравнении криптовалют.",
  "important": "Charts must be based on structured data from MCP, not generated by an image model."
}
```

---

# 12. EXPORT / MEMORY SPEC

```json
{
  "memory": {
    "mvp": "Use localStorage for chat history, settings, last selected model provider, and last query.",
    "controls": ["Clear chat", "Clear logs"]
  },
  "exports": {
    "buttons": ["Copy answer", "Download Markdown", "Download TXT"],
    "markdown_report_structure": [
      "Title",
      "User query",
      "Short answer",
      "Market data summary",
      "News/context summary",
      "MCP sources/provenance",
      "Disclaimer"
    ]
  }
}
```

---

# 13. BACKEND API CONTRACT

```json
{
  "routes": [
    {
      "method": "GET",
      "path": "/api/health",
      "purpose": "Return app health, configured providers, MCP availability status without exposing secrets."
    },
    {
      "method": "POST",
      "path": "/api/chat",
      "purpose": "Main endpoint. Accept user query, route MCP calls, call text model, return answer, logs, chart data."
    },
    {
      "method": "POST",
      "path": "/api/export/markdown",
      "purpose": "Optional server-side export. Can be frontend-only if easier."
    }
  ],
  "chat_request": {
    "message": "string",
    "history": "array of recent messages",
    "mode": "chat | analytics | research | report"
  },
  "chat_response": {
    "answer_markdown": "string",
    "logs": "array of log entries",
    "chart_data": "object or null",
    "sources": "array",
    "warnings": "array",
    "model_info": "object"
  }
}
```

---

# 14. SECURITY REQUIREMENTS

```json
{
  "security_requirements": [
    "Never expose API keys in UI.",
    "Never expose secrets in logs.",
    "Mask sensitive values in requests, responses, errors, and debug output.",
    "Validate user input before processing.",
    "Limit request size for chat input.",
    "Handle MCP failures gracefully.",
    "Store secrets only in Replit Secrets.",
    "Do not commit secrets to repository.",
    "Use environment variables only for secrets.",
    "Do not log full authorization headers.",
    "Do not expose stack traces to the user-facing UI.",
    "Keep CORS limited to the app origin where practical for Replit deployment."
  ]
}
```

---

# 15. SUCCESS CRITERIA

```json
{
  "success_criteria": [
    "Application starts without build errors.",
    "Three-panel UI is visible.",
    "Chat accepts user requests.",
    "Tavily MCP works or shows honest error logs.",
    "CoinGecko MCP works or shows honest error logs.",
    "Model Router works.",
    "At least one text provider works.",
    "Charts render when market data exists.",
    "MCP logs are visible and understandable.",
    "No API keys are exposed in source code, UI, or logs.",
    "No critical frontend console errors.",
    "No backend crash on missing optional providers.",
    "Image generation remains disabled by default.",
    "OpenRouter remains optional/reserved unless explicitly configured."
  ]
}
```

---

# 16. IMPLEMENTATION PLAN

## Phase 0 — Before coding
- Read the entire specification.
- Return architecture review.
- Return missing dependencies.
- Return implementation risks.
- Return final phase-by-phase implementation plan.
- Wait for user approval.

## Phase 1 — Project skeleton
- Create React + TypeScript frontend.
- Create Node.js + TypeScript backend.
- Configure npm scripts for Replit.
- Add `.env.example` with all required variables but no real keys.
- Add a simple `/api/health` route.

## Phase 2 — UI layout
- Build three-panel layout: chat, analytics/charts, MCP logs.
- Apply dark emerald-gold visual style.
- Add welcome message and quick prompt buttons.
- Add empty states for analytics and logs.

## Phase 3 — Logging engine
- Implement log entry schema.
- Add logs to frontend.
- Make JSON blocks scrollable/collapsible.
- Mask secrets.

## Phase 4 — MCP registry and clients
- Add MCP registry config for Tavily and CoinGecko.
- Implement connection helpers using MCP Client SDK / Streamable HTTP.
- If MCP SDK integration is problematic, do not switch to direct REST silently. Instead, clearly expose integration issue in logs and create a narrow adapter layer prepared for MCP. The final intended design must remain MCP-only.

## Phase 5 — Agent router
- Classify user intent.
- Decide whether to use Tavily, CoinGecko, or both.
- Create planning logs before calls.
- Collect MCP results.

## Phase 6 — Model router
- Implement provider abstraction.
- Use fallback order: DeepSeek → Qwen → OpenAI → OpenRouter.
- Keep Ollama/LM Studio as optional local placeholders, not required on Replit.

## Phase 7 — Chat answer generation
- Build answer in Russian.
- Include sources/provenance when Tavily results exist.
- Include disclaimer for investment-like questions.
- Return answer, logs, chart data, warnings.

## Phase 8 — Charts and analytics
- Render price/history/top/comparison data when available.
- Keep chart panel useful even with partial data.
- Do not call image generation for factual charts.

## Phase 9 — Export and memory
- Save chat history/settings in localStorage.
- Implement copy answer.
- Implement Markdown/TXT download.
- Add clear buttons.

## Phase 10 — Testing and final polish
- Run at least 3 test scenarios.
- Fix errors.
- Ensure app works without optional image generation.
- Ensure missing optional keys do not crash the app.
- Ensure Replit preview runs.

---

# 17. ACCEPTANCE TESTS

```json
{
  "tests": [
    {
      "name": "Bitcoin current state",
      "user_query": "Что происходит с Bitcoin сегодня?",
      "expected": [
        "Russian answer",
        "CoinGecko MCP log or attempted CoinGecko MCP log",
        "Tavily MCP log or attempted Tavily MCP log",
        "market/news explanation",
        "no financial advice"
      ]
    },
    {
      "name": "Top 10 crypto",
      "user_query": "Покажи топ-10 криптовалют",
      "expected": [
        "CoinGecko MCP usage",
        "table or list of top coins",
        "chart/analytics panel updated",
        "MCP logs visible"
      ]
    },
    {
      "name": "Solana news",
      "user_query": "Последние новости про Solana",
      "expected": [
        "Tavily MCP usage",
        "sources/provenance shown",
        "logs show request and response",
        "answer in Russian"
      ]
    },
    {
      "name": "Ethereum explanation",
      "user_query": "Почему вырос Ethereum?",
      "expected": [
        "Uses both market data and news/search if available",
        "explains uncertainty",
        "does not invent missing data",
        "shows timeline logs"
      ]
    }
  ]
}
```

---

# 18. FINAL DELIVERABLES

```json
{
  "deliverables": [
    "Working Replit project link",
    "Readable Russian interface",
    "Chat panel",
    "Analytics/chart panel",
    "MCP logs panel",
    "At least 3 completed test scenarios",
    "Screenshots for homework submission",
    "README.md with setup instructions",
    ".env.example without secrets"
  ]
}
```

---

# 19. README REQUIREMENTS

Create `README.md` with:

- Project name.
- What the project demonstrates.
- Technologies.
- Required Replit Secrets.
- How to run.
- Test scenarios.
- Limitations.
- Disclaimer: not financial advice.
- Note that OpenRouter and image generation are optional/reserved.

---

# 20. IMPORTANT FINAL INSTRUCTION TO REPLIT AGENT

Build the smallest working version first. Do not over-engineer. The priority order is:

1. App runs in Replit.
2. Three-panel UI exists.
3. Chat works.
4. MCP logs are visible.
5. Tavily/CoinGecko MCP integration is implemented or clearly prepared with honest error logging if credentials/transport fail.
6. Charts work from structured crypto data when available.
7. Export and memory work.
8. Optional image router stays disabled unless explicitly enabled.

Do not silently fake MCP success. If an MCP call fails, show the real failure in logs and continue with available components.
