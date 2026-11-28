---
name: naked-idea-prototype
description: "Turn any raw software, tool or workflow idea into an interactive client-side prototype, dashboard or utility."
---
# naked-idea-prototype

1. **Idea Deconstruction & Scope**:
   - Isolate the single core problem, primary user action, and concrete output.
   - Strip away non-essential features, external dependencies, and login/auth friction.
   - Choose the simplest interface format (calculator, generator, converter, visualizer, checklist).

2. **Client-Side Architecture**:
   - Implement 100% in-browser logic using modern ES6+ and native Web APIs (LocalStorage, Canvas, File API).
   - Use clean, semantic HTML5 and vanilla CSS (Grid/Flexbox, clamp typography).
   - Adhere strictly to emaf205 accessibility: zero text below 16px, high contrast (>10:1), touch targets ≥ 48px.

3. **Interactive Prototyping & Flow**:
   - Provide instant input-to-output reactive feedback (no empty loading spinners or fake latency).
   - Implement local draft saving, undo/reset, and robust input validation.
   - Ensure complete keyboard operability and mobile-first responsiveness (320px, 390px, 768px, 1440px).

4. **1-Click Export Contract**:
   - Export standalone, self-contained single-file HTML or `PROTOTYPE_BUNDLE.zip`.
   - Provide copyable Master Prompt directing coding AI models on how to evolve the prototype into a production tool.
