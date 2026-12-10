---
name: Requirement and story boundaries
description: How to avoid mechanical one-to-one decomposition in Curacity's opportunity pipeline
---

An Approved requirement means the product capability is necessary; it does not mean stories must exist immediately. Avoid forcing a one-to-one mapping between requirements and stories. A requirement describes the observable capability; draft separate stories only when there are distinct, testable triggers and outcomes. Do not split a shared behavior merely to increase story count or combine unrelated behaviors merely to reduce it.

**Why:** The user explicitly distinguished requirement approval from story creation and prefers a lightweight structure that preserves a real difference between the two levels.

**How to apply:** For card information, first agree on the capability and information hierarchy, then decide whether the at-a-glance view and on-demand details warrant separate stories. Keep publisher eligibility, geographic/topic browsing, and visual/media rules in their own requirements instead of copying their acceptance criteria into the card stories.

On an opportunity card, “Other topics” means other hotel–topic opportunities Curacity curated for the same publisher, not all topics in the hotel catalog.

**Why:** The user chose this boundary so a publisher does not mistake uncurated hotel topics for additional opportunities for their brand.

**How to apply:** Derive the card's cross-references from the active publisher's curated set; do not display uncurated hotel topics under the “Other topics” label.

The on-demand opportunity detail should ultimately address both what a hotel offers on its topic and its position relative to other hotels on that topic. For the first increment, show the descriptive topic context only; defer the hotel-to-hotel comparison.

**Why:** The user wants both kinds of context eventually but explicitly deferred comparison until later rather than supplying or calculating it in the first increment.

**How to apply:** Exclude comparative hotel positioning from the first increment's card requirement and stories. Revisit its source and comparison basis when scoping later work; do not treat the supplied deck-ordering lift estimate as a substitute for this context.