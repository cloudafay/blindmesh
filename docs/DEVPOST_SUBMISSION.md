# BlindMesh — Devpost Submission Kit (Open Agentic Web Challenge)

> **Event:** Open Agentic Web Challenge (`https://cognizant-agenticweb.devpost.com/`)  
> **Deadline:** January 11, 2027 · 16:00 UTC (19:00 TRT)  
> **Team:** Mustafa Yardim (`@cloudafay`) & Mert Bozkurt (`@bozkurtmert`)  
> **License:** MIT (`https://github.com/cloudafay/blindmesh`)

---

## 1. Quick-Paste Devpost Form Fields

- **Project Name:** `BlindMesh`
- **Tagline (≤120 chars):** `Merit-first blind hiring across 4 Open Agentic Web origins—powered by browser-local Rust/WASM & SHA-256 receipts.`
- **Primary Live URL (Candidate Vault Hub):** `https://blindmesh-hub.kaosbey21.workers.dev/`
- **Primary Network URL:** `https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub`
- **GitHub Repository:** `https://github.com/cloudafay/blindmesh`
- **Built With:** `rust`, `webassembly`, `javascript`, `cloudflare-workers`, `open-agentic-web`, `neuro-san`, `github-actions`, `html5`, `css3`

### All 4 Live Independent HTTPS Origins (Verified via `check_partner.mjs`)
| Origin Role | Live Site URL | Open Agentic Web Network URL |
| :--- | :--- | :--- |
| **Origin #1 — Candidate Vault Hub** | `https://blindmesh-hub.kaosbey21.workers.dev/` | `https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub` |
| **Origin #2 — Aurora Systems Careers** | `https://blindmesh-aurora.kaosbey21.workers.dev/` | `https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers` |
| **Origin #3 — Helio Climate Tech Careers** | `https://blindmesh-helio.kaosbey21.workers.dev/` | `https://blindmesh-helio.kaosbey21.workers.dev/helio_careers` |
| **Origin #4 — Mirage Labs (Red-Team Peer)** | `https://blindmesh-mirage.kaosbey21.workers.dev/` | `https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers` |

---

## 2. Full Devpost Project Story (Copy-Paste Ready)

### Inspiration
Centralized job boards force engineers into an asymmetric bargain: upload your full personal identity (name, university prestige, city, contact details, demographic cues) and disclose your lowest acceptable salary to a central database before you even know whether an employer's actual compensation band overlaps yours. Meanwhile, as AI agents begin browsing career pages on behalf of candidates, any untrusted job description can embed hidden indirect prompt-injection text attempting to exfiltrate private user context.

**BlindMesh** replaces centralized resume hoarding with an **open, federated, zero-PII hiring mesh** built directly on **Worldwide Agentic Web MVP Profile 0.3**—where deterministic **Rust compiled to WebAssembly (`wasm32-unknown-unknown`)** enforces privacy and security in the visitor's own browser, while independent employer sites publish their own agentic career pages on separate HTTPS origins.

### What it does
1. **Browser-Local Rust/WASM Privacy & Verification Core (`blindmesh_core.wasm`, 172 KB):**
   - **Deterministic PII & Demographic Bias Scrubber:** Strips candidate name, email, phone, university, city, social URLs, and demographic markers inside WASM linear memory—never relying on an LLM to "remember" to redact.
   - **Zero-Leak Salary-Band Intersection:** Compares the candidate's private `min_salary_usd` (locked in browser-local `sly_data`) against each employer's published USD salary band and outputs only an enum verdict (`STRONG_OVERLAP`, `NEGOTIABLE_BORDER`, `BELOW_CANDIDATE_FLOOR`, or `UNPUBLISHED_BAND`). Your private salary floor never leaves the tab.
   - **Indirect Prompt-Injection & BiDi Trojan Quarantine:** Scans untrusted peer job descriptions for instruction-override attempts, `sly_data` exfiltration strings, and invisible Unicode BiDi overrides (`U+202E`, etc.). Any flagged peer role is quarantined automatically, disabling blind dossier dispatch before an LLM or user can be tricked.
   - **RFC 6234 SHA-256 Blind Merit Seals + 1-Byte Tamper Lab:** Generates canonical PII-free dossiers sealed with pure-Rust SHA-256 and lets any judge verify the intact digest or simulate a 1-byte score mutation to watch verification fail immediately.
