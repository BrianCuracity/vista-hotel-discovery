import test from "node:test";
import assert from "node:assert/strict";
import { decodePlanning, initialPlanning, periodTotals, saveDefinition, savePeriod, saveSlot, suggestedSlots, tiers, type Period, type Slot } from "./planningModel.ts";
import { opportunitiesForBrand, planningOpportunity, slotOpportunityId } from "./planningOpportunities.ts";
import { awardOpportunity, decodeAwards, emptyAwards, recordPublication } from "./awardedActivationModel.ts";

const period = (patch: Partial<Period> = {}): Period => ({ id: "period-one", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [], ...patch });
const slot = (patch: Partial<Slot> = {}): Slot => ({ id: "slot-one", periodId: "period-one", hotelId: "mercer-house", topicId: "fine-dining", target: "2026-11-20", interestBy: "2026-11-10", recipients: ["luxury-columnist"], status: "draft", ...patch });
const setup = () => savePeriod(initialPlanning(), period());

test("tier bases and annual boundaries are explicit, isolated and non-overlapping", () => {
  assert.deepEqual(tiers, { Select: 4, Premier: 8, Elite: 12 });
  assert.equal(initialPlanning().periods.length, 0);
  let state = setup();
  state = savePeriod(state, period({ bonuses: [{ amount: 2, reason: "Additional launch coverage", at: "2026-11-01T00:00:00Z" }] }));
  state = savePeriod(state, period({ id: "period-two", start: "2027-01-01", end: "2027-12-31" }));
  assert.equal(periodTotals(state, state.periods[0], []).bonus, 2);
  assert.equal(periodTotals(state, state.periods[1], []).bonus, 0);
  assert.throws(() => savePeriod(state, period({ id: "overlap", start: "2026-11-01", end: "2027-10-31" })), /overlap/);
  assert.throws(() => savePeriod(state, period({ id: "short", start: "2028-01-01", end: "2028-06-30" })), /annual period/);
  assert.doesNotThrow(() => savePeriod(state, period({ id: "anniversary", start: "2028-07-01", end: "2029-06-30" })));
  assert.throws(() => savePeriod(state, period({ bonuses: [] })), /history/);
});

test("bonus and tier changes preserve history and overcommit rather than deleting slots", () => {
  let state = suggestedSlots(setup(), "period-one", 4);
  const slots = structuredClone(state.slots);
  state = savePeriod(state, period({ bonuses: [{ amount: 0, reason: "Confirmed zero adjustment", at: "2026-11-01T00:00:00Z" }] }));
  for (const amount of [-1, .5, NaN]) assert.throws(() => savePeriod(state, { ...state.periods[0], bonuses: [{ amount, reason: "bad", at: "2026-11-01T00:00:00Z" }] }));
  assert.throws(() => savePeriod(state, { ...state.periods[0], tier: "Elite" }), /history/);
  assert.deepEqual(state.slots, slots);
  assert.equal(periodTotals(state, state.periods[0], [{ id: "award", hotelId: "mercer-house", published: false, date: "2026-11-15" }]).remaining, -1);
});

test("suggestions are evenly spread and moving a slot never changes an award snapshot", () => {
  const state = suggestedSlots(setup(), "period-one", 4);
  assert.equal(state.slots.length, 4);
  assert.ok(state.slots.every(s => s.status === "draft" && s.recipients.length === 0));
  assert.deepEqual(state.slots.map(s => s.planningMonth), ["2026-02", "2026-05", "2026-08", "2026-11"]);
  assert.ok(state.slots.every(s => s.target === ""));
  const managed = saveSlot(setup(), slot({ status: "visible" }));
  const opportunity = planningOpportunity(managed, managed.slots[0])!;
  const awarded = awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, "2026-11-01T00:00:00Z", "award-one", opportunity);
  const moved = saveSlot(managed, { ...managed.slots[0], target: "2026-12-20", status: "draft" });
  assert.equal(moved.slots[0].target, "2026-12-20");
  assert.equal(awarded.articles[0].publicationEnd, "2026-11-20");
  assert.doesNotThrow(() => decodeAwards(JSON.stringify(awarded)));
});

test("fulfillment counts distinct URLs once across records and periods, and consumes a linked slot once", () => {
  let state = saveSlot(setup(), slot());
  state = savePeriod(state, period({ id: "next", start: "2027-01-01", end: "2027-12-31" }));
  const articles = [
    { id: "one", hotelId: "mercer-house", published: true, url: "https://www.publisher.com/article/#section", date: "2026-11-20", slotId: "slot-one" },
    { id: "two", hotelId: "mercer-house", published: true, url: "https://publisher.com/article", date: "2027-01-01" },
    { id: "missing-date", hotelId: "mercer-house", published: true, url: "https://publisher.com/undated" },
    { id: "other-hotel", hotelId: "atelier-no-8", published: true, url: "https://publisher.com/article", date: "2026-11-20" },
  ];
  const total = periodTotals(state, state.periods[0], articles);
  assert.equal(total.completed, 1);
  assert.equal(total.scheduled, 0);
  assert.equal(total.remaining, 3);
  assert.equal(periodTotals(state, state.periods[1], articles).completed, 0);
  assert.equal(periodTotals(state, state.periods[0], [{ id: "award", hotelId: "mercer-house", published: false, date: "2026-11-20", slotId: "slot-one" }]).remaining, 3);
});

