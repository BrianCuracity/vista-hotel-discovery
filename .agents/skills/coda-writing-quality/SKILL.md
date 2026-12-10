---
name: coda-writing-quality
description: Use for writing product briefs, increments, requirements, Q&A, and stories in Curacity's Coda doc through Replit. Covers canvas formatting, concise requirement details, write verification, and the story-to-PR/test handoff.
---

# Coda product-documentation quality

Read `.local/custom_skills/coda-reference/SKILL.md` for live table and column IDs
and `.local/custom_skills/pipeline-guide/SKILL.md` for pipeline stages. This skill
overrides any older advice in those references that says a Markdown string
written to a Coda canvas cell will automatically become styled content.
If either mounted reference is unavailable, inspect the live Coda table and
column metadata before writing; never guess IDs or select values.

## Format canvas content for the available integration

- A Coda REST row write accepts a string for a canvas cell; that does **not**
  guarantee Markdown rendering. In this project's doc, REST-written `##`
  headings and a pipe table were stored as unformatted text and looked wrong
  in Coda. The `valueFormat=rich` API represents unformatted text inside
  triple backticks; this is an API encoding, **not** evidence that the UI
  displayed a code block.
- For REST writes, favor short plain-text paragraphs and labeled lines.
  Avoid Markdown headings, pipe tables, bold markers, and code fences unless
  an actual one-row Coda UI check establishes that they render as intended.
  For example, prefer `Scope: ...` and `Req-i-abc — Title (Must have)` on
  separate lines over a Markdown heading or table.
- Keep each Requirement Details cell focused on its observable capability,
  business rules, and boundaries. Do not repeat generic status language such
  as "it is a Draft requirement for review, not an approved story." Use
  `Req Status` for Draft/Approved, `Priority` for importance, `Category` for
  type, and the Increment lookup for scope. Put a shared caveat once in the
  project brief or context digest when needed.
- Before bulk-writing rich canvases, test one representative row and inspect
  it in Coda's rendered UI. Read it back through the API as a separate check,
  but do not equate a successful API write with visual formatting. If the
  connected API cannot create the required rich layout, say so; use a
  supported native editor or request a human UI review. Do not assume an
  integration sync translates plain strings into styled Coda content.
- Do not reformat existing Coda rows without the user's approval. Preserve
  unrelated edits and substantive content when a cleanup is authorized.

## Verify connected REST writes

The Coda REST connector uses `POST /docs/{docId}/tables/{tableId}/rows` with
`{"rows":[{"cells":[{"column":"c-id","value":"text"}]}]}` and
`PUT /docs/{docId}/tables/{tableId}/rows/{rowId}` with
`{"row":{"cells":[{"column":"c-id","value":"text"}]}}`.
These differ from the MCP action-style payloads in the schema reference.
Use paths relative to the connector's `/apis/v1` base. A 202 response only
means the edit was queued: wait for `/mutationStatus/{requestId}` to report
completion, then reread the row. Verify the project and increment lookup,
status, and row count before reporting success. Do not resubmit an insert
just because it is initially not visible.

## Stories, tests, and PRs

- Requirements must be reviewed and `Approved` by the authorized approver
  before writing stories to Coda; never set the Approved Date as an agent.
- Draft a story for one concrete trigger and outcome. Start its Description
  with a plain-language `As a [actual actor], I want [goal], so that [benefit]`
  statement. Derive the actor from the approved requirement and actual user
  context; do not copy an example role such as "supplier" into a publisher-side
  story or imply a preview user has signed in. Then put acceptance criteria
  first among the test sections, followed by specific GIVEN/WHEN/THEN use
  cases. Have the PM review the story statement and criteria before writing
  it to the Backlog. Link it through the requirement's Supporting Tickets
  lookup; its increment is derived from that requirement.
- The pipeline guide maps one story branch to one initial PR. A story's
  acceptance criteria and use cases inform the code change and appropriate
  automated tests in that PR. Writing Coda stories does not itself create a
  PR, a git commit, or a passing test.