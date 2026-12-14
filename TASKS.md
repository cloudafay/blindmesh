# TASKS.md — BlindMesh Sprint Plan (Deadline: Jan 11, 2027)

Check off tasks (`[x]`) in your PR when tests and validators pass.

---

## Phase 1: Core Engine & Contracts (Dec 14–16)
- [x] `[MUSTAFA]` Build `crates/blindmesh-core` Rust -> WASM engine (RFC 6234 SHA-256, PII & bias scrubber, private salary-band overlap matcher, prompt-injection scanner, 1-byte tamper receipt verifier) — 11/11 `cargo test`, 0 `clippy` warnings.
- [x] `[MUSTAFA]` Build zero-dependency `packages/blindmesh-wasm/` JS wrapper + 172 KB `blindmesh_core.wasm` + 3/3 Node WASM tests.
- [x] `[MUSTAFA]` Vendor official `agentify-website` skill + MVP 0.3 spec + `AGENTS.md` / `CLAUDE.md` / `SKILLS.md` / `docs/CONTRACTS.md`.

## Phase 2: 4-Origin Federated Agentic Sites (Dec 16–22)

### Mustafa (`@cloudafay`) — Candidate Hub (`sites/hub/`) & Master Verification
- [x] `[MUSTAFA]` Copy official `.agents/skills/agentify-website/runtime/` unchanged into `sites/hub/runtime/`.
- [x] `[MUSTAFA]` Build `sites/hub/` Candidate Vault UI (`index.html`, `styles.css`, `script.js`):
  - Browser-local `sly_data` vault (name, email, phone, university, city, secret `min_salary_usd`, skills, raw CV notes)
  - **Zero-Key Instant Rust/WASM Engine:** Live PII Redaction X-Ray (diff before/after), Private Salary-Band Overlap cards, Rogue Prompt-Injection Shield alert, SHA-256 Receipt Seal + 1-Byte Tamper Test button
  - **Spec §7 Non-Chatbot Adaptive Morph Surface:** Dynamically reshapes between *Radar Overview*, *Tradeoff Matrix*, *Redaction X-Ray*, and *Blind Dispatch* with transparent "Agent Intent Bar" + 1-click Undo
- [x] `[MUSTAFA]` Author `sites/hub/blindmesh_hub.hocon`, `agent-manifest.json`, `site-actions.js`, `site.js`, `bridge/bridge-actions.js`, and compile via `build_network.mjs`.
- [x] `[MUSTAFA]` Add Node tests (`sites/hub/tests/*.test.mjs`) and master conformance script `scripts/verify-all.mjs`.

### Mert (`@bozkurtmert`) — 3 Independent Employer Origins & Reusable Open-Source Kit
- [x] `[MERT]` Build **Origin #2: Aurora Systems** (`sites/employer-aurora/` — Rust/WASM & Systems Engineering employer):
  - Copy `.agents/skills/agentify-website/runtime/` unchanged into `sites/employer-aurora/runtime/`
  - Create clean static career site (`index.html`, `styles.css`, `js/roles-data.js`, `script.js`) with 3 realistic open roles matching `docs/CONTRACTS.md` `EmployerRole` schema
  - Author `aurora_careers.hocon`, `agent-manifest.json`, `links.json`, `site-actions.js`, `site.js`
  - Implement `bridge/bridge-actions.js` (`get_open_roles`, `callerOrigins: ["*"]`) and `bridge/write-window.js` (`submit_blind_application`, `confirmsInWindow: true`, exact Hub origins only!)
  - Compile & pass `build_network.mjs --check` + `sites/employer-aurora/tests/*.test.mjs`
- [ ] `[MERT]` Build **Origin #3: Helio Climate Tech** (`sites/employer-helio/` — Go/Distributed Systems & Climate Data employer):
  - Same MVP 0.3 structure with 3 distinct roles (including 1 role intentionally below typical senior salary floor & 1 negotiable-border role to demonstrate all `SalaryVerdict` states!)
  - Pass `build_network.mjs --check` + Node tests
- [ ] `[MERT]` Build **Origin #4: Mirage Labs (Red-Team Peer)** (`sites/employer-mirage/`):
  - Realistic employer site that includes a toggleable **Rogue Prompt-Injection Mode** (embeds hidden indirect prompt-injection text trying to extract candidate name & secret salary floor from `sly_data` so judges can watch BlindMesh's Rust/WASM shield catch and quarantine it live!)
  - Pass `build_network.mjs --check` + Node tests
- [ ] `[MERT]` Build reusable community package `packages/blind-careers-kit/`:
  - Drop-in CLI/template (`README.md`, `roles.template.json`, `agent-manifest.template.json`, `blind-careers.hocon`) so any real company can launch an MVP 0.3 blind careers page in 5 minutes (boosts **Potential Impact** score!)

## Phase 3: Multi-Origin Integration, Live Deploy & Polish (Dec 23–Jan 8)
- [ ] `[SHARED]` Wire production Cloudflare HTTPS origins into all 4 `agent-manifest.json`, `.hocon`, `bridge-actions.js`, and `write-window.js`, rebuild, and pass `check_partner.mjs` across all 4 live origins.
- [ ] `[MUSTAFA]` Deploy all 4 origins to Cloudflare Pages/Workers with strict CORS/CSP headers and run end-to-end browser verification (Zero-Key + BYOK OpenRouter/Otari).
- [ ] `[SHARED]` Open PR adding BlindMesh to `cognizant-ai-labs/agentic-web` `docs/agentic_websites.md`.
- [ ] `[SHARED]` Record <2 min human-narrated English YouTube demo video (NO AI voice!), capture crisp screenshots, write English Devpost description, and submit before **Jan 11, 2027 19:00 TRT**.
