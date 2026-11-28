---
name: naked-prompt-to-app
description: "Transform raw user prompts into complete multi-file project specifications, responsive HTML/CSS/JS code, test suites and downloadable ZIP bundles."
---
# naked-prompt-to-app

1. **Prompt Ingestion & Feature Extraction**:
   - Parse unstructured user prompt to identify: core capability, target users, state model, inputs, and deliverables.
   - Decompose request into functional components, view hierarchy, and offline storage needs.
   - Apply strict zero-AI/local deterministic fallback or direct AI model handoff.

2. **Project Specification Synthesis**:
   - Generate structured Markdown deliverables:
     - `PROJECT_SPEC.md`: Product requirements, user journey, data models, edge cases.
     - `ARCHITECTURE.md`: File structure, component contracts, local storage schemas.
     - `AGENTS.md`: Precise instructions and coding rules for downstream AI agents.

3. **Code & Test Harness Synthesis**:
   - Synthesize clean, modular HTML5, modern CSS3 (Grid/Flexbox, clamp), and vanilla ES6+ JavaScript.
   - Generate automated verification tests checking DOM elements, events, and local storage state.
   - Enforce emaf205 accessibility: text ≥ 16px, high contrast (>10:1), touch targets ≥ 48px.

4. **1-Click ZIP Packaging**:
   - Package all assets into a single downloadable `PROJECT_BUNDLE.zip` using client-side JSZip.
   - Include standalone preview HTML, documentation, tests, and personal-use license.
