# Curated hotel results

## Goal and hypothesis
Help an assumed signed-in travel publisher identify a hotel/topic opportunity
without first completing a topic or destination funnel. Retain Curacity’s
image-led discovery, hotel identity and topic-specific distinguishing detail.
The proposal changes entry behavior and timing hierarchy, not the brand.

## Reference
`Reference.tsx` mounts extracted `Header`, `UniversalSearch` and `ResultCard`
implementations with original discovery CSS and tokens. The sandbox adapters
use three hotels from the existing fictional catalog, local state, simplified
sample search, disabled publisher-history filtering, and no-op navigation.
It is a component reference, not a copy of the live application's entire catalog.
The original results markup is retained in `_extracted-results.txt` for context.
Main application code, routing, persistence, authentication and other canvas
designs must remain untouched.

## Constraints
- Opportunity identity is a hotel/topic pair, not just a hotel.
- Repeated hotels demonstrate independently timed opportunities.
- Save for later is hotel-wide; expressing interest is opportunity-specific.
- Both interactions are session-only prototypes, never reservations,
  commitments, messages, drafts or database writes.
- Large photography must match the topic; synthetic hotel claims and illustrative
  imagery must not appear to be verified inventory.
- Keep the established Curacity logo, indigo/orange tokens, Poppins/Inter/Space
  Grotesk typography and rounded controls.
- Optional topic/destination filters may narrow results and must be resettable.

## Timing decision intentionally open
The proposed view demonstrates **fixed illustrative calendar windows**, anchored
to a sample planning date of October 23, 2026. Expected publication is shown
approximately 2–3 weeks later. Interest actions do not recalculate dates.
Whether publication should instead be relative to expressing interest is
unresolved. Neither the dates nor this demonstration establish a business rule.

## Review
Compare direct-entry effort, topic-relevant imagery, hotel recognition, the two
timing signals, save/interest distinction, and readable small-screen reflow.
Desktop and phone canvas views mount the same responsive proposal component.
