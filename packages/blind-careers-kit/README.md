# `@blindmesh/blind-careers-kit`

Launch a **Worldwide Agentic Web MVP Profile 0.3** zero-PII blind careers site for any company in **5 minutes** — zero backend servers, zero tracking, zero resume hoarding.

## Why Blind Careers Kit?

Traditional job boards require candidates to upload raw resumes full of demographic markers and play salary guessing games. With **`@blindmesh/blind-careers-kit`**, any engineering team can publish a static careers origin that:

1. Exposes transparent USD salary bands via public `/roles.json` and cross-origin `get_open_roles` (`callerOrigins: ["*"]`).
2. Lets candidate agents (such as BlindMesh Candidate Vault Hub) evaluate merit and private salary-band overlap **100% locally in the candidate's browser** using WebAssembly.
3. Accepts cryptographically sealed, PII-free blind dossiers via `submit_blind_application` (`confirmsInWindow: true`, restricted to explicit trusted Hub origins) — **strictly forbidding** `name`, `email`, `phone`, `university`, `city`, and `min_salary_usd`.

## 5-Minute Quickstart

### 1. Scaffold your employer site

From the BlindMesh repository root (or anywhere Node 22+ is installed):

```shell
node packages/blind-careers-kit/bin/create-blind-careers.mjs \
  --name "Acme Systems" \
  --slug acme \
  --origin "https://careers.acme.example" \
  --hub-origin "https://blindmesh-hub.kaosbey21.workers.dev" \
  --runtime ".agents/skills/agentify-website/runtime" \
  --out "./my-acme-careers"
```

### 2. Edit your open roles

Open `./my-acme-careers/roles.json` and replace the starter roles with your real engineering openings using the `EmployerRole` contract schema:

```json
{
  "role_id": "acme-eng-01",
  "employer_name": "Acme Systems",
  "employer_origin": "https://careers.acme.example",
  "title": "Senior Systems Engineer",
  "salary_min_usd": 120000,
  "salary_max_usd": 155000,
  "min_years": 4,
  "work_mode": "remote",
  "required_skills": ["Rust", "Distributed Systems"],
  "preferred_skills": ["WebAssembly", "Go"],
  "description": "Build verifiable open-web infrastructure.",
  "careers_url": "https://careers.acme.example/"
}
```

### 3. Compile & verify MVP Profile 0.3 conformance

```shell
node .agents/skills/agentify-website/scripts/build_network.mjs \
  ./my-acme-careers/acme_careers.hocon \
  --manifest ./my-acme-careers/agent-manifest.json

node .agents/skills/agentify-website/scripts/build_network.mjs \
  ./my-acme-careers/acme_careers.hocon \
  --manifest ./my-acme-careers/agent-manifest.json --check
```

### 4. Serve locally & test cross-origin federation

```shell
node .agents/skills/agentify-website/scripts/serve_site.mjs ./my-acme-careers --open-as localhost --port 8085
node .agents/skills/agentify-website/scripts/check_partner.mjs http://localhost:8085/acme_careers --origin http://127.0.0.1:8080
```

### 5. Deploy statically (Cloudflare Pages / Netlify / GitHub Pages)

The generated `_headers` file automatically sends `Access-Control-Allow-Origin: *` on all public agent discovery files and `/roles.json`, sets the required sandbox-worker CSP, and leaves `/bridge/*` frameable for cross-origin hidden iframe bridges.

## Included Files

- `roles.template.json` — Starter `EmployerRole[]` public JSON feed
- `agent-manifest.template.json` — MVP Profile 0.3 manifest template (`peer_policy: closed`, `actions.bridge`, `nsdeploy` discovery)
- `blind-careers.hocon` — Grounded, non-fabricated Neuro SAN agent network template (`demo_mode` disabled, CRUSE v1 enabled)
- `templates/bridge-actions.template.js` — Cross-origin `get_open_roles` + `submit_blind_application` bridge registration
- `templates/write-window.template.js` — Zero-PII employer-origin confirmation window (`confirmsInWindow: true`, exact Hub origins only)
- `templates/site-actions.template.js` — Local page `get_open_roles` registration
- `templates/headers.template` — Cloudflare Pages / Netlify CORS & CSP `_headers`
- `bin/create-blind-careers.mjs` — Zero-dependency scaffolding CLI
- `tests/kit.test.mjs` — Automated end-to-end scaffold + `build_network.mjs --check` + Rust/WASM verification tests

## Run Kit Tests

```shell
node --test "packages/blind-careers-kit/tests/*.test.mjs"
```
