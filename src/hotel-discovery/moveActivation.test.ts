import test from "node:test";
import assert from "node:assert/strict";
import { capacityTotals, initialPlanning, moveScheduledSlot, periodTotals, savePeriod, saveScheduledSlot, type Period, type Slot } from "./planningModel.ts";
import { opportunitiesForBrand, slotOpportunityId } from "./planningOpportunities.ts";
import { marketplaceTopicRows, marketplaceReservations } from "./activationWorkspaceModel.ts";
import { claimReservation } from "./marketplaceClaim.ts";
import { emptyAwards } from "./awardedActivationModel.ts";
const period: Period = { id: "p", hotelId: "mercer-house", start: "2026-11-01", end: "2027-10-31", tier: "Select", reservationsInitialized: true,
  bonuses: [{ id: "grant", amount: 1, reason: "Additional article", at: "2026-11-01T12:00:00Z" }], history: [] };
const slot: Slot = { id: "s", periodId: "p", hotelId: period.hotelId, target: "", planningMonth: "2026-12", allocation: "base",
  topicId: "fine-dining", recipients: ["luxury-columnist"], offers: [
    { topicId: "fine-dining", recipients: ["luxury-columnist"] }, { topicId: "architecture", recipients: ["design-dispatch"] }],
  interestBy: "2026-12-17", status: "visible" };
const setup = (patch: Partial<Slot> = {}) => saveScheduledSlot(savePeriod(initialPlanning(), period), { ...slot, ...patch }, []);
const now = new Date("2026-11-04T15:00:00Z");
test("base and bonus moves preserve allowance, grants, sibling offers and occupied months", () => {
  for (const patch of [{}, { allocation: "bonus" as const, bonusId: "grant" }]) {
    let state = setup(patch);
    state = saveScheduledSlot(state, { ...slot, id: "occupied", planningMonth: "2027-03" }, []);
    const before = structuredClone(state);
    const moved = moveScheduledSlot(state, "s", "2027-03", []);
    assert.deepEqual(state, before);
    assert.equal(moved.slots.length, state.slots.length);
    assert.deepEqual(moved.slots[1], state.slots[1]);
    assert.deepEqual(moved.periods, state.periods);
    assert.deepEqual(capacityTotals(moved, period, []), capacityTotals(state, period, []));
    assert.deepEqual(periodTotals(moved, period, []), periodTotals(state, period, []));
    const { planningMonth, interestBy, history, ...unchanged } = moved.slots[0];
    const { planningMonth: oldMonth, interestBy: oldDeadline, ...old } = state.slots[0];
    assert.deepEqual(unchanged, old);
    assert.equal(planningMonth, "2027-03"); assert.equal(interestBy, "2027-03-17");
    assert.match(history![0].text, /2026-12 to 2027-03/);
    assert.ok(Number.isFinite(Date.parse(history![0].at)));
    assert.equal(slotOpportunityId(moved.slots[0]), slotOpportunityId(state.slots[0]));
    assert.ok(opportunitiesForBrand(state, "luxury-columnist", [], [], now).some(o => o.plannedSlotId === "s"));
    assert.ok(!opportunitiesForBrand(moved, "luxury-columnist", [], [], now).some(o => o.plannedSlotId === "s"));
    const retained = opportunitiesForBrand(moved, "luxury-columnist", [slotOpportunityId(slot)], [], now).find(o => o.plannedSlotId === "s")!;
    assert.equal(retained.closed, true); assert.equal(retained.planningMonth, "2027-03");
    const rows = marketplaceTopicRows(marketplaceReservations(moved, [], new Date("2027-02-01T15:00:00Z"))).filter(r => r.slot.id === "s");
    assert.equal(rows.length, 2);
    assert.ok(rows.every(r => r.slot.planningMonth === "2027-03"));
  }
});
test("draft remains unpublished, moving back into availability opens existing offers only", () => {
  const draft = moveScheduledSlot(setup({ status: "draft" }), "s", "2026-11", []);
  assert.equal(draft.slots[0].status, "draft");
  assert.ok(!opportunitiesForBrand(draft, "luxury-columnist", [], [], now).some(o => o.plannedSlotId === "s"));
  const future = moveScheduledSlot(setup(), "s", "2027-03", []);
  const open = moveScheduledSlot(future, "s", "2026-11", []);
  assert.ok(opportunitiesForBrand(open, "luxury-columnist", [], [], now).some(o => o.plannedSlotId === "s"));
});
test("overrides are retained or explicitly replaced; invalid dates and outside-year moves never mutate", () => {
  const state = setup({ claimDeadlineOverride: true, interestBy: "2026-12-20" });
  assert.equal(moveScheduledSlot(state, "s", "2027-03", []).slots[0].interestBy, "2026-12-20");
  const before = structuredClone(state);
  for (const month of ["", "2027-13", "2026-02-30", "2027-11", "2026-10"])
    assert.throws(() => moveScheduledSlot(state, "s", month, []), /subscription year/);
  assert.throws(() => moveScheduledSlot(state, "s", "2026-11", []), /replacement/);
  for (const deadline of ["", "2026-11-31", "2026-12-01"])
    assert.throws(() => moveScheduledSlot(state, "s", "2026-11", [], deadline), /replacement/);
  const replacement = moveScheduledSlot(state, "s", "2026-11", [], "2026-11-20");
  assert.equal(replacement.slots[0].claimDeadlineOverride, true);
  assert.equal(replacement.slots[0].interestBy, "2026-11-20");
  assert.deepEqual(state, before);
});
test("same month is identity no-op; cancelled, claimed, published and unresolved records stay protected", () => {
  const state = setup();
  assert.equal(moveScheduledSlot(state, "s", "2026-12", []), state);
  for (const published of [false, true])
    assert.throws(() => moveScheduledSlot(state, "s", "2027-03", [{ id: "a", slotId: "s", hotelId: slot.hotelId, published }]), /Refresh and review/);
  assert.throws(() => moveScheduledSlot(setup({ status: "withdrawn" }), "s", "2027-03", []), /cancelled/);
  assert.throws(() => moveScheduledSlot({ ...state, slots: [{ ...state.slots[0], allocation: undefined }] }, "s", "2027-03", []), /allocation review/);
  const awards = claimReservation(state, emptyAwards(), "luxury-columnist", slotOpportunityId(slot), "2026-12-26", now);
  assert.equal(awards.articles.length, 1);
  assert.throws(() => moveScheduledSlot(state, "s", "2027-03", [{ id: awards.articles[0].id, hotelId: slot.hotelId, slotId: "s", published: false }]), /assigned/);
});
