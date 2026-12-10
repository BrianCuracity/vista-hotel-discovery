import test from "node:test";
import assert from "node:assert/strict";
import {
  initialPlanning, savePeriod, saveSlot, saveScheduledSlot, addBonusSlot, removeBonusSlot,
  attributeSlot, capacityTotals, periodTotals, slotActive, slotProgress, decodePlanning, suggestedSlots,
  type Period, type Slot, type Fulfillment,
} from "./planningModel.ts";
import { awardOpportunity, emptyAwards } from "./awardedActivationModel.ts";
import { planningOpportunity } from "./planningOpportunities.ts";

const period: Period = { id: "p", hotelId: "mercer-house", start: "2026-07-01", end: "2027-06-30", tier: "Select", bonuses: [], history: [] };
const slot = (id = "s", patch: Partial<Slot> = {}): Slot => ({ id, periodId: "p", hotelId: "mercer-house", target: "2026-11-20", topicId: "fine-dining", recipients: ["open-air-journal"], interestBy: "2026-11-10", status: "draft", allocation: "base", ...patch });
const setup = () => savePeriod(initialPlanning(), period);
const award = (patch: Partial<Fulfillment> = {}): Fulfillment => ({ id: "a", hotelId: "mercer-house", slotId: "s", date: "2026-11-20", published: false, ...patch });

test("matrix progress comes from stable award links, not visibility, interest, or matching topic", () => {
  assert.equal(slotProgress(slot(), []), "Unassigned");
  assert.equal(slotProgress(slot("s", { status: "visible" }), [], new Date("2026-11-04T12:00:00Z")), "Available to publishers");
  assert.equal(slotProgress(slot("s", { status: "withdrawn" }), [award()]), "Assigned");
  assert.equal(slotProgress(slot("s", { status: "withdrawn" }), [award({ published: true, url: "https://publisher.com/live" })]), "Published");
  assert.equal(slotProgress(slot(), [award({ published: true })]), "Assigned");
  assert.equal(slotProgress(slot(), [award({ slotId: "another" })]), "Unassigned");
  assert.equal(slotProgress(slot(), [award({ hotelId: "admin-corrected-hotel", published: true, url: "https://publisher.com/live" })]), "Published");
  assert.equal(slotActive(slot("s", { status: "withdrawn" }), []), false);
  assert.equal(slotActive(slot("s", { status: "withdrawn" }), [award()]), true);
});

test("available status requires an open claim window and eligible recipients", () => {
  const visible = slot("s", { status: "visible" });
  assert.equal(slotProgress(visible, [], new Date("2026-08-31T12:00:00Z")), "Unassigned");
  assert.equal(slotProgress(visible, [], new Date("2026-09-01T12:00:00Z")), "Available to publishers");
  assert.equal(slotProgress(visible, [], new Date("2026-11-17T04:59:59Z")), "Available to publishers");
  assert.equal(slotProgress(visible, [], new Date("2026-11-17T05:00:00Z")), "Unassigned");
  assert.equal(slotProgress({ ...visible, recipients: [] }, [], new Date("2026-11-04T12:00:00Z")), "Unassigned");
  assert.equal(slotProgress({ ...visible, claimDeadlineOverride: true }, [], new Date("2026-11-11T12:00:00Z")), "Unassigned");
  assert.equal(slotProgress(visible, [award()], new Date("2026-11-20T12:00:00Z")), "Assigned");
});

test("normal slots cannot consume bonus capacity silently and bonus changes are atomic with history", () => {
  let state = setup();
  for (let i = 0; i < 4; i++) state = saveScheduledSlot(state, slot(`base-${i}`), []);
  const before = structuredClone(state);
  assert.throws(() => saveScheduledSlot(state, slot("overflow"), []), /overcommit/);
  assert.throws(() => addBonusSlot(state, slot("bad"), "", []), /reason/);
  assert.deepEqual(state, before);
  state = addBonusSlot(state, slot("bonus"), "Launch coverage", []);
  const b = state.slots.find(s => s.id === "bonus")!;
  assert.equal(b.allocation, "bonus");
  assert.equal(state.periods[0].bonuses[0].id, b.bonusId);
  assert.deepEqual(capacityTotals(state, state.periods[0], []), { baseRemaining: 0, bonusRemaining: 0, unattributed: 0, reviewRequired: false });
  assert.equal(periodTotals(state, state.periods[0], []).remaining, 0);
  assert.throws(() => saveScheduledSlot(state, slot("normal-overflow"), []), /overcommit/);
  assert.throws(() => removeBonusSlot(state, "bonus", [award({ slotId: "bonus" })], "Unused"), /cannot be removed/);
  state = removeBonusSlot(state, "bonus", [], "Unused campaign");
  assert.equal(state.slots.find(s => s.id === "bonus")!.status, "withdrawn");
  assert.equal(state.periods[0].bonuses[0].retired, true);
  assert.equal(state.periods[0].bonuses[0].amount, 1);
  assert.equal(state.periods[0].history.length, 2);
  assert.equal(periodTotals(state, state.periods[0], []).bonus, 0);
  assert.doesNotThrow(() => decodePlanning(JSON.stringify(state)));
});

