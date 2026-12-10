---
name: Browser test runtime
description: Use Nix Chromium for local Playwright checks on Replit.
---

Use the Nix-provided Chromium executable for browser tests in this environment,
via the existing `CHROMIUM_PATH` override, rather than assuming a downloaded
Playwright browser will launch.

**Why:** Downloaded Linux browsers can lack shared libraries here; mixing arbitrary
Nix library directories into their library path can also introduce incompatible
glibc versions. The Nix Chromium wrapper provides a consistent runtime.

**How to apply:** If Playwright reports missing browser executables or libraries,
check for Nix Chromium, install it through the supported system-package flow if
needed, and run with `CHROMIUM_PATH=$(command -v chromium)`. Keep downloaded
browser caches excluded from Git and deployment.
