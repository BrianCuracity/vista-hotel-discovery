import test from "node:test";
import assert from "node:assert/strict";
import { hotelPacing } from "./hotelPacingModel.ts";
import { initialPlanning, type PlanningState, type Fulfillment, type Slot } from "./planningModel.ts";
import type { AdminArticle } from "./adminArticleProjection.ts";

const now = new Date("2026-07-02T16:00:00Z");
const hotel = "mercer-house";
const state = (): PlanningState => ({
  ...initialPlanning(), slots: [], periods: [{ id: "year", hotelId: hotel, start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [] }],
});
const commitment = (id: string, extra: Partial<Fulfillment> = {}): Fulfillment =>
  ({ id, hotelId: hotel, date: "2026-12-14", published: false, ...extra });
const result = (planning: PlanningState, articles: Fulfillment[], date = now, rows: AdminArticle[] = []) =>
  hotelPacing(planning, articles, rows, date, { hotel }).hotels[0];
const slot = (id: string, extra: Partial<Slot> = {}): Slot => ({
  id, hotelId: hotel, periodId: "year", planningMonth: "2026-08", target: "", topicId: "fine-dining",
  recipients: ["luxury-columnist"], interestBy: "2026-08-17", status: "draft", allocation: "base", ...extra,
});
test("pacing classifies all four statuses against elapsed anniversary year", () => {
  for (const [count, status] of [[0, "behind"], [1, "watch"], [2, "on-pace"], [4, "fully-scheduled"]] as const) {
    const value = result(state(), Array.from({ length: count }, (_, i) => commitment(`article-${i}`)));
    assert.equal(value.expected, 2);
    assert.equal(value.target, 4);
    assert.equal(value.committed, count);
    assert.equal(value.status, status);
  }
  const anniversary = state();
  anniversary.periods[0].start = "2026-04-12";
  anniversary.periods[0].end = "2027-04-11";
  assert.equal(result(anniversary, []).expected, 0);
  assert.equal(result(anniversary, []).status, "on-pace");
  assert.equal(result(anniversary, [], new Date("2027-04-11T16:00Z")).expected, 4);
});
test("plan placeholders, interest, bonuses and retired years do not fulfill contracted base target", () => {
  const planning = state();
  planning.slots = [slot("draft"), slot("visible", { status: "visible" }), slot("interested", {
    interests: [{ brandId: "luxury-columnist", topicId: "fine-dining", proposedDate: "2026-08-20", expressedAt: "2026-07-01T16:00Z" }],
  }), slot("bonus", { allocation: "bonus", bonusId: "grant" })];
  planning.periods[0].bonuses = [{ id: "grant", amount: 3, reason: "Bonus", at: "2026-01-01" }];
  assert.equal(result(planning, [commitment("bonus-award", { slotId: "bonus" })]).committed, 0);
  assert.equal(result(planning, []).target, 4);
  assert.equal(result(planning, [commitment("old", { date: "2025-12-20" })]).committed, 0);
});
test("linked assignments and undated publications count once in their original year", () => {
  const planning = state();
  planning.slots = [slot("assigned"), slot("published")];
  const value = result(planning, [
    commitment("one", { slotId: "assigned", date: "2027-01-05" }),
    commitment("duplicate", { slotId: "assigned" }),
    commitment("two", { slotId: "published", date: undefined, published: true, url: "https://example.com/story" }),
    commitment("same-url", { published: true, url: "https://www.example.com/story/#intro" }),
  ]);
  assert.equal(value.committed, 2);
  assert.equal(value.status, "on-pace");
});
test("missing or ambiguous allocation is review-only, not an apparently healthy hotel", () => {
  const planning = state();
  assert.equal(result(planning, [commitment("unknown", { date: undefined })]).status, "review");
  planning.slots = [slot("legacy", { allocation: undefined })];
  assert.equal(result(planning, [commitment("legacy", { slotId: "legacy" })]).status, "review");
  assert.equal(result(planning, [], new Date("2027-01-01T16:00Z")).reason, "No active subscription year");
  planning.periods.push({ ...planning.periods[0], id: "overlap" });
  assert.equal(result(planning, []).reason, "Overlapping subscription years");
});
test("publisher filters select a cohort without reducing hotel commitment counts", () => {
  const planning = state();
  planning.slots = [slot("planned")];
  const articles = [commitment("one"), commitment("two")];
  const value = hotelPacing(planning, articles, [], now, { hotel, publisher: "luxury-columnist" });
  assert.equal(value.hotels.length, 1);
  assert.equal(value.hotels[0].committed, 2);
  assert.equal(value.hotels[0].status, "on-pace");
  assert.equal(hotelPacing(planning, articles, [], now, { hotel, publisher: "no-match" }).hotels.length, 0);
  assert.equal(hotelPacing(planning, articles, [], now, { search: "not a matching hotel" }).hotels.length, 0);
});
test("the pacing read does not mutate stored plans or commitments", () => {
  const planning = state();
  const articles = [commitment("one")];
  const before = JSON.stringify({ planning, articles });
  result(planning, articles);
  assert.equal(JSON.stringify({ planning, articles }), before);
});
