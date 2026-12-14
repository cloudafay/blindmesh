# SKILLS.md — Bundled & Upstream Skills for BlindMesh

Every skill needed to build and validate **BlindMesh** is **already vendored inside `.agents/skills/`** so both Mustafa's and Mert's AI agents use the exact same specifications and validator scripts without extra setup.

| Skill | Local Path in This Repo | Upstream Source | Who Needs It |
| :--- | :--- | :--- | :--- |
| **`agentify-website`** (Official MVP 0.3 skill + runtime + scripts) | `.agents/skills/agentify-website/SKILL.md` | [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web/tree/main/skills/agentify-website) | Both Mustafa & Mert |
| **`rust-patterns`** | `.agents/skills/rust-patterns/SKILL.md` | Vendored idiomatic Rust guide | Mustafa (`crates/blindmesh-core`) |
| **`rust-testing`** | `.agents/skills/rust-testing/SKILL.md` | Vendored Rust TDD/testing guide | Mustafa (`crates/blindmesh-core`) |
| **`frontend-design`** | `.agents/skills/frontend-design/SKILL.md` | Vendored UI/UX design craft guide | Both Mustafa & Mert |
| **`workers-best-practices`** | `.agents/skills/workers-best-practices/SKILL.md` | Cloudflare Workers/Pages official plugin | Both (CORS/CSP hosting) |

## Official Specification Copy
- Worldwide Agentic Web MVP Profile 0.3: [`docs/spec/worldwide_agentic_web_mvp_spec.md`](./docs/spec/worldwide_agentic_web_mvp_spec.md)

## Required Local Tooling (Both Teammates)
- **Node.js 22+** (required by `build_network.mjs`, `serve_site.mjs`, `check_partner.mjs`)
- **Rust + Cargo + `wasm32-unknown-unknown`** (only needed if rebuilding `crates/blindmesh-core`; prebuilt `packages/blindmesh-wasm/blindmesh_core.wasm` is committed for zero-Rust frontend work!):
  ```bash
  rustup target add wasm32-unknown-unknown
  ```

## How to Sync Upstream Cognizant Spec Updates (Before Submission)
Cognizant updates `agentic-web` periodically before January 11, 2027:
```bash
git clone --depth 1 https://github.com/cognizant-ai-labs/agentic-web.git /tmp/agentic-web
# Compare /tmp/agentic-web/skills/agentify-website with .agents/skills/agentify-website
```
