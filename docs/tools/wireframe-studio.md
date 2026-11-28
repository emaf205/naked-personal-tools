# Tool brief — Wireframe & Asset Studio
- Name / slug / version: Wireframe & Asset Studio / `wireframe-studio` / v1.0
- User problem / desired output: Select from 10 proven, responsive, semantic HTML5/CSS structural wireframe archetypes and generate coordinated deterministic graphic assets (Canvas/SVG, zero AI) from an uploaded visual reference or custom palette, outputting ready-to-run responsive code and bulletproof AI layout blueprints.
- Format and why: 100% client-side responsive workbench with live viewport previewer (390px, 768px, desktop), Canvas/SVG asset compiler, and native ZIP bundle generator. Zero AI, zero network calls.
- Primary workflow and required behavior:
  1. Section 01: Browse and select from 10 curated responsive wireframes (SaaS Bento, Bento Studio, Editorial Longform, Portfolio Showcase, Analytics Dashboard, Split-Screen 50/50, Directory Hub, Docs KB, Product Landing, Mini App Shell). Live responsive preview toggles between Mobile (390px), Tablet (768px), and Desktop (100%).
  2. Section 02: Drop visual reference image to sample dominant colors via Canvas. Generates real downloadable files: 16:9 Hero Canvas PNG, 4:3 Media Card PNG, 1200x630 OG Social Banner, vector SVG favicon, and procedural SVG patterns.
  3. Section 03: 1-click Download Complete ZIP bundle (`<archetype>-bundle.zip` with code + generated assets in `assets/`), 1-click Download Standalone HTML, and 1-click Copy AI Layout Blueprint.
- Workspace skill:
  - Invokable via `.agents/skills/naked-wireframe-studio/SKILL.md` or `/naked-wireframe-studio`.
- Inputs, outputs, storage, permissions, external dependencies:
  - Inputs: Selected archetype, optional reference image, color palette.
  - Outputs: `.zip` archive, responsive HTML file, PNG/SVG graphic assets, AI master prompt.
  - Storage: In-memory & local state; zero external telemetry.
  - Dependencies: None (zero-dependency vanilla HTML/CSS/JS).
- Accent and visual metaphor:
  - Portal card accent: Emerald Green `#4ade80` (`--engine`).
  - Visual metaphor: Browser window displaying structured grid lines, bento boxes, and emerald layout checkmark.
- Acceptance tests:
  - Normal path: Select archetype, toggle viewports, sample reference, generate assets, download bundle, copy prompt.
  - Responsiveness: Tested at 320px, 390px, 768px, 1440px.
  - Accessibility: Zero text below 16px, contrast > 10:1, touch targets ≥ 48px.
  - Offline: Precached in root Service Worker `v12-clean`.
