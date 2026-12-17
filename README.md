# BlindMesh — Privacy-Preserving Federated Blind Hiring on the Open Agentic Web

> **Hackathon #1:** [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant AI Lab, MIT Media Lab NANDA, Mozilla Otari, AWS)  
> **Deadline:** January 11, 2027 · 16:00 UTC (19:00 TRT)  
> **Team:** Mustafa Yardim (`@cloudafay`) & Mert Bozkurt (`@bozkurtmert`)  
> **Status:** All 4 origins live on HTTPS · 84/84 automated checks passing · `check_partner.mjs` verified across all 4 origins

![BlindMesh Candidate Vault Hub live on HTTPS with 3/3 cross-origin CORS sync and Rust/WASM Mirage Labs prompt-injection quarantine](docs/screenshots/blindmesh-hub-live.png)

## Live Production Origins (Independent HTTPS Origins)

Every BlindMesh site runs on its own isolated Cloudflare Worker origin with strict **Worldwide Agentic Web MVP Profile 0.3** CORS, `application/wasm` MIME, sandbox CSP, and action-bridge headers:

| Origin | Role | Live Web App | Open Agentic Web Network URL |
| :--- | :--- | :--- | :--- |
| **Origin #1** | **Candidate Vault Hub** (`sites/hub`) | https://blindmesh-hub.kaosbey21.workers.dev/ | `https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub` |
| **Origin #2** | **Aurora Systems Careers** (`sites/employer-aurora`) | https://blindmesh-aurora.kaosbey21.workers.dev/ | `https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers` |
| **Origin #3** | **Helio Climate Tech Careers** (`sites/employer-helio`) | https://blindmesh-helio.kaosbey21.workers.dev/ | `https://blindmesh-helio.kaosbey21.workers.dev/helio_careers` |
| **Origin #4** | **Mirage Labs (Red-Team Peer)** (`sites/employer-mirage`) | https://blindmesh-mirage.kaosbey21.workers.dev/ | `https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers` |

## Architecture & Highlights

- **Pure-Rust → WebAssembly Privacy Core (`crates/blindmesh-core` → `blindmesh_core.wasm`, 172 KB):**
  - Runs 100% locally inside the visitor's browser in ~0.6–3 ms with zero external runtime crypto dependencies.
  - Deterministic PII & demographic bias redaction (name, email, phone, university, city, social URLs, demographic lines).
  - Zero-leak private salary-band intersection (`STRONG_OVERLAP`, `NEGOTIABLE_BORDER`, `BELOW_CANDIDATE_FLOOR`, `UNPUBLISHED_BAND`) keeping `min_salary_usd` strictly inside browser-local `sly_data`.
  - Fail-closed indirect prompt-injection & BiDi Trojan scanner that automatically quarantines rogue peer job posts (live demo on Mirage Labs).
  - Pure-Rust RFC 6234 SHA-256 Blind Merit Dossier sealing and live 1-byte tamper verification.
- **4-Origin Federated MVP Profile 0.3 Composition:**
  - Unchanged official Neuro SAN browser runtime (`runtime/`) across all 4 origins.
  - Closed peer policy (`peer_policy.mode: "closed"`) on the Hub with explicit visitor Consent Cards before calling any partner origin.
  - Cross-origin read bridges (`get_open_roles`, `callerOrigins: ["*"]`) and Hub-restricted confirmation write windows (`submit_blind_application`, `confirmsInWindow: true`, zero PII accepted).
- **Non-Chatbot Adaptive Morph Surface (Spec §7):**
  - Workspace dynamically morphs across **Merit Radar**, **Tradeoff Matrix**, **Redaction X-Ray**, and **Blind Dispatch** with a transparent **Agent Intent Bar** and **1-click Undo**.
  - Works immediately in **Zero-Key Instant Rust/WASM Mode** AND supports **BYOK OpenRouter / Mozilla Otari / OpenAI-compatible** keys in the mounted `#agent-app` Neuro SAN desk.
- **Reusable Open-Source Community Kit (`packages/blind-careers-kit`):**
  - Zero-dependency CLI (`node packages/blind-careers-kit/bin/create-blind-careers.mjs`) enabling any employer to scaffold a conforming zero-PII MVP Profile 0.3 careers page in 5 minutes.

## Local Development & Verification

```bash
# Run the full 84-test conformance suite (Rust tests + Clippy + WASM + Kit E2E + 4x build_network --check + 4x Neuro SAN ScriptedModel tests)
node scripts/verify-all.mjs

# Serve all 4 independent origins locally with full CORS & WASM headers
node scripts/serve-all.mjs

# Verify live production HTTPS cross-origin discoverability & bridge headers
node .agents/skills/agentify-website/scripts/check_partner.mjs https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers --origin https://blindmesh-hub.kaosbey21.workers.dev
node .agents/skills/agentify-website/scripts/check_partner.mjs https://blindmesh-helio.kaosbey21.workers.dev/helio_careers --origin https://blindmesh-hub.kaosbey21.workers.dev
node .agents/skills/agentify-website/scripts/check_partner.mjs https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers --origin https://blindmesh-hub.kaosbey21.workers.dev
node .agents/skills/agentify-website/scripts/check_partner.mjs https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub
```

## Documentation
- [docs/DEVPOST_SUBMISSION.md](docs/DEVPOST_SUBMISSION.md) — Devpost story, 60-second judge testing guide, <2 min human-narrated YouTube demo script, and `agentic_websites.md` directory PR rows.
- [docs/CONTRACTS.md](docs/CONTRACTS.md) — Shared `EmployerRole` schema, action bridge contracts, and security invariants.
- [deploy/cloudflare/README.md](deploy/cloudflare/README.md) — Multi-origin Cloudflare Worker edge deployment config.
- [packages/blind-careers-kit/README.md](packages/blind-careers-kit/README.md) — 5-minute open-source blind careers page generator.

## Status
- [x] Repository initialized & MIT licensed
- [x] `crates/blindmesh-core` Rust → WASM engine + 11 unit tests + 0 Clippy warnings + 3 Node WASM tests
- [x] Candidate Hub + 3 independent Employer Agentic Sites (MVP Profile 0.3) + `@blindmesh/blind-careers-kit`
- [x] 84/84 CI checks passing + live `check_partner.mjs` verified across all 4 HTTPS origins
- [x] Multi-origin Cloudflare Workers HTTPS deployment (`*.kaosbey21.workers.dev`) + live browser QA verified
- [x] Devpost submission kit & <2 min YouTube demo script (`docs/DEVPOST_SUBMISSION.md`)
- [x] PR opened to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md` ([cognizant-ai-labs/agentic-web#263](https://github.com/cognizant-ai-labs/agentic-web/pull/263))
- [ ] Record <2 min human-narrated English YouTube demo video & submit on Devpost before Jan 11, 2027 19:00 TRT