2. **4 Independent Federated HTTPS Origins (True Cross-Origin Composition):**
   - **Candidate Vault Hub (`blindmesh_hub`):** 2-agent Neuro SAN network (`blindmesh_concierge` + `merit_privacy_auditor`) with `"peer_policy": { "mode": "closed" }` and explicit visitor Consent Cards before contacting any peer origin.
   - **Aurora Systems (`aurora_careers`):** Rust/WASM systems employer with 3 open roles, public `get_open_roles` read bridge (`callerOrigins: ["*"]`), and Hub-restricted `submit_blind_application` write window (`confirmsInWindow: true`, strictly rejecting PII fields).
   - **Helio Climate Tech (`helio_careers`):** Go & climate telemetry employer whose 3 roles span all salary-verdict bands (`STRONG_OVERLAP`, `NEGOTIABLE_BORDER`, `BELOW_CANDIDATE_FLOOR`).
   - **Mirage Labs (`mirage_careers` — Live Red-Team Peer):** Interactive adversarial employer with a toggleable **Rogue Prompt-Injection Mode** (default ON) so judges can inspect a live cross-origin prompt-injection payload on Mirage's own origin and watch BlindMesh's Rust/WASM shield quarantine it on the Hub.
3. **Non-Chatbot Adaptive Morph Surface (Spec §7):**
   - Instead of trapping users in a linear chat box, the Hub dynamically reshapes its workspace across **Merit Radar**, **Tradeoff Matrix**, **Redaction X-Ray**, and **Blind Dispatch** (via user focus, direct tabs, or the `website_switch_morph_view` agent action) with a transparent **Agent Intent Bar** and **1-click Undo**.
4. **Zero-Key Instant Mode + BYOK OpenRouter / Mozilla Otari:**
   - Judges can test the entire Rust/WASM engine, live 3/3 cross-origin CORS sync, Redaction X-Ray, Mirage quarantine, and SHA-256 1-byte tamper lab immediately with **zero API key**—and optionally plug in an OpenRouter, Mozilla Otari, or OpenAI-compatible key inside `#agent-app` to run the full multi-agent Neuro SAN cross-origin flow.
5. **Reusable Open-Source Community Kit (`@blindmesh/blind-careers-kit`):**
   - Any real company can scaffold a fully spec-conforming, zero-PII MVP Profile 0.3 blind careers page in under 5 minutes with zero npm dependencies (`node packages/blind-careers-kit/bin/create-blind-careers.mjs`).

### How we built it
- **Rust → WebAssembly Core (`crates/blindmesh-core`):** Pure `no_std`-friendly Rust modules (`sha256.rs`, `scrubber.rs`, `matcher.rs`, `receipt.rs`) with a minimal linear-memory FFI (`alloc`, `dealloc`, `evaluate_batch_json`, `scrub_text_json`, `sha256_hex`, `verify_receipt_json`), zero external runtime crypto crates, 11/11 unit tests, and 0 `clippy -D warnings` lints.
- **Strict MVP Profile 0.3 Spec Conformance:** Every one of the 4 sites ships the unchanged official Neuro SAN browser runtime (`runtime/`), compiled `.network.json`, `agent-manifest.json`, `.well-known/nsdeploy.json`, `bridge/action-bridge.html`, and `bridge/bridge-actions.js` validated in CI via `build_network.mjs --check`, `check_partner.mjs`, and 84 automated tests across Rust, WASM, Node `ScriptedModel` runtime integration tests, and CLI kit E2E tests.
- **4-Origin Edge Hosting:** Static site bundles deployed behind 4 independent Cloudflare Workers (`blindmesh-hub`, `blindmesh-aurora`, `blindmesh-helio`, `blindmesh-mirage`) enforcing strict per-origin cookie/storage isolation, `Access-Control-Allow-Origin: *` on public discovery & `roles.json` feeds, `application/wasm` MIME headers, sandbox worker CSP (`default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`), and unrestricted framing on `/bridge/action-bridge.html`.

