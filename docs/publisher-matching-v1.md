# Publisher matching v1 — proposal for review

**Status: DRAFT, NOT APPROVED. Prepared 7 December 2026.**

This is a proposal and fictional sample data, not an enabled algorithm. All seven preference profiles, coverage examples and demo classifications below are **fictional**, including preferences attributed to Luxury Columnist. They do not assert any publisher's actual editorial policy or any hotel's official class.

## 1. Start with the existing hotel plan

Take one hotel's **already-planned, active catalog topic** and evaluate each publisher brand against it. Do not generate topics, add topics to the hotel, change annual allocations, choose release dates, change awards, change curated recipients, or assign an article. A catalog association alone is not permission to create a planned offer.

The proposed result is an advisory row: **Recommend**, **Not eligible**, or **Needs review**, with named reasons and evidence. There are no weights, match percentages, AI inferences, recommendation-lift calculations, or automatic recipient updates. Preserve the authored topic order; display brands alphabetically within each result group, not by invented fit strength.

Nothing in this document changes current application behavior. In particular, today's portfolio “Eligible” means a recorded recipient match, not this proposed evaluation.

## 2. What exists, and what must be supplied

Inspected the local prototype and the checked-out Vista reference repository, not a live database or external integration. Schema support does not establish that records are populated, verified, or complete.

| Input | Prototype evidence | Vista reference evidence | Gap before implementation |
| --- | --- | --- | --- |
| Publisher identity | `src/hotel-discovery/curatedOpportunities.ts`: seven brand IDs, names, summary focus and topic lists | `packages/db/src/schema.ts`: organization tree, brand organizations and creator profiles per user/organization | Explicit prototype-brand to Vista-brand identity crosswalk; parent publisher group is not the cooldown key. Legacy preview publisher IDs are a different namespace. |
| Planned topics and recipients | `hotelTopicPlanning.ts`: illustrative configurations and authored/sample suggestions. `planningOpportunities.ts`: slot-topic offers, recipients and release rules | `schema.ts`: `topics`, `assetTopics`, `creatorTopics`; hotel priorities and creator topic interests | Existing associations are useful inputs, not proof of an annual planned offer or a brand's approved focus preferences. Reconcile stable topic IDs, including prototype hyphens versus Vista taxonomy IDs/slugs. |
| Geography | `catalog.ts` and `geography.ts`: hotel destination IDs and explicit ancestry, including cities, states, countries, territories and travel areas | `schema.ts`: `places`, `creatorMarkets`; hotel `place_id` in dimensions, described in `openspec/specs/hotel-matching/spec.md` | Brand-scoped worldwide/selected mode, verified hotel membership, and place-ID crosswalk. Vista's creator-level empty-market-means-anywhere is not an approved brand default. |
| Hotel category / class | `propertyReference.ts` leaves market class unverified for the four real reference properties; “Luxury hotel” or “Boutique hotel” presentation text is not classification | `packages/core/src/hotel-matching.ts`: nullable competitive tiers `luxury`, `upscale`, `midscale`, property types, and a chainscale-to-tier helper; hotel dimensions support `tier` | Provenance-bearing chainscale and an approved crosswalk to the screenshot's five categories. The three tiers lose distinctions; they cannot reconstruct five categories. |
| Editorial preferences | Brand summaries and topic lists only; screenshot is UI vocabulary, not saved authoritative policy | `creatorTiers`, `creatorMarkets`, `creatorTopics` describe creator preferences, not this complete brand contract | New brand-scoped category/focus/tone preferences, version/audit fields, repeat months, explicit all modes and review of “Other” text. |
| Published coverage | `awardedActivationModel.ts`: brand ID, hotel via opportunity, URL, receipt time and optional `launchDate`; `contentModel.ts`: legacy `actualDate`, hotel arrays and delivery-only rows | `schema.ts`: `hotelCoverage` has hotel asset ID, URL, source text, nullable timezone-aware `publishedAt`, separate `discoveredAt`; `hotelCoverageTopics` tags topics. `packages/db/src/hotel-coverage.ts` records/reads coverage | Verify original-date semantics and evidence; stable publishing-brand attribution is not supplied by `source` text. Explicit history completeness, reconciliation, and reviewed hotel links are needed. No complete brand-hotel cooldown ledger was established by this inspection. |
| Active commitments | Awards, legacy unfinished projects, slot reservations; `adminArticleProjection.ts` and `publisherPortfolioModel.ts` project them | Inspected matching/coverage structures are not proof of a unified commitment feed | Read-only, deduplicated brand-hotel commitment view, separate from published history. |

