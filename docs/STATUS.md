# Project Status — `japan-data-mcp`

- **Repository**: `https://github.com/msahoda/japan-data-mcp`
- **npm Package**: `japan-data-mcp` (`v0.1.0` published on [npm](https://www.npmjs.com/package/japan-data-mcp))
- **Current Phase**: **Phase 3 (M3: OSS Release & Distribution)** — `v0.1.0` published to npm & GitHub Release (`#10` complete); ready for directory registration (`#11`)

## Milestone Checklist

- [x] **M0: Phase 0 — Governance & Bootstrap** (#1, #2)
  - [x] #1 Governance docs (`AGENTS.md`, `docs/01_ARCHITECTURE.md`, `docs/02_ROADMAP.md`, `docs/STATUS.md`, `LICENSE`, `.env.example`)
  - [x] #2 Public repo `msahoda/japan-data-mcp`, Labels/Milestones/Issues, TypeScript + MCP SDK scaffold
- [x] **M1: Phase 1 — Core MCP Server MVP** (#3, #4, #5, #6)
  - [x] #3 Secure Apify REST client (`Authorization: Bearer`, secret masking, timeout guard)
  - [x] #4 `get_jp_company_filings` tool (Actor #1 `XfebgFutkVcubnbp2`)
  - [x] #5 `search_jp_local_events` tool (Actor #4 `W2pdLebNU0u2IwJ0t`)
  - [x] #6 `list_jp_data_sources` static discovery tool
- [x] **M2: Phase 2 — Verification & Hardening** (#7, #8)
  - [x] #7 Unit/security tests (`node:test`, 21/21 passing) & GitHub Actions CI (Node 20 & 22)
  - [x] #8 Live MCP client E2E verification (verified `LIVE_E2E_PASSED`: `filingsCount=1`, `eventsCount=1` via stdio MCP)
- [ ] **M3: Phase 3 — OSS Release & Distribution** (#9, #10, #11)
  - [x] #9 Complete English `README.md` with client config & CiteBase/Apify links
  - [x] #10 Publish `japan-data-mcp@0.1.0` to npm + GitHub Release (published `0.1.0`, `npx -y japan-data-mcp` verified, `v0.1.0` GitHub Release created)
  - [ ] #11 Register on Smithery / Glama / official MCP Registry (`server.json`, `smithery.yaml`, `Dockerfile` ready; ready for submission now that `#10` is live)

## Operational Notes

- GitHub Actions CI runs on Node 20 and 22 via `.github/workflows/ci.yml`.
- Live E2E check (`#8`) requires an active `APIFY_TOKEN` (`$env:APIFY_TOKEN="..."; $env:NODE_OPTIONS="--use-system-ca"; npm.cmd run test:live`).
