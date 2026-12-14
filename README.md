# BlindMesh — Privacy-Preserving Federated Blind Hiring on the Open Agentic Web

> **Hackathon #1:** [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (Cognizant AI Lab, MIT Media Lab NANDA, Mozilla Otari, AWS)  
> **Deadline:** January 11, 2027 · 16:00 UTC (19:00 TRT)  
> **Team:** Mustafa Yardim (`@cloudafay`) & Mert Bozkurt (`@bozkurtmert`)

## Vision
LinkedIn and centralized job boards hoard CVs, enable demographic bias, and obscure real compensation ranges. **BlindMesh** turns hiring into an open, decentralized, merit-first Open Agentic Web protocol (MVP Profile 0.3):

- **Rust -> WebAssembly Core (`blindmesh-core`):** Runs 100% locally in the visitor's browser (`wasm32-unknown-unknown`) for deterministic PII/demographic bias redaction, zero-leak private salary-band intersection, weighted merit scoring, and SHA-256 tamper-evident Blind Merit Receipts.
- **4-Origin Federated Agentic Sites:** Candidate Vault Hub + 3 independent Employer Career Sites on distinct HTTPS origins (`agent-manifest.json`, `.network.json`, `links.json`, `bridge/action-bridge.html`, `bridge/bridge-actions.js`, `bridge/write-window.js`), passing official `build_network.mjs --check` and `check_partner.mjs`.
- **Non-Chatbot Adaptive Surface (Spec §7):** Context-morphing comparison & redaction X-ray canvas alongside the official Neuro SAN browser runtime (Zero-Key Rust-WASM Instant Mode + Mozilla Otari / OpenRouter BYOK).
- **Reusable Open-Source Community Artifacts:** `blindmesh-core` (Rust/WASM zero-leak matcher & scrubber) + `<blind-careers-kit>` (5-minute static agentic career page kit for any employer).

## Status
- [x] Repository initialized & MIT licensed
- [ ] `crates/blindmesh-core` Rust -> WASM engine + unit tests
- [ ] Candidate Hub + 3 independent Employer Agentic Sites (MVP Profile 0.3)
- [ ] Official `build_network.mjs --check` & `check_partner.mjs` conformance tests
- [ ] Multi-origin Cloudflare Pages/Workers deployment + PR to `cognizant-ai-labs/agentic-web`
- [ ] <2 min human-narrated YouTube demo video & Devpost submission
