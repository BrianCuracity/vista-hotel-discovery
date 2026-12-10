import test from "node:test";
import assert from "node:assert/strict";
import { activationExamples, ensureActivationExamples } from "./activationExamples.ts";
import { initializeDemoHotels } from "./demoPlanning.ts";
import { initialPlanning, planningKey, slotProgress } from "./planningModel.ts";
import { awardStorageKey, emptyAwards } from "./awardedActivationModel.ts";

const now = new Date("2026-11-01T12:00:00Z");
const fixture = () => initializeDemoHotels(initialPlanning(), now, () => .25);
test("example timeline creates two of each stage, uses existing capacity, and is idempotent", () => {
  const state = fixture();
  const result = activationExamples(state, emptyAwards())!;
  assert.ok(result);
  assert.equal(result.planning.slots.length, state.slots.length);
  assert.equal(result.awards.articles.length, 4);
  const articles = result.awards.articles.map(a => ({ id: a.id, hotelId: a.opportunityId.split(":")[0],
    slotId: a.opportunitySnapshot?.plannedSlotId, published: a.status === "published", url: a.publication?.url }));
  for (const [stage, label] of [["published", "Published"], ["claimed", "Assigned"], ["available", "Available to publishers"], ["unassigned", "Unassigned"]]) {
    const slots = result.planning.slots.filter(s => s.sampleStage === stage);
    assert.equal(slots.length, 2);
    for (const slot of slots) assert.equal(slotProgress(slot, articles, now), label);
  }
  assert.ok(result.awards.articles.every(a => Date.parse(a.awardedAt) <= now.getTime()));
  assert.ok(result.awards.articles.filter(a => a.publication).every(a => a.publication!.launchDate === "2026-10-23"));
  assert.equal(activationExamples(result.planning, result.awards), null);
});
test("examples do not overwrite manual schedules or pre-existing award records", () => {
  const state = fixture();
  state.slots[0].notes = "Staff-owned plan";
  state.slots[1].history = [{ at: now.toISOString(), text: "Staff edited this plan" }];
  const result = activationExamples(state, emptyAwards())!;
  assert.deepEqual(result.planning.slots[0], state.slots[0]);
  assert.deepEqual(result.planning.slots[1], state.slots[1]);
  const reloaded = activationExamples({ ...result.planning, exampleTimelineVersion: undefined }, result.awards)!;
  for (const award of result.awards.articles) assert.deepEqual(reloaded.awards.articles.find(a => a.id === award.id), award);
});
test("a failed planning write rolls back the example awards", () => {
  const map = new Map([[planningKey, JSON.stringify(fixture())]]);
  const original = map.get(planningKey);
  const storage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { if (key === planningKey) throw new Error("Denied"); map.set(key, value); },
    removeItem: (key: string) => { map.delete(key); },
  };
  assert.throws(() => ensureActivationExamples(storage), /Denied/);
  assert.equal(map.get(planningKey), original);
  assert.equal(map.has(awardStorageKey), false);
});
