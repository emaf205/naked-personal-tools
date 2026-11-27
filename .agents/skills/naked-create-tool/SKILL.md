---
name: naked-create-tool
description: "Create a new independent NAKED tool from an idea, workflow or user need; design, implement, register and validate it."
---
# naked-create-tool

1. Read AGENTS.md and HUB_SPEC. Inspect current catalog and find reuse candidates. State one-line goal and concrete output.
2. Choose simplest viable format (deterministic local utility, guided generator, launcher, PWA, etc.). Ask only blocking questions. If complex, create an interactive questionnaire HTML with prefilled defaults, skip/back, JSON export and simple language; await actual answers before committing scope. Otherwise proceed with safe declared defaults.
3. Write a small brief using `templates/TOOL_SPEC.md`. Include user flow, data handling, export, acceptance tests, accent and visual metaphor. Choose implementation suited to goal, not a generic wizard.
4. Build real functionality in `site/tools/<slug>/`. Include all local assets, home link, unique storage keys, fallback states, minimal attribution. For generated AI workspaces include executable starter, master instructions, assets and test contract. No fake functionality.
5. Update portal card, count, shared SW list and cache version. Ensure stable route and standalone use where requested. Run `/naked-quality-gate`. Record results; deliver local preview and file paths. Do not push without authorization.
