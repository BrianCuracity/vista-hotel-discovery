---
name: Browser-test output and Vite
description: Generated browser-test artifacts can trigger development-server reloads.
---

Do not assume Git-ignored browser-test output is excluded from Vite's file watcher.
Generated HTML trace resources can trigger full page reloads during browser checks.

**Why:** Workflow logs showed repeated reloads from Playwright trace HTML while
content-workflow tests were running. These reloads can disrupt the state under test.

**How to apply:** Keep generated test output outside the watched source tree or
explicitly exclude its directory from development-server watching. When a browser
test unexpectedly resets, check server reload logs before treating it as a UI bug.
