---
name: Tavily MCP protocol
description: How to correctly call the Tavily MCP server at mcp.tavily.com/mcp/ — stateless, Bearer token, tool name tavily_search.
---

## The rule

Tavily MCP is stateless — no `initialize` handshake needed. Auth is via `Authorization: Bearer <TAVILY_API_KEY>`. Tool name is `tavily_search`.

## Example call

POST `https://mcp.tavily.com/mcp/` with:
- Headers: `Content-Type: application/json`, `Accept: application/json, text/event-stream`, `Authorization: Bearer <key>`
- Body:
  ```json
  {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "tavily_search",
      "arguments": { "query": "bitcoin news today", "max_results": 5 }
    }
  }
  ```

## Response

SSE line `data: {...}` with:
```json
{"result":{"content":[{"type":"text","text":"{\"query\":\"...\",\"results\":[{\"url\":\"...\",\"title\":\"...\",\"content\":\"...\",\"score\":0.9},...]}"}]}, "id":1}
```
So: `response.result.content[0].text` is a JSON string; parse it to get `{query, results: [{url, title, content, score}]}`.

## Other available tools

`tavily_search`, `tavily_extract`, `tavily_crawl`, `tavily_map`, `tavily_research`

**Why:** Tavily uses simpler stateless transport — the API key acts as session identity.

**How to apply:** Skip the initialize step for Tavily. Include the Bearer token on every tools/call request. The tool name is exactly `tavily_search` (not `search`).
