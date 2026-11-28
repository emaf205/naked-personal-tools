---
name: naked-pwa-builder
description: "Design and compile an installable, offline-first Progressive Web App (PWA) with manifest, service worker cache strategy, and full agentic build kit."
---
# naked-pwa-builder

1. **PWA Scope & Concept**:
   - Define app title, slug, purpose, and offline-first usage model.
   - Select application archetype: Utility Tool, Offline Reader, Interactive Calculator/Dashboard, or Media/Audio Player.
   - Enforce pure client-side architecture (zero backend, zero tracking, zero external CDNs).

2. **Web Manifest & Visual Identity**:
   - Generate standards-compliant `manifest.webmanifest` (`display: standalone`, `start_url`, `theme_color`, `background_color`).
   - Create deterministic SVG app icons (`icon-192.png`, `icon-512.png`, maskable variants, `favicon.svg`).
   - Enforce high-contrast, accessible visual branding adhering to emaf205 rules (contrast > 10:1, text ≥ 16px).

3. **Service Worker & Caching Strategy**:
   - Generate self-contained `sw.js` with declarative pre-caching of all shell assets.
   - Implement Cache-First strategy for static assets and Network-First for dynamic data.
   - Add clean cache version bumping (`v1`, `v2`, etc.) and stale-cache purge on `activate`.

4. **1-Click Agentic Build Kit**:
   - Compile `PWA_BUILD_KIT.zip` containing:
     - `index.html` (complete working UI), `manifest.webmanifest`, `sw.js`.
     - `assets/` (icons, favicon, offline fallback).
     - `README.md` with installation, testing instructions, and personal-use license.
     - `AGENTS.md` with instructions for coding AI agents to extend the PWA.
