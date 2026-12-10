# Hotel-Publisher Topic Matching Game

This imported repository initially contained only a README. The prototype uses a lightweight React, TypeScript, and Vite web app with local data; no external service or secret is required for the frontend.

## Run

- Install packages with `npm install` if needed.
- Run `npm run dev` to serve the web app on `0.0.0.0:5000`; the **Start application** workflow runs this for Replit Preview.
- Run `npm run build` to type-check and produce a production bundle in `dist/`.

The primary prototype now follows the supplied premium hotel-discovery brief:
`/` is the discovery homepage; `/discover` supports topic, destination, hotel,
and combined searches using shareable query parameters. `/topics`,
`/destinations`, `/hotels/:id`, `/saved`, and `/profile` support that experience.
Its 20 fictional hotels and topic facts are explicitly illustrative, not verified
claims about real properties. Saved hotels persist in this browser only.

`/content` is My Activations with In progress and Past activations tabs.
`/content/new` also shows this award-led workspace; hotel seed parameters do not
create work. Award detail shows its hotel/topic, requirement publication window
and due date, and a live-article URL input. Recording a valid public HTTP(S) URL
completes the award without a title, content type, hotel reconfirmation, factual
check, or required actual-publication-date form. Launch date is optional and is
never inferred from URL receipt. New-activation notices remain distinct from
interest signals. One article is one payable deliverable regardless of hotel count.
Award simulation is explicitly browser-local demonstration only, not allocation.
The optional factual-check demonstration uses fixed source examples; it does not
analyze, save, or transmit pasted drafts and does not provide editorial approval.

`/content/new?draft=:id` and older `/content/:id` links show read-only saved
records, not the retired Gathering hotels/purpose-first editor. Profile-scoped
records and unassigned pre-profile ideas remain accessible without assigning new
ownership. Other publishers' records are hidden, including on direct URLs.
Missing award information or requirement timing is explained, never invented
from planned dates or interest/award timestamps. Published URLs and history stay
unchanged. Earlier records use the existing preview publisher identity; awards
use the selected publishing brand. Neither is authenticated authorization.
Invalid stored data is not overwritten; failed writes do not commit actions.
Saved Hotels remains a grouped bookmark collection without article/hotel
selection controls. PDP save prompts and Saved Hotels link to My Activations
without creating drafts or awards.
Content storage version 2 retains the existing key and safely decodes version 1's
single draft into an independent piece without changing existing projects. Legacy
claimed records retain their existing active coverage commitments as read-only
records; uncommitted old drafts are not active coverage.
Changes re-read and validate the latest browser storage before writing. Stale
tab actions stop with a notice instead of restoring an already started draft or
overwriting newer project data; this is local data-loss protection, not shared
publisher coordination.

The original real-property prototype remains available at `/reference`, with
its full review deck, regional map, topic picker, and in-session shortlist.
Publication preview is available at `/reference/admin`; `/admin` also remains
supported. Keep this original experience available for comparison. Its data and
review state are separate from the new fictional discovery catalog.

Use **topic** for catalog-backed hotel associations. A Feature/Profile's
**story angle** is publisher-supplied editorial intent, not a catalog topic or
verified hotel fact.

Content types use a shared policy for hotel counts, declared scope, required
intent, and publication overrides. Topic and destination together mean AND.
These planning policies are historical model compatibility, not the awarded
delivery workflow. Historical data decoding remains separate from current
eligibility so saved records and published history remain readable without edits.

Current product intent: **internal demo for now**, intended to validate the hotel-topic discovery workflow, not a live creator-facing product. Treat sign-in, durable review progress, and authorized publication assignment as future scope unless the product direction changes.

Validation will involve internal colleagues and actual travel creators in private sessions. Property-photo sharing rights must be resolved before showing the demo externally.

The new discovery prototype does not itself change Coda requirement approvals
or the previously documented publisher-curation/lift-ordering scope.

## Mission Control planning

Publisher portfolio is available under Distribution at
`/mission-control?section=publishers`. It uses the current planning and article
stores, with delivery-month and publisher filters, clickable status KPIs, and a
publisher table whose nonzero counts open hotels with their matching topics in a modal.
Summary and table counts represent unique hotels per stage within the selected
filters, not hotel–topic combinations or article entitlements. Eligible means a
 recorded publisher match that is not yet marketplace-visible; unmatched work is
 excluded from that count. Closed sibling offers are excluded once an article is
assigned. Existing records without a delivery month remain explicitly filterable
as “Month not recorded.” This is a read-only browser-local view, not new shared
publisher access or production authorization.

The existing admin switcher opens `/mission-control`. Its `section` query
parameter supports `activations`, `taxonomies`, `annual`, and `upcoming`, including
browser back/forward. Desktop uses a left navigation; compact screens use a
labeled section selector.

