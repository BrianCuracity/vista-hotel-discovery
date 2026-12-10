---
name: GitHub connection versus repository access
description: Distinguish GitHub account integration status from Git remote and private-repository authorization.
---

An Active GitHub integration confirms an account connection, not that the project’s Git remote is usable or that a particular private repository is accessible.

**Why:** A connected account can answer identity requests while a repository read returns Not Found and its private repositories remain unavailable. Treat that as ambiguous repository access, not proof that the user has failed to connect GitHub.

**How to apply:** Check the authenticated repository result and the workspace Git pane separately. Do not ask the user to reconnect an already healthy integration or push a broad local history without verifying repository access and visibility.