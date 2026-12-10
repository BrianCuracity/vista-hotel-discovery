import assert from "node:assert/strict";
import { test } from "node:test";
import {
  claimProject, startDrafting, contentStage, stageLabel, contentStorageKey, contentTypes, decodeContent, editProject, emptyContent, reopenHotelSelection,
  addDraft, updateDraft, deleteDraft, hotelError, isOverdue, localToday, newDraft, planError, publicationError,
  purposeError, readContent, transitionProject, validDate, publisherHotelHistory, coveredLabel, publicationDateLabel, type Draft, type Publication,
} from "./contentModel.ts";

const draft = (changes: Partial<Draft> = {}): Draft => ({
  ...newDraft(), title: "A considered stay", publisherId: "afar",
  purpose: { type: "review", other: "" }, hotelIds: ["mercer-house"], expectedDate: "2026-10-10", ...changes,
});
const publication = (changes: Partial<Publication> = {}): Publication => ({
  purpose: { type: "review", other: "" }, hotelIds: ["mercer-house"],
  url: "https://example.com/published", actualDate: "2026-01-01", ...changes,
});
test("compatible stage presentation does not mutate legacy records", () => {
  assert.equal(contentStage(), "gathering");
  assert.equal(stageLabel("claimed"), "Gathering hotels");
  assert.equal(stageLabel("in-progress"), "In progress");
  assert.equal(stageLabel("finished"), "Published");
  const original = draft();
  const legacy = claimProject(emptyContent(), original, "2020-01-01T00:00:00Z");
  const reloaded = decodeContent(JSON.stringify(legacy));
  assert.deepEqual(reloaded, legacy);
  assert.equal(reloaded.projects[0].history.length, 1);
});
test("Start drafting validates and atomically retires only its current gathering draft", () => {
  const original = draft({ publisherId: "" });
  const other = draft();
  const state = addDraft(addDraft(emptyContent(), original), other);
  const at = "2026-01-01T00:00:00Z";
  const next = startDrafting(state, { ...original, publisherId: "vogue", title: "" }, original, at);
  assert.equal(next.projects[0].status, "in-progress");
  assert.equal(next.projects[0].publisherId, "vogue");
  assert.deepEqual(next.drafts, [other]);
  assert.deepEqual(next.projects[0].history, [{ status: "claimed", at }, { status: "in-progress", at }]);
  assert.deepEqual(decodeContent(JSON.stringify(next)), next);
  for (const changes of [{ publisherId: "" }, { purpose: { type: "" as const, other: "" } }, { hotelIds: [] }, { expectedDate: "" }]) {
    assert.throws(() => startDrafting(state, { ...original, publisherId: "afar", ...changes }, original));
    assert.deepEqual(state.projects, []);
    assert.deepEqual(state.drafts, [original, other]);
  }
  assert.throws(() => startDrafting(next, { ...original, publisherId: "afar" }, original), /already moved on/);
  const edited = updateDraft(state, { ...original, title: "Newer" }, original);
  assert.throws(() => startDrafting(edited, { ...original, publisherId: "afar" }, original), /stale/);
  assert.throws(() => startDrafting(deleteDraft(state, original), { ...original, publisherId: "afar" }, original), /removed/);
});
test("stage changes reject stale confirmation snapshots and plan edits keep the stage", () => {
  const original = draft();
  const gathering = claimProject(emptyContent(), original);
  const old = gathering.projects[0];
  const changed = editProject(gathering, old.id, { ...old, expectedDate: "2027-01-01" }, old);
  assert.equal(changed.projects[0].status, "claimed");
  assert.throws(() => transitionProject(changed, old.id, "in-progress", undefined, undefined, old), /changed/);
  const drafting = transitionProject(changed, old.id, "in-progress", undefined, undefined, changed.projects[0]);
  const snapshot = drafting.projects[0];
  assert.throws(() => editProject(drafting, old.id, { ...snapshot, hotelIds: ["tideglass"] }, snapshot), /Gathering hotels/);
  const reopened = reopenHotelSelection(drafting, snapshot);
  const edited = editProject(reopened, old.id, { ...reopened.projects[0], hotelIds: ["tideglass"] }, reopened.projects[0]);
  assert.equal(edited.projects[0].status, "claimed");
  assert.throws(() => transitionProject(edited, old.id, "finished", publication(), undefined, snapshot), /changed/);
  assert.deepEqual(edited.projects[0].history, reopened.projects[0].history);
  const history = publisherHotelHistory({ state: addDraft(edited, draft({ hotelIds: ["bowery-archive"] })), blocked: false, error: "" }, "afar");
  assert.equal(history.byHotel["bowery-archive"], undefined);
  assert.equal(history.byHotel["tideglass"].active.length, 1);
});
test("new drafts preserve earlier independent purpose and hotel selections", () => {
  const state = emptyContent();
  const first = draft();
  const second = { ...newDraft(), hotelIds: ["tideglass"] };
  const next = addDraft(addDraft(state, first), second);
  assert.deepEqual(next.drafts, [first, second]);
  assert.equal(second.publisherId, "");
  assert.equal(second.expectedDate, "");
  assert.deepEqual(next.projects, []);
  assert.throws(() => addDraft(next, first), /already exists/);
});
test("updates and deletion target a single draft and reject stale snapshots", () => {
  const original = draft();
  const other = draft();
  const state = { ...emptyContent(), drafts: [original, other] };
  const changed = { ...original, hotelIds: ["mercer-house", "tideglass"] };
  const next = updateDraft(state, changed, original);
  assert.deepEqual(next.drafts, [changed, other]);
  assert.throws(() => claimProject(next, changed), /exactly one/);
  assert.throws(() => updateDraft(next, original, original), /stale/);
  assert.throws(() => deleteDraft(next, original), /changed/);
  assert.deepEqual(deleteDraft(next, changed).drafts, [other]);
});
test("new drafts and claims leave other drafts and project lifecycle states unchanged", () => {
  let state = claimProject(emptyContent(), draft());
  state = claimProject(state, draft());
  state = claimProject(state, draft());
  state = transitionProject(state, state.projects[1].id, "in-progress");
  state = transitionProject(state, state.projects[2].id, "in-progress");
  state = transitionProject(state, state.projects[2].id, "finished", publication());
  const original = draft();
  state = { ...state, drafts: [original] };
  const created = draft({ hotelIds: ["tideglass"] });
  const next = addDraft(state, created);
  assert.deepEqual(next.projects, state.projects);
  assert.deepEqual(claimProject(next, created).drafts, [original]);
});
test("all eight purposes validate with appropriate structured write-ins", () => {
  assert.equal(contentTypes.length, 8);
  for (const type of contentTypes) {
    const purpose = { type: type.id, other: type.id === "other" ? "Personal travel essay" : "" };
    assert.equal(purposeError(purpose), "");
    assert.equal(planError(draft({
      purpose, hotelIds: ["comparison", "list"].includes(type.id) ? ["mercer-house", "tideglass"] : ["mercer-house"],
      topicId: "fine-dining", destinationId: type.id === "destination" ? "new-york-city" : undefined,
      intent: { announcementCategory: "opening", newsHook: "A new restaurant opens", storyAngle: "The designers behind the courtyard", question: "How should readers book a stay?" },
    })), "");
  }
  for (const other of ["", "   ", "1234567", "a!!!", "...."]) assert.ok(purposeError({ type: "other", other }));
  assert.ok(purposeError({ type: "", other: "" }));
});
test("hotel count rules reject duplicates and unknown IDs without changing selection", () => {
  assert.ok(hotelError({ type: "review", other: "" }, ["mercer-house", "mercer-house"]));
  assert.ok(hotelError({ type: "review", other: "" }, ["mercer-house", "tideglass"]));
  for (const type of ["comparison", "list"] as const) {
    assert.ok(hotelError({ type, other: "" }, ["mercer-house", "mercer-house"]));
    assert.equal(hotelError({ type, other: "" }, ["mercer-house", "tideglass"]), "");
  }
  for (const type of ["destination", "news", "feature", "practical", "other"] as const) assert.ok(hotelError({ type, other: "" }, []));
  assert.ok(hotelError({ type: "review", other: "" }, ["unknown"]));
});
test("claim requires valid profile owner, purpose, hotels and date, but title is optional", () => {
  for (const changes of [
    { publisherId: "" }, { publisherId: "fake" },
    { hotelIds: [] }, { expectedDate: "" }, { expectedDate: "2026-02-30" },
    { purpose: { type: "" as const, other: "" } },
  ]) assert.throws(() => claimProject(emptyContent(), draft(changes)));
  assert.throws(() => claimProject(emptyContent(), draft({ hotelIds: ["mercer-house", "mercer-house"] })), /distinct/);
  const state = claimProject(emptyContent(), draft());
  assert.equal(state.projects[0].publisherId, "afar");
  assert.deepEqual(state.projects[0].hotelIds, ["mercer-house"]);
  assert.deepEqual(state.drafts, []);
  const untitled = claimProject(emptyContent(), draft({ title: " " }));
  assert.equal(untitled.projects[0].title, "");
  assert.deepEqual(decodeContent(JSON.stringify(untitled)), untitled);
});
test("claims are idempotent across repeated actions and reloads, not hotel reservations", () => {
  const original = draft();
  const state = claimProject(emptyContent(), original);
  assert.equal(claimProject(state, original), state);
  const reloaded = decodeContent(JSON.stringify(state));
  assert.equal(claimProject(reloaded, original), reloaded);
  assert.equal(claimProject(reloaded, draft()).projects.length, 2);
});
test("editing an unfinished plan retains original type, Other text and claim hotel snapshot", () => {
  let state = claimProject(emptyContent(), draft({ purpose: { type: "other", other: "A personal travel essay" } }));
  const id = state.projects[0].id;
  state = editProject(state, id, { title: "A design profile", purpose: { type: "feature", other: "" }, hotelIds: ["tideglass"], expectedDate: "2026-12-30", intent: { storyAngle: "A coastal design profile" } });
  assert.equal(state.projects[0].purpose.type, "feature");
  assert.equal(state.projects[0].claimedPurpose.other, "A personal travel essay");
  assert.deepEqual(state.projects[0].claimedHotelIds, ["mercer-house"]);
  assert.equal(state.projects[0].expectedDate, "2026-12-30");
  assert.equal(state.projects[0].publisherId, "afar");
});
test("only ordered lifecycle transitions are available and dates are recorded once", () => {
  const at = "2026-01-01T12:00:00.000Z";
  let state = claimProject(emptyContent(), draft(), at);
  const id = state.projects[0].id;
  assert.throws(() => transitionProject(state, id, "finished", publication()));
  state = transitionProject(state, id, "in-progress", undefined, "2026-01-02T12:00:00.000Z");
  assert.throws(() => transitionProject(state, id, "in-progress"));
  assert.throws(() => transitionProject(state, id, "finished"));
  state = transitionProject(state, id, "finished", publication(), "2026-01-03T12:00:00.000Z");
  assert.deepEqual(state.projects[0].history.map((event) => event.status), ["claimed", "in-progress", "finished"]);
  assert.equal(state.projects[0].history[0].at, at);
  assert.throws(() => transitionProject(state, id, "finished", publication()));
  assert.throws(() => editProject(state, id, state.projects[0]));
  assert.deepEqual(decodeContent(JSON.stringify(state)), state);
});
test("editor submissions are tied to the project snapshot when editing began", () => {
  const state = claimProject(emptyContent(), draft());
  const original = state.projects[0];
  const updated = editProject(state, original.id, { ...original, title: "The newer plan" }, original);
  assert.throws(() => editProject(updated, original.id, { ...original, title: "A stale plan" }, original), /stale plan was not saved/);
  assert.equal(updated.projects[0].title, "The newer plan");
  assert.equal(editProject(updated, original.id, { ...updated.projects[0], title: "Reviewed current plan" }, updated.projects[0]).projects[0].title, "Reviewed current plan");
});
test("publication needs valid URL, actual nonfuture date, valid final purpose and compatible hotels", () => {
  for (const url of ["", "example.com", "ftp://example.com", "javascript:alert(1)", "https://", "https://user:secret@example.com"]) assert.ok(publicationError(publication({ url })));
  assert.equal(publicationError(publication({ url: "http://example.com" })), "");
  for (const actualDate of ["", "2026-02-30", "9999-01-01"]) assert.ok(publicationError(publication({ actualDate })));
  assert.ok(publicationError(publication({ purpose: { type: "", other: "" } })));
  assert.ok(publicationError(publication({ purpose: { type: "other", other: "  " } })));
  assert.ok(publicationError(publication({ purpose: { type: "comparison", other: "" } })));
  assert.equal(publicationError(publication({ actualDate: "2026-10-12" }), "2026-10-12"), "");
});
test("changed published purpose and final hotel selection are separate from the plan", () => {
  let state = claimProject(emptyContent(), draft());
  const id = state.projects[0].id;
  state = transitionProject(state, id, "in-progress");
  state = transitionProject(state, id, "finished", publication({ purpose: { type: "other", other: "Personal travel essay" }, hotelIds: ["mercer-house", "tideglass"], topicId: "fine-dining" }));
  const project = state.projects[0];
  assert.equal(project.claimedPurpose.type, "review");
  assert.equal(project.purpose.type, "review");
  assert.equal(project.publication?.purpose.other, "Personal travel essay");
  assert.deepEqual(project.hotelIds, ["mercer-house"]);
  assert.deepEqual(project.publication?.hotelIds, ["mercer-house", "tideglass"]);
  assert.deepEqual(decodeContent(JSON.stringify(state)), state);
});
test("inherited publication purpose and Other write-ins persist without changing planned or commitment history", () => {
  for (const purpose of [{ type: "review" as const, other: "" }, { type: "other" as const, other: "Personal travel essay" }]) {
    const original = draft({ purpose });
    const state = transitionProject(claimProject(emptyContent(), original), original.id, "in-progress");
    const snapshot = state.projects[0];
    const next = transitionProject(state, original.id, "finished", publication({ purpose: snapshot.purpose, hotelIds: snapshot.hotelIds }), undefined, snapshot);
    assert.deepEqual(next.projects[0].publication?.purpose, purpose);
    assert.deepEqual(next.projects[0].purpose, snapshot.purpose);
    assert.deepEqual(next.projects[0].claimedPurpose, snapshot.claimedPurpose);
    assert.deepEqual(next.projects[0].history.slice(0, 2), snapshot.history);
    assert.deepEqual(decodeContent(JSON.stringify(next)), next);
    assert.throws(() => transitionProject(next, original.id, "finished", publication(), undefined, snapshot), /changed/);
  }
});
test("date-only expected deadlines stay in the local calendar, overdue only for unfinished work", () => {
  assert.equal(localToday(new Date(2026, 9, 12, 0, 1)), "2026-10-12");
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2025-02-29"), false);
  const project = claimProject(emptyContent(), draft()).projects[0];
  assert.equal(isOverdue(project, "2026-10-10"), false);
  assert.equal(isOverdue(project, "2026-10-11"), true);
  assert.equal(isOverdue({ ...project, status: "finished" }, "2026-10-11"), false);
});
test("dedicated storage roundtrips draft and rejects malformed data without overwriting", () => {
  const state = { ...emptyContent(), drafts: [draft({ purpose: { type: "", other: "" }, expectedDate: "" })] };
  assert.deepEqual(decodeContent(JSON.stringify(state)), state);
  assert.notEqual(contentStorageKey, "curacity-discovery-saved-hotels");
  for (const raw of ["{", "null", "[]", '{"version":2,"projects":[],"draft":null}', '{"version":1,"projects":[{}],"draft":null}']) {
    assert.throws(() => decodeContent(raw));
    const result = readContent({ getItem: () => raw });
    assert.equal(result.blocked, true);
    assert.match(result.error, /invalid/i);
  }
  const project = claimProject(emptyContent(), draft()).projects[0];
  for (const bad of [
    { ...project, hotelIds: ["unknown"] }, { ...project, status: "finished" },
    { ...project, claimedPurpose: { type: "other", other: "" } },
    { ...project, history: [{ status: "claimed", at: "not a timestamp" }] },
    { ...project, publication: publication() },
  ]) assert.throws(() => decodeContent(JSON.stringify({ ...emptyContent(), projects: [bad] })));
  assert.throws(() => decodeContent(JSON.stringify({ ...emptyContent(), projects: [project, project] })));
});
test("legacy browser draft migrates losslessly with every claimed lifecycle", () => {
  let state = claimProject(emptyContent(), draft());
  state = claimProject(state, draft());
  state = claimProject(state, draft());
  state = transitionProject(state, state.projects[1].id, "in-progress");
  state = transitionProject(state, state.projects[2].id, "in-progress");
  state = transitionProject(state, state.projects[2].id, "finished", publication());
  const oldDraft = draft({ title: "", purpose: { type: "", other: "" }, expectedDate: "" });
  assert.deepEqual(decodeContent(JSON.stringify({ version: 1, projects: state.projects, draft: oldDraft })), { ...state, drafts: [oldDraft] });
  assert.deepEqual(decodeContent(JSON.stringify({ version: 1, projects: state.projects, draft: null })), state);
  assert.throws(() => decodeContent(JSON.stringify({ ...state, drafts: [oldDraft, oldDraft] })));
});
test("storage read denial is reported honestly and missing data is a clean empty store", () => {
  const result = readContent({ getItem: () => { throw new Error("denied"); } });
  assert.equal(result.blocked, true);
  assert.match(result.error, /unavailable/);
  assert.deepEqual(readContent({ getItem: () => null }), { state: emptyContent(), blocked: false, error: "" });
});

