# Roadmap — `japan-data-mcp`

## Milestone Overview

| Milestone | Phase | Target Scope | Issues |
| :--- | :--- | :--- | :--- |
| **M0** | Phase 0 — Governance & Bootstrap | SSOT docs, public repo, labels/milestones/issues, TS/MCP scaffold | #1, #2 |
| **M1** | Phase 1 — Core MCP Server MVP | Secure Apify client & 3 MVP tools (`get_jp_company_filings`, `search_jp_local_events`, `list_jp_data_sources`) | #3, #4, #5, #6 |
| **M2** | Phase 2 — Verification & Hardening | Unit/security tests, GitHub Actions CI, live MCP client E2E verification | #7, #8 |
| **M3** | Phase 3 — OSS Release & Distribution | English `README.md`, npm `japan-data-mcp@0.1.0` publish, Smithery/Glama/MCP Registry | #9, #10, #11 |
| **M4** | Phase 4 — Post-MVP Expansion | Additional Apify Actors, Streamable HTTP remote transport (deferred post-v0.1.0) | TBD |

## Phase Definitions of Done (DoD)

### M0: Phase 0 — Governance & Bootstrap
- `AGENTS.md`, `docs/01_ARCHITECTURE.md`, `docs/02_ROADMAP.md`, `docs/STATUS.md`, `LICENSE`, `.gitignore`, `.env.example`, `README.md` exist.
- Minimal TypeScript + `@modelcontextprotocol/sdk` v1.x + `zod` scaffold builds cleanly (`npm.cmd run typecheck` and `npm.cmd run build`).
- Public GitHub repository `msahoda/japan-data-mcp` created with initial commit pushed and Labels/Milestones/Issues configured; #1 and #2 closed.

### M1: Phase 1 — Core MCP Server MVP
- `src/apify-client.ts` implements Bearer-only auth, secret masking, timeout handling, and clean error formatting.
- All 3 MVP tools are registered in `src/server.ts`, validated via `zod`, and include CiteBase / Apify Store `_meta` attribution.

### M2: Phase 2 — Verification & Hardening
- Automated `node:test` suite verifies Bearer header usage, zero token leakage, Zod validation boundaries, and MCP tool registration.
- `.github/workflows/ci.yml` runs on push/PR (note: refresh `gh` `workflow` scope before pushing workflow files).
- Live E2E test passes via MCP Inspector / Claude Desktop / Cursor / Antigravity with a real `APIFY_TOKEN`.

### M3: Phase 3 — OSS Release & Distribution
- Comprehensive English `README.md` with client configuration snippets and links to CiteBase and Apify Store.
- `japan-data-mcp@0.1.0` published on npm and verifiable via `npx -y japan-data-mcp`.
- Registered on Smithery, Glama, and the official MCP Registry.