Vista paths above are relative to `.local/reference-repos/VistaWebApp/`; prototype paths after the first row are relative to `src/hotel-discovery/`. These are inspection references, not dependencies of the deliverable.

**Do not reuse misleading derived fields:** `contentModel.ts`'s legacy history helper can label URL-delivery `recordedAt` as the history date; that is not an original publication date. `adminArticleProjection.ts` may choose one hotel from multi-hotel legacy work and mark delivery-only work published. Its `planningEligible` flag concerns allocation, not resolved coverage identity. Neither projection is an authoritative cooldown ledger. Vista `discoveredAt`, prototype Last content update, URL receipt, planned delivery, and award dates must never substitute for original publication.

### Classification is not a star rating or subscription tier

- **Chainscale** is a sourced market classification, such as Upper Upscale. Keep its original value, source and verification state.
- The screenshot's **five editorial hotel categories** are a proposed separate normalized field. Ultra-Luxury and Select-Service / Value are not universally standardized chainscale labels.
- Stars, awards, amenities, room prices, marketing copy and brand reputation do not establish that field. Neither do Vista **Select / Premier / Elite** subscription tiers and their article entitlements.
- Vista's competitive tier helper maps Luxury to `luxury`, Upper Upscale and Upscale to `upscale`, and lower scales to `midscale`. Do not reuse that lossy helper as a five-category classifier.
- A possible future crosswalk could map verified Upper Upscale to Premium / Upper Upscale and verified Upscale to Upscale. Luxury versus Ultra-Luxury and the boundaries of Select-Service / Value still need explicit policy and evidence. No crosswalk is approved here.
- Until that policy and official classification evidence exist, class is **unknown**, not guessed. Even a profile selecting all five categories does not convert an unclassified property into a classified one. The safe draft outcome is Needs review.

## 3. Screenshot vocabulary

Source: `attached_assets/image_1796659265790.png`, inspected directly.

**Geography:** “All destinations” includes worldwide coverage. Otherwise select a city, region or country using place identities. The screenshot's local sample of 50 places is not a complete geocoder. A missing place is not evidence the hotel is outside the market.

**Exactly five category choices:** Ultra-Luxury; Luxury; Premium / Upper Upscale; Upscale; Select-Service / Value. “All categories” explicitly includes every listed category. “Other category (optional)” is review text, not a sixth normalized choice.

**Focus areas / Publisher interests:**

1. Food, Drink & Nightlife
2. Wellness & Retreats
3. Outdoor Adventure & Sports
4. Design, Culture & Unique Stays
5. Luxury Travel
6. Affordable Travel & Value
7. Family & Multigenerational Travel
8. Romance & Celebrations
9. Beaches, Resorts & Secluded Escapes
10. Business Travel, Meetings & Groups
11. Cruises & Yachting

“Other interests” remains unstructured review text until mapped explicitly. It never silently becomes a catalog topic.

**Editorial voice:** choose **one to three** of Authoritative, Witty, Aspirational, Practical, Personal, Local insider.

## 4. Fictional brand profiles

Every row is an authored demonstration, not a factual preference or replacement for current brand topic lists. Selected geographies use OR; selected categories use OR; at least one relevant mapped focus must overlap. Focus alone never supplies a missing geography or class.

