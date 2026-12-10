---
name: Legacy planning provenance
description: Do not infer system ownership or publication consent from empty legacy planning fields.
---

Absence of edits is not evidence that an old planning reservation is system-owned.
Unknown provenance must preserve its existing lifecycle state, particularly staff
drafts and cancellations.

**Why:** A cancelled bonus reservation can have the same empty fields as a new
system default, while its associated grant is already retired. Treating that
shape as publication consent can both reopen cancelled work and invalidate the
whole saved annual ledger.

**How to apply:** Require positive provenance before automatically opening a
reservation. Keep withdrawn history unchanged, and include persistence/reload
cases when extending initialization policies.

Changing non-binding interest into a binding claim policy does not authorize
extending any previously saved staff cutoff, whether earlier or later than the
new default. Preserve it as an override unless staff explicitly review it.

**Why:** Replacing an earlier cutoff creates eligibility staff never approved.

**How to apply:** Treat existing nonempty legacy cutoffs conservatively during
migration, and test closure after an earlier cutoff through persistence/reload.
