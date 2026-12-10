import test from "node:test";
import assert from "node:assert/strict";
import { deliveryMonths, shiftMonth } from "./calendarRange.ts";
import { activationExamples, publishedHistoryExamples } from "./activationExamples.ts";
import { initializeDemoHotels } from "./demoPlanning.ts";
import { initialPlanning, slotMonth } from "./planningModel.ts";
import { emptyAwards } from "./awardedActivationModel.ts";

test("month ranges cross calendar years without reusing column identifiers", () => {
  const months = deliveryMonths("2026-11", "2027-10");
  assert.equal(months.length, 12);
  assert.equal(months[0].label, "Nov 2026");
  assert.equal(months[2].label, "Jan 2027");
  assert.equal(months[2].year, 2027);
  assert.equal(months[2].index, 0);
  assert.equal(new Set(months.map(m => m.key)).size, 12);
  assert.equal(shiftMonth("2026-11", 12), "2027-11");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.deepEqual(deliveryMonths("2027-03", "2026-10"), []);
});
test("past demo history has unique fictitious URLs and dates, preserves capacity and existing records", () => {
  const state = initializeDemoHotels(initialPlanning(), new Date("2026-11-01T12:00:00Z"), () => .25);
  const timeline = activationExamples(state, emptyAwards())!;
  const editable = timeline.planning.slots.find(s => s.systemGenerated && slotMonth(s) < "2026-11")!;
  editable.notes = "Keep this staff-owned plan";
  const before = structuredClone(editable);
  const result = publishedHistoryExamples(timeline.planning, timeline.awards, "2026-11-01")!;
  assert.equal(result.planning.slots.length, state.slots.length);
  assert.deepEqual(result.planning.slots.find(s => s.id === editable.id), before);
  assert.deepEqual(result.awards.articles.filter(a => a.id.startsWith("sample-timeline-")), timeline.awards.articles);
  const history = result.awards.articles.filter(a => a.id.startsWith("sample-history-"));
  assert.ok(history.length > 2);
  assert.equal(new Set(history.map(a => a.publication?.url)).size, history.length);
  assert.ok(history.every(a => a.status === "published" && a.publication?.launchDate && a.publication.launchDate < "2026-11-01"));
  assert.ok(history.every(a => a.publication!.url.startsWith("https://example.com/articles/")));
  assert.equal(publishedHistoryExamples(result.planning, result.awards, "2026-11-01"), null);
});
