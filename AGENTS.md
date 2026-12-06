# AGENTS.md — `japan-data-mcp` Single Source of Truth (SSOT)

This file defines the canonical architecture, security rules, and development workflow for `japan-data-mcp`. All contributors and AI coding agents MUST adhere to these rules.

## 1. Project Identity & Positioning

`japan-data-mcp` is an open-source, lightweight TypeScript MCP (Model Context Protocol) server that allows AI agents (Claude Desktop, Cursor, Antigravity, etc.) to query Japanese public data in normalized English JSON.

- **Ecosystem Role (3rd Pillar — AI Agent Connection Layer)**:
  1. **CiteBase** (`https://www.citebasedb.com/en/jp-ir`): Structured Web knowledge base covering shareholder returns and IR of 1,502 TSE Prime companies.
  2. **nightshift-apis** (Private): Apify Store Actors publishing English-normalized Japanese public data.
  3. **`japan-data-mcp`** (Public OSS, `msahoda/japan-data-mcp`, npm `japan-data-mcp`): Thin MCP wrapper enabling AI agents to invoke the public Apify Actors using the user's own `APIFY_TOKEN`.
- **Loose Coupling Principle**:
  - This repository MUST NEVER couple directly with CiteBase's database or `nightshift-apis` internal source code.
  - All data retrieval MUST go exclusively through the public Apify REST API (`https://api.apify.com/v2`).
  - Tool responses and documentation naturally reference CiteBase (`https://www.citebasedb.com/en/jp-ir`) and the Apify Store Actor pages as authoritative attribution / further-reading links.

## 2. Backing Apify Actors (Canonical IDs)

| Key | Actor Slug | Actor ID | Store URL | Data Source |
| :--- | :--- | :--- | :--- | :--- |
| `companyFilings` | `kur0.nek0/jp-company-filings-en` | `XfebgFutkVcubnbp2` | `https://apify.com/kur0.nek0/jp-company-filings-en` | FSA EDINET v2 + METI gBizINFO English JSON |
| `localEvents` | `kur0.nek0/jp-local-events-en` | `W2pdLebNU0u2IwJ0t` | `https://apify.com/kur0.nek0/jp-local-events-en` | BODIK ODCS & Tokyo Open Data CKAN (CC BY 4.0) English JSON |

## 3. Strict Security Rules

1. **Bearer Header Only**: `APIFY_TOKEN` MUST be sent exclusively via the HTTP `Authorization: Bearer <token>` header. NEVER append `token=` or any secret as a URL query parameter.
2. **Secret Masking**: NEVER expose `APIFY_TOKEN`, `EDINET_API_KEY`, or `GBIZINFO_API_TOKEN` in logs, thrown error messages, stack traces, or MCP tool responses. Any error text originating from HTTP clients or upstream responses MUST be sanitized/masked before emission.
3. **No Secrets in Tool Schemas**: LLM-facing MCP tool input schemas MUST NEVER accept API keys or tokens (`edinetApiKey`, `gbizinfoApiToken`, `apifyToken`, etc.). Optional overrides for Actor #1 (`EDINET_API_KEY`, `GBIZINFO_API_TOKEN`) may ONLY be read from environment variables and forwarded when explicitly set.
4. **Input Validation**: All MCP tool inputs and external payloads MUST be validated with `zod`.
5. **Transport Hygiene (`stdio`)**: `stdout` is strictly reserved for MCP JSON-RPC protocol frames. NEVER call `console.log` or write non-protocol output to `stdout`. Use `console.error` (`stderr`) only for fatal startup/diagnostic messages, always after secret masking.
6. **Repository Hygiene**: NEVER commit `.env` files, real tokens, or raw local caches. Only `.env.example` with empty placeholders may be committed.

## 4. Technical Stack & Conventions

- **Runtime**: Node.js `>=20.0.0`, ESM (`"type": "module"`), TypeScript (`NodeNext` module resolution, strict mode).
- **MCP SDK**: `@modelcontextprotocol/sdk` (`v1.x`) using `McpServer` and `StdioServerTransport`.
- **Validation**: `zod` (`v4.x`).
- **Minimal Dependencies**: Prefer Node.js built-in `fetch`, `AbortSignal.timeout`, and `node:test` over heavy third-party packages.
- **Actor `skipProcessed` Default**: In on-demand MCP tool calls (`get_jp_company_filings`, `search_jp_local_events`), default `skipProcessed` to `false` (overriding the Actors' batch default `true`) so repeat agent queries do not unexpectedly return empty datasets.

## 5. Issue-Driven Development Workflow

- Track all work via **GitHub Milestones, Labels, and Issues** in `msahoda/japan-data-mcp`.
- Reference the relevant Issue number (`#<num>`) in commits and PRs.
- Keep `docs/STATUS.md` synchronized whenever a Milestone or Issue state changes.
- Verify `typecheck`, `build`, and tests before closing any implementation Issue.

## 6. Windows PowerShell Environment Notes

- In Windows PowerShell 5.1, use `npm.cmd` (not `npm`) and use `;` instead of `&&` / `||`, checking `$LASTEXITCODE`.
- When running `npm.cmd` or `node` commands that make external HTTPS requests behind corporate/system root CAs, use `$env:NODE_OPTIONS="--use-system-ca"` or `node --use-system-ca`.