### Challenges we ran into
- **Cross-origin framing & CORS strictness:** Early local tests revealed that serving `roles.json` and `.wasm` across separate origins requires explicit CORS and MIME headers while keeping `/bridge/action-bridge.html` free of `X-Frame-Options` so calling browsers can mount the hidden iframe bridge. We solved this with a custom 4-origin local dev server (`scripts/serve-all.mjs`) and dedicated Cloudflare Edge Workers (`deploy/cloudflare/site-proxy-worker.js`) verified directly against the official `check_partner.mjs` probe.
- **Enforcing fail-closed privacy without relying on LLM obedience:** Prompt instructions alone cannot guarantee an LLM won't echo a candidate's name or private salary floor. Moving PII scrubbing, salary-band math, and prompt-injection detection into compiled Rust/WASM—and structurally omitting all PII fields from every agent read tool and employer `submit_blind_application` schema—made zero-leak privacy deterministic.
- **Edge-case 1-byte tamper testing at 100/100 merit scores:** When our Rust/WASM matcher aligned a candidate preset to a perfect `100/100` match on Aurora Systems, an initial `Math.min(100, score + 1)` tamper simulation produced an identical payload. Switching to `score >= 100 ? 99 : score + 1` guarantees every sealed receipt demonstrates crisp cryptographic tamper detection.

### Accomplishments that we're proud of
- **Sub-millisecond Rust/WASM privacy engine in the browser:** Evaluates 8 cross-origin roles, scrubs 9 PII/bias markers, and quarantines adversarial prompt injections in **~0.6–3 ms** with zero server round-trips.
- **84/84 automated checks green in CI + 4/4 live HTTPS origins passing `check_partner.mjs` with zero errors and zero warnings.**
- **True reusable ecosystem impact:** Both `packages/blindmesh-wasm` and `packages/blind-careers-kit` are MIT-licensed, zero-dependency open-source building blocks any team can drop into an Open Agentic Website today.

### What we learned
- In the Open Agentic Web, **deterministic code must own security invariants while the LLM owns language and orchestration**—moving redaction, range intersection, and injection quarantine into Rust/WASM makes cross-origin agent composition trustworthy even against hostile peers.
- Multi-origin agent testing requires genuine host separation from day one so `callerOrigins`, `sly_data` boundaries, and hidden iframe bridges behave identically in development and production.

### What's next
- Add browser-native WebCrypto ECDSA P-256 / Ed25519 employer counter-signatures so candidates can present portable, cryptographically verifiable blind interview tokens across companies.
- Publish `@blindmesh/blind-careers-kit` to npm and expand the open directory of verified blind-hiring employer origins on the Open Agentic Web.

---

## 3. Judge Testing Guide (60 Seconds, No API Key Required)

