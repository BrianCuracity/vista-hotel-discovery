import test from "node:test";
import assert from "node:assert/strict";
import { awardOpportunity, correctPublicationUrl, decodeAwards, emptyAwards, normalizedArticleUrl, recordPublication, requirementTiming } from "./awardedActivationModel.ts";

const brand = "luxury-columnist";
const pair = "aman-new-york:architecture";
const at = "2026-11-01T12:00:00.000Z";
const awarded = () => awardOpportunity(emptyAwards(), brand, pair, at, "award-test");


test("launch date is supplied explicitly, preserved on URL correction, and never inferred from recording time", () => {
  const published = recordPublication(awarded(), brand, "award-test", "https://publisher.com/launch-test", at, "2026-10-31");
  assert.equal(published.articles[0].publication?.launchDate, "2026-10-31");
  const corrected = correctPublicationUrl(published, brand, "award-test", "https://publisher.com/corrected-launch");
  assert.equal(corrected.articles[0].publication?.launchDate, "2026-10-31");
  assert.equal(decodeAwards(JSON.stringify(corrected)).articles[0].publication?.launchDate, "2026-10-31");
  assert.equal(recordPublication(awarded(), brand, "award-test", "https://publisher.com/no-launch", at).articles[0].publication?.launchDate, undefined);
  assert.throws(() => recordPublication(awarded(), brand, "award-test", "https://publisher.com/invalid", at, "2026-02-30"), /launch date/);
  assert.throws(() => recordPublication(awarded(), brand, "award-test", "https://publisher.com/future", at, "2026-11-02"), /launch date/);
});

test("interest cannot silently create an award; empty state has no activations", () => {
  assert.deepEqual(decodeAwards(null), emptyAwards());
});
test("award timing comes from the hotel/topic requirement, not the award date", () => {
  const state = awardOpportunity(emptyAwards(), brand, pair, "2027-05-01T12:00:00Z", "award-test");
  assert.equal(state.articles[0].publicationStart, "2026-11-07");
  assert.equal(state.articles[0].publicationEnd, "2026-11-13");
  assert.equal(state.articles[0].publicationWindow, "Nov 7–13, 2026");
  assert.equal(state.articles[0].seenAt, undefined);
  assert.deepEqual(decodeAwards(JSON.stringify(state)), state);
});
test("missing, reversed, and impossible requirement dates never fabricate deadlines", () => {
  assert.equal(requirementTiming({}), null);
  assert.equal(requirementTiming({ publication: "Soon", publicationStart: "2026-02-30", publicationEnd: "2026-03-01" }), null);
  assert.equal(requirementTiming({ publication: "Soon", publicationStart: "2026-12-01", publicationEnd: "2026-11-01" }), null);
});
test("awards reject duplicate pairs and brand mismatches", () => {
  assert.throws(() => awardOpportunity(awarded(), brand, pair, at, "award-duplicate"), /already has an activation/);
  assert.throws(() => awardOpportunity(emptyAwards(), "open-air-journal", pair, at, "award-incorrect"), /not available/);
});
test("URL alone completes an article without purpose, draft, title or publication date", () => {
  const state = recordPublication(awarded(), brand, "award-test", "https://publisher.example/aman", at);
  assert.equal(state.articles[0].status, "published");
  assert.equal(state.articles[0].publication?.url, "https://publisher.example/aman");
  assert.equal(state.articles[0].publicationEnd, awarded().articles[0].publicationEnd);
  assert.deepEqual(decodeAwards(JSON.stringify(state)), state);
});
test("one article remains one deliverable when additional hotels are covered", () => {
  const state = awarded();
  state.articles[0].supportingHotelIds = ["lotte-new-york-palace", "walker-hotel-greenwich-village"];
  const published = recordPublication(state, brand, "award-test", "https://publisher.example/multiple-hotels", at);
  assert.equal(published.articles.length, 1);
  assert.equal(published.articles[0].supportingHotelIds.length, 2);
  assert.deepEqual(decodeAwards(JSON.stringify(published)), published);
});
test("repeated submission and another activation with the same article URL are rejected", () => {
  const state = recordPublication(awarded(), brand, "award-test", "https://publisher.example/article#heading", at);
  assert.throws(() => recordPublication(state, brand, "award-test", "https://publisher.example/another", at), /already recorded/);
  const two = awardOpportunity(state, brand, "walker-hotel-greenwich-village:fine-dining", at, "award-second");
  assert.throws(() => recordPublication(two, brand, "award-second", "https://www.publisher.example/article/", at), /already recorded/);
});
test("cross-brand publication mutation is not allowed", () => {
  assert.throws(() => recordPublication(awarded(), "open-air-journal", "award-test", "https://publisher.example/article", at), /not available/);
});
test("invalid and non-public URLs are rejected", () => {
  for (const url of ["", "article", "javascript:alert(1)", "https://localhost/story", "http://127.0.0.1/story", "https://user:pass@publisher.example/article"]) {
    assert.throws(() => normalizedArticleUrl(url));
  }
});
test("corrupted awards do not become an empty successful collection", () => {
  for (const value of ["{bad", "{}", '{"version":1,"articles":[{}]}']) assert.throws(() => decodeAwards(value));
  const state = awarded();
  state.articles.push({ ...state.articles[0] });
  assert.throws(() => decodeAwards(JSON.stringify(state)));
});
test("missing requirement timing remains visibly missing and publication is not blocked by it", () => {
  const state = awarded();
  Object.assign(state.articles[0], { publicationStart: "", publicationEnd: "", publicationWindow: "" });
  assert.deepEqual(decodeAwards(JSON.stringify(state)), state);
  assert.equal(recordPublication(state, brand, "award-test", "https://publisher.example/article", at).articles[0].status, "published");
});
