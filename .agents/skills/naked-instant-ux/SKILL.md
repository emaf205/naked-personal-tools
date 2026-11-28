---
name: naked-instant-ux
description: "Sample visual references, screenshots or mockups via Canvas to extract semantic color palettes, design tokens and 1-click design prompts."
---
# naked-instant-ux

1. **Visual Reference Ingestion**:
   - Ingest uploaded UI mockups, screenshots, photos, or SVG assets safely via HTML5 Canvas and File API.
   - Run deterministic color quantization and k-means sampling to extract the dominant 5-color palette (Primary, Secondary, Accent, Surface, Contrast).

2. **Accessibility & Contrast Verification**:
   - Calculate WCAG 2.1 relative luminance and contrast ratios between sampled background and foreground tokens.
   - Enforce emaf205 standard: boost contrast to exceed 10:1 (minimum 7:1) for monocular vision.
   - Validate typography scale: reject all values below 16px.

3. **Design Token Compilation**:
   - Format extracted palette into CSS Custom Properties (`--bg`, `--surface`, `--text`, `--accent`, `--border`).
   - Generate standard spacing, radius, and elevation tokens matching NAKED design DNA (square, bold, tactile).

4. **1-Click Master Prompt & Blueprint**:
   - Generate ready-to-use Master Design Prompt formatted for AI agents (ChatGPT, Claude, Gemini, Codex).
   - Export CSS design token file and JSON color palette for instant clipboard copy or project drop-in.
