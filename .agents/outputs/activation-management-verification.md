# Activation requirements: Coda completion evidence

Verified on November 3, 2026 through the connected Coda REST API.

## Scope

This is a documentation-only task. No Mission Control screens, publisher application behavior, stories, award-selection logic or production deployment were requested or implemented. Existing planning decisions in project memory were inputs, not evidence of Coda completion.

The live Coda records below were actually mutated, their asynchronous mutation statuses confirmed complete, and their stored values read back. This report records that external work for reviewers who can see the repository but not the connector session.

Document: `TRp4QTiHyq`

Roadmap: `i-GQIRLwTPAM`

Requirements table: `grid-ybZvs1eiZh`

## Updated existing requirements

All five rows read back with Req Status = `Changed`, not Approved.

### Compensation

[i-VPFDyVAomH](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-VPFDyVAomH)

Stored title: Pay once per article regardless of format or hotel count

Stored Requirement Details:

> Publishers are not required to declare a content format after receiving a hotel-topic award. The platform does not impose hotel-count limits based on article format. One published article receives one payment regardless of its format or how many hotels it includes. Each payable article must have a distinct URL; the same article URL cannot generate another payment.

### Award terms and deadlines

[i-OLdGNILZHx](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-OLdGNILZHx)

Stored title: Carry commercial terms and requirement-defined publication deadlines on awards

Stored Requirement Details:

> An award states the compensation terms and publication deadline from the hotel-topic requirement’s stated date or window. The deadline is not a default interval measured from the award date, and the publisher does not propose their own timeline. Staff admins can extend the deadline. Publishers may optionally request factual checking; factual checking is not required to submit the published URL or record completion. Terms are entered by Distribution; the platform does not derive them from any stored contract.

### Reminders and overdue notification management

[i-nJukMjmjiM](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-nJukMjmjiM)

Stored title unchanged: Send delivery deadline reminders

Stored Requirement Details:

> The system sends email reminders to the awarded publisher at 7 days, 3 days, and 1 day before the publication deadline defined by the hotel-topic requirement, or the extended deadline set by a staff admin. If the deadline passes without a submitted URL, the activation is flagged as overdue in the platform. Distribution can see whether an overdue email notification was sent and staff admins can resend it from Mission Control. Resending requires staff-admin permission. There is no automatic expiry, no re-pooling, and no penalty. Distribution handles overdue activations through Mission Control at their discretion; actions that make changes require staff-admin permission.

### Published URL completion

[i-X9yCuLKCXm](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-X9yCuLKCXm)

Stored title unchanged: Publisher submits article URL to record activation

The original completion rule, captured fields, terminal event and measured-outcomes exclusion were preserved. The following stored sentences were appended and exactly matched the write payload on read-back:

> Each payable article requires a distinct published URL; the same article URL cannot generate another payment. Factual checking is optional and does not block URL submission or activation completion. How one article completes multiple independent awards remains unresolved and is not defined by this URL rule.

### Mission Control dashboard

[i-YyOofAMysZ](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-YyOofAMysZ)

Stored title unchanged: Mission Control activation dashboard

The original network-wide list, hotel/publisher/topic/status filters, six statuses, completion fields, pending-award queue and operational-reporting boundary were preserved. The following stored text was appended and exactly matched the write payload on read-back:

> For awarded and overdue activations, show the publication deadline from the hotel-topic requirement’s stated date or window, including any staff-admin extension. Distribution can see whether an overdue email notification was sent. Staff admins can extend deadlines, reassign an activation to a different hotel, and resend overdue email notifications. Hotel reassignment does not mean changing the publisher; whether topic and deadline carry over remains an open question. All Mission Control actions that make changes require staff-admin permission, including resending notifications; view access alone does not grant these permissions. A clearly labeled Curacity Admin / Publisher view switcher opens Mission Control or returns to the publisher experience, respectively, and always identifies the active view. Switching views does not grant staff-admin permissions or impersonate a publisher.

This row previously read Approved; it now reads Changed. Its historical Approved Date and Approved By values were not written or cleared.

## New focused requirements

All three read back with:

- Roadmap = Topic/Hotel Matching & Selection + Workflow, matching the intended roadmap lookup.
- Priority = Must have.
- Req Status = Draft.
- Approved Date and Approved By blank.
- Increment blank, consistent with all existing requirements in this project. No increment was created or reassigned without approval.

### Deadline extension

[i-ZbRO46HuB_](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-ZbRO46HuB_)

Stored title: Extend activation publication deadlines

Category: Functional

> Staff admins can extend an activation’s publication deadline in Mission Control. The original deadline comes from the hotel-topic requirement’s stated date or window, not a default interval after award. Non-staff-admin users cannot extend deadlines.

### Hotel reassignment

[i-bB9UPUtz-P](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-bB9UPUtz-P)

Stored title: Reassign an activation to a different hotel

Category: Functional

> Staff admins can reassign an activation to a different hotel in Mission Control. This changes the activation’s hotel, not its publisher. Non-staff-admin users cannot reassign hotels. Whether the topic and publication deadline carry over on hotel reassignment remains unresolved; no carryover behavior is defined here.

