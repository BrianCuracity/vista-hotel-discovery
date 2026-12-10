---
name: Content workflow decisions
description: Publisher content-project scope, publication completion, and purpose taxonomy.
---

## Award-led direction

Use a compact modal on desktop and a bottom sheet on mobile for the publication
range calendar across publisher interest entry points. Keep the hotel card
unchanged while selecting dates; show saved timing with an edit action afterward.

**Why:** The user liked calendar range selection but rejected the large inline
expansion and approved the modal/mobile bottom-sheet approach across the board.

**How to apply:** Do not expand the results placard or stretch its photograph
to fit the calendar. Proposed publisher timing is separate from an award deadline.

The initial award-led prototype used a publication target of 14–21 calendar days after the award date,
not the interest date. Factual checking is deferred for the first award-led
prototype. Independent-award grouping policy remains unconfirmed.

**Why:** The user explicitly selected the award-date anchor and chose to defer
the optional factual-check concept. The approved scope excludes unconfirmed
grouping policy.

**How to apply:** This describes the initial prototype, not an override of the
later delivery-screen decisions below. Preserve recorded dates across visits
and never auto-complete unrelated awards from one article submission.

New publisher content work should start from Curacity-awarded hotel/topic
opportunities, with an award notification and a clear expected completion
window. Remove the primary-purpose/content-type questionnaire from this new
workflow. Completion is recording the published article URL.

**Why:** The user replaced the earlier publisher-led planning model with
award-led delivery and said there is no need to know the main purpose of the
article. Earlier type-specific creation instructions below are historical,
not requirements for the new awarded path.

**How to apply:** Keep expressing interest separate from Curacity granting
an opportunity. Preserve existing pieces while replacing the new-work entry.
Do not treat an interest selection as an awarded assignment.

The Gathering hotels page is retired for the publisher workflow, including
when opening older saved pieces. The publisher needs awarded hotel/topic,
requirement due date, published URL submission, and optional draft factual
checking—not hotel selection or article-purpose planning.
Activation cards must lead with the hotel and topic plus a prominent due date,
not the old article title or comparison/review classification. Opening awarded
work should expose only published-URL submission and optional draft factual
checking as the delivery actions.
Do not show prototype notices or award-simulation controls on activation pages.
For the prototype, make the optional factual-check interaction feel active,
without on-screen not-live, concept, or demonstration disclaimers.

**Why:** The user reiterated that the gathering page is no longer needed,
rejected comparison/review labels, and restated these as the publisher's only
required delivery steps. The user also requested removing activation-page
prototype callouts.

**How to apply:** Do not preserve the old planning editor as a fallback for
older draft links. Keep the optional factual-check concept non-editorial.
Saved Hotels and PDP entry points must not recreate the retired planning
workflow. Requirement deadlines must never be inferred from an interest or
award timestamp.

For the preview, treat existing unfinished saved pieces as awarded and in
progress, exposing published-URL submission and optional draft factual checking.
Do not show an Earlier saved pieces area or read-only unfinished detail page.
Past activations means published and is view-only by default, with an explicit
Edit URL action to correct a mistyped article link.

**Why:** The user superseded the earlier read-only decision: “Just assume it is
so we can see the behavior of that screen” and “Only Past activations need to
be view-only by default.”

**How to apply:** Preserve existing stored hotel/topic, owner and history;
enable the delivery controls without restoring content-type planning.
Use an existing planned date for preview timing when available, otherwise
show it as unspecified. A URL correction must preserve published status,
dates, hotel/topic and all other fields; cancellation makes no change.

Activation placards should follow Discover's hotel/topic card treatment and
show a single primary hotel, rather than combining multiple hotel names.
For the Atelier No. 8 architecture preview, the requested due date is
November 23, 2026; The Mercer House is not part of the displayed award.

**Why:** The user specified the exact preview date, requested one hotel,
and asked to mimic Discover's placard style.

My Activations has two tabs: **In progress** and **Past activations**
(anything already published). A newly awarded publication needs a clear
attention-drawing indication.

**Why:** The user requested these two areas and prominent attention for new
awards, then explicitly refined the areas to two tabs.

**How to apply:** Use these tab names for the award-led workspace,
superseding the earlier separate “My Activation Workspace” area. Distinguish
new awards from older in-progress work without treating interests as awards.