test("publisher hotel history uses only final publication hotels and actual publication dates", () => {
  let state = emptyContent();
  const old = draft({ title: "", hotelIds: ["mercer-house"], expectedDate: "2026-10-10" });
  state = claimProject(state, old, "2026-01-01T00:00:00Z");
  state = transitionProject(state, old.id, "in-progress", undefined, "2026-01-02T00:00:00Z");
  state = reopenHotelSelection(state, state.projects[0], "2026-01-03T00:00:00Z");
  state = editProject(state, old.id, { ...old, hotelIds: ["tideglass"] });
  state = transitionProject(state, old.id, "in-progress", undefined, "2026-01-04T00:00:00Z");
  state = transitionProject(state, old.id, "finished", publication({ hotelIds: ["tideglass"], actualDate: "2026-09-29", purpose: { type: "feature", other: "" }, intent: { storyAngle: "The hotel's coastal architecture" } }), "2026-10-12T00:00:00Z");
  const recent = draft({ title: "A new angle", hotelIds: ["mercer-house"] });
  state = claimProject(state, recent, "2026-10-01T00:00:00Z");
  state = transitionProject(state, recent.id, "in-progress", undefined, "2026-10-02T00:00:00Z");
  state = transitionProject(state, recent.id, "finished", publication({ actualDate: "2026-10-10" }), "2026-10-12T01:00:00Z");
  const repeat = draft({ title: "Another visit", hotelIds: ["tideglass"] });
  state = claimProject(state, repeat);
  state = transitionProject(state, repeat.id, "in-progress");
  state = transitionProject(state, repeat.id, "finished", publication({ hotelIds: ["tideglass"], actualDate: "2026-10-01" }));
  const active = draft({ hotelIds: ["tideglass", "mercer-house"], purpose: { type: "comparison", other: "" }, topicId: "fine-dining" });
  state = claimProject(state, active);
  state = addDraft(state, draft({ hotelIds: ["bowery-archive"] }));
  state = claimProject(state, draft({ publisherId: "vogue", hotelIds: ["bowery-archive"] }));
  const history = publisherHotelHistory({ state, blocked: false, error: "" }, "afar");
  assert.equal(history.available, true);
  assert.deepEqual(history.byHotel["tideglass"].published.map((piece) => piece.date), ["2026-10-01", "2026-09-29"]);
  assert.equal(history.byHotel["tideglass"].published[1].title, "Feature/Profile · Tideglass Miami");
  assert.equal(history.byHotel["tideglass"].published[1].type, "Feature/Profile");
  assert.deepEqual(history.byHotel["mercer-house"].published.map((piece) => piece.title), ["A new angle"]);
  assert.equal(history.byHotel["mercer-house"].active.length, 1);
  assert.equal(history.byHotel["bowery-archive"], undefined);
  assert.equal(publisherHotelHistory({ state, blocked: false, error: "" }, "vogue").byHotel["tideglass"], undefined);
  assert.equal(publisherHotelHistory({ state, blocked: true, error: "invalid" }, "afar").available, false);
  assert.equal(publisherHotelHistory({ state, blocked: false, error: "" }, null).available, false);
  assert.deepEqual(publisherHotelHistory(readContent({ getItem: () => null }), "afar").byHotel, {});
});

test("compact date labels use calendar dates deterministically and history retains exact dates", () => {
  assert.equal(coveredLabel("2026-10-13", "2026-10-13"), "Covered today");
  assert.equal(coveredLabel("2026-10-12", "2026-10-13"), "Covered yesterday");
  assert.equal(coveredLabel("2026-09-29", "2026-10-13"), "Covered 2 weeks ago");
  assert.equal(coveredLabel("2026-09-01", "2026-10-13"), "Covered 1 month ago");
  assert.equal(coveredLabel("2024-10-13", "2026-10-13"), "Covered 2 years ago");
  assert.equal(publicationDateLabel("2026-09-29"), "Sep 29, 2026");
});
