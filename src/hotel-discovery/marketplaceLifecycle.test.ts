import test from "node:test";
import assert from "node:assert/strict";
import { calendarPhase, claimDeadline, marketplaceToday, nextMarketplaceBoundary, releaseDate } from "./marketplaceCalendar.ts";
import { claimReservation, saveMarketplaceClaim } from "./marketplaceClaim.ts";
import { reconcileMarketplace } from "./marketplacePlanning.ts";
import { capacityTotals, decodePlanning, initialPlanning, removeBonusSlot, savePeriod, saveScheduledSlot, slotOffers, tiers, type Period, type Slot } from "./planningModel.ts";
import { configuredTopics, defaultTopicCandidates, illustrativeHotelPlanning } from "./hotelTopicPlanning.ts";
import { cutoffFor, opportunitiesForBrand, planningOpportunity, slotOpportunityId } from "./planningOpportunities.ts";
import { awardStorageKey, decodeAwards, emptyAwards, recordPublication } from "./awardedActivationModel.ts";
import { planningFulfillment } from "./planningFulfillment.ts";
import { contentStorageKey } from "./contentModel.ts";
import { missionControlStorageKey } from "./missionControlModel.ts";

const now = new Date("2026-11-04T15:00:00Z");
const period: Period = { id: "annual", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [] };
const slot: Slot = { id: "monthly", periodId: period.id, hotelId: period.hotelId, allocation: "base",
  topicId: "fine-dining", recipients: ["luxury-columnist"], offers: [
    { topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] },
    { topicId: "architecture", recipients: ["design-dispatch"] },
  ], target: "", planningMonth: "2026-11", interestBy: "2026-11-16", status: "visible" };
