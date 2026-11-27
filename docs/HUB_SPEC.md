# NAKED Creative Hub — product contract
Purpose: personal creative/operational workbench that converts ideas and existing AI capabilities into portable tools. Not a SaaS, no account, not primarily a sales product. One portal, independent tools, coherent identity with room for distinct graphic treatments.

## Existing inventory
| Tool | Path | Purpose | Status |
|---|---|---|---|
| PWA Builder 3.1 | `site/tools/pwa-builder/index.html` | Guided PWA agentic kit compiler | Existing color edition |
| Idea Prototype Builder 3.1 | `site/tools/idea-prototype-builder/index.html` | Guided general software prototype kit | Existing streamlined implementation |
| AI-to-Tool Engine 1.0 | `site/tools/ai-to-tool/index.html` | Auto-activating master agent instruction protocol to transform plugins, skills, prompts and files into portable tools or workflows | Implemented in portal |
| Pipeline Hub 1.0 | `site/tools/pipeline-hub/index.html` | Full catalog of studio skills and pipelines with clear inputs, outputs and 1-click prompts | Implemented in portal |
| Instant UX 1.0 | `site/tools/instant-ux/index.html` | Visual reference & mockup to sampled color palette, design DNA & 1-click Master Prompt | Implemented in portal |

Flow Launcher 3.1 has been archived under `releases/flow-launcher/` as its workflow launcher and cataloging capabilities are superseded by AI-to-Tool Engine, Pipeline Hub and Instant UX.

Landing/Asset Builder is a future tool idea. The AI-to-Tool conversion engine is now live both as an operational workbench tool and workspace skill.

## Experience decisions
- Start with idea text, voice, or a category. Adapt steps and suggested defaults to the goal; typically 5–6 screens maximum for a main path. Avoid mandatory technical choices, show advanced settings only when useful. Selectable visual options, reference uploads, optional voice/dictation with fallback. Config import/export, no required project archive. Preserve manually entered choices and identify defaults/inferences.
- Build outputs may be HTML, a standalone PWA, an interactive guide, a deterministic utility, an external AI launcher, a design/asset kit, or a complete agentic workspace. Choose the simplest format that meets the goal. Static external AI launcher should use a copyable prompt + optional download; perform semantic analysis in the receiving AI.
- When generating a kit: include source assets (with consent), project config, master prompt, AGENTS.md, useful skills, starter with real baseline behavior, design rules, acceptance tests, usage instructions and personal-use license. Do not promise full app generation until an agent actually builds and tests it. Give one primary ZIP; also offer prompt/skill where relevant. Support local export and native sharing/email fallback when relevant; do not silently attach files to external services. Social cover optional, no remix, no private content in public sharing by default.
- Every finished tool has an independent route and catalog card. Build one tool at a time; extract shared modules only when two or more tools genuinely benefit. No framework rewrite merely to add one tool.

## Quality
Functional first; verify normal path, errors, empty inputs and relevant edge cases. Verify accessibility, keyboard focus, touch, responsiveness, exports, privacy, install/offline and update behavior. Distinguish actual test evidence from planned tests. User chooses autonomy per mission; publishing is a separate explicit decision.
