import test from "node:test";
import assert from "node:assert/strict";
import { configuredTopics, illustrativeHotelPlanning, performanceLabel, recommendationLabel, suggestedBrands, validateHotelPlanning } from "./hotelTopicPlanning.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { initialPlanning, migratePlanningMonths, monthBounds, savePeriod, saveScheduledSlot, saveSlot, suggestedSlots, validatePlanning, slotMonth, capacityTotals, type Slot, type Period } from "./planningModel.ts";
import { planningOpportunity, opportunitiesForBrand, slotOpportunityId } from "./planningOpportunities.ts";
import { awardOpportunity, decodeAwards, emptyAwards } from "./awardedActivationModel.ts";

const period: Period = { id: "p", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [] };
const plan = (patch: Partial<Slot> = {}): Slot => ({ id: "s", periodId: "p", hotelId: period.hotelId, topicId: "fine-dining",
  planningMonth: "2026-11", target: "", recipients: ["luxury-columnist"], interestBy: "2026-11-10", status: "draft", allocation: "base", ...patch });
const setup = (p = period) => savePeriod(initialPlanning(), p);

test("property configuration is bounded, explicit, supports fewer topics and honest missing data", () => {
  assert.ok(illustrativeHotelPlanning.every(c => c.topics.length <= 6));
  assert.equal(configuredTopics("mercer-house").length, 4);
  assert.equal(configuredTopics("atelier-no-8").length, 3);
  assert.deepEqual(configuredTopics("unknown"), []);
  assert.equal(configuredTopics("mercer-house").at(-1)?.performance, "performing-well");
  const dining = configuredTopics("mercer-house").find(t => t.topicId === "fine-dining")!;
  assert.equal(performanceLabel(dining), "4th of 10");
  assert.equal(recommendationLabel(dining), "13% recommendation rate");
  const missing = { topicId: "unknown", performance: "unavailable" as const, source: "illustrative" as const };
  assert.equal(performanceLabel(missing), "Competitive position unavailable");
  assert.equal(recommendationLabel(missing), "Recommendation rate unavailable");
  assert.equal(recommendationLabel({ ...missing, recommendationRate: 0 }), "0% recommendation rate");
  assert.throws(() => validateHotelPlanning({ hotelId: "bad", topics: Array(7).fill(dining), recommendations: {} }), /six/);
  assert.throws(() => validateHotelPlanning({ hotelId: "bad", topics: [{ ...dining, rank: 11 }], recommendations: {} }), /performance/);
});
test("every configured hotel-topic has stable fictitious metrics and publisher suggestions", () => {
  for (const hotel of illustrativeHotelPlanning) {
    for (const topic of hotel.topics) {
      assert.ok(topic.rank && topic.competitiveSetSize && topic.rank <= topic.competitiveSetSize);
      assert.ok(topic.recommendationRate !== undefined && topic.recommendationRate > 0);
      const suggestions = suggestedBrands(hotel.hotelId, topic.topicId);
      assert.ok(suggestions.length >= 3 && suggestions.length <= 5);
      assert.equal(new Set(suggestions).size, suggestions.length);
      assert.ok(suggestions.every(id => publishingBrands.some(brand => brand.id === id)));
    }
  }
  assert.notDeepEqual(suggestedBrands("isla-linen", "arts-culture"), suggestedBrands("isla-linen", "architecture"));
});
test("ordered illustrative suggestions belong to exact hotel/topic pairs, independent of manual recipients", () => {
  const dining = suggestedBrands("mercer-house", "fine-dining");
  const architecture = suggestedBrands("mercer-house", "architecture");
  assert.equal(dining.length, 5);
  assert.notDeepEqual(dining, architecture);
  assert.deepEqual(suggestedBrands("unconfigured", "fine-dining"), []);
  assert.equal(suggestedBrands("mercer-house", "boutique").length, 5);
  let state = saveScheduledSlot(setup(), plan({ recipients: publishingBrands.map(b => b.id), status: "visible" }), []);
  state = saveScheduledSlot(state, { ...state.slots[0], notes: "Manual choices preserved" }, []);
  assert.equal(state.slots[0].recipients.length, 7);
  for (const brand of publishingBrands) assert.ok(opportunitiesForBrand(state, brand.id, [], [], new Date("2026-11-01T12:00:00Z")).some(o => o.plannedSlotId === "s"));
  assert.throws(() => saveScheduledSlot(state, { ...state.slots[0], recipients: ["unknown"] }, []), /known publisher/);
  assert.throws(() => saveScheduledSlot(state, { ...state.slots[0], recipients: ["luxury-columnist", "luxury-columnist"] }, []), /distinct/);
});
test("legacy migration retains stable links and original targets, never changes committed slots, and is idempotent", () => {
  let state = saveSlot(setup(), plan({ planningMonth: undefined, target: "2026-11-20", status: "visible" }));
  state = saveSlot(state, plan({ id: "awarded", planningMonth: undefined, target: "2026-11-22" }));
  const id = slotOpportunityId(state.slots[0]);
  const before = structuredClone(state);
  const migrated = migratePlanningMonths(state, new Set(["awarded"]));
  assert.deepEqual(state, before);
  assert.equal(slotOpportunityId(migrated.slots[0]), id);
  assert.equal(migrated.slots[0].target, "");
  assert.equal(migrated.slots[0].legacyTarget, "2026-11-20");
  assert.equal(migrated.slots[0].planningMonth, "2026-11");
  assert.equal(migrated.slots[0].history?.length, 1);
  assert.deepEqual(migrated.slots[1], before.slots[1]);
  assert.deepEqual(migratePlanningMonths(migrated, new Set(["awarded"])), migrated);
  assert.equal(capacityTotals(migrated, period, []).baseRemaining, 2);
});
test("month-only opportunities require explicit commitment date, within month and annual ledger", () => {
  const state = saveScheduledSlot(setup(), plan({ status: "visible" }), []);
  const opportunity = planningOpportunity(state, state.slots[0])!;
  assert.equal(opportunity.publicationEnd, "");
  assert.match(opportunity.publication, /November 2026/);
  assert.equal(opportunity.publicationStart, "");
  const award = (due?: string) => awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, "2026-11-04T12:00:00Z", "a", opportunity, due);
  for (const due of [undefined, "", "2026-11-31", "2026-12-01", "2026-11-03"]) assert.throws(() => award(due));
  const committed = award("2026-11-26");
  assert.equal(committed.articles[0].publicationEnd, "2026-11-26");
  assert.equal(committed.articles[0].publicationStart, "2026-11-26");
  assert.doesNotThrow(() => decodeAwards(JSON.stringify(committed)));
  assert.equal(state.slots[0].target, "");
});
test("month-only plans use their recorded annual allocation without a boundary confirmation", () => {
  const p = { ...period, start: "2026-01-15", end: "2027-01-14" };
  const candidate = plan({ planningMonth: "2027-01", interestBy: "2026-12-20", status: "visible" });
  const state = saveScheduledSlot(setup(p), candidate, []);
  assert.equal(state.slots[0].periodId, p.id);
  assert.equal(state.slots[0].boundaryConfirmed, undefined);
  const opportunity = planningOpportunity(state, state.slots[0])!;
  assert.equal(opportunity.boundaryReview, undefined);
  assert.throws(() => awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, "2027-01-01T00:00:00Z", "a", opportunity, "2027-01-20"), /subscription year/);
  assert.doesNotThrow(() => awardOpportunity(emptyAwards(), "luxury-columnist", opportunity.id, "2027-01-01T00:00:00Z", "a", opportunity, "2027-01-12"));
  const legacy = saveSlot(setup(p), plan({ planningMonth: undefined, target: "2027-01-12", interestBy: "2026-12-20", status: "visible" }));
  const migrated = migratePlanningMonths(legacy, new Set());
  assert.equal(opportunitiesForBrand(migrated, "luxury-columnist", [], [], new Date("2026-11-01T12:00:00Z")).some(o => o.plannedSlotId === "s" && !o.closed), true);
});
test("existing nonconfigured topics survive migration and review rather than being silently replaced", () => {
  const legacy = { ...setup(), slots: [plan({ topicId: "adventure", planningMonth: undefined, target: "2026-11-20" })] };
  validatePlanning(legacy);
  const migrated = migratePlanningMonths(legacy, new Set());
  assert.equal(migrated.slots[0].topicId, "adventure");
  assert.doesNotThrow(() => saveScheduledSlot(migrated, { ...migrated.slots[0], notes: "Review" }, []));
  assert.throws(() => saveScheduledSlot(setup(), plan({ topicId: "adventure" }), []), /configured topics/);
});
test("cancellation preserves history and cannot cancel awarded work; year and capacity bounds remain intact", () => {
  let state = saveScheduledSlot(setup(), plan(), []);
  const fulfillment = [{ id: "a", slotId: "s", hotelId: period.hotelId, date: "2026-11-26", published: false }];
  assert.throws(() => saveScheduledSlot(state, { ...state.slots[0], status: "withdrawn" }, fulfillment), /view-only/);
  state = saveScheduledSlot(state, { ...state.slots[0], status: "withdrawn" }, []);
  assert.equal(state.slots[0].history?.length, 1);
  assert.equal(capacityTotals(state, period, []).baseRemaining, 4);
  assert.throws(() => saveScheduledSlot(state, plan({ id: "outside", planningMonth: "2027-01" }), []), /within its period/);
  assert.throws(() => validatePlanning({ ...state, slots: [plan({ target: "2026-11-15" })] }), /generated publication date/);
  assert.equal(slotMonth(plan()), "2026-11");
});

