# Shared Interface Contracts — BlindMesh

> Both Mustafa (`sites/hub`, `crates/blindmesh-core`) and Mert (`sites/employer-*`, `packages/blind-careers-kit`) MUST adhere to these exact JSON schemas and action names so all 4 origins compose cleanly.

## 1. `EmployerRole` JSON Schema (Returned by Employer Sites & Consumed by Rust/WASM)
Every employer site (`employer-aurora`, `employer-helio`, `employer-mirage`) MUST return roles matching this exact shape from its `get_open_roles` action (and `roles.json` public feed):

```json
{
  "role_id": "aurora-rust-01",
  "employer_name": "Aurora Systems",
  "employer_origin": "https://blindmesh-aurora.kaosbey21.workers.dev",
  "title": "Systems Engineer (Rust / WASM)",
  "salary_min_usd": 115000,
  "salary_max_usd": 150000,
  "min_years": 3,
  "work_mode": "remote",
  "required_skills": ["Rust", "WebAssembly"],
  "preferred_skills": ["Go", "Distributed Systems"],
  "description": "Build open-web WebAssembly security sandboxes.",
  "careers_url": "https://blindmesh-aurora.kaosbey21.workers.dev/"
}
```

## 2. Standard Employer Site Actions (MVP Profile 0.3)
Each employer site MUST publish these exact actions in `agent-manifest.json` (`actions.agentTools`) and `bridge/bridge-actions.js`:

| Action Name | Effect | Availability | `callerOrigins` | Input Schema | Output |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `get_open_roles` | `read` | page + `bridge` | `["*"]` | `{}` | `{ employer, origin, policy, roles: EmployerRole[] }` |
| `submit_blind_application` | `irreversible` | `bridge` (`write-window.js`, `confirmsInWindow: true`) | Exact Hub origins (local + production, NEVER `"*"`) | `{ role_id, merit_score, salary_verdict, blind_merit_seal }` | `{ ok: true, reference, summary, note }` — NEVER receives candidate name/email/salary floor |

> **Privacy Law:** `submit_blind_application` MUST NOT accept `name`, `email`, `phone`, `university`, or `min_salary_usd` in its input schema. If the employer's window lets the visitor enter a pseudonymous contact alias or blind inbox token, that value stays strictly in the employer window and NEVER returns to the calling chat.

## 3. Local Development Multi-Origin Ports (Strict Host Separation!)
Per `.agents/skills/agentify-website/references/linking.md`, linked local sites MUST run on **separate hostnames** so browser cookies stay isolated:

| Site | Directory | Network Name | Local Command / Origin | Production Target |
| :--- | :--- | :--- | :--- | :--- |
| **Candidate Hub** | `sites/hub` | `blindmesh_hub` | `http://127.0.0.1:8080` (`--open-as 127.0.0.1 --port 8080`) | `https://blindmesh-hub.kaosbey21.workers.dev` |
| **Aurora Systems** | `sites/employer-aurora` | `aurora_careers` | `http://localhost:8081` (`--open-as localhost --port 8081`) | `https://blindmesh-aurora.kaosbey21.workers.dev` |
| **Helio Climate** | `sites/employer-helio` | `helio_careers` | `http://[::1]:8082` (`--host ::1 --port 8082`) | `https://blindmesh-helio.kaosbey21.workers.dev` |
| **Mirage Labs (Red-Team)** | `sites/employer-mirage` | `mirage_careers` | `http://127.0.0.1:8083` (or `localhost:8083`) | `https://blindmesh-mirage.kaosbey21.workers.dev` |

*(Update production URLs in `agent-manifest.json`, `.hocon`, `bridge-actions.js`, and `write-window.js`, then rebuild with `build_network.mjs` before final deploy.)*

## 4. Required CORS & Security Headers (`_headers` on Cloudflare Pages / Worker response)
Public agent files (`agent-manifest.json`, `*.network.json`, `links.json`, `agent-mcp.json`, `roles.json`, `/.well-known/*`, `/bridge/*`, `*.wasm`) MUST send:
- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, OPTIONS`
- `Cache-Control: public, max-age=60`
- Do NOT send `X-Frame-Options: DENY` on `/bridge/action-bridge.html` (cross-origin hidden iframe MUST be allowed to load!).
