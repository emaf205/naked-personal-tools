---
name: naked-update-tool
description: "Improve an existing NAKED tool without regressions or unrelated changes."
---
# naked-update-tool

1. Identify exact tool and baseline files. Read current behavior, relevant tests, and version. Inspect git diff/status first.
2. Translate requested change into concrete acceptance criteria. Preserve existing functionality and exports unless explicitly superseded. Prefer small scoped edits. Keep distinctive visual identity and mobile-first quality.
3. Implement and update affected docs, catalog metadata, cache entries/version if runtime changes. Preserve original release assets.
4. Run quality gate including unchanged core flow regression and any new behavior; record PASS/FAIL/NOT RUN. Deliver changed paths, preview and limits. Do not push or deploy without permission.