| Brand | Geography | Categories | Focus areas | Tones | Repeat months |
| --- | --- | --- | --- | --- | --- |
| Luxury Columnist | Worldwide | Ultra-Luxury; Luxury; Premium / Upper Upscale | Luxury Travel; Food, Drink & Nightlife; Design, Culture & Unique Stays; Wellness & Retreats | Authoritative; Aspirational | 6 default |
| Open Air Journal | North America; Europe | All five | Outdoor Adventure & Sports; Beaches, Resorts & Secluded Escapes | Practical; Personal | 6 default |
| Table Notebook | United States; France; Italy; Spain | All five | Food, Drink & Nightlife | Local insider; Authoritative | 3 override |
| Design Dispatch | Worldwide | Luxury; Premium / Upper Upscale; Upscale | Design, Culture & Unique Stays | Authoritative; Personal | 6 default |
| City Weekender | New York City; London; Barcelona | Premium / Upper Upscale; Upscale; Select-Service / Value | Design, Culture & Unique Stays; Food, Drink & Nightlife; Affordable Travel & Value; Business Travel, Meetings & Groups | Witty; Practical; Local insider | 6 default |
| Slow Stays | Europe; Caribbean | Luxury; Premium / Upper Upscale; Upscale | Wellness & Retreats; Romance & Celebrations; Beaches, Resorts & Secluded Escapes | Personal; Aspirational | 12 override |
| Wellness Notes | Worldwide | Luxury; Premium / Upper Upscale; Upscale | Wellness & Retreats | Practical; Authoritative | 0 override demonstration |

Zero is deliberately included to expose the policy choice, not to recommend disabling repeat protection in practice.

### Explicit draft topic-to-focus map

This is a versioned, human-reviewed proposal for existing prototype catalog topics, not keyword matching. It does not add any topic to any hotel.

| Existing topic IDs | Relevant screenshot focus |
| --- | --- |
| `fine-dining`, `rooftop-bars`, `farm-to-table`, `wine-country` | Food, Drink & Nightlife |
| `wellness`, `urban-retreats` | Wellness & Retreats |
| `adventure`, `mountain-retreats`, `sustainability` | Outdoor Adventure & Sports |
| `architecture`, `arts-culture`, `boutique`, `historic`, `art-hotels` | Design, Culture & Unique Stays |
| `romantic` | Romance & Celebrations |
| `beachfront`, `notable-pools`, `waterfront` | Beaches, Resorts & Secluded Escapes |

The sustainability mapping is particularly provisional: approve its editorial relevance, not an environmental claim. This map is about the planned topic, not every amenity at the hotel. Example: a dining plan does not pass Wellness Notes merely because the hotel also has a spa.

Luxury Travel, Affordable Travel & Value, Family & Multigenerational Travel, Business Travel, Meetings & Groups, and Cruises & Yachting have **no mapped topic in this initial map**. Selecting one does not match every topic at a luxury/value/business hotel. An explicitly reviewed topic mapped only to other focuses gives Not eligible; a new or unresolved topic mapping gives Needs review. No new catalog topics are invented to fill gaps.

Tone adds editorial context only: “An authoritative, aspirational treatment could emphasize the architectural story.” A practical or witty preference cannot reject a hotel. Missing/invalid tone preferences require profile review, not a claim that hotel tone mismatches. A future tone exclusion needs separately approved hotel/topic tone metadata and rules.

## 5. Deterministic decision table

Evaluate all applicable checks and return every known reason in this order: identity/plan, geography, class, focus, repeat coverage, data quality, commitments, tone context. Final status precedence: **any definitive exclusion → Not eligible; otherwise any required unknown/conflict → Needs review; otherwise Recommend**. Preserve review warnings even when a known exclusion determines the status.

