import assert from "node:assert/strict";
import { test } from "node:test";
import { addDraft, claimProject, decodeContent, editorialError, editProject, emptyContent, reopenHotelSelection, transitionProject, type Draft } from "./contentModel.ts";

const draft: Draft = {
  id: "focused-piece", publisherId: "afar", title: "", purpose: { type: "destination", other: "" },
  hotelIds: ["vale-estate"], topicId: "fine-dining", destinationId: "napa-valley", expectedDate: "2027-01-01",
};
test("destination guides require geography and honor an optional topic", () => {
  assert.equal(editorialError(draft), "");
  assert.equal(editorialError({ ...draft, topicId: undefined }), "");
  assert.match(editorialError({ ...draft, hotelIds: ["oak-rill"] }), /Fine Dining/);
  assert.match(editorialError({ ...draft, hotelIds: ["mercer-house"] }), /outside Napa Valley/);
});
test("reversible stages survive serialization and preserve original claims", () => {
  const claimed = claimProject(addDraft(emptyContent(), draft), draft, "2020-01-01T00:00:00Z");
  const progress = transitionProject(claimed, draft.id, "in-progress", undefined, "2020-01-02T00:00:00Z");
  const reopened = reopenHotelSelection(progress, progress.projects[0], "2020-01-03T00:00:00Z");
  assert.equal(decodeContent(JSON.stringify(reopened)).projects[0].status, "claimed");
  const edited = editProject(reopened, draft.id, { ...draft, hotelIds: ["vale-estate", "juniper-farm"] }, reopened.projects[0]);
  const resumed = transitionProject(edited, draft.id, "in-progress", undefined, "2020-01-04T00:00:00Z", edited.projects[0]);
  const finished = transitionProject(resumed, draft.id, "finished", { purpose: draft.purpose, hotelIds: resumed.projects[0].hotelIds, url: "https://example.com/napa", actualDate: "2020-01-05" }, "2020-01-05T00:00:00Z", resumed.projects[0]);
  const decoded = decodeContent(JSON.stringify(finished)).projects[0];
  assert.equal(decoded.history.length, 5);
  assert.deepEqual(decoded.claimedHotelIds, ["vale-estate"]);
  assert.equal(decoded.topicId, draft.topicId);
  assert.throws(() => reopenHotelSelection(finished, decoded), /Only an In progress/);
});
test("reopening rejects stale snapshots and selection edits require gathering", () => {
  const claimed = claimProject(emptyContent(), draft);
  const progress = transitionProject(claimed, draft.id, "in-progress");
  assert.throws(() => reopenHotelSelection(progress, { ...progress.projects[0], title: "stale" }), /changed/);
  assert.throws(() => editProject(progress, draft.id, { ...draft, hotelIds: ["juniper-farm"] }, progress.projects[0]), /Gathering hotels/);
});
test("legacy pieces remain readable without assigning an invented topic", () => {
  const { topicId: _topic, destinationId: _destination, ...legacy } = draft;
  const claimed = claimProject(emptyContent(), draft);
  claimed.projects[0] = { ...claimed.projects[0], ...legacy, topicId: undefined, destinationId: undefined };
  assert.equal(decodeContent(JSON.stringify(claimed)).projects[0].topicId, undefined);
  const invalid = structuredClone(claimed);
  invalid.projects[0].history.push({ status: "claimed", at: new Date().toISOString() });
  assert.throws(() => decodeContent(JSON.stringify(invalid)), /Invalid/);
});