### View switcher

[i-pAU_Zllh2Z](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-ybZvs1eiZh/_rui-pAU_Zllh2Z)

Stored title: Switch clearly between Curacity Admin and Publisher views

Category: UX/Interaction

> Provide a clearly labeled Curacity Admin / Publisher view switcher. Curacity Admin opens Mission Control; Publisher returns to the publisher experience. The active view is always clear. Switching views does not grant staff-admin permissions or imply publisher impersonation. All Mission Control actions that make changes, including resending an overdue email, require staff-admin permission.

## Project context, open question and audit log

[Project brief and context digest](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid--2DfdMxLnO/_rui-GQIRLwTPAM)

Both stored fields exactly matched their full write payloads. Targeted replacements reconciled claim/acceptance-only workflow boundaries, publisher-proposed timelines, obsolete format declaration, pre-award full-asset disclosure references and the old 21-day award-relative deadline. Historical context and unrelated matching, taxonomy, cooldown, coverage-target, Newsletter and measured-outcome policies were retained. The current requirement list and review states were refreshed. Requirements Status remained In Review.

[Open Q&A i-kDwpdZdXbf](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-_v3-LwBGqZ/_rui-kDwpdZdXbf)

Stored question: When a staff admin reassigns an activation to a different hotel, should the topic and publication deadline carry over, or should they be replaced using the new hotel-topic requirement?

Read-back confirmed the intended roadmap and a blank answer. No behavior was invented.

[Activity log i-Q1Xl4TGqCW](https://docs.superhuman.com/d/_dTRp4QTiHyq#_tugrid-UQ5CBjT94F/_rui-Q1Xl4TGqCW)

All log fields matched the write payload, including 3 requirements written, 5 modified, 1 Q&A written and 0 stories written.

## Asynchronous mutation confirmations

Each request below returned `completed: true` from `/mutationStatus/{requestId}` before success was reported:

| Mutation | Confirmed request ID |
| --- | --- |
| Compensation requirement | `mutate:1c311466-68e7-4371-81b9-1b9c42a5deb3` |
| Terms/deadline requirement | `mutate:b93eb01c-d9d3-4139-9653-12811d5e309b` |
| Reminder requirement | `mutate:1a0c761f-3a9f-4c75-a261-98f13ac09304` |
| URL completion requirement | `mutate:00e3df0c-db8a-4a7d-a86b-a46f78aeb6b6` |
| Mission Control dashboard | `mutate:7c4573dd-79a9-4009-a007-ab602399df9d` |
| Three new Draft requirements | `mutate:71f4afc5-d1ca-4e32-a007-8c758e002985` |
| Open carryover question | `mutate:00cc14e4-f6bd-4ee4-afd3-43e98d2cd96c` |
| Brief/context digest | `mutate:60725afd-5cde-403c-9ba0-c08e7409e565` |
| Activity log | `mutate:0d64a829-ef7c-4a62-8e4b-913c5bf8b3ff` |

Some requests remained queued for several minutes. They were polled without resubmitting inserts.

## Read-back assertions

The connector session performed explicit comparisons, not just successful HTTP checks:

- All changed fields exactly matched their intended stored values.
- For every pre-existing project requirement, every non-calculated column outside the intended update set matched the original snapshot. This includes priority, approval metadata, category, project/increment lookups, supporting tickets, design/link fields and other manual fields.
- All unchanged requirements remained present and unchanged.
- Requirement count changed from 29 to 32, exactly the three intended additions; no additional result page remained.
- Q&A count changed from 17 to 18, exactly the intended question; open questions changed from 11 to 12.
- All historical Q&A values remained unchanged.
- Project review status remained In Review.
- Activity log mutation completed and every stored field matched, including timestamp comparison.

Result: zero read-back assertion errors.

Canvas content was written as plain-text paragraphs and labeled lines. API verification does not establish rich visual rendering in the authenticated Coda UI; no rich formatting or UI screenshot verification is claimed.

## Mission Control outline delivered to the user

Existing requirement coverage:

- Network-wide activation list and hotel/publisher/topic/status filters.
- Scheduled, open, pending award, awarded, overdue and completed statuses.
- Pending-award publisher review under existing selection rules.
- Completed article URL, hotel, topic, publisher and dates.

Clarified or added requirement coverage for review:

- Requirement-defined deadline and staff-admin extension.
- Staff-admin reassignment to another hotel, not publisher reassignment.
- Overdue-email sent visibility for Distribution and staff-admin resend.
- Explicit Curacity Admin / Publisher switcher with a clear active view.
- No permission elevation or impersonation from view switching.
- Distinct payable-article URL and optional factual checking.

Recommended presentation only, not additional approved capability:

- Group hotel/topic, publisher, deadline, URL and notification state in an activation detail panel with permitted actions beside their fields.

Unresolved:

- Topic and deadline carryover when the hotel changes.
- How one article completes multiple independent awards, which remains separate scope.

The user received links to all eight edited/added requirement rows, the project context, open question and activity log, alongside this outline.