| Check | Pass | Definitive exclusion → Not eligible | Required unknown → Needs review |
| --- | --- | --- | --- |
| Identity and plan | Stable hotel and brand IDs; topic is active and already planned for that hotel | Confirmed topic absent from the plan or retired: “This topic is not an active planned offer.” | Missing/conflicting ID or unreadable plan; do not evaluate a guessed identity |
| Geography | Worldwide plus known hotel location; or hotel equals/is descendant of any selected place | Verified location and complete ancestry outside every selected place: “Hotel is outside this brand's selected geographies.” | Unresolved location, incomplete ancestry, unknown place ID or selected mode with empty list |
| Class | Verified normalized category is one of selected values, or all mode | Verified category outside selected set: “Hotel category is not selected by this brand.” | No official classification/crosswalk; invalid selection or unreviewed Other |
| Focus for this planned topic | Nonempty intersection of brand focuses and the topic's explicit map | Resolved map with no overlap: “This planned topic does not map to this brand's focus areas.” | Missing/unreviewed mapping, no focuses, unknown focus IDs or unresolved Other interests |
| Published repeat coverage | No confirmed dated coverage inside the window and history certified complete for this pair and period | Any confirmed coverage inside window: “This brand published this hotel on [date] within its [N]-month window, on [topic or topic not recorded].” | Missing/ambiguous dates, future dates, identity conflicts, inaccessible or uncertified history |
| Current assignments | None affecting this brand-hotel or already-committed slot | No additional coverage exclusion; this is not publication history | Active commitment: “Already assigned: review the existing commitment before another recommendation.” Show brand, hotel, topics, slot and due date separately |
| Tone | Valid one-to-three tones; append suggested framing | Never an exclusion in v1 | Missing/invalid profile tones require editorial setup review, not inferred tone fit |

Worldwide and all-category modes must be explicit, not inferred from empty arrays. Selected sets must be nonempty. Repeat months must be a nonnegative safe integer; null/missing inherits six, zero is an intentional override, negative/fractional/invalid values require review. Unknown brands never inherit another brand's preferences. Invalid evaluation dates require review.

### Geographic membership

Match by stable place IDs and explicit ancestry, never by substring or city name. A New York City hotel matches New York state, United States and North America. A London hotel does not match New York City. Caribbean is a geographic region, not a country. The prototype puts Puerto Rico under Caribbean; a mainland United States branch does not include it implicitly. If a brand wants all US jurisdictions, define explicit territory membership or choose Puerto Rico as well; do not guess political containment from this browsing hierarchy. Selected overlapping places count once. Resolve missing ancestry and cyclic/invalid graphs before allowing a pass.

## 6. Cross-topic repeat coverage policy

### Identity, dates and boundary

**Proposed default:** evaluate at recommendation time, using the actual supplied evaluation instant, converted to an **America/New_York** calendar date `E`. Persist the instant, timezone, derived date and preference/map versions in the explanation. Never depend on a reviewer's browser timezone.

Default exclusion key: **stable publisher-brand ID + stable hotel ID**, across **all topics, authors, article types and channels of that brand**. Do not include topic ID in this key and do not block sibling brands merely because they share a parent publisher organization. A rename keeps its ID; mergers/brand reassignment need an explicit audited identity policy.

For effective repeat months `N > 0`, compute `C = E minus N calendar months`, clamping the day to the last valid day of the target month. Block a confirmed original publication date `P` exactly when **`C < P <= E`**. This proposal treats the exact cutoff date as eligible again; today is included. It is not a rolling 180-day or approximate six-times-30-day rule.

Use valid Gregorian calendar dates, including leap years. Subtract the whole month count directly from E, then clamp once; do not repeatedly subtract one month, which can drift. Reevaluate using E rather than assuming `P + N months` is always the inverse at month-end.

For the worked examples: evaluation instant **2026-12-07T17:00:00Z**, E **2026-12-07** in America/New_York, default C **2026-06-07**. A recommendation today is blocked by a publication on 8 June through 7 December, regardless of planned publication month. On 7 June it is outside the draft open-left interval.

**Original publication date only:** store source evidence identifying the first publication, not last modified, re-recorded, rediscovered, award or URL-receipt time. Timestamped publication evidence must include an offset/zone and be converted into the evaluation timezone. Example: `2026-06-08T01:00:00Z` becomes 7 June in New York, exactly the cutoff and therefore outside the window; `2026-06-08T05:00:00Z` becomes 8 June and blocks.

For date-only evidence, record its source calendar/timezone. Accept it as canonical only if confirmed in the chosen New York calendar or manually verified to the correct canonical date. If a different or unknown source timezone could change the day, require review, especially at the boundary; never parse an unzoned date through browser-local time. Existing date-only launch dates need this provenance check before automated use.

### Unknowns, overrides and planned-date alternative

