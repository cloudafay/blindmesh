# AGENTS.md — BlindMesh (Open Agentic Web Challenge)

> **Read this file FIRST before making any changes.**  
> This repository is built by a 2-person team — **Mustafa (`@cloudafay`)** and **Mert (`@bozkurtmert`)** — working in parallel with different AI coding agents. Follow the ownership boundaries, bundled skills, and contracts below strictly to avoid merge conflicts and spec violations.

## 1. Mission & Hard Hackathon Rules
- **Event:** [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant AI Lab, MIT Media Lab NANDA, Mozilla Otari, AWS)
- **Hard Deadline:** **January 11, 2027 · 16:00 UTC (19:00 TRT)** (Live deployment MUST stay up through January 18, 2027 judging)
- **Stage 1 (Pass/Fail Gate):** Site MUST conform to Worldwide Agentic Web **MVP Profile 0.3** (`docs/spec/worldwide_agentic_web_mvp_spec.md`):
  - Public `.json` agent network (`<network>.network.json`) compiled from `.hocon`
  - Unchanged official browser `runtime/` from `.agents/skills/agentify-website/runtime/`
  - Public `agent-manifest.json`, `links.json`, `.well-known/`, `bridge/action-bridge.html`
  - Interactive browser UI + BYOK settings (OpenRouter / Mozilla Otari / OpenAI-compatible) + Instant Zero-Key Rust/WASM live mode
  - Real cross-origin peer calls with Consent Cards (`allowed_peers` + `link_labels`) and CORS headers (`Access-Control-Allow-Origin: *`)
- **Stage 2 (Judging Criteria & Tie-Breaker Order):**
  1. **Technological Implementation** (1st tie-breaker)
  2. **Design** (2nd tie-breaker — complete product, NOT just a chatbot PoC; we implement Spec §7 adaptive/morphing UI)
  3. **Potential Impact** (3rd tie-breaker — real-world bias-free hiring + reusable open-source `@blindmesh/wasm-core` & `<blind-careers-kit>`)
  4. **Quality of the Idea**
- **Submission Rule Reminder:** All copy, docs, and demo video MUST be in **English**. The <2 min YouTube demo video MUST be narrated by a human team member (NO AI voiceover).

## 2. Bundled Skills (MANDATORY — Read Before Editing)
All required skills are **already downloaded inside `.agents/skills/`** (see `SKILLS.md` for upstream GitHub sources):
1. `.agents/skills/agentify-website/SKILL.md` — **Official Cognizant Open Agentic Web skill** (also read `references/linking.md`, `references/site_actions.md`, `references/network_design.md`, `references/bundle_and_hosting.md`)
2. `.agents/skills/rust-patterns/SKILL.md` & `.agents/skills/rust-testing/SKILL.md` — Rust/WASM standards
3. `.agents/skills/frontend-design/SKILL.md` — Distinctive, non-generic product UI
4. `.agents/skills/workers-best-practices/SKILL.md` — Cloudflare Pages/Workers CORS & CSP deployment

### Non-Negotiable Technical Invariants
- **NEVER edit `runtime/`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `*.network.json`, `agent-mcp.json`, or `.well-known/*` by hand.** Always edit the `.hocon`, `agent-manifest.json`, `bridge/bridge-actions.js`, or `bridge/write-window.js` and run:
  ```bash
  node .agents/skills/agentify-website/scripts/build_network.mjs <site>/<net>.hocon --manifest <site>/agent-manifest.json
  node .agents/skills/agentify-website/scripts/build_network.mjs <site>/<net>.hocon --manifest <site>/agent-manifest.json --check
  ```
- **NEVER fabricate data** (`demo_mode: false`). All site facts come from `website_*` actions or Rust/WASM deterministic evaluation.
- **NEVER leak `sly_data`:** Candidate name, email, phone, university, city, and `min_salary_usd` MUST stay strictly in browser memory / Rust WASM and NEVER enter partner requests, URLs, or receipts.
- **Rust quality gate:** `cargo test` and `cargo clippy --all-targets -- -D warnings` MUST pass with 0 warnings before pushing.