test("Elite anniversary suggestions fill twelve slots across eleven wholly covered months without inventing boundary allocation", () => {
  const p: Period = { ...period, start: "2026-11-03", end: "2027-11-02", tier: "Elite" };
  const before = setup(p);
  const state = suggestedSlots(before, p.id, 12);
  assert.equal(before.slots.length, 0);
  assert.equal(state.slots.length, 12);
  assert.equal(new Set(state.slots.map(slotMonth)).size, 11);
  assert.equal(new Set(state.slots.map(s => s.id)).size, 12);
  assert.ok(state.slots.every(s => s.target === "" && !s.boundaryConfirmed && s.status === "draft" &&
    monthBounds(slotMonth(s)).start >= p.start && monthBounds(slotMonth(s)).end <= p.end));
  assert.equal(capacityTotals(state, p, []).baseRemaining, 0);
  assert.throws(() => suggestedSlots(state, p.id, 1), /No remaining/);
  const withBonus = setup({ ...p, bonuses: [{ id: "b", amount: 2, reason: "Launch", at: "2026-11-01T00:00:00Z" }] });
  const extended = suggestedSlots(withBonus, p.id, 14);
  assert.equal(extended.slots.length, 14);
  assert.equal(extended.slots.filter(s => s.allocation === "bonus").length, 2);
  assert.equal(capacityTotals(extended, extended.periods[0], []).bonusRemaining, 0);
});
