import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDraft, claimProject, contentRuleErrors, decodeContent, editProject, emptyContent, newDraft,
  planError, publicationError, reopenHotelSelection, startDrafting, transitionProject, updateDraft,
  type Draft, type Plan, type Publication, type ContentType,
} from "./contentModel.ts";
import { additionError, hotelScopeError, typeRules } from "./contentRules.ts";
import { parseSearch, searchForPiece } from "./search.ts";

const plan = (type: ContentType = "review", patch: Partial<Plan> = {}): Draft => ({
  ...newDraft(), publisherId: "afar", title: "", expectedDate: "2027-01-01",
  purpose: { type, other: type === "other" ? "A personal travel essay" : "" }, hotelIds: ["vale-estate"], ...patch,
});
const pair = ["vale-estate", "juniper-farm"];
const pub = (piece: Plan, patch: Partial<Publication> = {}): Publication => ({
  ...piece, actualDate: "2020-01-03", url: "https://example.com/live", ...patch,
});
test("existing broad and child geographical plans remain valid alongside fallback scopes", () => {
  for (const [destinationId, hotelIds] of [
    ["california", ["vale-estate", "pacific-form", "cypress-overlook"]],
    ["caribbean", ["isla-linen", "seafern-house"]],
    ["europe", ["casa-lume", "maison-argile"]],
    ["san-juan", ["isla-linen"]], ["florence", ["casa-lume"]],
    ["puerto-rico", ["isla-linen"]], ["italy", ["casa-lume"]],
  ] as [string, string[]][]) {
    const draft = plan("destination", { destinationId, hotelIds });
    assert.equal(planError(draft), "", destinationId);
    assert.ok(searchForPiece({ ...draft, hotelIds: [] }, {}).every((item) => !hotelScopeError(draft, item.hotel.id)));
  }
  assert.match(hotelScopeError(plan("destination", { destinationId: "italy" }), "maison-argile"), /outside Italy/);
  assert.match(hotelScopeError(plan("destination", { destinationId: "california" }), "isla-linen"), /outside California/);
});
test("comparison requires exactly two distinct hotels and a shared topic", () => {
  for (const hotelIds of [[], ["vale-estate"], [...pair, "paloma-miami"]]) assert.match(planError(plan("comparison", { hotelIds, topicId: "fine-dining" })), /exactly two/);
  assert.match(planError(plan("comparison", { hotelIds: pair })), /comparison topic/);
  assert.equal(planError(plan("comparison", { hotelIds: pair, topicId: "fine-dining" })), "");
  assert.match(planError(plan("comparison", { hotelIds: ["vale-estate", "vale-estate"], topicId: "fine-dining" })), /distinct/);
});
test("review and News require one hotel; optional scope constrains both", () => {
  assert.equal(planError(plan()), "");
  assert.match(planError(plan("review", { hotelIds: pair })), /exactly one/);
  assert.match(planError(plan("review", { destinationId: "miami" })), /outside Miami/);
  assert.match(planError(plan("review", { topicId: "architecture" })), /Architecture/);
  const news = plan("news", { intent: { announcementCategory: "opening", newsHook: "An orchard kitchen opens this winter" } });
  assert.equal(planError(news), "");
  assert.match(planError({ ...news, hotelIds: pair }), /exactly one/);
});
test("destination guides enforce catalog membership, including nested destinations", () => {
  assert.match(planError(plan("destination")), /Choose a destination/);
  for (const destinationId of ["napa-valley", "california"]) assert.equal(planError(plan("destination", { destinationId, hotelIds: [...pair, "oak-rill"] })), "");
  assert.match(planError(plan("destination", { destinationId: "napa-valley", hotelIds: ["pacific-form"] })), /outside Napa Valley/);
  assert.match(planError(plan("destination", { destinationId: "napa-valley", topicId: "fine-dining", hotelIds: ["oak-rill"] })), /Fine Dining/);
  assert.equal(planError(plan("destination", { destinationId: "napa-valley", topicId: "fine-dining", hotelIds: pair })), "");
});
test("lists permit topic only, destination only, or both; both means AND", () => {
  assert.equal(planError(plan("list", { hotelIds: pair, topicId: "fine-dining" })), "");
  assert.equal(planError(plan("list", { hotelIds: ["vale-estate", "oak-rill"], destinationId: "napa-valley" })), "");
  assert.equal(planError(plan("list", { hotelIds: pair, topicId: "fine-dining", destinationId: "napa-valley" })), "");
  assert.match(planError(plan("list", { hotelIds: pair })), /topic, a destination, or both/);
  for (const id of ["paloma-miami", "oak-rill"]) assert.ok(planError(plan("list", { hotelIds: ["vale-estate", id], topicId: "fine-dining", destinationId: "napa-valley" })));
  assert.ok(planError(plan("list", { topicId: "fine-dining" })));
});
test("News requires an allowed category, meaningful hook, and specific Other description", () => {
  const news = plan("news");
  assert.equal(contentRuleErrors(news).length, 2);
  for (const announcementCategory of ["", "made-up"]) assert.match(planError({ ...news, intent: { announcementCategory, newsHook: "A new restaurant opens" } }), /category/);
  for (const newsHook of ["", "123456", "...", "a!!!"]) assert.match(planError({ ...news, intent: { announcementCategory: "event", newsHook } }), /news hook/);
  assert.match(planError({ ...news, intent: { announcementCategory: "other", newsHook: "A new restaurant opens" } }), /Other announcement/);
  assert.equal(planError({ ...news, intent: { announcementCategory: "other", announcementOther: "A seasonal chef residency", newsHook: "The residency starts in December" } }), "");
});
test("features require an angle and a shared topic only for multiple hotels", () => {
  assert.match(planError(plan("feature")), /story angle/);
  const feature = plan("feature", { intent: { storyAngle: "The people behind the orchard kitchen" } });
  assert.equal(planError(feature), "");
  assert.match(planError({ ...feature, hotelIds: pair }), /shared topic/);
  assert.equal(planError({ ...feature, hotelIds: pair, topicId: "fine-dining" }), "");
  assert.ok(planError({ ...feature, hotelIds: ["vale-estate", "oak-rill"], topicId: "fine-dining" }));
});
test("practical and Other multi-hotel pieces require every selected scope", () => {
  assert.match(planError(plan("practical")), /question/);
  assert.match(planError(plan("other", { purpose: { type: "other", other: "123456" } })), /meaningful/);
  for (const type of ["practical", "other"] as const) {
    const piece = plan(type, { intent: { question: "How can readers plan their stay?" } });
    assert.equal(planError(piece), "");
    assert.match(planError({ ...piece, hotelIds: pair }), /topic, a destination/);
    assert.equal(planError({ ...piece, hotelIds: pair, topicId: "fine-dining" }), "");
    assert.equal(planError({ ...piece, hotelIds: pair, destinationId: "napa-valley" }), "");
    assert.equal(planError({ ...piece, hotelIds: pair, topicId: "fine-dining", destinationId: "napa-valley" }), "");
    assert.ok(planError({ ...piece, hotelIds: ["vale-estate", "oak-rill"], topicId: "fine-dining", destinationId: "napa-valley" }));
  }
});
test("discovery and additions enforce active scope, exclusion, and explicit replacement", () => {
  const guide = plan("destination", { destinationId: "napa-valley" });
  assert.deepEqual(new Set(searchForPiece(guide, {}).map((item) => item.hotel.id)), new Set(["juniper-farm", "oak-rill"]));
  for (const query of ["Paloma House", "Miami", "fine dining in Miami"]) assert.equal(searchForPiece(guide, parseSearch(query)).length, 0);
  const list = plan("list", { hotelIds: [], topicId: "fine-dining", destinationId: "napa-valley" });
  assert.deepEqual(new Set(searchForPiece(list, {}).map((item) => item.hotel.id)), new Set(pair));
  assert.equal(searchForPiece(list, { topic: "wellness" }).length, 0);
  for (const type of ["comparison", "destination", "list"] as const) assert.equal(searchForPiece(plan(type), {}).length, 0);
  assert.ok(searchForPiece(plan(), {}).length);
  assert.match(additionError(plan(), "juniper-farm"), /Explicitly replace/);
  assert.equal(additionError(plan(), "juniper-farm", true), "");
  assert.match(additionError(plan("comparison", { hotelIds: pair, topicId: "fine-dining" }), "paloma-miami"), /Remove a hotel/);
  assert.match(additionError(guide, "paloma-miami"), /outside Napa Valley/);
  assert.match(additionError(guide, "vale-estate"), /already selected/);
  assert.equal(hotelScopeError(guide, "juniper-farm"), "");
});
test("all eight types can save incomplete drafts but cannot advance incomplete plans", () => {
  for (const type of Object.keys(typeRules) as ContentType[]) {
    const original = plan(type, { hotelIds: [], expectedDate: "", purpose: { type, other: "" } });
    const state = addDraft(emptyContent(), original);
    const incomplete = { ...original, intent: { newsHook: "Draft intent for review" } };
    const saved = updateDraft(state, incomplete, original);
    assert.deepEqual(decodeContent(JSON.stringify(saved)), saved);
    assert.throws(() => startDrafting(saved, incomplete, incomplete));
    assert.throws(() => updateDraft(saved, original, original), /stale/);
  }
});
test("committed type changes cannot overwrite a plan while invalid; intent, dates, original hotels survive valid changes", () => {
  const original = plan("news", { intent: { announcementCategory: "opening", newsHook: "An orchard kitchen opens" } });
  const state = transitionProject(claimProject(emptyContent(), original), original.id, "in-progress");
  const project = state.projects[0];
  assert.throws(() => editProject(state, original.id, { ...project, purpose: { type: "review", other: "" } }, project), /Gathering hotels/);
  const reopened = reopenHotelSelection(state, project);
  const invalid = { ...reopened.projects[0], purpose: { type: "comparison" as const, other: "" } };
  assert.throws(() => editProject(reopened, project.id, invalid, reopened.projects[0]), /exactly two/);
  const valid = { ...invalid, hotelIds: pair, topicId: "fine-dining" };
  const edited = editProject(reopened, project.id, valid, reopened.projects[0]);
  assert.deepEqual(edited.projects[0].intent, original.intent);
  assert.equal(edited.projects[0].expectedDate, original.expectedDate);
  assert.deepEqual(edited.projects[0].claimedHotelIds, ["vale-estate"]);
  const resumed = transitionProject(edited, project.id, "in-progress", undefined, undefined, edited.projects[0]);
  assert.equal(resumed.projects.length, 1);
});
test("publication inherits scope and intent but overrides validate against the same rules", () => {
  const piece = plan("feature", { topicId: "fine-dining", destinationId: "napa-valley", intent: { storyAngle: "The orchard kitchen's founders" }, hotelIds: pair });
  const state = transitionProject(claimProject(emptyContent(), piece), piece.id, "in-progress");
  const finished = transitionProject(state, piece.id, "finished", { purpose: piece.purpose, hotelIds: pair, url: "https://example.com/live", actualDate: "2020-01-03" });
  assert.deepEqual(finished.projects[0].publication?.intent, piece.intent);
  assert.equal(finished.projects[0].publication?.destinationId, "napa-valley");
  assert.match(publicationError(pub(piece, { purpose: { type: "review", other: "" } })), /exactly one/);
  assert.equal(publicationError(pub(piece, { purpose: { type: "review", other: "" }, hotelIds: ["vale-estate"] })), "");
  assert.match(publicationError(pub(piece, { purpose: { type: "news", other: "" }, hotelIds: ["vale-estate"] })), /category/);
  assert.match(publicationError(pub(piece, { purpose: { type: "comparison", other: "" }, topicId: undefined })), /comparison topic/);
  assert.ok(publicationError(pub(piece, { hotelIds: ["vale-estate", "paloma-miami"] })));
});
test("legacy published three-hotel comparisons and unfinished plans remain readable without fabricated metadata", () => {
  const piece = plan("comparison", { hotelIds: pair, topicId: "fine-dining" });
  const state = transitionProject(claimProject(emptyContent(), piece, "2020-01-01T00:00:00Z"), piece.id, "in-progress", undefined, "2020-01-02T00:00:00Z");
  const legacy = structuredClone(state);
  legacy.projects[0].hotelIds.push("paloma-miami");
  legacy.projects[0].claimedHotelIds.push("paloma-miami");
  delete legacy.projects[0].topicId;
  const unfinished = decodeContent(JSON.stringify(legacy));
  assert.equal(unfinished.projects[0].topicId, undefined);
  assert.throws(() => transitionProject(unfinished, piece.id, "finished", pub(piece)), /Gathering hotels/);
  const reopened = reopenHotelSelection(unfinished, unfinished.projects[0]);
  const repaired = editProject(reopened, piece.id, { ...reopened.projects[0], hotelIds: pair, topicId: "fine-dining" }, reopened.projects[0]);
  assert.equal(transitionProject(repaired, piece.id, "in-progress").projects[0].status, "in-progress");
  const historical = legacy.projects[0];
  historical.status = "finished";
  historical.history.push({ status: "finished", at: "2020-01-03T00:00:00Z" });
  historical.publication = pub(historical);
  const published = decodeContent(JSON.stringify(legacy));
  assert.deepEqual(published.projects[0].publication?.hotelIds, [...pair, "paloma-miami"]);
  assert.equal(published.projects[0].publication?.topicId, undefined);
  assert.throws(() => decodeContent(JSON.stringify({ ...legacy, projects: [{ ...historical, intent: { storyAngle: 123 } }] })), /Invalid/);
});