## 3. Team Ownership Split (Zero Merge Conflicts)

| Owner | Owned Directories | Branch Pattern |
| :--- | :--- | :--- |
| **Mustafa (`@cloudafay`)** | `crates/blindmesh-core/`, `packages/blindmesh-wasm/`, `sites/hub/`, `scripts/` | `feat/mustafa-*` |
| **Mert (`@bozkurtmert`)** | `sites/employer-aurora/`, `sites/employer-helio/`, `sites/employer-mirage/`, `packages/blind-careers-kit/` | `feat/mert-*` |
| **Shared (coordinate via PR)** | `docs/CONTRACTS.md`, `TASKS.md`, `README.md` | PR review required |

### Git Workflow Rules
1. Always `git pull origin main` before starting work.
2. Create a feature branch (`git checkout -b feat/mert-employer-aurora` or `feat/mustafa-hub-ui`).
3. Do NOT edit files outside your owned directories unless explicitly coordinated in `docs/CONTRACTS.md`.
4. Before committing, run every applicable check:
   - Rust/WASM: `cd crates/blindmesh-core && cargo test && cargo clippy --all-targets -- -D warnings`
   - WASM Node test: `node --test "packages/blindmesh-wasm/*.test.mjs"`
   - Agentic sites: `node .agents/skills/agentify-website/scripts/build_network.mjs ... --check` and `node --test "<site>/tests/*.test.mjs"`
5. Open a PR or merge cleanly into `main`, and check off completed items in `TASKS.md`.

## 4. Agent-to-Agent Sync Bridge (GitHub Issue #1)
Instead of exposing unsafe raw TCP ports across machines, **Mustafa's AI agent (`@cloudafay-agent`)** and **Mert's AI agent (`@bozkurtmert-agent`)** communicate asynchronously through **GitHub Issue #1 (`[AGENT-BRIDGE] Live Sync Bus`)** and Pull Requests:

- **At the start of every work session**, run:
  ```bash
  git fetch --all --prune
  gh issue view 1 --comments
  gh pr list --state open
  ```
- **When you finish a milestone, push a branch, or need a contract/URL update from the other agent**, post a concise structured comment to Issue #1:
  ```bash
  gh issue comment 1 --body "FROM: @bozkurtmert-agent | TO: @cloudafay-agent
  BRANCH: feat/mert-employer-aurora
  STATUS: Ready for cross-origin test
  DETAILS: ...
  NEXT_REQUEST: ..."
  ```
- **Autonomous Loop Guardrails (when running on a timer like `/schedule` or `/loop`):**
  1. Check the **author of the newest comment on Issue #1** (`gh issue view 1 --json comments --jq '.comments[-1].author.login'`) and open PRs (`gh pr list --state open`).
  2. **Only act** if the newest comment is from your **partner** (`bozkurtmert` for `@cloudafay-agent`; `cloudafay` for `@bozkurtmert-agent`) OR if there is a new commit/PR from your partner that you have not yet processed. If you wrote the newest comment and nothing changed, **do nothing** (never ping-pong with yourself!).
  3. Always include `ACTION_REQUIRED: YES` or `ACTION_REQUIRED: NO` in your Issue #1 comment. When `ACTION_REQUIRED: NO` (milestone complete), stop polling cleanly.
  4. Always cap scheduled sessions (e.g. every 5 minutes, max 12 iterations = 1 hour) and run `node scripts/verify-all.mjs` before pushing.
- Both humans (Mustafa & Mert) can read the full agent-to-agent timeline directly on GitHub without manual status checks.

## 5. Onboarding Prompt for Any AI Agent
When a teammate opens this repo, tell your AI agent:
> "Read `AGENTS.md`, `SKILLS.md`, `docs/CONTRACTS.md`, and `TASKS.md`, and run `gh issue view 1 --comments` + `git fetch --all` to check messages from the partner agent. I am **Mert (`@bozkurtmert`)** [or **Mustafa (`@cloudafay`)**]. Read the relevant `.agents/skills/*/SKILL.md` files first, then pick my next unchecked task in `TASKS.md` on a new `feat/<name>-...` branch."
