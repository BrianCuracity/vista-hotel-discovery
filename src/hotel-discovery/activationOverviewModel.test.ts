import test from "node:test";
import assert from "node:assert/strict";
import { activationOverview } from "./activationOverviewModel.ts";
import type { AdminArticle } from "./adminArticleProjection.ts";
import { initialPlanning, type PlanningState, type Slot, type Fulfillment } from "./planningModel.ts";

const now = new Date("2026-11-16T17:00:00Z");
const slot = (id: string, overrides: Partial<Slot> = {}): Slot => ({
  id, hotelId: "mercer-house", periodId: "year", planningMonth: "2026-11", target: "",
  topicId: "fine-dining", interestBy: "2026-11-16", recipients: ["luxury-columnist"],
  status: "draft", allocation: "base", ...overrides,
});
const state = (slots: Slot[]): PlanningState => ({ ...initialPlanning(), slots });
const article = (key: string, overrides: Partial<AdminArticle> = {}): AdminArticle => ({
  key, id: key, source: "award", hotelId: "mercer-house", hotel: "The Mercer House",
  topic: "Fine Dining", topicId: "fine-dining", publisher: "Luxury Columnist", publisherId: "luxury-columnist",
  published: false, planningEligible: true, original: null, ...overrides,
});
const fulfillment = (id: string, slotId: string, overrides: Partial<Fulfillment> = {}): Fulfillment =>
  ({ id, slotId, hotelId: "mercer-house", published: false, ...overrides });

test("monthly totals count one reservation across multiple topics/brands and include bonuses", () => {
  const planning = state([
    slot("draft"), slot("available", { status: "visible", offers: [
      { topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] },
      { topicId: "architecture", recipients: ["design-dispatch"] },
    ] }),
    slot("claimed"), slot("published"), slot("cancelled", { status: "withdrawn" }),
    slot("bonus", { planningMonth: "2026-12", allocation: "bonus", bonusId: "bonus-grant" }),
  ]);
  const articles = [fulfillment("claim", "claimed"), fulfillment("pub", "published", { published: true, url: "https://example.com/published" })];
  const rows = [
    article("claim", { slotId: "claimed", dueDate: "2026-11-23" }),
    article("pub", { slotId: "published", published: true, dueDate: "2026-11-25", actualDate: "2026-11-10" }),
  ];
  const before = JSON.stringify(planning);
  const overview = activationOverview(planning, articles, rows, now);
  assert.deepEqual(overview.months[0].counts, { Unassigned: 1, "Available to publishers": 1, Interested: 0, Assigned: 1, Published: 1 });
  assert.equal(overview.months[0].total, 4);
  assert.equal(overview.months[1].month, "2026-12");
  assert.equal(overview.months[1].total, 1);
  assert.equal(JSON.stringify(planning), before);
});

test("claimed withdrawn reservations remain counted; expired offers follow the Plan status", () => {
  const planning = state([slot("expired", { status: "visible", interestBy: "2026-11-10", claimDeadlineOverride: true }),
    slot("withdrawn", { status: "withdrawn" })]);
  const result = activationOverview(planning, [fulfillment("claim", "withdrawn")], [], now);
  assert.equal(result.months[0].total, 2);
  assert.equal(result.months[0].counts.Unassigned, 1);
  assert.equal(result.months[0].counts.Assigned, 1);
});

test("unlinked articles appear once by committed month; linked articles stay in their delivery month", () => {
  const rows = [
    article("linked", { slotId: "linked", dueDate: "2026-12-02" }),
    article("older", { dueDate: "2026-11-20" }),
    article("removed-slot", { slotId: "missing", dueDate: "2026-12-10", published: true }),
    article("no-deadline"),
  ];
  const overview = activationOverview(state([slot("linked")]), [fulfillment("linked", "linked")], rows, now);
  assert.equal(overview.months[0].counts.Assigned, 2);
  assert.equal(overview.months[1].counts.Published, 1);
  assert.equal(overview.months[1].total, 1);
});

test("last 60 calendar days include both boundaries, excluding future/unknown dates and unpublished work", () => {
  const rows = [
    article("today", { published: true, actualDate: "2026-11-16" }),
    article("boundary", { published: true, actualDate: "2026-09-18", hotelId: "aman", publisherId: "table-notebook" }),
    article("old", { published: true, actualDate: "2026-09-17" }),
    article("future", { published: true, actualDate: "2026-11-17" }),
    article("undated", { published: true, dueDate: "2026-11-10" }),
    article("invalid", { published: true, actualDate: "2026-02-30" }),
    article("not-published", { actualDate: "2026-11-15" }),
  ];
  const recent = activationOverview(state([]), [], rows, now).recent;
  assert.equal(recent.start, "2026-09-18");
  assert.deepEqual(recent.rows.map(row => row.key), ["today", "boundary"]);
  assert.equal(recent.total, 2);
  assert.equal(recent.hotelCount, 2);
  assert.equal(recent.publisherCount, 2);
  assert.equal(recent.undatedCount, 2);
});

test("filters use winning publisher/topic after claim, not closed sibling offers", () => {
  const planning = state([slot("linked", { offers: [
    { topicId: "fine-dining", recipients: ["luxury-columnist"] },
    { topicId: "architecture", recipients: ["design-dispatch"] },
  ] })]);
  const rows = [article("claim", { slotId: "linked" }), article("published", { published: true, actualDate: "2026-11-14" })];
  const articles = [fulfillment("claim", "linked")];
  assert.equal(activationOverview(planning, articles, rows, now, { publisher: "design-dispatch" }).months[0].total, 0);
  assert.equal(activationOverview(planning, articles, rows, now, { publisher: "luxury-columnist" }).months[0].total, 1);
  assert.equal(activationOverview(planning, articles, rows, now, { hotel: "different-hotel" }).recent.total, 0);
  assert.equal(activationOverview(planning, articles, rows, now, { search: "luxury columnist" }).recent.total, 1);
});

test("month rollover and current date use New York rather than browser/UTC date", () => {
  const overview = activationOverview(state([]), [], [], new Date("2027-01-01T02:00:00Z"));
  assert.equal(overview.today, "2026-12-31");
  assert.deepEqual(overview.months.map(month => month.month), ["2026-12", "2027-01"]);
  assert.ok(overview.months.every(month => month.total === 0));
});