- **Known dated coverage wins:** one confirmed in-window row blocks even when another row lacks a date. Keep the undated warning too.
- **Unknown history is not no history:** empty storage, missing imports, failed reads, ambiguous dates, unclear brand/hotel links, or a lack of completeness confirmation gives Needs review unless a definitive exclusion already applies. Require an audited statement that this pair's history is complete through E over the queried window, including resolution of relevant undated records. A current monitoring feed alone does not prove earlier coverage absent.
- **N = 0:** deliberately disables the dated-repeat exclusion, including coverage today. It does not waive identity, original-date integrity, history availability, future-date validation or active-commitment checks. A clean, complete, known history can pass despite yesterday's publication; missing/ambiguous history still needs review. This conservative zero-month policy requires approval.
- A missing/null override uses six; Slow Stays' twelve and Table Notebook's three use the same arithmetic. Explanations must show effective N and whether default or override.
- A supposedly already-published row dated after the evaluation instant/date is inconsistent. Do not count it as past coverage, silently ignore it, or convert it into an assignment. Return Needs review pending correction; if it is really scheduled work, show it as an active commitment. A timestamp later today than the evaluation instant is also future evidence.
- No automatic expiration of an undated warning. A known old dated row can be outside the window, but an undated row cannot be assumed old.
- **Explicit alternative, not default:** evaluate against a selected future planned publication date. That would change the result and must show its evaluation basis prominently, retain known active assignments, query history completeness as of the observation time, and recheck on actual recommendation/assignment/publication as approved. Future completeness cannot be certified today. Do not quietly evaluate today’s recommendation against its planned delivery month. This alternative is not specified for launch approval here.

### URLs, multi-hotel articles and current commitments

Proposed ingestion contract, not an application change:

1. Validate HTTP(S); retain original URL and evidence. A conservative normalized identity lowercases host, removes fragment and default port, and removes only known tracking parameters (`utm_*`, `gclid`, `fbclid`), sorting remaining query parameters. Preserve path case, trailing slash, scheme and meaningful query parameters unless reviewed canonical/redirect evidence establishes equivalence. No network canonicalization is performed by this proposal.
2. Deduplicate coverage observations by **brand ID + hotel ID + canonical article identity**. Topic tags are attributes, not part of the key. Different-topic rows for the same article do not restart the original publication date. Conflicting dates need source reconciliation, not “take the latest.”
3. One article can have many explicit hotel links. Once coverage is confirmed, each hotel gets its own link and cooldown check, while the article remains one article. Never merge two hotels because they share a URL, merge two brands because they share a host, or infer the publishing brand from parent organization/domain alone. Shared URL/brand attribution conflicts require review; confirmed separately attributed coverage remains separate per brand.
4. Unresolved multi-hotel records are retained in a review queue, not silently assigned to the first hotel and not used to allocate annual capacity. Flag all known possibly affected brand-hotel pairs as Needs review until editorial coverage links are confirmed. Confirmed per-hotel coverage links can be used for repeat checks independently of unresolved payable/annual allocation; this proposal does not decide multi-award article policy.
5. Distinguish unreadable history from a verified complete empty history. Link duplicate award/legacy/monitoring observations before counting history. Retain provenance rather than deleting conflicts.
6. Show current assignments in a separate list. For this brand-hotel across topics, an active assignment gives Needs review to prevent a duplicate commitment. A committed planned slot is never reopened. Another brand's unrelated hotel assignment is context only unless it occupies the same slot. Cancelled work is not publication and is not an active commitment. Moving work between topics cannot evade either check.

## 7. Side-by-side worked examples

All hotel categories, history and preferences in these examples are **fictional scenario inputs**, not sourced classifications or real coverage. “Mercer” means fictional catalog hotel `mercer-house`, New York City; normalized category **Upscale**, already-planned `fine-dining`, `architecture`, `wellness` and `boutique` topics for the scenario. Every case is independent, with complete verified history and no commitments unless a change is stated. The baseline uses Design Dispatch, `architecture`, E = 7 December 2026. Other eligibility gates pass unless explicitly stated.

