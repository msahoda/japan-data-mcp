# japan-data-mcp

[![npm version](https://img.shields.io/npm/v/japan-data-mcp.svg)](https://www.npmjs.com/package/japan-data-mcp)
[![CI](https://github.com/msahoda/japan-data-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/msahoda/japan-data-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org/)

A lightweight, open-source **Model Context Protocol (MCP)** server in TypeScript that lets AI agents (Claude Desktop, Cursor, Antigravity, Windsurf, etc.) query **Japanese public data APIs** in clean, normalized **English JSON**.

Powered by public [Apify](https://apify.com/) Actors using your own `APIFY_TOKEN` — zero server infrastructure or API proxy keys required.

**Directory Listings**:
- **npm**: [`japan-data-mcp`](https://www.npmjs.com/package/japan-data-mcp)
- **Official MCP Registry**: [`io.github.msahoda/japan-data-mcp`](https://registry.modelcontextprotocol.io/v0.1/servers?search=japan-data-mcp)
- **Glama**: [`msahoda/japan-data-mcp`](https://glama.ai/mcp/servers/msahoda/japan-data-mcp)

---

## Ecosystem & Backing Data Sources

| Tool | Backing Apify Actor | Official Data Sources | Pricing (Apify PPE) |
| :--- | :--- | :--- | :--- |
| `get_jp_company_filings` | [`kur0.nek0/jp-company-filings-en`](https://apify.com/kur0.nek0/jp-company-filings-en) (`XfebgFutkVcubnbp2`) | FSA **EDINET API v2** + METI **gBizINFO** | `$5.00 / 1,000 items` |
| `search_jp_local_events` | [`kur0.nek0/jp-local-events-en`](https://apify.com/kur0.nek0/jp-local-events-en) (`W2pdLebNU0u2IwJ0t`) | **BODIK ODCS** & **Tokyo Open Data CKAN** (CC BY 4.0) | `$3.00 / 1,000 items` |
| `list_jp_data_sources` | Local static catalog | Built-in reference (`docTypeCodes`, portals, status) | Free (no token required) |

> **Looking for structured TSE Prime shareholder return & IR profiles?**
> Check out [**CiteBase Japan IR**](https://www.citebasedb.com/en/jp-ir) — a structured English knowledge base covering shareholder returns, dividends, and IR profiles of **1,502 TSE Prime** listed companies.

---

## Prerequisites

- **Node.js `>=20.0.0`**
- **Apify API Token (`APIFY_TOKEN`)**: Create a free Apify account and copy your token from **Settings → API & Integrations** in the Apify Console.
  - Note: `list_jp_data_sources` works without an `APIFY_TOKEN`.

---

## Quickstart & Client Configuration

Run via `npx` over `stdio` — no global installation required.

### Claude Desktop

Add to your `claude_desktop_config.json`:
- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "japan-data": {
      "command": "npx",
      "args": ["-y", "japan-data-mcp"],
      "env": {
        "APIFY_TOKEN": "apify_api_your_token_here"
      }
    }
  }
}
```

### Cursor

Add to `.cursor/mcp.json` (project-level) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "japan-data": {
      "command": "npx",
      "args": ["-y", "japan-data-mcp"],
      "env": {
        "APIFY_TOKEN": "apify_api_your_token_here"
      }
    }
  }
}
```

### Antigravity / Windsurf / Generic `stdio` MCP Clients

```json
{
  "mcpServers": {
    "japan-data": {
      "command": "npx",
      "args": ["-y", "japan-data-mcp"],
      "env": {
        "APIFY_TOKEN": "apify_api_your_token_here"
      }
    }
  }
}
```

> **Windows corporate/custom root CA note:** If your network inspects TLS certificates, add `"NODE_OPTIONS": "--use-system-ca"` under `"env"` in your MCP client configuration.

### Running from Source (Local Development)

```bash
git clone https://github.com/msahoda/japan-data-mcp.git
cd japan-data-mcp
npm install
npm run build
```

Then point your MCP client to `node` with `["/absolute/path/to/japan-data-mcp/dist/index.js"]`.

---

## Available Tools

### 1. `get_jp_company_filings`

Fetches daily **FSA EDINET API v2** corporate filings enriched with **METI gBizINFO** corporate profiles in normalized English JSON.

**Parameters**

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `dates` | `string[]` | Today (JST) | Filing dates in `YYYY-MM-DD` (JST), 1–7 dates per call. |
| `secCodes` | `string[]` | — | Optional 4–5 character TSE securities codes (e.g., `["7203", "6758"]`). |
| `docTypeCodes` | `string[]` | Actor defaults | Optional 3-digit EDINET document type codes (see table below). |
| `maxItems` | `integer` | `20` | Maximum filings to return (`1`–`100`). |
| `enrichWithGbizInfo` | `boolean` | `true` | Enrich filings with METI gBizINFO corporate profiles when available. |
| `translateWithLlm` | `boolean` | `false` | Enable Actor LLM English summary translation when configured on Apify. |
| `skipProcessed` | `boolean` | `false` | Skip filings already seen by the Actor's nightly hash store (`false` by default for repeat on-demand queries). |

**Common EDINET `docTypeCodes`**

| Code | Document Type |
| :--- | :--- |
| `120` | Annual Securities Report (Yuho / 有価証券報告書) |
| `130` | Amended Annual Securities Report |
| `140` | Quarterly Securities Report |
| `160` | Semi-Annual Securities Report |
| `180` | Extraordinary Report (臨時報告書) |
| `220` | Treasury Stock Purchase Report (自己株券買付状況報告書) |
| `350` | Large Shareholding Report (大量保有報告書) |
| `360` | Amended Large Shareholding Report |

**Example Prompt**

> *"Check today's EDINET annual or extraordinary filings for Toyota (`7203`) and Sony (`6758`), and summarize any shareholder-return updates."*

**Response Envelope**

```json
{
  "count": 1,
  "items": [
    { "...": "normalized EDINET + gBizINFO JSON record" }
  ],
  "_meta": {
    "tool": "get_jp_company_filings",
    "actor": "kur0.nek0/jp-company-filings-en",
    "actorUrl": "https://apify.com/kur0.nek0/jp-company-filings-en",
    "dataSources": ["FSA EDINET API v2", "METI gBizINFO"],
    "reference": {
      "name": "CiteBase Japan IR",
      "description": "Structured shareholder return, dividend, and IR knowledge base for 1,502 TSE Prime companies.",
      "url": "https://www.citebasedb.com/en/jp-ir"
    }
  }
}
```

---

### 2. `search_jp_local_events`

Searches **CC BY 4.0** Japanese municipal open-data event catalogs (**BODIK ODCS** and **Tokyo Open Data CKAN**) normalized into English JSON with dates, fees, and locations.

**Parameters**

| Name | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `prefectures` | `string[]` | — | Optional English prefecture filter (e.g., `["Tokyo", "Osaka", "Fukuoka"]`). |
| `portals` | `("bodik" \| "tokyo")[]` | `["bodik", "tokyo"]` | Open-data portals to query. |
| `query` | `string` | `"title:イベント"` | CKAN `package_search` query string. |
| `fromDate` | `string` | Today (JST) | Lower-bound date (`YYYY-MM-DD`, JST) when `onlyUpcoming` is `true`. |
| `onlyUpcoming` | `boolean` | `true` | Return only upcoming or ongoing events. |
| `maxDatasetsPerPortal` | `integer` | `5` | Maximum recently updated CC BY CSV datasets to fetch per portal (`1`–`15`). |
| `maxItems` | `integer` | `30` | Maximum event records to return (`1`–`200`). |
| `translateWithLlm` | `boolean` | `false` | Enable Actor LLM English translation when configured on Apify. |
| `skipProcessed` | `boolean` | `false` | Skip events already seen by the Actor's nightly hash store (`false` by default for repeat on-demand queries). |

**Example Prompt**

> *"Find upcoming municipal festivals or public events in Tokyo and Fukuoka."*

---

### 3. `list_jp_data_sources`

Takes no arguments and requires no `APIFY_TOKEN`. Returns:
- Available tools, backing Apify Actor IDs/URLs, and default MCP settings
- EDINET `docTypeCodes` quick-reference table
- Supported open-data portals and example prefecture names
- CiteBase Japan IR reference link
- Boolean status flags (`apifyTokenConfigured`, `edinetApiKeyOverrideConfigured`, `gbizinfoApiTokenOverrideConfigured`, `timeoutSecs`)

---

## Environment Variables

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `APIFY_TOKEN` | Yes (for Actor tools) | — | Your Apify API token. Sent exclusively in the `Authorization: Bearer` header. |
| `EDINET_API_KEY` | No | — | Optional environment-only override forwarded to `kur0.nek0/jp-company-filings-en`. |
| `GBIZINFO_API_TOKEN` | No | — | Optional environment-only override forwarded to `kur0.nek0/jp-company-filings-en`. |
| `APIFY_TIMEOUT_SECS` | No | `120` | Synchronous Actor run timeout in seconds (clamped to `1`–`300`). |

---

## Security Design

- **Bearer Header Only**: `APIFY_TOKEN` is transmitted exclusively via `Authorization: Bearer <token>` and is never appended to URL query strings.
- **No Secrets in Tool Schemas**: LLM-facing `zod` input schemas use `.strict()` and never accept API keys or tokens as tool arguments.
- **Automatic Secret Masking**: Configured secrets (raw and URL-encoded), `Bearer` tokens, `token=` query params, and `apify_api_*` patterns are redacted (`[REDACTED]`) from all tool error responses and `stderr` diagnostics.
- **`stdio` Protocol Hygiene**: `stdout` is strictly reserved for MCP JSON-RPC frames; no `console.log` calls are permitted.

---

## Development & Testing

```bash
# Typecheck, build, and run unit + security + stdio integration tests
npm run typecheck
npm run build
npm test
```

**Opt-in Live E2E Smoke Test** (runs `maxItems: 1` against the live Apify Actors):

```powershell
# Windows PowerShell
$env:APIFY_TOKEN="apify_api_..."
$env:NODE_OPTIONS="--use-system-ca"
npm.cmd run build
npm.cmd run test:live
```

```bash
# macOS / Linux
APIFY_TOKEN="apify_api_..." npm run build && npm run test:live
```

Project governance & architecture documents:
- [AGENTS.md](./AGENTS.md)
- [docs/01_ARCHITECTURE.md](./docs/01_ARCHITECTURE.md)
- [docs/02_ROADMAP.md](./docs/02_ROADMAP.md)
- [docs/STATUS.md](./docs/STATUS.md)

---

## Community & Data Source Requests

- **Request a Japanese Data Source or MCP Tool**: [Open a Data Source Request](https://github.com/msahoda/japan-data-mcp/issues/new?template=data-source-request.yml)
- **Questions & Integration Examples**: [GitHub Discussions](https://github.com/msahoda/japan-data-mcp/discussions)
- **Bug Reports & Enhancements**: [GitHub Issues](https://github.com/msahoda/japan-data-mcp/issues)

---

## Data Attribution & License

- **Corporate Filings & Profiles**: Sourced from Japan's Financial Services Agency ([EDINET API v2](https://disclosure2.edinet-info.go.jp/)) and Ministry of Economy, Trade and Industry ([gBizINFO](https://info.gbiz.go.jp/)) via [`kur0.nek0/jp-company-filings-en`](https://apify.com/kur0.nek0/jp-company-filings-en).
- **Municipal Local Events**: Sourced from [BODIK ODCS](https://www.bodik.jp/) and [Tokyo Open Data Catalog](https://portal.data.metro.tokyo.lg.jp/) under **CC BY 4.0** via [`kur0.nek0/jp-local-events-en`](https://apify.com/kur0.nek0/jp-local-events-en). Please preserve dataset attribution when redistributing event records.
- **TSE Prime IR Reference**: [CiteBase Japan IR](https://www.citebasedb.com/en/jp-ir).
- **Server Code**: Licensed under the [MIT License](./LICENSE).
