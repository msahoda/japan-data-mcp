# japan-data-mcp

> **Status:** Phase 0 bootstrap complete — MVP tool implementation in active development (see [docs/02_ROADMAP.md](./docs/02_ROADMAP.md) and [docs/STATUS.md](./docs/STATUS.md)).

An open-source TypeScript **Model Context Protocol (MCP)** server enabling AI agents (Claude Desktop, Cursor, Antigravity, etc.) to query Japanese public data in normalized English JSON.

## Planned MVP Tools

- **`get_jp_company_filings`**: Query daily FSA **EDINET v2** corporate filings (Annual, Quarterly, Semi-Annual, Extraordinary, Treasury Stock, Large Shareholding) enriched with METI **gBizINFO** corporate profiles via Apify Actor [`kur0.nek0/jp-company-filings-en`](https://apify.com/kur0.nek0/jp-company-filings-en).
- **`search_jp_local_events`**: Search CC BY 4.0 Japanese municipal open-data event catalogs (**BODIK ODCS** & **Tokyo Open Data CKAN**) via Apify Actor [`kur0.nek0/jp-local-events-en`](https://apify.com/kur0.nek0/jp-local-events-en).
- **`list_jp_data_sources`**: Local discovery tool (no token or Apify credit required) listing available datasets, EDINET `docTypeCodes`, and configuration status.

## Architecture & Ecosystem

`japan-data-mcp` runs locally over `stdio` and acts as a lightweight wrapper around published Apify Actors using your own `APIFY_TOKEN` (sent strictly via `Authorization: Bearer`).

- **Apify Store — Corporate Filings**: https://apify.com/kur0.nek0/jp-company-filings-en
- **Apify Store — Local Events**: https://apify.com/kur0.nek0/jp-local-events-en
- **CiteBase (TSE Prime Shareholder Returns & IR Knowledge Base)**: https://www.citebasedb.com/en/jp-ir

## License

[MIT](./LICENSE)
