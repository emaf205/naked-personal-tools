# Tool brief — Prompt to App Studio
- Name / slug / version: Prompt to App Studio / `prompt-to-app` / v2.0
- User problem / desired output: Convert any verbatim prompt and user architectural preferences into a production-ready `PROJECT_BUNDLE.zip` (with `PROJECT_MASTER.md`, `08_HANDOFF_MESSAGE.txt`, detailed specifications, layout wireframes, test contracts, and attached reference images) ready to feed to any coding AI agent.
- Format and why: 100% client-side 6-stage interactive wizard with zero backend, local storage, native ZIP generator and file attachments.
- Primary workflow and required behavior:
  1. Stage 01 (Prompt): Verbatim raw prompt entry, character counter, optional `.txt`/`.md` import, project title.
  2. Stage 02 (Rules): Domain category selection, indispensable features list with dynamic add/remove, user flow sequence, Input → Process → Output triple, audience.
  3. Stage 03 (Tech): Development format (HTML, Static, PWA, Framework), connection mode (Offline, Hybrid, Online), platform target, storage, auth, APIs, privacy.
  4. Stage 04 (Design): 8 layout wireframe archetypes (Landing, Studio, Dashboard, Wizard, Split, Workspace, Gallery, Editorial), visual aesthetic, reference image upload/preview, asset generation scope, typography, color palette, custom accent.
  5. Stage 05 (Agent): Production depth (MVP, Complete, Advanced), autonomy level, required test suite checklist, included documents.
  6. Stage 06 (Bundle): Real file inventory, direct `DOWNLOAD ZIP ↓`, `DOWNLOAD MASTER MD ↓`, `SAVE JSON CONFIG ↓`, and `COPY HANDOFF PROMPT ↗`.
- Inputs, outputs, storage, permissions, external dependencies:
  - Inputs: Text prompt, optional JSON config, image references (PNG/JPG/WebP/GIF).
  - Outputs: `.zip` archive (containing MD specifications, JSON config, handoff instructions, and reference images), `PROJECT_MASTER.md`, `PROJECT_CONFIG.json`, copyable prompt.
  - Storage: Isolated `localStorage['prompt-to-app-studio-v2']`.
  - Permissions: Local file access for downloads and uploads. Zero external network transmissions.
  - External dependencies: None (zero-dependency vanilla JS).
- Accent and visual metaphor:
  - Portal card accent: Electric Lavender `#c4b5fd` (contrast > 11:1).
  - In-app accent: High-voltage yellow `#ffda00` and deep `#111` ink.
  - Visual metaphor: Raw prompt block transforming into structured application window with arrow `P ↗ A`.
- Source references and license:
  - Source repository: `emaf205/prompt-to-app-studio-v2`
  - License: Personal-use license, all rights reserved.
- Acceptance tests:
  - Normal path: Paste prompt, navigate 6 stages, choose options, download ZIP, copy handoff.
  - Edge cases: Empty prompt blocks stage advancement with accessible toast notification.
  - Offline / PWA: Cached by root Service Worker (`CACHE = v10-clean`), works without network.
  - Accessibility: All font sizes ≥ 16px, high contrast (>10:1), touch targets ≥ 48px, keyboard focus visible.
