# CLAUDE.md

Read and follow [`AGENTS.md`](./AGENTS.md), [`SKILLS.md`](./SKILLS.md), [`docs/CONTRACTS.md`](./docs/CONTRACTS.md), and [`TASKS.md`](./TASKS.md) in full before writing any code.

Key reminders:
- All required skills are already vendored inside `.agents/skills/` — read `.agents/skills/agentify-website/SKILL.md` before building or modifying any agentic website.
- Respect the strict directory ownership between Mustafa (`@cloudafay`) and Mert (`@bozkurtmert`) in `AGENTS.md`.
- Never hand-edit generated `.network.json`, `.well-known/*`, `bridge/action-bridge.html`, or `runtime/*`. Rebuild and validate with `node .agents/skills/agentify-website/scripts/build_network.mjs ... --check`.
- Never leak candidate PII or secret `min_salary_usd` across origins (`sly_data` boundary).