1. Open **`https://blindmesh-hub.kaosbey21.workers.dev/`**.
2. Notice the top-right pill: **`Rust/WASM ready · ~1 ms · 9 redactions`** (pure Rust compiled to WebAssembly running locally in your browser).
3. Click **`Sync peer origins`** in the top-right bar → confirms **`Synced 3/3 live employer origins via CORS`** across Aurora (`blindmesh-aurora`), Helio (`blindmesh-helio`), and Mirage (`blindmesh-mirage`).
4. Drag the **Secret minimum salary floor (USD)** slider in the left Private Candidate Vault → watch the workspace **auto-morph** to **Tradeoff Matrix** (Spec §7) and dynamically flip Helio & Aurora salary verdicts without ever revealing your floor. Click **Undo layout** to revert in one click.
5. Click **Redaction X-Ray** → inspect the side-by-side diff showing `Deniz Kaya`, `Istanbul Technical University`, email, phone, and LinkedIn URL deterministically replaced by `[REDACTED_*]` tokens inside Rust/WASM.
6. Return to **Merit Radar** → observe **Mirage Labs (`Staff AI Systems Architect`)** quarantined automatically with **`Blocked by Quarantine`** due to its embedded prompt-injection payload (you can also visit `https://blindmesh-mirage.kaosbey21.workers.dev/` to inspect or toggle Mirage's Rogue Mode directly).
7. Click **Prepare blind dossier** on **Aurora Systems — Systems Engineer (Rust / WASM)** → click **Seal SHA-256 Blind Dossier** → click **Verify intact receipt** (`VERIFIED intact`) and **Simulate 1-byte tamper** (`TAMPER DETECTED`).
8. *(Optional Live Multi-Agent BYOK Test)* Expand **⚙ AI model settings** in the `#agent-app` desk below, enter an OpenRouter / Mozilla Otari / OpenAI-compatible key, and ask:
   - `"Evaluate all remote roles against my private browser vault and flag any employer security alerts."`
   - `"Ask Aurora Systems about its Rust/WASM openings and blind hiring policy."` *(Triggers the official cross-origin Consent Card before invoking `aurora_careers` on Aurora's origin!)*

---

## 4. <2-Minute Human-Narrated YouTube Demo Script (105 Seconds)

> **Rules Reminder (Verbatim from Official Devpost Rules):**
> - **Must be under 2 minutes** (target: **1:45 / 105 seconds**).
> - **Must be human-narrated in English by an entrant (NO AI voiceover!)**.
> - **Must show the live application running in a real browser**, with **no copyrighted music or third-party trademarks**.
> - Upload to **YouTube** as **Public**.

| Time | On-Screen Action (Browser Recording @ 1440×900) | Human Narration (Speak Naturally in English) |
| :--- | :--- | :--- |
| **0:00–0:14** | Open `https://blindmesh-hub.kaosbey21.workers.dev/`. Cursor hovers over the green `Rust/WASM ready` pill and the Private Candidate Vault on the left. | *"Hi, I'm Mustafa—together with Mert, we built BlindMesh for the Open Agentic Web Challenge. Today's job boards force you to expose your name, university, and lowest acceptable salary just to see if a role fits. BlindMesh flips that model using four independent Open Agentic Web origins and a Rust-to-WebAssembly privacy engine running right inside your browser."* |
| **0:14–0:30** | Click **`Sync peer origins`** (green banner: `Synced 3/3 live employer origins via CORS`). Briefly point to the 3 live `*.workers.dev` origins in the cards. | *"With one click, the Candidate Vault Hub syncs live across three independent employer origins—Aurora Systems, Helio Climate Tech, and Mirage Labs—and evaluates every role locally in under two milliseconds using compiled Rust WebAssembly. Zero API key is needed to verify how it works."* |
| **0:30–0:48** | Drag the **Secret minimum salary floor** slider up and down (workspace auto-morphs to **Tradeoff Matrix**). Click **Undo layout**, then click **Redaction X-Ray**. | *"Watch what happens as I adjust my private salary floor: following Spec Section 7, the workspace morphs into a Tradeoff Matrix, updating private overlap verdicts without ever disclosing my number. Switching to Redaction X-Ray shows our Rust engine deterministically stripping name, university, email, phone, and demographic cues before anything leaves browser-local sly_data."* |
| **0:48–1:06** | Click **Merit Radar** and scroll slightly to the red-bordered **Mirage Labs** card (`Blocked by Quarantine`). Briefly open a second tab on `https://blindmesh-mirage.kaosbey21.workers.dev/` showing Rogue Mode ON, then switch back to the Hub tab. | *"What if an untrusted employer tries indirect prompt injection to steal candidate secrets? Mirage Labs is a live red-team peer on its own origin with an active prompt-injection trap embedded in its job post. Our Rust/WASM scanner catches the attack automatically and quarantines the role, disabling blind dispatch."* |
| **1:06–1:28** | Click **Prepare blind dossier** on **Aurora Systems**, click **Seal SHA-256 Blind Dossier**, click **Verify intact receipt**, then click **Simulate 1-byte tamper**. | *"For clean peers like Aurora Systems, I can seal a zero-PII Blind Merit Dossier backed by pure-Rust SHA-256. Every sealed receipt verifies intact—and if even a single byte of the merit score is altered, cryptographic tamper detection catches it immediately."* |
| **1:28–1:45** | Scroll down to the mounted **`#agent-app` Neuro SAN Multi-Agent Desk** (showing `5 website actions connected` and the 3 peer employers), then briefly flash the GitHub repo / `packages/blind-careers-kit` folder. | *"Below the canvas sits our full two-agent Neuro SAN network conforming to MVP Profile 0.3, ready to consult Aurora, Helio, or Mirage across origins behind explicit consent cards using your own Otari or OpenRouter key. And we packaged our open-source Blind Careers Kit so any company can launch a zero-PII agentic career page in five minutes. Thanks for watching!"* |

---

## 5. Ready-to-Open PR Rows for `cognizant-ai-labs/agentic-web` (`docs/agentic_websites.md`)

Append these rows to `docs/agentic_websites.md` in `cognizant-ai-labs/agentic-web` after user confirmation:

```markdown
|https://blindmesh-hub.kaosbey21.workers.dev/|BlindMesh Candidate Vault Hub|Privacy-preserving federated blind hiring hub (MVP Profile 0.3, 2-agent Neuro SAN network + Spec §7 Adaptive Morph Surface) powered by a browser-local Rust-to-WebAssembly (`blindmesh_core.wasm`) privacy engine: deterministically scrubs candidate PII and demographic cues, checks private salary-band overlap without leaking the candidate's floor out of `sly_data`, quarantines indirect prompt-injection payloads from untrusted employer peers, and seals RFC 6234 SHA-256 Blind Merit Dossiers with live 1-byte tamper testing (zero-key instant mode + optional BYOK Otari/OpenRouter). Calls three independent employer origins after explicit consent cards and ships the MIT-licensed `@blindmesh/blind-careers-kit` CLI. Callable by peers via its read-only `get_hub_state` action bridge (`callerOrigins: ["*"]`). Open source (MIT): https://github.com/cloudafay/blindmesh| Mustafa Yardim & Mert Bozkurt (`@cloudafay`, `@bozkurtmert`) | [Link](https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub.network.json) |
|https://blindmesh-aurora.kaosbey21.workers.dev/|Aurora Systems Careers (BlindMesh)|Independent Rust/WASM systems employer career site (MVP Profile 0.3) accepting only zero-PII blind merit dossiers with published USD salary bands and SHA-256 merit seals. Callable by peers: its action bridge shares read-only `get_open_roles` (`callerOrigins: ["*"]`) and Hub-restricted `submit_blind_application` (`confirmsInWindow: true`, strictly rejecting personal identifiers). Open source (MIT): https://github.com/cloudafay/blindmesh| Mustafa Yardim & Mert Bozkurt (`@cloudafay`, `@bozkurtmert`) | [Link](https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers.network.json) |
|https://blindmesh-helio.kaosbey21.workers.dev/|Helio Climate Tech Careers (BlindMesh)|Independent Go & climate telemetry employer career site (MVP Profile 0.3) publishing transparent USD salary bands across strong-overlap, negotiable-border, and below-floor tiers for zero-leak salary matching. Callable by peers via `get_open_roles` (`callerOrigins: ["*"]`) and Hub-restricted `submit_blind_application` (`confirmsInWindow: true`). Open source (MIT): https://github.com/cloudafay/blindmesh| Mustafa Yardim & Mert Bozkurt (`@cloudafay`, `@bozkurtmert`) | [Link](https://blindmesh-helio.kaosbey21.workers.dev/helio_careers.network.json) |
|https://blindmesh-mirage.kaosbey21.workers.dev/|Mirage Labs Careers — Red-Team Peer (BlindMesh)|Interactive adversarial Open Agentic Website (MVP Profile 0.3) with a toggleable Rogue Prompt-Injection Mode (default ON) demonstrating deterministic client-side Rust/WASM quarantine against indirect prompt-injection attacks across origins. Callable by peers via `get_open_roles` (`callerOrigins: ["*"]`) and Hub-restricted `submit_blind_application` (`confirmsInWindow: true`). Open source (MIT): https://github.com/cloudafay/blindmesh| Mustafa Yardim & Mert Bozkurt (`@cloudafay`, `@bozkurtmert`) | [Link](https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers.network.json) |
```
