import test from "node:test";
import assert from "node:assert/strict";
import { assignInterestedPublisher, expressPublisherInterest } from "./publisherAssignmentModel.ts";
import { decodeAwards, emptyAwards, recordPublication } from "./awardedActivationModel.ts";
import { initialPlanning, savePeriod, saveScheduledSlot, slotProgress, type Period, type Slot } from "./planningModel.ts";
import { opportunitiesForBrand, slotOpportunityId } from "./planningOpportunities.ts";
import { marketplaceReservations, marketplaceTopicRows } from "./activationWorkspaceModel.ts";
import { activationOverview } from "./activationOverviewModel.ts";

const now = new Date("2026-11-04T15:00:00Z");
const period: Period = { id: "annual", hotelId: "mercer-house", start: "2026-01-01", end: "2026-12-31", tier: "Select", bonuses: [], history: [] };
const slot: Slot = { id: "monthly", periodId: period.id, hotelId: period.hotelId, allocation: "base",
  topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"], offers: [
    { topicId: "fine-dining", recipients: ["luxury-columnist", "table-notebook"] },
    { topicId: "architecture", recipients: ["design-dispatch"] },
  ], target: "", planningMonth: "2026-11", interestBy: "2026-11-16", status: "visible" };
const setup = () => saveScheduledSlot(savePeriod(initialPlanning(), period), structuredClone(slot), []);
const interested = () => expressPublisherInterest(setup(), emptyAwards(), "luxury-columnist", slotOpportunityId(slot), "2026-11-23", now);
const fulfillment = (published = false) => [{ id: "assigned", hotelId: slot.hotelId, slotId: slot.id, published, ...(published ? { url: "https://publisher.com/article" } : {}) }];

test("multiple publishers can express interest without creating an article or closing sibling topics", () => {
  const awards = emptyAwards();
  let state = interested();
  state = expressPublisherInterest(state, awards, "table-notebook", slotOpportunityId(slot), "2026-11-25", now);
  state = expressPublisherInterest(state, awards, "design-dispatch", slotOpportunityId(slot, "architecture"), "2026-11-27", now);
  assert.equal(state.slots[0].interests?.length, 3);
  assert.equal(awards.articles.length, 0);
  assert.equal(slotProgress(state.slots[0], [], now), "Interested");
  assert.ok(opportunitiesForBrand(state, "table-notebook", [], [], now).some(o => o.id === slotOpportunityId(slot)));
  assert.ok(opportunitiesForBrand(state, "design-dispatch", [], [], now).some(o => o.id === slotOpportunityId(slot, "architecture")));
});

test("updating interest is idempotent and retains other publishers", () => {
  let state = expressPublisherInterest(interested(), emptyAwards(), "table-notebook", slotOpportunityId(slot), "2026-11-25", now);
  state = expressPublisherInterest(state, emptyAwards(), "luxury-columnist", slotOpportunityId(slot), "2026-11-26", now);
  assert.equal(state.slots[0].interests?.length, 2);
  assert.equal(state.slots[0].interests?.find(i => i.brandId === "luxury-columnist")?.proposedDate, "2026-11-26");
  const edited = saveScheduledSlot(state, { ...state.slots[0], interests: undefined, notes: "Staff review" }, []);
  assert.equal(edited.slots[0].interests?.length, 2);
});

test("staff assignment requires interested eligible publisher and validates date", () => {
  const state = interested();
  assert.throws(() => assignInterestedPublisher(state, emptyAwards(), slot.id, slot.topicId, "table-notebook", "2026-11-23", now), /interested publisher/);
  assert.throws(() => assignInterestedPublisher(state, emptyAwards(), slot.id, slot.topicId, "luxury-columnist", "2026-12-23", now), /planning month/);
  const removed = { ...state, slots: state.slots.map(s => ({ ...s, offers: [{ topicId: "architecture", recipients: ["design-dispatch"] }] })) };
  assert.throws(() => assignInterestedPublisher(removed, emptyAwards(), slot.id, slot.topicId, "luxury-columnist", "2026-11-23", now), /eligible/);
});

test("assignment after interest cutoff creates only one activation and closes every sibling offer", () => {
  const state = interested();
  const afterCutoff = new Date("2026-11-18T15:00:00Z");
  const awards = assignInterestedPublisher(state, emptyAwards(), slot.id, slot.topicId, "luxury-columnist", "2026-11-24", afterCutoff, "assigned");
  assert.equal(awards.articles.length, 1);
  assert.equal(awards.articles[0].brandId, "luxury-columnist");
  assert.equal(awards.articles[0].publicationEnd, "2026-11-24");
  assert.equal(slotProgress(state.slots[0], fulfillment(), afterCutoff), "Assigned");
  assert.throws(() => assignInterestedPublisher(state, awards, slot.id, slot.topicId, "luxury-columnist", "2026-11-24", afterCutoff), /already been assigned/);
  assert.ok(!opportunitiesForBrand(state, "design-dispatch", [], awards.articles, now).some(o => o.id === slotOpportunityId(slot, "architecture")));
  assert.throws(() => expressPublisherInterest(state, awards, "table-notebook", slotOpportunityId(slot), "2026-11-25", now), /no longer accepting/);
  assert.deepEqual(decodeAwards(JSON.stringify(awards)), awards);
});

test("assigned publisher can publish and all status projections agree", () => {
  const state = interested();
  const awards = assignInterestedPublisher(state, emptyAwards(), slot.id, slot.topicId, "luxury-columnist", "2026-11-23", now, "assigned");
  const published = recordPublication(awards, "luxury-columnist", "assigned", "https://publisher.com/article", "2026-11-23T17:00:00Z");
  assert.equal(slotProgress(state.slots[0], fulfillment(true), now), "Published");
  assert.equal(published.articles[0].status, "published");
  assert.equal(marketplaceReservations(state, published.articles, now).length, 0);
  assert.throws(() => recordPublication(awards, "table-notebook", "assigned", "https://publisher.com/article", now.toISOString()), /not available/);
});

test("Interested survives cutoff for staff review and counts once in Overview", () => {
  const state = interested();
  const later = new Date("2026-11-18T15:00:00Z");
  assert.equal(slotProgress(state.slots[0], [], later), "Interested");
  assert.equal(marketplaceReservations(state, [], later)[0].status, "Interested");
  assert.equal(activationOverview(state, [], [], later).months[0].counts.Interested, 1);
  const rows = marketplaceTopicRows(marketplaceReservations(state, [], now));
  assert.equal(rows.find(r => r.topicId === "fine-dining")?.status, "Interested");
  assert.equal(rows.find(r => r.topicId === "architecture")?.status, "Available to publishers");
  assert.throws(() => expressPublisherInterest(state, emptyAwards(), "table-notebook", slotOpportunityId(slot), "2026-11-25", later), /no longer accepting/);
});