One article is one payable deliverable, no matter how many hotels it includes.
Each payable article must have a distinctly different URL.

**Why:** The user explicitly stated that publishers only get paid for one
article regardless of the number of hotels included, and subsequently required
a distinctly different URL for each payable article.

**How to apply:** Associate hotel/topic coverage with the article; do not
multiply article payments by hotel count or pay again for the same article URL.

## Mission Control management rules

The publication deadline comes from the hotel-topic requirement's stated date
or window, not an interval calculated from the award date. Staff admins can
extend deadlines and reassign an activation to a different hotel.

**Why:** The user explicitly selected the requirement date/window and authorized
deadline extensions and hotel reassignment.

**How to apply:** Replace conflicting award-relative deadline policy when
updating requirements. Do not reinterpret hotel reassignment as publisher
reassignment; topic and deadline carryover on reassignment remain unspecified.

Distribution should see whether an overdue activation email was sent and
be able to resend it. Any staff-admin role can make changes.

**Why:** The user specified overdue notification visibility, resend capability,
and staff-admin editing permission.

**How to apply:** Include sent-email visibility and a resend action in Mission
Control planning, with mutations restricted to staff admins. Do not equate a
sent email with confirmed delivery.

Mission Control needs a switcher between Curacity Admin and Publisher views.

**Why:** The user requested switching between these experiences with the
addition of Mission Control.

**How to apply:** Make the active view clear and provide navigation in both
directions. Keep view selection separate from staff-admin authorization.

Any optional AI draft review must explicitly check factual accuracy only,
without evaluating or influencing the editorial elements of the article.

**Why:** The user raised optional draft checking and explicitly wanted to
avoid tainting editorial content.

**How to apply:** The user approved a simulated interactive factual-check flow
for the prototype and explicitly requested removing explanatory not-working copy.
Keep checking completely optional and separate from URL submission. Use
illustrative review prompts without inventing verified facts or source lookups.
Do not make editorial approval a publication prerequisite.

**Why:** The user knows checking is not live and wants to experience the
interaction, not repeated disclaimers about the prototype.

## Earlier planning workflow

Content commitments apply to the whole piece, not exclusive reservations of its
hotels. The initial workflow is a prototype using preview publisher identity,
not a shared authenticated publisher system.

**Why:** The user selected project-level claiming and “Prototype first.”

**How to apply:** Keep commitment separate from saving hotels and do not imply
cross-publisher locks or authenticated ownership in the prototype.

The publisher-facing workflow should have exactly three stages, clearly
articulated at the top of the page: Gathering hotels, In progress, and Published.
In progress means the hotels have been decided on and the article is being drafted.

**Why:** The user requested a simple three-stage process rather than separate
claiming and drafting stages.

**How to apply:** Do not surface Claimed as a fourth workflow stage. Preserve
existing pieces and their history when adapting the workflow.

The user chose the Focused Views design. Its initial universal topic requirement
was later superseded for Top Lists by topic and/or destination scope; see
content-type-business-rules.md. Show the chosen topic, destination, named
comparison hotels, or top-list focus prominently at the same level as the H1.
Hotel discovery and additions belong only in Gathering hotels, not In progress.
Writers must be able to return from In progress to Gathering hotels to correct
an accident or change their selection, then return to In progress.
“Mark as published” is the primary CTA; returning to Gathering hotels is secondary.
In progress must support backward navigation from the earlier progress step,
with content type and hotel selection clearly editable in Gathering hotels.
Search should respect the content type and exclude hotels already included.
For a Destination Guide, focus on hotels in the same area.

**Why:** The user found the information architecture clunky, then chose the
focused design and specified that adding hotels should only be available while
gathering them. They subsequently requested reversible stages, a topic for every
piece, stronger focus headings, and removal of redundant tags and history views.
They explicitly set publication as the primary action and selection editing as
the secondary action. They subsequently asked to go backward in the progress
to re-choose hotels or the type of draft content.