test("legacy bonus review is explicit, supports historical awards, and preserves all identifiers", () => {
  let state = savePeriod(initialPlanning(), { ...period, bonuses: [{ amount: 2, reason: "Legacy grant", at: "2026-07-01T00:00:00Z" }] });
  state = saveSlot(state, slot("s", { allocation: undefined }));
  const raw = JSON.stringify(state);
  assert.equal(decodePlanning(raw).slots[0].allocation, undefined);
  assert.equal(capacityTotals(state, state.periods[0], []).reviewRequired, true);
  assert.throws(() => saveScheduledSlot(state, slot("new"), []), /Review legacy/);
  assert.throws(() => suggestedSlots(state, "p", 1), /Review legacy/);
  state = attributeSlot(state, "s", "bonus", "legacy:0", [award()]);
  assert.equal(state.slots[0].id, "s");
  assert.equal(state.slots[0].bonusId, "legacy:0");
  assert.equal(capacityTotals(state, state.periods[0], [award()]).reviewRequired, false);
  assert.equal(periodTotals(state, state.periods[0], [award()]).remaining, 5);
  assert.throws(() => attributeSlot(state, "s", "base", undefined, [award()]), /already been attributed/);
});

test("removing one uncommitted slot from a legacy group preserves grants, other slots, and awards", () => {
  let state = savePeriod(initialPlanning(), { ...period, bonuses: [{ amount: 2, reason: "Legacy grant", at: "2026-07-01T00:00:00Z" }] });
  state = saveSlot(state, slot("one", { allocation: "bonus", bonusId: "legacy:0" }));
  state = saveSlot(state, slot("two", { allocation: "bonus", bonusId: "legacy:0" }));
  state = removeBonusSlot(state, "one", [award({ slotId: "two" })], "Campaign cancelled");
  assert.equal(state.periods[0].bonuses[0].amount, 2);
  assert.equal(state.periods[0].bonuses[0].retired, true);
  assert.equal(state.periods[0].bonuses[1].amount, 1);
  assert.equal(state.slots[1].id, "two");
  assert.equal(state.slots[1].status, "draft");
  assert.equal(periodTotals(state, state.periods[0], [award({ slotId: "two" })]).remaining, 4);
  assert.doesNotThrow(() => decodePlanning(JSON.stringify(state)));
});

test("cross-year reservations and URL accounting remain distinct and linked slots count once", () => {
  let state = saveScheduledSlot(setup(), slot(), []);
  state = addBonusSlot(state, slot("bonus", { target: "2027-05-20" }), "Spring", []);
  const articles = [award({ published: true, url: "https://publisher.com/story" }), award({ id: "duplicate", slotId: undefined, published: true, url: "https://www.publisher.com/story/#hash" })];
  const totals = periodTotals(state, state.periods[0], articles);
  assert.equal(totals.completed, 1);
  assert.equal(totals.scheduled, 1);
  assert.equal(totals.remaining, 3);
  assert.equal(capacityTotals(state, state.periods[0], articles).baseRemaining, 3);
  assert.equal(capacityTotals(state, state.periods[0], [award({ date: "2027-08-01" })]).baseRemaining, 3);
  assert.throws(() => saveScheduledSlot(state, { ...state.slots[0], target: "2026-12-20" }, [award()]), /view-only/);
  assert.equal(state.slots[0].target, "2026-11-20");
});

test("storage validates allocation, notes and grant metadata without rewriting old records", () => {
  const state = saveSlot(setup(), slot());
  for (const patch of [{ allocation: "unknown" }, { allocation: "bonus", bonusId: "missing" }, { notes: 3 }, { notes: "x".repeat(2001) }, { bonusId: "orphan" }]) {
    assert.throws(() => decodePlanning(JSON.stringify({ ...state, slots: [{ ...state.slots[0], ...patch }] })));
  }
  assert.throws(() => saveSlot(state, { ...state.slots[0], id: "other", allocation: "bonus", bonusId: "missing" }));
  assert.throws(() => saveSlot(state, { ...state.slots[0], allocation: "bonus" }), /explicit entitlement/);
  assert.throws(() => saveSlot(state, { ...state.slots[0], periodId: "other" }), /retain its hotel/);
});

test("hotel-corrected awards retain their originating reservation and cannot free extra base capacity", () => {
  let state = setup();
  for (const id of ["s", "two", "three", "four"]) state = saveScheduledSlot(state, slot(id), []);
  for (const published of [false, true]) {
    const articles = [award({ hotelId: "atelier-no-8", published, ...(published ? { url: "https://publisher.com/corrected" } : {}) })];
    // Fulfillment credit follows the corrected hotel; planning reservations do not.
    assert.equal(periodTotals(state, state.periods[0], articles).remaining, 1);
    assert.equal(capacityTotals(state, state.periods[0], articles).baseRemaining, 0);
    assert.throws(() => saveScheduledSlot(state, slot("overflow"), articles), /overcommit/);
    assert.throws(() => suggestedSlots(state, "p", 1, articles), /No remaining/);
  }
  assert.equal(capacityTotals(state, state.periods[0], [award()]).baseRemaining, 0);
  const withdrawn = saveSlot(state, { ...state.slots[0], status: "withdrawn" });
  assert.equal(capacityTotals(withdrawn, withdrawn.periods[0], [award({ hotelId: "atelier-no-8" })]).baseRemaining, 0);
});

test("one planned slot cannot be awarded to multiple offered publishers", () => {
  const state = saveSlot(setup(), slot("s", { status: "visible", recipients: ["open-air-journal", "luxury-columnist"] }));
  const opportunity = planningOpportunity(state, state.slots[0])!;
  const awards = awardOpportunity(emptyAwards(), "open-air-journal", opportunity.id, "2026-11-01T00:00:00Z", "award-1", opportunity);
  assert.throws(() => awardOpportunity(awards, "luxury-columnist", opportunity.id, "2026-11-02T00:00:00Z", "award-2", opportunity), /only one awarded publisher/);
});
