# NAKED. — Personal Tools

A personal, local-first workbench for Emanuele BDC. One installable PWA, independent tools, a shared visual identity.

## Tools

| Tool | Version | Purpose |
|---|---|---|
| [PWA Builder](site/tools/pwa-builder/index.html) | 3.1 | Six-step agentic PWA kit generator |
| [Idea Prototype Builder](site/tools/idea-prototype-builder/index.html) | 3.1 | General-purpose guided software prototype brief and build kit |
| [Flow Launcher](site/tools/flow-launcher/index.html) | 3.1 | 1-Click prompt launcher and workflow converter for ChatGPT |
| [AI-to-Tool Engine](site/tools/ai-to-tool/index.html) | 3.1 | Auto-activating agent protocol to transform files, skills & prompts into tools |
| [Pipeline Hub](site/tools/pipeline-hub/index.html) | 1.0 | Full catalog of studio skills and pipelines with clear inputs, outputs and 1-click prompts |
| [Instant UX](site/tools/instant-ux/index.html) | 1.0 | Visual reference & mockup to sampled color palette, design DNA & 1-click Master Prompt |

Idea Prototype Builder is a new streamlined implementation inspired by the original `emaf205/app-prototype-builder` V2 schema; it is not a byte-for-byte migration of the 45-field engine. The original repository remains unchanged. PWA Builder's independent release is preserved under `releases/pwa-builder/`.

## Run locally

Open `site/index.html` directly for basic local use, or run `python3 -m http.server 8765 --directory site` and visit `http://localhost:8765/`. Installation and service workers require HTTPS or localhost. Browser-dependent features (microphone, dictation, sharing, clipboard) may require permissions and a secure origin.

## Deploy

Netlify: import the existing GitHub repository and use the provided `netlify.toml`, or unzip the deploy ZIP and upload its contents through Netlify Drop. No build step. Install from the homepage. GitHub privacy does not make a deployed website private; configure access separately if needed.

## Add a tool

Add `site/tools/<slug>/index.html`, a card in `site/index.html`, and its runtime files to `FILES` in `site/sw.js`. Increment the cache version whenever a release changes. Keep tools independent and avoid cross-tool storage key collisions. Do not register nested service workers in the portal. Preserve original standalone releases under `releases/`.

## Privacy and quality

Local files are not uploaded automatically. Browser dictation may use its provider. No analytics, accounts, API credentials or CDN. Review the validation report before publishing. The kit is a build specification and baseline, not a guarantee of an AI-produced app.

Made with love in Milan by emanuelebdc.com.

## Visual identities

PWA Builder uses teal (`#52e5cf`); Idea Prototype Builder uses orange (`#ffb36b`). Each tool has a distinct illustrated catalog card. Color supports, but never replaces, text labels and selected-state indicators. New tools should choose one distinct accessible accent and a functional illustration. Original release files remain unchanged.

## Antigravity creative workspace
Start with [START.md](START.md). Workspace rules are in `AGENTS.md` and five on-demand skills under `.agents/skills/`. The official Antigravity format uses these paths. See `docs/HUB_SPEC.md`, `docs/DESIGN_SYSTEM.md` and `docs/RELEASE.md`. Run `python3 scripts/check_hub.py` (Node optional for syntax checks). This portable folder includes the two existing tools and release backups; no new web tools are claimed. It is not a Git clone; reconcile with the existing remote before committing.
