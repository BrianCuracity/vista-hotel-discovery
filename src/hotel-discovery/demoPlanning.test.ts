import test from "node:test";
import assert from "node:assert/strict";
import { initializeDemoHotels } from "./demoPlanning.ts";
import { initialPlanning, planningHotels, savePeriod, saveSlot, slotInPeriod, tiers, decodePlanning, type Period } from "./planningModel.ts";

const now = new Date("2026-11-03T12:00:00Z");
const seededRandom = () => {
  let seed = 42;
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
};
test("demo hotel onboarding provides varied tiers, dates and the correct number of unassigned slots", () => {
  const state = initializeDemoHotels(initialPlanning(), now, seededRandom());
  assert.equal(state.periods.length, planningHotels.length);
  assert.equal(new Set(state.periods.map(p => p.tier)).size, 3);
  assert.ok(new Set(state.periods.map(p => p.start)).size > 5);
  assert.ok(state.periods.every(p => p.start <= "2026-11-03" && p.start >= "2026-01-01"));
  for (const p of state.periods) {
    const slots = state.slots.filter(slot => slot.periodId === p.id);
    assert.equal(slots.length, tiers[p.tier]);
    assert.ok(slots.every(slot => slot.status === "draft" && slot.allocation === "base" && slot.recipients.length === 0 && !slot.topicId && slot.target === "" && slotInPeriod(slot, p)));
  }
  assert.doesNotThrow(() => decodePlanning(JSON.stringify(state)));
});
test("onboarding persists as ordinary planning data and does not rerandomize on reload or year changes", () => {
  const state = initializeDemoHotels(initialPlanning(), now, seededRandom());
  const decoded = decodePlanning(JSON.stringify(state));
  assert.deepEqual(initializeDemoHotels(decoded, new Date("2027-01-01"), () => { throw new Error("Must not rerandomize"); }), state);
});
test("existing tiers, boundaries, bonuses, slot IDs and award links are preserved exactly", () => {
  const period: Period = { id: "existing", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Premier",
    bonuses: [{ amount: 1, reason: "Existing grant", at: "2026-01-01T00:00:00Z" }], history: [] };
  let before = savePeriod(initialPlanning(), period);
  before = saveSlot(before, { id: "existing-awarded-slot", hotelId: "mercer-house", periodId: period.id, topicId: "fine-dining",
    target: "2026-11-20", interestBy: "2026-11-10", recipients: ["open-air-journal"], status: "visible", notes: "Keep this slot" });
  const after = initializeDemoHotels(before, now, seededRandom());
  assert.deepEqual(after.periods.find(p => p.hotelId === period.hotelId), period);
  assert.deepEqual(after.slots.filter(s => s.hotelId === period.hotelId), before.slots);
  assert.equal(before.periods.length, 1);
});
test("hotels with existing delivery work receive metadata without extra unreviewed planning obligations", () => {
  const state = initializeDemoHotels(initialPlanning(), now, seededRandom(), new Set(["mercer-house"]));
  assert.ok(state.periods.some(p => p.hotelId === "mercer-house"));
  assert.equal(state.slots.filter(s => s.hotelId === "mercer-house").length, 0);
  assert.ok(state.slots.length > 0);
  assert.throws(() => initializeDemoHotels(initialPlanning(), now, () => NaN), /valid subscription/);
  assert.throws(() => initializeDemoHotels(initialPlanning(), now, () => 1), /valid subscription/);
});