const setup = () => saveScheduledSlot(savePeriod(initialPlanning(), period), structuredClone(slot), []);
const offerId = slotOpportunityId(slot);
test("release and cutoff are calendar policy with inclusive New York cutoff across DST/leap/year boundaries", () => {
  assert.equal(releaseDate("2026-11"), "2026-09-01");
  assert.equal(releaseDate("2027-01"), "2026-11-01");
  assert.equal(claimDeadline("2026-11"), "2026-11-16");
  assert.equal(claimDeadline("2028-02"), "2028-02-15");
  assert.equal(claimDeadline("2027-02"), "2027-02-14");
  assert.equal(claimDeadline("2026-12"), "2026-12-17");
  assert.equal(marketplaceToday(new Date("2026-11-17T04:59:59Z")), "2026-11-16");
  assert.equal(calendarPhase("2026-11", claimDeadline("2026-11"), new Date("2026-09-01T03:59:59Z")), "Future");
  assert.equal(calendarPhase("2026-11", claimDeadline("2026-11"), new Date("2026-09-01T04:00:00Z")), "Open");
  assert.equal(calendarPhase("2026-11", claimDeadline("2026-11"), new Date("2026-11-17T04:59:59Z")), "Open");
  assert.equal(calendarPhase("2026-11", claimDeadline("2026-11"), new Date("2026-11-17T05:00:00Z")), "Closed");
  assert.equal(nextMarketplaceBoundary(new Date("2026-03-08T05:01:00Z")).toISOString(), "2026-03-09T04:00:00.000Z");
  assert.equal(nextMarketplaceBoundary(new Date("2026-11-01T04:01:00Z")).toISOString(), "2026-11-02T05:00:00.000Z");
});
test("annual reconciliation fills tier capacity once, preserves staff months, bonuses, and cancellations", () => {
  for (const tier of Object.keys(tiers) as Period["tier"][]) {
    const p = { ...period, tier };
    const state = reconcileMarketplace(savePeriod(initialPlanning(), p), []);
    assert.equal(state.slots.length, tiers[tier]);
    assert.equal(new Set(state.slots.map(s => s.id)).size, tiers[tier]);
    assert.equal(capacityTotals(state, state.periods[0], []).baseRemaining, 0);
    assert.deepEqual(reconcileMarketplace(state, []), state);
    assert.ok(state.slots.every(s => s.offers?.length && s.status === "visible"));
    const adjusted = saveScheduledSlot(state, { ...state.slots[0], planningMonth: "2026-12", status: "draft", notes: "Staff adjusted" }, []);
    assert.deepEqual(reconcileMarketplace(adjusted, []), adjusted);
    const cancelled = saveScheduledSlot(adjusted, { ...adjusted.slots[0], status: "withdrawn" }, []);
    assert.equal(reconcileMarketplace(cancelled, []).slots.length, tiers[tier]);
  }
  const bonusPeriod = { ...period, bonuses: [{ id: "grant", amount: 1, reason: "Launch", at: now.toISOString() }] };
  let state = savePeriod(initialPlanning(), bonusPeriod);
  state = saveScheduledSlot(state, { ...slot, id: "bonus", allocation: "bonus", bonusId: "grant" }, []);
  state = reconcileMarketplace(state, []);
  assert.equal(state.slots.length, 5);
  assert.equal(state.slots[0].id, "bonus");
  const legacyBonus = savePeriod(initialPlanning(), { ...period, bonuses: [{ amount: 1, reason: "Legacy", at: now.toISOString() }] });
  const legacy = { ...legacyBonus, slots: [{ ...slot, allocation: undefined }] };
  assert.equal(reconcileMarketplace(legacy, []).slots.length, 1);
});
test("topic defaults use relative rank, recommendation tie break and needs-attention candidates; unknown stays unavailable", () => {
  const configured = configuredTopics("mercer-house");
  assert.deepEqual(defaultTopicCandidates("mercer-house"), configured.filter(t => t.performance === "needs-attention"));
  assert.deepEqual(defaultTopicCandidates("unknown"), []);
  const fixture = illustrativeHotelPlanning.find(c => c.hotelId === "mercer-house")!;
  const original = fixture.topics;
  try {
    fixture.topics = original.map((t, i) => ({ ...t, rank: 2, competitiveSetSize: 4, recommendationRate: i, performance: "performing-well" }));
    assert.equal(defaultTopicCandidates("mercer-house").length, 1);
    assert.equal(defaultTopicCandidates("mercer-house")[0].topicId, original[0].topicId);
    fixture.topics[1].rank = 3;
    assert.equal(defaultTopicCandidates("mercer-house")[0].topicId, original[1].topicId);
  } finally { fixture.topics = original; }
});
test("persisted empty legacy cancellations never reopen, replace a cancellation or poison a retired bonus ledger", () => {
  const blank: Slot = { ...slot, topicId: "", recipients: [], offers: undefined, interestBy: "", status: "draft" };
  const bonusPeriod = { ...period, reservationsInitialized: true, bonuses: [{ id: "legacy-grant", amount: 1, reason: "Launch", at: now.toISOString() }] };
  let bonus = saveScheduledSlot(savePeriod(initialPlanning(), bonusPeriod), { ...blank, allocation: "bonus", bonusId: "legacy-grant" }, []);
  bonus = removeBonusSlot(bonus, blank.id, [], "Staff cancelled the legacy bonus.");
  const original = JSON.parse(JSON.stringify(bonus.slots[0]));
  for (let reload = 0; reload < 3; reload++) {
    bonus = reconcileMarketplace(decodePlanning(JSON.stringify(bonus)), []);
    assert.deepEqual(bonus.slots[0], original);
    assert.equal(bonus.periods[0].bonuses[0].retired, true);
    assert.equal(bonus.slots[0].status, "withdrawn");
    assert.doesNotThrow(() => decodePlanning(JSON.stringify(bonus)));
  }
  // An older cancellation can lack both history and initialization metadata.
  const base = { ...savePeriod(initialPlanning(), period), slots: [{ ...blank, status: "withdrawn" as const }] };
  const reconciled = reconcileMarketplace(decodePlanning(JSON.stringify(base)), []);
  assert.deepEqual(reconciled.slots.find(s => s.id === blank.id), JSON.parse(JSON.stringify(base.slots[0])));
  assert.equal(reconciled.slots.filter(s => s.status !== "withdrawn").length, 3);
  assert.deepEqual(reconcileMarketplace(decodePlanning(JSON.stringify(reconciled)), []), reconciled);
  const staffDraft = { ...savePeriod(initialPlanning(), { ...period, reservationsInitialized: true }), slots: [blank] };
  const migrated = reconcileMarketplace(decodePlanning(JSON.stringify(staffDraft)), []);
  assert.equal(migrated.slots[0].status, "draft");
  assert.ok(migrated.slots[0].offers?.length);
  assert.ok(!opportunitiesForBrand(migrated, "luxury-columnist", [], [], now).some(o => o.plannedSlotId === blank.id));
});
test("an earlier legacy staff cutoff survives persistence and stays closed after the chosen day", () => {
  const legacy = { ...setup(), slots: [{ ...slot, offers: undefined, interestBy: "2026-11-05" }] };
  let state = decodePlanning(JSON.stringify(legacy));
  const afterCutoff = new Date("2026-11-06T05:00:00Z");
  for (let reload = 0; reload < 3; reload++) {
    state = reconcileMarketplace(decodePlanning(JSON.stringify(state)), []);
    assert.equal(state.slots[0].interestBy, "2026-11-05");
    assert.equal(state.slots[0].claimDeadlineOverride, true);
    assert.equal(cutoffFor(state.slots[0]), "2026-11-05");
    assert.ok(!opportunitiesForBrand(state, "luxury-columnist", [], [], afterCutoff).some(o => o.plannedSlotId === slot.id));
    assert.throws(() => claimReservation(state, emptyAwards(), "luxury-columnist", offerId, "2026-11-26", afterCutoff));
  }
});
test("first claim binds selected pair only; siblings close for all brands and independent reservations remain open", () => {
  let state = setup();
  state = saveScheduledSlot(state, { ...slot, id: "independent" }, []);
  const before = structuredClone(state);
  assert.ok(opportunitiesForBrand(state, "design-dispatch", [], [], now).some(o => o.topicId === "architecture"));
  assert.ok(!opportunitiesForBrand(state, "luxury-columnist", [], [], now).some(o => o.topicId === "architecture" && o.plannedSlotId === slot.id));
  const awards = claimReservation(state, emptyAwards(), "luxury-columnist", offerId, "2026-11-26", now, "claim");
  assert.equal(awards.articles.length, 1);
  assert.equal(awards.articles[0].status, "in-progress");
  assert.equal(awards.articles[0].seenAt, undefined);
  assert.equal(awards.articles[0].publicationEnd, "2026-11-26");
  assert.equal(awards.articles[0].opportunitySnapshot?.topicId, "fine-dining");
  for (const brand of ["luxury-columnist", "table-notebook", "design-dispatch"]) {
    assert.ok(!opportunitiesForBrand(state, brand, [], awards.articles, now).some(o => o.plannedSlotId === slot.id));
    assert.ok(opportunitiesForBrand(state, brand, [], awards.articles, now).some(o => o.plannedSlotId === "independent"));
  }
  assert.throws(() => claimReservation(state, awards, "design-dispatch", slotOpportunityId(slot, "architecture"), "2026-11-27", now), /closed/);
  assert.throws(() => claimReservation(state, awards, "luxury-columnist", offerId, "2026-11-26", now), /closed/);
  assert.deepEqual(state, before);
  assert.doesNotThrow(() => decodeAwards(JSON.stringify(awards)));
});
test("claim rejects invalid dates, current eligibility changes, future and cutoff; NY claim day applies", () => {
  const state = setup();
  for (const date of ["", "2026-11-31", "2026-10-31", "2026-12-01", "2026-11-03"])
    assert.throws(() => claimReservation(state, emptyAwards(), "luxury-columnist", offerId, date, now));
  assert.throws(() => claimReservation(state, emptyAwards(), "design-dispatch", offerId, "2026-11-26", now), /closed/);
  for (const time of ["2026-08-31T23:59:59Z", "2026-11-17T05:00:00Z"])
    assert.throws(() => claimReservation(state, emptyAwards(), "luxury-columnist", offerId, "2026-11-26", new Date(time)), /closed/);
  assert.doesNotThrow(() => claimReservation(state, emptyAwards(), "luxury-columnist", offerId, "2026-11-16", new Date("2026-11-17T04:59:59Z")));
  const retired = { ...state, definitions: state.definitions.map(d => d.id === "fine-dining" ? { ...d, retired: true } : d) };
  assert.throws(() => claimReservation(retired, emptyAwards(), "luxury-columnist", offerId, "2026-11-26", now), /closed/);
});
test("rescheduling retains deadline overrides and claims need no boundary confirmation", () => {
  const state = setup();
  const moved = saveScheduledSlot(state, { ...state.slots[0], planningMonth: "2026-12" }, []);
  assert.equal(moved.slots[0].interestBy, "2026-12-17");
  const extended = saveScheduledSlot(state, { ...state.slots[0], claimDeadlineOverride: true, interestBy: "2026-11-20" }, []);
  assert.equal(saveScheduledSlot(extended, { ...extended.slots[0], planningMonth: "2026-12" }, []).slots[0].interestBy, "2026-11-20");
  const partial = { ...state, periods: [{ ...period, start: "2026-11-15", end: "2027-11-14" }] };
  assert.throws(() => claimReservation(partial, emptyAwards(), "luxury-columnist", offerId, "2026-11-10", now), /subscription year/);
  assert.doesNotThrow(() => claimReservation(partial, emptyAwards(), "luxury-columnist", offerId, "2026-11-20", now));
});
test("removed topics retain closed history links without another claim and lists may exceed five brands", () => {
  let state = setup();
  state = saveScheduledSlot(state, { ...state.slots[0], offers: [slot.offers![0]] }, []);
  const old = slotOpportunityId(slot, "architecture");
  const retained = opportunitiesForBrand(state, "design-dispatch", [old], [], now).find(o => o.id === old);
  assert.equal(retained?.closed, true);
  assert.throws(() => claimReservation(state, emptyAwards(), "design-dispatch", old, "2026-11-26", now));
  assert.equal(slotOffers(state.slots[0]).length, 1);
});
test("publication counts one normalized URL and never invents launch date; manual award still reserves slot", () => {
  const planning = setup();
  let awards = claimReservation(planning, emptyAwards(), "luxury-columnist", offerId, "2026-11-26", now, "claim");
  const fulfillment = [{ id: "claim", hotelId: "different-hotel", date: "2027-01-01", slotId: slot.id, published: false }];
  assert.equal(capacityTotals(planning, period, fulfillment).baseRemaining, 3);
  assert.throws(() => saveScheduledSlot(planning, { ...planning.slots[0], status: "withdrawn" }, fulfillment), /view-only/);
  awards = recordPublication(awards, "luxury-columnist", "claim", "https://www.publisher.com/article/#top", now.toISOString());
  assert.equal(awards.articles[0].publication?.launchDate, undefined);
  assert.equal(awards.articles[0].publication?.url, "https://publisher.com/article");
  assert.equal(planningOpportunity(planning, planning.slots[0])?.id, offerId);
});
test("safe save serializes concurrent claims and rejects unavailable locking, corrupt data and failed writes", async () => {
  const map = new Map<string, string>([["curacity-mission-planning-v1", JSON.stringify(setup())]]);
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
  let chain: Promise<unknown> = Promise.resolve();
  const locks = { request: (_: string, __: unknown, operation: () => unknown) => {
    const result = chain.then(operation);
    chain = result.catch(() => {});
    return result;
  } } as unknown as LockManager;
  const results = await Promise.allSettled([
    saveMarketplaceClaim(storage, locks, "luxury-columnist", offerId, "2026-11-26", () => now),
    saveMarketplaceClaim(storage, locks, "design-dispatch", slotOpportunityId(slot, "architecture"), "2026-11-26", () => now),
  ]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(decodeAwards(storage.getItem(awardStorageKey)).articles.length, 1);
  map.delete(awardStorageKey);
  await assert.rejects(saveMarketplaceClaim(storage, undefined, "luxury-columnist", offerId, "2026-11-26", () => now), /locking/);
  await assert.rejects(saveMarketplaceClaim({ ...storage, setItem: () => { throw new Error("Denied"); } }, locks, "luxury-columnist", offerId, "2026-11-26", () => now), /Denied/);
  assert.equal(map.has(awardStorageKey), false);
  map.set(awardStorageKey, "{bad");
  await assert.rejects(saveMarketplaceClaim(storage, locks, "luxury-columnist", offerId, "2026-11-26", () => now));
  assert.equal(map.get(awardStorageKey), "{bad");
});
test("fulfillment respects staff identity/date corrections and never substitutes URL receipt for launch", () => {
  const awards = claimReservation(setup(), emptyAwards(), "luxury-columnist", offerId, "2026-11-26", now, "claim");
  const overrides = JSON.stringify({ version: 1, overrides: { "award:claim": {
    hotelId: "atelier-no-8", dueDate: "2027-01-10", history: [
      { kind: "deadline", from: "2026-11-26", to: "2027-01-10", at: now.toISOString() },
      { kind: "hotel", from: "mercer-house", to: "atelier-no-8", at: now.toISOString() },
    ],
  } } });
  const storage = { getItem: (key: string) => key === missionControlStorageKey ? overrides : null };
  const [active] = planningFulfillment(storage, awards.articles);
  assert.equal(active.hotelId, "atelier-no-8");
  assert.equal(active.date, "2027-01-10");
  assert.equal(active.slotId, slot.id);
  const published = recordPublication(awards, "luxury-columnist", "claim", "https://publisher.com/story", now.toISOString());
  assert.equal(planningFulfillment(storage, published.articles)[0].date, undefined);
  assert.throws(() => planningFulfillment({ getItem: key => key === contentStorageKey ? "{invalid" : null }, awards.articles));
});