| Case | Input or change from baseline | Decision | Plain-language explanation |
| --- | --- | --- | --- |
| Passing pair | Mercer × Design Dispatch × architecture; no prior coverage | Recommend | Worldwide, Upscale selected, Architecture maps to Design, Culture & Unique Stays, and no repeat coverage. |
| Wrong geography | Mercer × Slow Stays × wellness | Not eligible | New York City is outside Europe and Caribbean. Wellness and category pass. |
| Wrong class | Mercer × Luxury Columnist × architecture | Not eligible | Fictional Upscale category is outside this brand's three selected categories; geography and topic pass. |
| Unrelated topic | Mercer × Wellness Notes × fine-dining | Not eligible | Planned Fine Dining maps to Food, Drink & Nightlife, not Wellness & Retreats. Its other spa topic does not rescue this pair. |
| Tone context | Mercer × City Weekender × architecture | Recommend | NYC, Upscale and Design focus pass. Witty/Practical/Local insider suggest approachable local framing; there is no hotel tone exclusion. |
| Recent different topic | Baseline plus Design Dispatch covered Mercer on `boutique`, 2026-10-12 | Not eligible | This brand covered this hotel within six months. Changing to architecture does not bypass it. |
| Different brand, same hotel | City Weekender × Mercer × architecture; only Design Dispatch covered Mercer on 2026-10-12 | Recommend | Design Dispatch's history does not block City Weekender, even if a parent group were shared. |
| Per-brand shorter window | Mercer × Table Notebook × fine-dining; that brand published Mercer on 2026-08-15 | Recommend | Three-month override has C = 2026-09-07; August is outside it. Under six months the same date would block. |
| Per-brand longer window | Fictional hotel H-EU in Florence, Upscale, planned wellness × Slow Stays; P = 2026-02-10 | Not eligible | Twelve-month override has C = 2025-12-07, so February blocks; a six-month default would not. H-EU is a scenario alias, not a new catalog entry. |
| Zero-month override | Mercer × Wellness Notes × wellness; known P = 2026-12-06 | Recommend | Explicit zero disables dated repeats; all integrity/completeness checks pass. |
| Unknown classification | Baseline with official category unknown | Needs review | Obtain classification and approved crosswalk; do not infer from hotel reputation or architecture. |
| Unknown publication date | Baseline with confirmed Design Dispatch/Mercer URL but original publication date null | Needs review | URL receipt on 2026-12-01 is not the original publication date. |
| Current assignment only | Baseline with Design Dispatch already assigned Mercer's boutique article, no publication | Needs review | Review the existing commitment before recommending another topic. It is not six-month published coverage. |
| Real property boundary | Aman New York × Design Dispatch × already-planned architecture; official category unavailable | Needs review | Reference facts do not verify market class. Any separate fictional demo class cannot override that unknown in real-data evaluation. |

## 8. Boundary acceptance scenarios

These are expected outcomes for future implementation tests, not an implemented matcher. Except where noted, all other gates pass, history is complete and N = 6.

