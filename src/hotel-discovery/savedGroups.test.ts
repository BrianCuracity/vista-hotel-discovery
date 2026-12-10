import assert from "node:assert/strict";
import { test } from "node:test";
import { hotels, type Hotel } from "./catalog.ts";
import { groupSavedHotels, initialSavedView, safeSavedReturn } from "./savedGroups.ts";

const hotel = (id: string) => hotels.find((item) => item.id === id)!;
test("exact overlapping destination membership counts unique hotels and sorts by size then name", () => {
  const visible = ["vale-estate", "juniper-farm", "pacific-form", "mercer-house"].map(hotel);
  const model = groupSavedHotels([...visible, visible[0]], "destination");
  assert.deepEqual(model.groups.map((group) => [group.name, group.hotels.length]), [["California", 3], ["Napa Valley", 2]]);
  assert.deepEqual(model.other.map((item) => item.id), ["mercer-house"]);
  assert.equal(model.hotels.length, 4);
  assert.equal(initialSavedView(), "topic");
  assert.deepEqual(groupSavedHotels(visible.slice(0, 1), "destination").other, visible.slice(0, 1));
});
test("topics use all recorded associations with unique membership, alphabetical ties and no invented associations", () => {
  const visible = [hotel("mercer-house"), hotel("tideglass")];
  const model = groupSavedHotels(visible, "topic");
  assert.deepEqual(model.groups.map((group) => group.name), ["Architecture & Design", "Fine Dining", "Wellness & Spa"]);
  assert.equal(model.groups.flatMap((group) => group.hotels).length, 6);
  assert.equal(model.hotels.length, 2);
  assert.equal(initialSavedView(), "topic");
  const unknown = { ...visible[0], id: "unknown", destinationIds: ["unknown"] } as Hotel;
  const missing = { ...visible[0], id: "missing", destinationIds: [] };
  assert.equal(initialSavedView(), "topic");
  assert.equal(groupSavedHotels([unknown, missing], "topic").other.length, 2);
  assert.equal(initialSavedView(), "topic");
});
test("unrelated singles stay unmatched; shrinking groups never hide remainder", () => {
  const visible = [hotel("atelier-no-8"), hotel("alpine-still")];
  assert.equal(initialSavedView(), "topic");
  assert.equal(groupSavedHotels(visible, "topic").other.length, 2);
  const model = groupSavedHotels([hotel("vale-estate")], "destination");
  assert.equal(model.groups.length, 0);
  assert.equal(model.other.length, 1);
});
test("duplicate associations and named memberships do not inflate counts", () => {
  const named = [{ id: "x", name: "X", description: "", image: "" }];
  const members = [hotel("mercer-house"), hotel("tideglass")];
  const associations = members.flatMap((item) => [{ hotelId: item.id, topicId: "x" }, { hotelId: item.id, topicId: "x" }]);
  assert.equal(groupSavedHotels([...members, members[0]], "topic", [...named, ...named], associations).groups[0].hotels.length, 2);
});
test("Saved return paths validate context and discard legacy hide settings without redirects", () => {
  assert.equal(safeSavedReturn("/saved?view=topic&group=wellness&hideCovered=1&selection=1&selected=mercer-house"), "/saved?view=topic&group=wellness&selection=1&selected=mercer-house");
  assert.equal(safeSavedReturn("/saved?hideActive=1&hideCovered=1"), "/saved");
  assert.equal(safeSavedReturn("/saved?view=all&hideActive=0&hideCovered=1&hideCovered=0&selected=tideglass"), "/saved?view=all&selected=tideglass");
  for (const bad of ["https://example.com", "//example.com/saved", "/saved/../evil", "/saved#x", "/saved?view=oops", "/saved?next=https://example.com", "/saved?view=all&group=wellness", "/saved?view=topic&group=miami", "/saved?view=topic&view=all", "/saved?selected=%2F%2Fevil"]) assert.equal(safeSavedReturn(bad), undefined, bad);
});

test("broad saved groups and return scopes survive removal of their browsing tiles", () => {
  for (const [id, ids] of [
    ["california", ["vale-estate", "pacific-form"]],
    ["caribbean", ["seafern-house", "isla-linen"]],
    ["europe", ["casa-lume", "maison-argile"]],
  ] as [string, string[]][]) {
    const group = groupSavedHotels(ids.map(hotel), "destination").groups.find((item) => item.id === id);
    assert.ok(group);
    assert.deepEqual(group.hotels.map((item) => item.id).sort(), [...ids].sort());
    assert.equal(safeSavedReturn(`/saved?view=destination&group=${id}`), `/saved?view=destination&group=${id}`);
  }
});
