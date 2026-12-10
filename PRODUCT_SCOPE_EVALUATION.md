# Hotel topic discovery — requirements and increment review

**Status:** Discussion draft, not approved product requirements or committed increments. This evaluates the working prototype. It is not a claim that the product brief, PM interview, or publishing permissions are complete.

**Confirmed scope and purpose:** This is an **internal demo for now**, intended to **validate the discovery workflow** with both internal colleagues and actual travel creators in private sessions. An internal presenter explores the prototype in a creator preview; the demo is not a live creator-facing product. Authentication, durable progress, and a production publication-assignment workflow are out of scope for the current evaluation.

## Current product shape

An internal presenter can use the creator preview to review hotel–topic opportunities through a full deck, a regional map, or a topic picker. Each opportunity is a research prompt, **not** a hotel claim or a ranked publisher match. In the preview, they can dismiss or shortlist a card, open its details, register non-committal format interest, and see a session summary. Decisions carry across the three paths within the current browser session. No account, durable session storage, or publication authorization exists; `/admin` only changes the preview identity.

The prototype currently has 54 opportunities across 17 hotels and 11 topics. Those counts describe the seed data, **not** product requirements or targets. Hotel images are selected for each topic; three cards use illustrations clearly labeled as not showing the property. Property-photo usage rights are not confirmed.

### What to learn from the demo

These are **evaluation questions**, not invented KPI targets:

- Can a participant understand the full deck, place, and topic as three ways into the same set of opportunities?
- Can they identify a hotel topic worth investigating without mistaking a suggestion for a verified hotel claim or a publication match?
- Does rotating hotels, with topic-relevant imagery, make consecutive cards easier to review?
- Can they dismiss or save an opportunity, switch paths, and still understand what they have reviewed and shortlisted?

The demo's main outcome is evidence about these questions. Internal colleagues who were not involved in building the prototype can test whether the paths and shared shortlist are understandable; travel creators can also judge whether the suggested topics are worth investigating. Keep the observations from the two groups distinct rather than treating internal reactions as creator validation. The reporting desk, deep dive, and format-interest controls may help someone explain their choices, but their presence alone does not validate discovery. Decide how observations will be captured before claiming the workflow is validated.

**External-session caution:** Property-photo usage rights are not yet confirmed. Resolve permission for showing those photos to external participants, or use approved replacement imagery, before private sessions with travel creators.

## Candidate requirements

These are system capabilities for review, not approved tickets. “Current” means observable in the prototype, not production-ready. The first eight are central to evaluating discovery; source inspection, format interest, and the summary are supporting capabilities.

| Candidate capability | Prototype | Evaluation |
| --- | --- | --- |
| Present one opportunity for each hotel topic | Current | Preserve the hotel–topic unit; do not infer a publication's topic priorities or match score. |
| Offer a full deck for sequential review | Current | Space apart repeat appearances of a hotel so the creator sees variety while reviewing. |
| Allow browsing opportunities by region | Current | Region markers are approximate; do not imply property-level map coordinates. |
| Allow browsing opportunities by topic | Current | The picker comes from hotel topics, not publication interests. |
| Show topic-relevant imagery with accurate labeling | Current, with caveat | A property photo must depict the named hotel and fit the topic; an illustrative image must say it is not a property photo. Confirm rights before public use. |
| Record shortlist and dismissal decisions | Current | Shortlisting is an expression of interest, not acceptance, assignment, or outreach. |
| Carry decisions across discovery paths | Current | A decided opportunity does not appear again when switching paths during the session. |
| Allow shortlist review and removal | Current | Removing an item does not undo the earlier review decision; restarting clears it. |
| Show official sources and collect optional format interest | Current | Format options are prototype suggestions, not a publication's editorial plan. |
| Summarize review activity | Current | The session summary reflects decisions and the latest format signal without inventing hotel or publisher data. |

## Potential increments for discussion

These are possible end-to-end slices, **not approved increment records**. Product-brief and interview decisions should precede formal requirements and increment assignments.

### 1. Discover and shortlist hotel topics — core validation slice

1. An internal presenter enters the creator preview and chooses the full deck, a region, or a topic.
2. They see a hotel–topic card with suitably labeled imagery and enough context to investigate.
3. They dismiss or shortlist it and continue reviewing without immediately repeating the same hotel in the full deck.
4. They open the shortlist; decisions remain consistent when they switch discovery paths.

Candidate capabilities: opportunity generation, three discovery paths, topic imagery, decisions, shared state, shortlist review. **Value to test:** whether an internal participant can find, compare, and retain useful topics without losing context or mistaking suggestions for verified matches. **Boundary:** in-session research workflow, not publisher matching, verified hotel claims, or persistence.

### 2. Research and refine saved opportunities — optional supporting slice

1. The presenter opens a saved opportunity.
2. They consult the hotel's official source and examine the topic as a research prompt.
3. They optionally select a format they might pursue.
4. They return to the shortlist and see the latest signal and review summary.

Candidate capabilities: source links, format-interest signal, session summary. **Depends on:** a shortlist from increment 1. **Reason to include:** only if the demo needs to test whether investigation and format preferences help explain *why* someone saved a topic. These features are already present in the prototype, but are not prerequisites for evaluating basic discovery. **Boundary:** format interest is not an assignment or editorial commitment.

## Outside the internal-demo scope

If this later becomes a real creator-facing product, authenticated publication context and progress that survives a browser visit would need a separate product brief, interview, and increment evaluation. They are **not** requirements or proposed increments for this internal demo. The current `/admin` preview switch is not access control.

## Decisions needed before formal documentation

1. What will each group be asked to do, and how will observations and feedback be captured?
2. Who owns and verifies hotel topics, property claims, and images? Public use of existing property photos still requires permission.
3. For this demo, is format interest solely illustrative, or should someone actually use its output?
4. What evidence would count as a successful discovery flow? Do not invent a KPI baseline or target until it is agreed.

**Documentation sequence:** confirm the product brief and primary persona → resolve the open interview questions → approve capability requirements → explicitly approve increment boundaries → only then draft testable stories. Do not turn the prototype's seed counts or UI details into permanent product commitments.