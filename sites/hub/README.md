# BlindMesh Candidate Vault Hub (`sites/hub`)

Open Agentic Website conforming to **Worldwide Agentic Web MVP Profile 0.3**, powered by a browser-local **Rust -> WebAssembly** privacy engine (`wasm/blindmesh_core.wasm`) and the official two-agent Neuro SAN browser runtime (`blindmesh_concierge` + `merit_privacy_auditor`).

## Run Locally (with CORS headers for cross-origin linking)
From the repository root (Node.js 22+):
```bash
node .agents/skills/agentify-website/scripts/serve_site.mjs sites/hub --port 8080 --open-as 127.0.0.1
```
Open `http://127.0.0.1:8080/` in your browser:
- **Zero-Key Instant Mode:** Edit the Private Candidate Vault on the left or switch presets; the compiled Rust/WASM binary evaluates roles in ~1–2 ms, scrubs PII/bias markers live in the Redaction X-Ray, flags Mirage Labs' indirect prompt-injection payload, and seals verifiable SHA-256 dossiers with 1-byte tamper testing.
- **Live BYOK Multi-Agent Mode:** Expand **⚙ AI model settings** below the workspace and connect with **OpenRouter**, **Otari**, or an **OpenAI-compatible** key. (On loopback hosts, delete your saved setup under *Advanced settings* and close the tab when finished.)

> **Data disclosure:** Zero-key Rust/WASM matching runs 100% locally in your browser. When you chat with the assistant below, your chat messages and non-PII page state are sent to the LLM provider you choose in settings. Your real name, email, phone, university, city, and minimum salary floor stay out of agent read results (`sly_data`).

## Linked Peer Employer Sites
`blindmesh_hub` is configured with `"peer_policy": { "mode": "closed" }` and calls these three independent HTTPS employer origins after a visitor approves the runtime Consent Card (which shows the partner label, host, and first 140 characters of the request):
- `https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers` — Aurora Systems Careers (`sites/employer-aurora`)
- `https://blindmesh-helio.kaosbey21.workers.dev/helio_careers` — Helio Climate Tech Careers (`sites/employer-helio`)
- `https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers` — Mirage Labs Careers Red-Team Peer (`sites/employer-mirage`)

Each partner runs locally in the visitor's browser on the visitor's chosen model/key with only the actions its own `bridge/bridge-actions.js` exposes.

## Network URL & Public Files
- Production Network URL: `https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub`
- Local Network URL: `http://127.0.0.1:8080/blindmesh_hub`
- Public files served with `Access-Control-Allow-Origin: *` (configured in `_headers` and `deploy/cloudflare/site-proxy-worker.js`):
  `agent-manifest.json`, `blindmesh_hub.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json`, `.well-known/nsdeploy-agent.json`, `wasm/blindmesh_core.wasm`.
- Other agentic sites calling `blindmesh_hub` receive ONLY the public read-only `get_hub_state` bridge action (`callerOrigins: ["*"]`) and never see any visitor's private vault or dossiers.

## Verification Commands
```bash
node scripts/verify-all.mjs
node .agents/skills/agentify-website/scripts/check_partner.mjs https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub
```
