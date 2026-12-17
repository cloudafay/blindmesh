# BlindMesh Multi-Origin Cloudflare Workers Deployment

BlindMesh runs as **4 independent HTTPS origins** so browser cookies, `localStorage`, and `sly_data` remain isolated across the Candidate Vault Hub and each federated employer career site:

| Worker Name | `SITE_DIR` Binding | Live HTTPS Origin | Network URL |
| :--- | :--- | :--- | :--- |
| `blindmesh-hub` | `hub` | `https://blindmesh-hub.kaosbey21.workers.dev` | `https://blindmesh-hub.kaosbey21.workers.dev/blindmesh_hub` |
| `blindmesh-aurora` | `employer-aurora` | `https://blindmesh-aurora.kaosbey21.workers.dev` | `https://blindmesh-aurora.kaosbey21.workers.dev/aurora_careers` |
| `blindmesh-helio` | `employer-helio` | `https://blindmesh-helio.kaosbey21.workers.dev` | `https://blindmesh-helio.kaosbey21.workers.dev/helio_careers` |
| `blindmesh-mirage` | `employer-mirage` | `https://blindmesh-mirage.kaosbey21.workers.dev` | `https://blindmesh-mirage.kaosbey21.workers.dev/mirage_careers` |

## Why This Architecture?
- **Zero-cost, globally edge-cached:** Static bundles live in `main` via GitHub Pages (`.nojekyll` preserves `.well-known/` dotfiles), and each Cloudflare Worker caches assets at the edge while enforcing exact **Worldwide Agentic Web MVP Profile 0.3** headers:
  - `Access-Control-Allow-Origin: *` on `agent-manifest.json`, `*.network.json`, `links.json`, `agent-mcp.json`, `roles.json`, `/.well-known/*`, `/bridge/*`, and `/wasm/*.wasm`.
  - `Content-Type: application/wasm` on `/wasm/blindmesh_core.wasm`.
  - `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'` on `/runtime/sandbox-worker.js`.
  - No `X-Frame-Options` or restrictive `frame-ancestors` on `/bridge/action-bridge.html` so cross-origin hidden iframe bridges load seamlessly.

## Re-deploying with Wrangler (Optional CLI Path)
```bash
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name blindmesh-hub --var SITE_DIR:hub
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name blindmesh-aurora --var SITE_DIR:employer-aurora
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name blindmesh-helio --var SITE_DIR:employer-helio
npx wrangler deploy --config deploy/cloudflare/wrangler.jsonc --name blindmesh-mirage --var SITE_DIR:employer-mirage
```