**How to apply:** Prioritize the current piece and its hotels over historical
metadata. Keep available candidates separate from included hotels during
gathering, make removal explicit, and treat In progress as the decided selection.
Make returning to selection an explicit stage change rather than exposing hotel
editing in In progress. Omit the “In this piece” card tag and history view.
Describe what makes each hotel stand out for the story topic, not an “editorial
note”; distinguish those supporting facts from other topics at that hotel.
Do not make the publisher repeatedly identify the content type. Distinguish
recording an externally published article from publishing it; avoid an ambiguous
publication-preview action.

Finished means **content published**, not delivered to an undefined recipient.

**Why:** The user asked where delivered content would be handed off and chose
published until a delivery recipient/process is established.

**How to apply:** Treat publication as the completion criterion. Do not silently
introduce an editorial handoff or substitute draft delivery for completion.

Curacity uses “activation” to mean content was published.

**Why:** The user stated, “we use an activation as a way to say that content was published.”

**How to apply:** The top navigation is “My Activations.” The approved direction
uses two tabs within this area: “In progress” by default for unfinished pieces
and “Past activations” for published articles. Do not imply unfinished work is
already published. There is no publisher filter; use the current profile to scope
saved pieces and the selected publishing brand to scope awards.

**Why:** The user specified the navigation label, separate published and working
areas, and said, “There's no need to filter by publisher.”
The approved tab refinement supersedes the separate workspace presentation while
preserving saved pieces without fabricating award or brand history.

New gathering ideas inherit the current profile from creation, while remaining
uncommitted until Start drafting. Older ideas without an owner stay separately
identifiable as browser-local ideas; do not silently assign them to a profile.

**Why:** Profile-scoped collections must not hide earlier saved ideas or invent
their ownership when removing the all-publisher filter.

**How to apply:** Keep legacy unassigned ideas available for deliberate review,
apart from the current publisher’s owned workspace count and published archive.

Ask “Choose the option that best describes the main purpose of your piece.”
Use Hotel Review, Comparison, Curated List, Destination Guide, News,
Feature/Profile, Practical Guide/FAQ, and Other (specify), each with helper text.
Carry the selected type forward at publication; changing it should be optional,
not another required selection or a separate confirmation checkbox.

**Why:** The user supplied the seven named types plus Other to resolve overlap,
and noted that a planned review may become a feature once the writer is on site.
The user subsequently rejected restating the type in the final step: “This needs
to be simple.”

**How to apply:** Classify by primary purpose rather than a confusing mixture of
medium and topic. Preserve Other write-ins and make final-type confirmation part
of the publication action itself, without an additional required form or checkbox.
Offer optional type changes if the piece changed; revisit options based on actual
usage, not speculative new types.

A browser-local prototype still needs protection against stale edits from
multiple tabs in the same browser.

**Why:** Preview-only ownership excludes cross-user coordination, not data-loss
protection. A stale draft must never replace a claim made in another tab.

**How to apply:** Reject stale writes against the latest validated browser
snapshot and retire a creator's draft when its project has already been claimed.

Coverage history in the prototype is only the current publisher's browser-local publication history, not proof that a hotel has never been covered elsewhere. Active work and bookmarks do not imply publication.

**Why:** The user wants helpful reminders without turning an incomplete local archive into a definitive cross-device coverage claim or a duplicate restriction.

**How to apply:** When history storage or the preview publisher is unavailable, say it cannot be checked; never label the missing history as verified absence. Future shared history needs authenticated publisher scoping and imported publication records.

Saved Hotels is a bookmark collection for later consideration, including unrelated
hotels. Selected hotels belong to one deliberately planned piece. Writers may
keep separate unfinished unclaimed pieces, each with its own purpose and hotels.

**Why:** Saving is non-committal; the writer explicitly chooses a piece's hotels
and commits its ownership and planned publication date only when claiming.

**How to apply:** Keep bookmark changes independent of drafts and projects. A
hotel-detail entry must not infer a purpose or import other bookmarks. Never
destroy an earlier idea to start another; resume pieces from My Content and
require explicit confirmation for deletion. In the three-stage workflow,
Start drafting is the commitment boundary, not a separate publisher-facing claim.

Idea-first and hotel-first creation are entry points into the same content
workflow. The save-first direction uses a purpose-first starter; hotels and
publication dates can be planned later. Legacy incomplete ideas stay resumable.

**Why:** The revised save-first direction explicitly allows separate unfinished
pieces so starting another never destroys an earlier idea.

