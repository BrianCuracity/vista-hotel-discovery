---
name: Curacity brand continuity
description: Brand requirements take precedence over general editorial styling prompts.
---

The user requires the new discovery design to still follow the Curacity design
system. A new layout or a broad editorial brief does not authorize a different
visual identity.

**Why:** The user corrected the new discovery prototype after it adopted serif
type and a separate green/parchment palette instead of Curacity's saved system.

**How to apply:** Retrieve the saved "Curacity Design System" template when
restyling this project and use it as the visual source of truth. Preserve the
requested discovery behavior and reference experiences; do not introduce a
parallel brand theme because a general prompt suggests a different visual style.

## Adapting the saved system in the discovery prototype

Use the donor's actual components and examples as the reference, but do not
import its global theme stylesheet directly into the existing discovery app.

**Why:** The two themes use overlapping variable names with incompatible value
formats (HSL channels versus ready-to-use colors). A global import can break
unrelated publisher screens. Local, scoped adaptations keep design alignment
separate from a theme migration.

**How to apply:** Reuse scoped controls and treatments for incremental changes.
A future shared-package integration must isolate theme variables and verify both
publisher and admin screens rather than replacing global tokens incidentally.

## Mission Control navigation scope

Match the supplied navy Mission Control navigation reference from the publisher
profile project. Activation Scheduler and Vista AI Topics are the only working
sidebar destinations; other reference entries are placeholders. Email Templates
belongs in the top header beside the Publisher / Curacity Admin switcher.

**Why:** The user requested shared navigation styling across Curacity projects
without adding functionality for the other admin modules.

**How to apply:** Keep the existing taxonomy screen under the Vista AI Topics
label and preserve activation subviews. Do not add placeholder routes or move
Email Templates back into the sidebar.

## Readable typography

Curacity alignment must not reproduce tiny text. Use 16px for publisher body
copy and controls, and at least 14px for supporting labels, citations and notes,
including on phones.

**Why:** The user repeated that the Curacity Design System must be followed and
that there should be no font sizes that are really small after the factual
reference sections were added.

**How to apply:** Preserve hierarchy through weight, spacing and color rather
than shrinking metadata. Check computed sizes, including legacy overrides and
mobile styles, rather than relying only on newly declared CSS.

## Hotels is the sole discovery grouping

Use Hotels as the only discovery grouping. Keep an Express Interest action and
the Express interest by deadline on the hotel placard. Where a hotel has several
eligible topic/month offers, make the specific offer clear before saving interest.

**Why:** The user explicitly replaced the earlier three-view requirement with
“make the Hotels grouping be the only option” and asked to keep Express Interest
on the placard.

**How to apply:** Do not reintroduce Topics or Hotel/Topic combo view pickers.
Preserve hotel detail, topic-specific facts, and assignment-aware interest behavior.
Keep the hotel topic/month picker inside the Express Interest modal, not on the
placard.

**Why:** The user explicitly moved topic selection into the expression-of-interest
step to simplify hotel cards.

## Publisher hotel-profile presentation

Keep the hotel name and city outside the photo area, above the approved five-image
collage. Follow it with compact matched-topic facts and the real interest action;
omit topic image chips, topic number badges, and publication-window copy.

**Why:** The user chose the collage direction and corrected removal of the hotel
identity entirely: removing an image overlay did not mean removing the identity.
They want a short factual explanation of topic relevance, not promotional copy.

**How to apply:** Preserve readable type and source-backed facts; retain source
records and writer resources below without adding source-link clutter to topic cards.

## Selective emphasis in property facts

Use regular-weight descriptions in At a glance. Reserve bold for category/field titles, key metrics and deliberately selected venue names; do not bold entire fact paragraphs.

**Why:** The user said uniform bold copy made the reference unhelpful and explicitly asked for selective emphasis.

**How to apply:** Maintain clear hierarchy without shrinking body text. Keep qualifiers, explanations and unknown values regular weight, and avoid automatically emphasizing every proper noun.
