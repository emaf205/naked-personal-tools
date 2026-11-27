---
name: naked-quality-gate
description: "Run evidence-based functional, visual, privacy and PWA quality gates on a tool or the whole hub."
---
# naked-quality-gate

1. Run `python3 scripts/check_hub.py`. Inspect all failures. For changed tools map every requirement to a test. Test actual primary action and output, empty/error/edge cases, import/export roundtrip; inspect ZIP CRC and file paths when applicable.
2. Serve `site/` over localhost; use a browser to navigate homepage and actual links. Check 320/390/768/1440 widths, focus/keyboard, accessible labels, selected states, no uncaught errors, overflow, one-hand usability. Check contrast and inspect screenshots. Do not equate static render with navigation tests.
3. Verify service worker registration/scope, precache files, offline reload and upgrade from prior cache where environment supports it. Real mobile install, microphone, dictation and native share may require device testing: mark NOT RUN rather than claiming pass.
4. Inspect privacy, secret handling, untrusted filenames/HTML, network requests and dependency necessity. Verify license and credits, actual exports and no misleading functionality.
5. Write report using `templates/QA_REPORT.md`; fix failures within authorized scope, rerun affected tests and smoke test. Critical failure blocks release. Explicitly list limitations and risks.
