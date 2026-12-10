import test from "node:test";
import assert from "node:assert/strict";
import { curatedOpportunities } from "./curatedOpportunities.ts";
import type { ManagedOpportunity } from "./planningOpportunities.ts";
import { deadlineLabel, filterBrowseOpportunities, groupBrowseOpportunities } from "./discoveryBrowseModel.ts";

const walker: ManagedOpportunity = { ...curatedOpportunities[0], claimBy: "2026-11-20" };
const anotherMonth: ManagedOpportunity = { ...walker, id: `${walker.id}:next-month`, claimBy: "2026-12-17" };
const anotherHotel: ManagedOpportunity = { ...walker, id: "other-hotel:fine-dining:slot", hotel: "Another Hotel", city: "Boston", claimBy: "2026-11-18" };
const otherTopic: ManagedOpportunity = { ...curatedOpportunities[1], claimBy: "2026-11-21" };
test("browse groups unique hotels and topics without losing monthly offer identities", () => {
  const data = [walker, anotherMonth, anotherHotel, otherTopic, { ...walker, id: "closed:topic", closed: true }];
  const hotels = groupBrowseOpportunities(data, "hotels");
  assert.equal(hotels.length, 3);
  assert.equal(hotels[0].id, "other-hotel");
  assert.equal(hotels.find(g => g.id === "walker-hotel-greenwich-village")!.items.length, 2);
  const topics = groupBrowseOpportunities(data, "topics");
  assert.equal(topics.length, 2);
  assert.equal(topics[0].items.length, 3);
});
test("search, topic and destination filters apply to the same eligible offers", () => {
  const items = [walker, anotherHotel, otherTopic, { ...anotherHotel, closed: true }];
  assert.deepEqual(filterBrowseOpportunities(items, "  bOsToN ", "", "").map(i=>i.id), [anotherHotel.id]);
  assert.equal(filterBrowseOpportunities(items, "", "fine-dining", "New York City").length, 1);
  assert.equal(filterBrowseOpportunities(items, "design", "fine-dining", "").length, 0);
});
test("deadlines present human and ISO dates without a countdown or expiry status", () => {
  assert.equal(deadlineLabel(walker), "Nov 20, 2026");
  assert.equal(deadlineLabel({ ...walker, claimBy: "Nov 20, 2026" }), "Nov 20, 2026");
  assert.equal(deadlineLabel({ ...walker, claimBy: "" }), "Not specified");
});
