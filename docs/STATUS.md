# Project Status — `japan-data-mcp`

- **Repository**: `https://github.com/msahoda/japan-data-mcp`
- **npm Package**: `japan-data-mcp` (planned `v0.1.0`)
- **Current Phase**: **Phase 1 (M1: Core MCP Server MVP)** — Complete; ready to begin **Phase 2 (M2: Verification & Hardening)**

## Milestone Checklist

- [x] **M0: Phase 0 — Governance & Bootstrap** (#1, #2)
  - [x] #1 Governance docs (`AGENTS.md`, `docs/01_ARCHITECTURE.md`, `docs/02_ROADMAP.md`, `docs/STATUS.md`, `LICENSE`, `.env.example`)
  - [x] #2 Public repo `msahoda/japan-data-mcp`, Labels/Milestones/Issues, TypeScript + MCP SDK scaffold
- [x] **M1: Phase 1 — Core MCP Server MVP** (#3, #4, #5, #6)
  - [x] #3 Secure Apify REST client (`Authorization: Bearer`, secret masking, timeout guard)
  - [x] #4 `get_jp_company_filings` tool (Actor #1 `XfebgFutkVcubnbp2`)
  - [x] #5 `search_jp_local_events` tool (Actor #4 `W2pdLebNU0u2IwJ0t`)
  - [x] #6 `list_jp_data_sources` static discovery tool
- [ ] **M2: Phase 2 — Verification & Hardening** (#7, #8)
  - [ ] #7 Unit/security tests (`node:test`) & GitHub Actions CI
  - [ ] #8 Live MCP client E2E verification (MCP Inspector / Claude Desktop / Cursor / Antigravity)
- [ ] **M3: Phase 3 — OSS Release & Distribution** (#9, #10, #11)
  - [ ] #9 Complete English `README.md` with client config & CiteBase/Apify links
  - [ ] #10 Publish `japan-data-mcp@0.1.0` to npm + GitHub Release
  - [ ] #11 Register on Smithery / Glama / official MCP Registry

## Operational Notes

- Before pushing `.github/workflows/ci.yml` in Phase 2 (#7), run `gh auth refresh -s workflow` so the GitHub CLI token has `workflow` scope.