| Scenario | Expected outcome |
| --- | --- |
| E 2026-12-07; P 2026-06-06 / 06-07 / 06-08 | Recommend / Recommend / Not eligible respectively: cutoff is open-left. |
| E 2026-12-07; P today with no future timestamp | Not eligible: today is included. |
| E 2026-08-31; subtract six months | C = 2026-02-28; P February 28 passes; March 1 blocks. |
| E 2028-08-31; subtract six months | Leap-year C = 2028-02-29; P February 29 passes; March 1 blocks. |
| E 2026-03-31; N = 1 | C = 2026-02-28, not March 3 or a 30-day approximation. |
| E 2026-12-07; N = 12 | C = 2025-12-07; cross-year subtraction retains day. |
| Evaluation 2026-12-08T02:00:00Z | E remains December 7 in New York, regardless of browser timezone. |
| P timestamp 2026-06-08T01:00:00Z versus 05:00:00Z | June 7 passes versus June 8 blocks in New York. |
| Date-only P near cutoff with unknown source timezone | Needs review; cannot choose the day silently. |
| E December 7, planned delivery March 2027, P October 12 | Not eligible now; do not use March to make it pass today. |
| P December 8 at E December 7, or P later than today's evaluation instant | Needs review; invalid already-published future record. |
| One undated row plus a confirmed October 12 row | Not eligible with an additional unresolved-date warning. |
| No rows, but unavailable/unconfirmed history | Needs review, not Recommend. |
| Complete reviewed empty history | Recommend, if other gates pass. |
| N absent/null versus zero | Six-month default versus explicit disabled dated-repeat rule; zero is not replaced by six through a truthy default. |
| N = 0 with undated row, future row or missing history certification | Needs review. |
| N negative, fractional or invalid; evaluation date invalid | Needs review with configuration error; do not silently substitute a permissive value. |
| Duplicate URL differing only by fragment/known tracking parameters, same hotel and brand | One observation group; preserve original date and union confirmed topic tags. |
| Same URL, confirmed two hotels | Two coverage links; evaluate each hotel's cooldown separately, one article identity. |
| Same URL, unresolved hotel or brand attribution | Needs review for possibly affected pairs, no first-hotel or parent-group inference. |
| Same hotel, two confirmed different brand IDs under one group | Only the brand with its own recent coverage is blocked. |
| New/unreviewed topic map; valid but nonoverlapping mapped topic | Needs review; Not eligible respectively. |
| All categories + unknown hotel class; worldwide + unknown hotel location | Needs review, not an inferred fact. |
| Known wrong geography plus unknown original publication date | Not eligible with both the geographic exclusion and date-review warning. |
| Same brand-hotel active assignment on another topic | Needs review, separately displayed; no invented publication date. |
| Selected mode with empty values; four tones; unreviewed Other | Needs review until profile configuration is repaired. |

## 9. Structured appendix

Companion file: [`publisher-matching-v1.samples.json`](publisher-matching-v1.samples.json).

It is **fictional, documentation-only**, not a seed/import file and not referenced by application code. It includes exact screenshot vocabulary, geography/category modes, all seven profiles, tone selections, cooldown default/overrides, explicit topic mappings, separate fictional hotel classification overlays, and a proposed coverage/history contract. It uses prototype IDs for readability; production UUID crosswalks are not invented.

`geography.mode = worldwide` and `hotelCategories.mode = all` use empty ID lists intentionally; the mode, not emptiness, carries meaning. `selected` requires nonempty valid IDs. Null `repeatCoverageMonths` means inherit six. Focus lists contain one or more controlled IDs, tones contain one to three unique controlled IDs. No profile is approved for live use.

Demo overlays must be loaded only in an explicit fictional scenario context, never as fallback classification for real properties. In particular Aman New York's real official class remains unknown while a separately named demo scenario may posit Luxury. That scenario is not evidence.

## 10. Decisions required before implementation

1. Approve or revise the three-outcome table, definitive-exclusion precedence, conservative all-mode unknown handling, and advisory-only placement. Who reviews unresolved rows, and where?
2. Obtain actual brand consent/preferences; approve brand-level ownership versus creator profiles and the mapping to Vista brand IDs. Resolve legacy publisher IDs without matching by display name.
3. Approve the exact topic-focus map, especially sustainability, and handling for focuses with no corresponding planned topics. Do not silently broaden Luxury Travel to all luxury-hotel topics.
4. Identify the authoritative hotel-class provider and approve the five-category crosswalk, especially Ultra-Luxury versus Luxury and Select-Service / Value. Decide what official verification and freshness mean.
5. Approve default six months, brand-specific overrides (including whether zero is allowed), open-left boundary, single-clamp month arithmetic, New York timezone and recommendation-time evaluation. Planned-date evaluation remains a separate alternative.
6. Define coverage completeness and source precedence, original-date evidence, date-only timezone verification, correction audits, URL canonicalization and syndication rules. A nullable timestamp or source label alone is insufficient.
7. Approve coverage inclusion for supporting hotels/mentions, confirmed multi-hotel links and ambiguous brand attributions, without conflating this with annual allocation or multi-award payment rules.
8. Approve current-assignment review behavior and brand rename/merge history treatment. Do not automatically clear existing commitments.

**Approval of this document would approve a specification only.** Application implementation, live preference entry, migration, matching enablement and changes to curated recipients require separate explicit authorization. No Coda writes, GitHub issues, authentication, production migrations or external integrations were performed.
