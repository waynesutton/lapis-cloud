# Convex MCP for coding agents

Use the official Convex MCP server to let a coding agent inspect your dev deployment. Don't build a custom MCP server into this app. The Lapis talks to Convex over HTTP with a device token, not MCP.

## Start it

```bash
npx -y convex@latest mcp start --project-dir /path/to/lapis-convex-sync
```

Read-mostly, without env access or arbitrary function runs:

```bash
npx -y convex@latest mcp start --project-dir /path/to/lapis-convex-sync \
  --disable-tools envGet,envList,envSet,envRemove,run
```

Tools: `status`, `tables`, `data`, `runOneoffQuery`, `functionSpec`, `run`, `logs`, `insights`, and the `env*` tools.

## Production

- Dev gets all tools. Production defaults to read-only and hides PII.
- Never pass `--dangerously-enable-production-deployments`. It lets an agent write to production.
- `--cautiously-allow-production-pii` only for a deliberate read, and turn it off after.
- Never give an agent you don't trust a deploy key or production credentials.

## Agent plugins

- Any agent: `npx convex ai-files install`
- Codex: `codex plugin add convex@convex-codex-plugin`
- Claude Code: `claude plugin marketplace add convex/convex-backend-skill && claude plugin install convex@convex`
- Cursor: install Convex from the Cursor marketplace

## Threadbear

Threadbear plugin `mcp.json` files may skip `npx` or `uvx` stdio servers. Use the native Codex or Claude plugin inside the agent, a locally installed `convex` binary, or plain CLI commands: `npx convex run`, `npx convex data`, `npx convex logs`.
