# Project Status — `japan-data-mcp`

- **Repository**: `https://github.com/msahoda/japan-data-mcp`
- **npm Package**: `japan-data-mcp` (`v0.1.0` published on [npm](https://www.npmjs.com/package/japan-data-mcp))
- **GitHub Release**: [`v0.1.0`](https://github.com/msahoda/japan-data-mcp/releases/tag/v0.1.0)
- **Official MCP Registry**: [`io.github.msahoda/japan-data-mcp`](https://registry.modelcontextprotocol.io/v0.1/servers?search=japan-data-mcp)
- **Glama**: [`msahoda/japan-data-mcp`](https://glama.ai/mcp/servers/msahoda/japan-data-mcp)
- **Current Phase**: **Phase 3 (M3: OSS Release & Distribution) — Complete** (M0–M3 all issues closed; `v0.1.0` live on npm, GitHub Releases, Official MCP Registry, and Glama)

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
- [x] **M3: Phase 3 — OSS Release & Distribution** (#9, #10, #11)
  - [x] #9 Complete English `README.md` with client config & CiteBase/Apify links
  - [x] #10 Publish `japan-data-mcp@0.1.0` to npm + GitHub Release (published `0.1.0`, `npx -y japan-data-mcp` verified, `v0.1.0` GitHub Release created)
  - [x] #11 Register on MCP directories (Official MCP Registry `io.github.msahoda/japan-data-mcp` live via GitHub Actions OIDC; Glama verified at `https://glama.ai/mcp/servers/msahoda/japan-data-mcp` with `glama.json`; `smithery.yaml` & `Dockerfile` ready, Smithery deferred due to upstream `account.arcade.dev` Cloudflare/Ory CSRF 403)
- [ ] **M4: Phase 4 — Post-MVP Expansion** (#12+)
  - [x] #12 Enable GitHub Discussions, add `.github/ISSUE_TEMPLATE/data-source-request.yml`, and link from `README.md`
  - [x] #13 Add explicit least-privilege `permissions: { contents: read }` to `.github/workflows/ci.yml`

## Operational Notes

- GitHub Actions CI runs on Node 20 and 22 via `.github/workflows/ci.yml`.
- Official MCP Registry publishing runs via `.github/workflows/publish-mcp-registry.yml` (`workflow_dispatch`, GitHub OIDC).
- Live E2E check (`#8`) requires an active `APIFY_TOKEN` (`$env:APIFY_TOKEN="..."; $env:NODE_OPTIONS="--use-system-ca"; npm.cmd run test:live`).
