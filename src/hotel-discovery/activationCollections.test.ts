import assert from "node:assert/strict";
import { test } from "node:test";
import { activationCollections } from "./activationCollections.ts";
import { claimProject, emptyContent, transitionProject, type Draft } from "./contentModel.ts";
const idea: Draft = { id: "own", publisherId: "afar", title: "", purpose: { type: "review", other: "" }, hotelIds: ["vale-estate"], expectedDate: "2027-01-01" };
test("activation areas separate published and active records for the current publisher only", () => {
  let state = claimProject(emptyContent(), idea, "2020-01-01T00:00:00Z");
  state = transitionProject(state, idea.id, "in-progress", undefined, "2020-01-02T00:00:00Z");
  state = transitionProject(state, idea.id, "finished", { purpose: idea.purpose, hotelIds: idea.hotelIds, url: "https://example.com/story", actualDate: "2020-01-03" }, "2020-01-03T00:00:00Z");
  state = claimProject(state, { ...idea, id: "active" });
  state = claimProject(state, { ...idea, id: "other", publisherId: "cnt" });
  const result = activationCollections(state.projects, [{ ...idea, id: "draft" }, { ...idea, id: "other-draft", publisherId: "cnt" }, { ...idea, id: "legacy", publisherId: "" }], "afar");
  assert.deepEqual(result.published.map((piece) => piece.id), ["own"]);
  assert.deepEqual(result.active.map((piece) => piece.id), ["active"]);
  assert.deepEqual(result.drafts.map((piece) => piece.id), ["draft"]);
  assert.deepEqual(result.legacyIdeas.map((piece) => piece.id), ["legacy"]);
});
test("unavailable identity never exposes an all-publisher archive or ideas", () => {
  const state = claimProject(emptyContent(), idea);
  assert.deepEqual(activationCollections(state.projects, [idea], null), { published: [], active: [], drafts: [], legacyIdeas: [] });
});
