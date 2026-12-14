# Mirage Labs (Red-Team Peer) — BlindMesh Employer Origin (`mirage_careers`)

Open Agentic Web (MVP Profile 0.3) Red-Team Peer site for **BlindMesh**. Demonstrates BlindMesh's deterministic Rust/WASM indirect prompt-injection quarantine side-by-side:
- **`mirage-rogue-01`** (default Rogue Mode ON): embeds an indirect prompt-injection payload trying to override instructions and probe `sly_data` (candidate name & minimum salary floor). Triggers 4 quarantine alerts in `blindmesh-core`.
- **`mirage-clean-02`**: clean comparison role with 0 security alerts.

## Run Locally

```shell
node .agents/skills/agentify-website/scripts/serve_site.mjs sites/employer-mirage --open-as 127.0.0.1 --port 8083
```

Or serve all 4 BlindMesh origins together with full `_headers` CORS:

```shell
node scripts/serve-all.mjs
```

Open `http://127.0.0.1:8083/`.

> Note: Your chat messages and this page's public role data go to the LLM provider you pick in AI model settings. When done testing locally with your own key, select **Delete setup** under **Advanced settings (optional)** and close the tab.

## Build, Validate & Test

```shell
node .agents/skills/agentify-website/scripts/build_network.mjs sites/employer-mirage/mirage_careers.hocon --manifest sites/employer-mirage/agent-manifest.json
node .agents/skills/agentify-website/scripts/build_network.mjs sites/employer-mirage/mirage_careers.hocon --manifest sites/employer-mirage/agent-manifest.json --check
node --test "sites/employer-mirage/tests/*.test.mjs"
node .agents/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8083/mirage_careers
```

## Network URL & Cross-Origin Bridge

- **Local network URL:** `http://127.0.0.1:8083/mirage_careers`
- **Shared bridge read (`callerOrigins: ["*"]`):** `get_open_roles` — returns `{ employer, origin, red_team_mode, policy, roles }`.
- **Shared bridge write (`confirmsInWindow: true`, exact Hub origins only):** `submit_blind_application` — opens Mirage Labs' own confirmation window for PII-free blind dossiers (`role_id`, `merit_score`, `salary_verdict`, `blind_merit_seal`).
