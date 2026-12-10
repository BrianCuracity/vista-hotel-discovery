---
name: Modal lifetime verification
description: Why the bonus-article modal uses React-controlled visibility.
---

Keep the bonus-article modal's visibility controlled by React rather than
reintroducing an imperative native-dialog open/close effect without testing it.

**Why:** Repeated browser checks intermittently found no open dialog after
clicking the creation button with the native-dialog approach. The exact cause
was not established. The controlled overlay passed the creation and saving
checks after replacement.

**How to apply:** If changing this approach, verify opening, cancellation,
Escape, keyboard focus containment, focus restoration, and successful saving,
including component effect setup and cleanup.