**How to apply:** Distinguish capturing an unclaimed idea from making a
commitment. Do not make claim requirements prerequisites for bookmarking a hotel.

Publisher identity comes from the user's profile, not a selection made when
starting content. A title is not required at that point.

**Why:** The user corrected the creation flow: “That's known because that's a
part of the profile of the user. A title isn't really required at this point either.”

**How to apply:** Inherit ownership from profile context; never ask writers to
assign themselves a publisher per piece. Keep early planning usable without
a title. The prototype remains a clearly labeled demo, not authentication.

All hotel exploration is intended to require sign-in, including search and
hotel details. While prototyping, assume the user is already authenticated;
do not add real authentication merely to demonstrate these flows.

**Why:** The user chose sign-in before hotel exploration and said, “We can
assume authentication while we're prototyping.”

**How to apply:** Design exploration and content flows around an existing
publisher profile. Keep the assumed prototype identity distinct from actual
security enforcement; real sign-in and authorization remain future work.

The user prefers the original PDP's series of facts with the hotel's strongest
distinctions bolded and content CTAs outside the image. A save heart in the
image's upper-right corner is the requested exception, with the same treatment
wherever a hotel can be saved. They prefer saving for
later over a shortlist, and want related hotels to reflect topic or geography.

**Why:** The user found the unfinished-draft and subsequent creation screens
confusing and reiterated that draft titles and repeated publisher identity are
not important at this stage.

**How to apply:** Keep hotel discovery factual and save-first. Offer content
creation without making bookmarking a commitment. The accepted save-first flow
allows one optional post-save prompt per exploration session and quiet subsequent
confirmations. Dismissing or cancelling must leave saves intact and create no draft.

Saved Hotels must provide an entry point to start a piece using deliberately
chosen hotels. The PDP should include general hotel facts, bold the selected
topic's distinguishing detail, and expose the other topics associated with the hotel.

**Why:** The user wants to turn several saved hotels into a piece and needs the
broader hotel context when researching a hotel review.

**How to apply:** Make content creation discoverable from the saved collection
without treating all bookmarks as one article. Keep both topic-specific and
general hotel information available during research. Put the chosen topic's
distinction prominently before the general facts. Clearly separate other topics
at the hotel from detail about the chosen topic; do not present both as one set
of supporting evidence.

**Why:** The user reiterated consistent upper-right image saving and could not
tell whether PDP sections represented support for one topic or different topics.

Publishers want to identify hotels used in earlier content and optionally filter
them out, with recency such as “covered in some other article 2 weeks ago.”

**Why:** The user wants to avoid unintentionally covering the same hotel repeatedly.

**How to apply:** Treat coverage history as distinct from saving a hotel.
Use one optional filter to hide hotels in either active or published content.
Keep this filter in discovery, not Saved Hotels: the saved collection and its
piece selection must include bookmarked hotels regardless of coverage status.
Continue distinguishing active work from published coverage in the history
labels; unclaimed drafts are not active commitments.

Legacy local commitments remain active coverage even though they now display as
Gathering hotels. New gathering ideas are uncommitted and excluded from active coverage.

**Why:** Removing a publisher-facing claim stage must not erase earlier commitments
or fabricate drafting events for legacy pieces.

**How to apply:** Preserve the stored history and identity. Only an explicit,
validated Start drafting action advances a legacy commitment to In progress.

**Why:** The user said the hide filter does not need to be in Saved Hotels.

**Why:** The user superseded the separate-filter choice: “Actually combine the
filter so that it ... hides active and published content.”

Saved Hotels should help publishers find destination or topic congruence for
starting a piece, rather than presenting only a random list of bookmarks.
Unrelated hotels need an elegant fallback without forcing a shared angle.

**Why:** The user requested automatic destination/topic grouping and explicitly
called out saved hotels with no congruence.

**How to apply:** Keep arbitrary hotel selection available alongside meaningful
groups. Grouping is a presentation and selection aid only: never infer why a
publisher saved a hotel, suggest unrelated bookmarks belong to one article,
or automatically create a draft or claim. Use exact known catalog memberships,
not invented similarity.

**Why:** The approved grouping scope explicitly separates recorded congruence
from publisher intent and deliberate content commitments.