Planning is a browser-local prototype with a separate revision-checked storage
record. Unreadable storage blocks changes without resetting saved data. Hotel
taxonomy retains supplied hotel CSV UUIDs and category relationships separately
from discovery fixture IDs; no publisher intent groups are seeded as official.
Staff definitions can be retired, not deleted. A retired topic cannot be offered
in a visible opportunity.

Hotels arrive with their tier and subscription year. Select/Premier/Elite
provide 4/8/12 base articles; bonus additions require a reason and retain history.
Calendar-year defaults are demonstrations, not a contractual reset policy.
Separate annual records never automatically carry bonuses forward. Distinct
published URLs count once globally; unresolved legacy multi-hotel articles remain
in the activation ledger but are excluded from per-hotel entitlement allocation.
Undated completions are not assigned an annual period. Fulfillment uses an
explicit launch date, never the URL receipt date. An undated linked publication
still reserves its original article slot. Undated or unresolved multi-hotel legacy
work pauses automatic capacity backfilling for the affected hotel pending review.

Annual reservations are reconciled once without resetting staff schedules or
refilling cancellations. A reservation can offer multiple configured topics, each
with its own editable publisher recipients; five is a suggestion count, not a
limit. Defaults use sample needs-attention topics, weakest relative rank first,
with recommendation rate breaking ties; if all perform well, suggest the weakest.
Unknown property configuration stays unavailable.

Complete system reservations open automatically on the first day two calendar
months before the publication month. Claims close after month-end minus fourteen
days, inclusive in America/New_York. The prototype reconciles on load, refresh,
visibility return and date boundaries; there is no background scheduling service.
Staff can explicitly retain a cutoff override. Rescheduling never edits a
committed delivery date.

Publisher claims require an exact expected publication date and commit immediately,
without staff approval. One durable award-backed activation reserves one article
and closes every sibling topic offer. Shared Web Locks serialize claims and local
planning/activation mutations; unsupported safe locking or denied storage blocks
saving. This coordinates tabs of one browser only, not users on different devices.
Historical interest is never converted into a commitment. Old manual awards and
retained closed references remain accessible. Staff deadline/hotel corrections do
not release the original slot. Optional draft checking never gates this path.
No production auth, billing, email, shared database or payment execution is added.

## Verification

- Post-merge setup runs `scripts/post-merge.sh`: installs the committed npm
  lockfile, runs the unit tests, and builds the app. Replit reconciles workflows
  afterward; the script does not start a second server.
- `npm run build` checks types and creates the production bundle.
- `npm test` checks discovery and content model validation/persistence.
- `CHROMIUM_PATH=/repl/tools/bin/chromium npx playwright test tests/publisher-portfolio.spec.ts`
  checks portfolio filters, hotel–topic modals, scheduler navigation, and
  phone/tablet/desktop containment.
- `npm run test:e2e` checks the working browser-local content lifecycle, failure
  cases, responsive keyboard controls, and discovery/reference regressions.
  Start the app first. The test base URL defaults to the Replit development
  domain, or local port 5000 outside Replit; override with `TEST_BASE_URL`.
  Set `CHROMIUM_PATH` for an installed browser (on this environment,
  `/repl/tools/bin/chromium`), or use Playwright's installed Chromium.
  Test contexts are isolated; evidence is written to ignored `generated-artifacts/`.
- Current award-led delivery, legacy-record, and entry-point browser checks:
  `CHROMIUM_PATH=/repl/tools/bin/chromium npx playwright test tests/activation-areas.spec.ts tests/awarded-activations.spec.ts tests/award-entry-points.spec.ts`.
  Historical browser specs targeting planning editors are not current acceptance
  checks; unit checks continue to cover historical data/model compatibility.
- Mission Control browser checks:
  `CHROMIUM_PATH=/repl/tools/bin/chromium npx playwright test tests/mission-planning.spec.ts`.
  These cover direct navigation, source taxonomy and retirement, annual ledgers,
  bonuses, suggestions, recipient visibility and withdrawal, award preservation,
  conflicting edits, storage failures, and desktop/tablet/phone forms.
- Monthly marketplace acceptance:
  `CHROMIUM_PATH=/repl/tools/bin/chromium npx playwright test tests/marketplace-lifecycle.spec.ts tests/topic-card-drawer.spec.ts tests/activation-matrix.spec.ts`.
  Covers binding claim cancellation, per-topic brands, cross-tab first claim,
  inclusive New York cutoff, stale targeting, denied writes, publication and
  desktop/mobile drawer state. Pure calendar, capacity and storage tests live in
  `marketplaceLifecycle.test.ts`.
- `node --experimental-strip-types --test src/hotel-discovery/search.test.ts`
  checks parsing, filtering, deduplication, context-aware facts/images, ranking,
  structured suggestions, and query-string persistence.