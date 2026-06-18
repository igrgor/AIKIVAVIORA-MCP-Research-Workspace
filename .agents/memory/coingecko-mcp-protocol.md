---
name: CoinGecko MCP protocol
description: How to correctly call the CoinGecko MCP server at mcp.api.coingecko.com/mcp — session handshake, tool name, code format, and response unwrapping.
---

## The rule

CoinGecko MCP requires a 2-step session handshake before every set of tool calls, uses a single `execute` tool (not the SDK method names), and double-wraps the result in JSON.

## Step-by-step

1. **Initialize** — POST to `https://mcp.api.coingecko.com/mcp` with:
   - Headers: `Content-Type: application/json`, `Accept: application/json, text/event-stream`
   - Body: `{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"<app>","version":"1.0"}}}`
   - Extract `mcp-session-id` from response headers.

2. **Tool call** — POST to same URL with:
   - All previous headers PLUS `mcp-session-id: <id from step 1>`
   - Body: `{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"execute","arguments":{"code":"<code>"}}}`

3. **Code format** — the `code` argument MUST contain a top-level `async function run(client)`:
   ```js
   async function run(client) {
     const data = await client.coins.markets.get({ vs_currency: "usd", per_page: 10, page: 1 });
     return data;
   }
   ```

4. **Response unwrapping** — the SSE line `data: {...}` contains:
   ```json
   {"result":{"content":[{"type":"text","text":"{\"result\": [...]}"}]}, "id":2, "jsonrpc":"2.0"}
   ```
   So: `response.result.content[0].text` is a JSON string; parse it to get `{result: [...]}` or `{result: {...}}`; then take `.result`.

## Without Accept header

Returns `{"error":{"code":-32000,"message":"Not Acceptable: Client must accept both application/json and text/event-stream"}}`.

**Why:** This is the MCP Streamable HTTP transport spec — stateful sessions, SSE responses, SDK-based execute pattern.

**How to apply:** Any future CoinGecko MCP integration must do the initialize handshake first. Cache session IDs if possible (though they expire). The unwrap chain is: SSE data line → JSON parse → `.result.content[0].text` → JSON parse → `.result`.
