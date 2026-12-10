import test from "node:test";
import assert from "node:assert/strict";
import { readPublisherProfile } from "./publisherProfile.ts";
import { contentTitle } from "./contentModel.ts";

test("profile uses the same demo identity as the reference workspace", () => {
  assert.equal(readPublisherProfile({ getItem: () => null }).publisher?.id, "cnt");
  assert.equal(readPublisherProfile({ getItem: () => "afar" }).publisher?.id, "afar");
});
test("invalid or unreadable profile never silently changes ownership", () => {
  for (const storage of [{ getItem: () => "invalid" }, { getItem: () => { throw new Error("denied"); } }]) {
    const profile = readPublisherProfile(storage);
    assert.equal(profile.publisher, null);
    assert.ok(profile.error);
  }
});
test("untitled pieces have a descriptive display name without changing the stored title", () => {
  const plan = { title: "", purpose: { type: "review" as const, other: "" }, hotelIds: ["mercer-house"] };
  assert.equal(contentTitle(plan), "Hotel Review · The Mercer House");
  assert.equal(plan.title, "");
  assert.equal(contentTitle({ ...plan, title: "  My story  " }), "My story");
});