test("recipient visibility is explicit, supports non-topic-matched brands and preserves retained interest after withdrawal", () => {
  const now = new Date("2026-11-01T12:00:00Z");
  let state = saveSlot(setup(), slot());
  const id = slotOpportunityId(state.slots[0]);
  assert.equal(opportunitiesForBrand(state, "luxury-columnist", [], [], now).some(o => o.id === id), false);
  state = saveSlot(state, { ...state.slots[0], status: "visible", recipients: ["open-air-journal"] });
  assert.equal(opportunitiesForBrand(state, "luxury-columnist", [], [], now).some(o => o.id === id), false);
  assert.equal(opportunitiesForBrand(state, "open-air-journal", [], [], now).some(o => o.id === id), true);
  const managed = planningOpportunity(state, state.slots[0])!;
  let awards = awardOpportunity(emptyAwards(), "open-air-journal", id, "2026-11-01T00:00:00Z", "award-one", managed);
  state = saveSlot(state, { ...state.slots[0], status: "withdrawn" });
  assert.equal(opportunitiesForBrand(state, "open-air-journal", [], [], now).some(o => o.id === id), false);
  assert.equal(opportunitiesForBrand(state, "open-air-journal", [id], [], now).some(o => o.id === id), true);
  awards = recordPublication(awards, "open-air-journal", "award-one", "https://publisher.com/live", "2026-11-21T00:00:00Z");
  assert.doesNotThrow(() => decodeAwards(JSON.stringify(awards)));
  assert.equal(awards.articles[0].status, "published");
});

test("incomplete drafts persist but publication and duplicate recipients are rejected", () => {
  const state = saveSlot(setup(), slot({ topicId: "", interestBy: "", recipients: [] }));
  assert.doesNotThrow(() => decodePlanning(JSON.stringify(state)));
  assert.throws(() => saveSlot(state, { ...state.slots[0], status: "visible" }), /visible opportunity/);
  assert.throws(() => saveSlot(state, slot({ recipients: ["luxury-columnist", "luxury-columnist"] })), /distinct/);
  assert.throws(() => saveSlot(state, slot({ recipients: Array(6).fill("luxury-columnist") })), /distinct/);
  assert.throws(() => saveSlot(state, slot({ target: "2027-01-01" })), /within its period/);
  assert.throws(() => saveSlot(state, slot({ interestBy: "2026-11-21" })), /interest deadline/);
});

test("draft planning cannot change a seeded curated offer before explicit publication", () => {
  const p = period({ hotelId: "walker-hotel-greenwich-village" });
  let state = savePeriod(initialPlanning(), p);
  state = saveSlot(state, slot({ hotelId: p.hotelId }));
  const seedId = "walker-hotel-greenwich-village:fine-dining";
  assert.ok(opportunitiesForBrand(state, "luxury-columnist").some(o => o.id === seedId));
  state = saveSlot(state, { ...state.slots[0], status: "visible", recipients: ["open-air-journal"] });
  assert.ok(!opportunitiesForBrand(state, "luxury-columnist").some(o => o.id === seedId));
  state = saveSlot(state, { ...state.slots[0], status: "draft" });
  assert.ok(!opportunitiesForBrand(state, "luxury-columnist").some(o => o.id === seedId));
});

test("taxonomy preserves identities, source relationships and referenced retirement without inventing official intents", () => {
  let state = setup();
  assert.equal(state.definitions.filter(d => d.kind === "intent").length, 0);
  const category = state.definitions.find(d => d.kind === "category")!;
  assert.throws(() => saveDefinition(state, { ...category, relatedIds: [] }), /preserved/);
  const topic = state.definitions.find(d => d.id === "fine-dining")!;
  state = saveSlot(state, slot({ status: "visible" }));
  assert.throws(() => saveDefinition(state, { ...topic, retired: true }), /active topic/);
  state = saveSlot(state, { ...state.slots[0], status: "withdrawn" });
  state = saveDefinition(state, { ...topic, retired: true });
  assert.equal(state.slots[0].topicId, topic.id);
  assert.equal(state.definitions.find(d => d.id === category.id)?.relatedIds.length, category.relatedIds.length);
});

test("corrupt, incomplete and unknown-version planning storage is rejected, never silently reset", () => {
  for (const raw of ["bad-json", "{}", '{"version":2}', JSON.stringify({ ...setup(), revision: -1 }), JSON.stringify({ ...setup(), periods: [period({ tier: "Unknown" as Period["tier"] })] })]) assert.throws(() => decodePlanning(raw));
  assert.deepEqual(decodePlanning(null), initialPlanning());
});
