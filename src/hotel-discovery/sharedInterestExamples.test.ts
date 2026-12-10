import test from "node:test";
import assert from "node:assert/strict";
import { sharedInterestExamples } from "./sharedInterestExamples.ts";
import { initializeDemoHotels } from "./demoPlanning.ts";
import { initialPlanning, slotOffers } from "./planningModel.ts";
import { reconcileMarketplace } from "./marketplacePlanning.ts";
import { emptyAwards } from "./awardedActivationModel.ts";

const now = new Date("2026-12-04T17:00:00Z");
const fixture = () => reconcileMarketplace(initializeDemoHotels(initialPlanning(), now, () => .25), []);

test("shared-interest examples use three distinct demo hotels and are idempotent", () => {
  const before = fixture();
  const result = sharedInterestExamples(before, emptyAwards(), now)!;
  assert.ok(result);
  const samples = result.slots.filter(s => s.interests?.length);
  assert.equal(samples.length, 3);
  assert.equal(new Set(samples.map(s => s.hotelId)).size, 3);
  assert.equal(samples[0].interests!.length, 3);
  for (const slot of samples) {
    assert.ok(slot.interests!.length >= 2);
    assert.equal(new Set(slot.interests!.map(i => i.topicId)).size, 1);
    for (const i of slot.interests!) assert.ok(slotOffers(slot).some(o => o.topicId === i.topicId && o.recipients.includes(i.brandId)));
    assert.match(slot.history![0].text, /Fictional shared-interest/);
  }
  assert.equal(result.slots.length, before.slots.length);
  assert.equal(sharedInterestExamples(result, emptyAwards(), now), null);
});

test("shared examples never modify staff history, existing interest, excluded hotels or assigned work", () => {
  const before = fixture();
  before.slots = before.slots.map((slot, index) => ({ ...slot, history: [{ at: now.toISOString(), text: `Staff plan ${index}` }] }));
  assert.equal(sharedInterestExamples(before, emptyAwards(), now), null);
  const fresh = fixture();
  const allHotels = new Set(fresh.slots.map(s => s.hotelId));
  assert.equal(sharedInterestExamples(fresh, emptyAwards(), now, allHotels), null);
  const assigned = emptyAwards();
  assigned.articles = fresh.slots.map(slot => ({ opportunitySnapshot: { plannedSlotId: slot.id } })) as typeof assigned.articles;
  assert.equal(sharedInterestExamples(fresh, assigned, now), null);
});
