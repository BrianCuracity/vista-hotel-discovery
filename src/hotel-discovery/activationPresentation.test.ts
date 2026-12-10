import test from "node:test";
import assert from "node:assert/strict";
import { activationPresentation } from "./activationPresentation.ts";

test("selected architecture preview uses Atelier only and the requested Nov 23 due date", () => {
  const scope = { hotelIds: ["atelier-no-8", "mercer-house"], topicId: "architecture" };
  const view = activationPresentation(scope);
  assert.equal(view.hotels, "Atelier No. 8");
  assert.equal(view.hotelTopicTitle, "Atelier No. 8 · Architecture & Design");
  assert.equal(view.dueDate, "2026-11-23");
  assert.ok(view.image);
  assert.match(view.standout!, /skylit courtyard/);
  assert.deepEqual(scope.hotelIds, ["atelier-no-8", "mercer-house"]);
  assert.equal(activationPresentation({ ...scope, hotelIds: [...scope.hotelIds].reverse() }).hotels, "Atelier No. 8");
});
test("other activations show a single primary hotel without changing their dates", () => {
  const view = activationPresentation({ hotelIds: ["vale-estate", "juniper-farm"], topicId: "fine-dining" }, "2027-01-01");
  assert.equal(view.hotels, "The Vale Estate");
  assert.equal(view.dueDate, "2027-01-01");
  assert.equal(activationPresentation({ hotelIds: [] }).dueDate, undefined);
});
