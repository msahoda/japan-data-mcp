# Architecture — `japan-data-mcp`

## 1. System Overview

`japan-data-mcp` acts as a thin, stateless MCP (`stdio`) bridge between AI agents and published Apify Actors hosting English-normalized Japanese public datasets.

```text
+-----------------------+       stdio (JSON-RPC)       +------------------------+
|  MCP Client           | <--------------------------> |  japan-data-mcp        |
|  (Claude / Cursor /   |                              |  (Node.js + TS + Zod)  |
|   Antigravity / etc.) |                              +-----------+------------+
+-----------------------+                                          |
                                      HTTPS POST + Bearer Token    |
                                      run-sync-get-dataset-items   v
                                                       +------------------------+
                                                       |  Apify REST API v2     |
                                                       |  - XfebgFutkVcubnbp2   |
                                                       |  - W2pdLebNU0u2IwJ0t   |
                                                       +------------------------+
```

## 2. MVP Tools Specification

### 2.1 `get_jp_company_filings`
- **Backing Actor**: `kur0.nek0/jp-company-filings-en` (`XfebgFutkVcubnbp2`)
- **Purpose**: Retrieve daily FSA EDINET v2 corporate filings (Annual 120, Quarterly 140, Semi-Annual 160, Extraordinary 180, Treasury Stock 220, Large Shareholding 350, etc.) enriched with METI gBizINFO corporate profiles in English JSON.
- **Zod Input Schema**:
  - `dates`: `string[]` (`YYYY-MM-DD`, max 7 items, optional)
  - `secCodes`: `string[]` (4-character TSE securities codes, optional)
  - `docTypeCodes`: `string[]` (3-digit EDINET docTypeCodes, optional)
  - `maxItems`: `integer` (1..100, default `20`)
  - `enrichWithGbizInfo`: `boolean` (default `true`)
  - `translateWithLlm`: `boolean` (default `false`)
  - `skipProcessed`: `boolean` (default `false`)
- **Env-Only Optional Overrides**: If `EDINET_API_KEY` or `GBIZINFO_API_TOKEN` are set in `process.env`, forward them as `edinetApiKey` / `gbizinfoApiToken` in the Actor run payload; never expose them in tool arguments or responses.

### 2.2 `search_jp_local_events`
- **Backing Actor**: `kur0.nek0/jp-local-events-en` (`W2pdLebNU0u2IwJ0t`)
- **Purpose**: Search CC BY 4.0 Japanese municipal open-data event catalogs (BODIK ODCS and Tokyo Open Data CKAN) normalized into English JSON.
- **Zod Input Schema**:
  - `prefectures`: `string[]` (English prefecture names, e.g., `["Tokyo", "Osaka"]`, optional)
  - `portals`: `("bodik" | "tokyo")[]` (default `["bodik", "tokyo"]`)
  - `query`: `string` (CKAN search query, default `"title:イベント"`)
  - `fromDate`: `string` (`YYYY-MM-DD`, optional)
  - `onlyUpcoming`: `boolean` (default `true`)
  - `maxDatasetsPerPortal`: `integer` (1..15, default `5`)
  - `maxItems`: `integer` (1..200, default `30`)
  - `translateWithLlm`: `boolean` (default `false`)
  - `skipProcessed`: `boolean` (default `false`)

### 2.3 `list_jp_data_sources`
- **Backing Actor**: None (local static response, zero Apify usage/cost, works even without `APIFY_TOKEN`).
- **Purpose**: Returns available data sources, EDINET `docTypeCodes` reference table, supported open-data portals, CiteBase reference URL, Apify Store URLs, and a boolean flag indicating whether `APIFY_TOKEN` is configured.

## 3. Apify REST Integration & Security Boundary

- **Endpoint**: `POST https://api.apify.com/v2/acts/{actorId}/run-sync-get-dataset-items?timeout={timeoutSecs}`
- **Headers**:
  - `Authorization: Bearer ${apifyToken}`
  - `Content-Type: application/json`
- **Timeout Guard**: Enforce both Apify's `timeout` query parameter and `AbortSignal.timeout((timeoutSecs + 5) * 1000)` on `fetch`.
- **Error Contract**:
  - Missing `APIFY_TOKEN` on paid Actor tools returns `{ isError: true, content: [...] }` with clear setup instructions (and no crashes).
  - HTTP errors, timeouts, or invalid responses return `{ isError: true, content: [...] }` with all configured secret values masked (`[REDACTED]`).

## 4. Attribution & Ecosystem Links (`_meta`)

Tool JSON payloads include a `_meta` block containing:
- `source`: Actor slug and Apify Store URL (`https://apify.com/kur0.nek0/jp-company-filings-en` or `https://apify.com/kur0.nek0/jp-local-events-en`).
- `reference`: CiteBase (`https://www.citebasedb.com/en/jp-ir`) for deeper TSE Prime shareholder return & IR knowledge base lookups.
- `license`: Data license attribution (e.g., `CC BY 4.0` for BODIK / Tokyo Open Data events).
