---
name: Post-merge preview readiness
description: Setup success and live preview health are separate checks after dependency replacement.
---

Do not equate a successful post-merge setup/reconciliation result with a healthy
running preview after dependencies have been reinstalled.

**Why:** Setup reported success and tests/build passed, but the running Vite
preview served obsolete optimized-dependency references and returned
“504 (Outdated Optimize Dep).” A fresh workflow restart resolved the preview.

**How to apply:** After a dependency replacement, verify the actual app route
in the browser as well as setup/build results. Confirm the serving workflow is
fresh before attributing an optimized-dependency failure to application code.

A stale server can also report missing Vite chunks from an obsolete dependency
location even when the current installation contains the required files.

**Why:** Replacing a pnpm-linked installation with npm dependencies can leave a
running server holding the old module paths until a lazy import is requested.

**How to apply:** Compare the error path with the current installed package and
restart the serving workflow before reinstalling packages or changing app code.

Merged mockup components do not guarantee that their frames are present on the
main workspace canvas.

**Why:** The topic-discovery designs existed and loaded after a task merge, but
the main canvas contained none of their frames, so the user could not find them.

**How to apply:** Check the current canvas before reporting merged designs as
visible. If frames are absent, attach the existing sandbox previews instead of
rebuilding the designs, verify the preview server, and present the frame IDs.
