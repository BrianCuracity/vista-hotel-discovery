import test from "node:test";
import assert from "node:assert/strict";
import { correctLegacyPublicationUrl, recordLegacyDelivery } from "./activationDelivery.ts";
import { decodeContent, emptyContent, newDraft, publisherHotelHistory } from "./contentModel.ts";
import { awardOpportunity, correctPublicationUrl, emptyAwards, recordPublication, decodeAwards } from "./awardedActivationModel.ts";

const at = "2026-11-02T12:00:00.000Z";
const fixture = () => ({ ...emptyContent(), drafts: [{ ...newDraft(), id: "existing", publisherId: "afar", hotelIds: ["vale-estate"], topicId: "fine-dining" }] });
test("existing unfinished work accepts URL only, persists, and preserves all old planning data", () => {
  const state = fixture();
  const published = recordLegacyDelivery(state, "existing", "afar", "https://publication.example/article", at);
  assert.deepEqual(published.drafts[0], { ...state.drafts[0], delivery: { url: "https://publication.example/article", recordedAt: at } });
  assert.deepEqual(decodeContent(JSON.stringify(published)), published);
  assert.equal(publisherHotelHistory({ state: published, blocked: false, error: "" }, "afar").byHotel["vale-estate"].published[0].url, "https://publication.example/article");
  assert.throws(() => recordLegacyDelivery(published, "existing", "afar", "https://publication.example/other", at), /already published/);
});
test("URL corrections preserve publication metadata and reject invalid or inaccessible writes", () => {
  const state = recordLegacyDelivery(fixture(), "existing", "afar", "https://publication.example/typo", at);
  const corrected = correctLegacyPublicationUrl(state, "existing", "afar", "https://publication.example/fixed");
  assert.equal(corrected.drafts[0].delivery?.recordedAt, at);
  assert.equal(corrected.drafts[0].delivery?.url, "https://publication.example/fixed");
  assert.throws(() => correctLegacyPublicationUrl(state, "existing", "cnt", "https://publication.example/fixed"), /not available/);
  assert.throws(() => correctLegacyPublicationUrl(state, "existing", "afar", "javascript:alert(1)"), /public HTTP/);
  assert.throws(() => recordLegacyDelivery(fixture(), "existing", "cnt", "https://publication.example/new", at), /not available/);
});
test("published awarded activation URL corrections preserve dates, status, and award identity", () => {
  const awarded = awardOpportunity(emptyAwards(), "luxury-columnist", "aman-new-york:architecture", at, "award-test");
  const published = recordPublication(awarded, "luxury-columnist", "award-test", "https://publication.example/typo", at);
  const corrected = correctPublicationUrl(published, "luxury-columnist", "award-test", "https://publication.example/fixed");
  assert.deepEqual(corrected.articles[0], { ...published.articles[0], publication: { url: "https://publication.example/fixed", recordedAt: at } });
  assert.deepEqual(decodeAwards(JSON.stringify(corrected)), corrected);
  assert.throws(() => correctPublicationUrl(published, "open-air-journal", "award-test", "https://publication.example/fixed"), /Only a published/);
  assert.throws(() => correctPublicationUrl(awarded, "luxury-columnist", "award-test", "https://publication.example/fixed"), /Only a published/);
});
test("URL corrections cannot duplicate another published activation", () => {
  const state = fixture();
  state.drafts.push({ ...state.drafts[0], id: "second" });
  const one = recordLegacyDelivery(state, "existing", "afar", "https://publication.example/one", at);
  const two = recordLegacyDelivery(one, "second", "afar", "https://publication.example/two", at);
  assert.throws(() => correctLegacyPublicationUrl(two, "second", "afar", "https://www.publication.example/one/"), /already recorded/);
  const award = awardOpportunity(emptyAwards(), "luxury-columnist", "aman-new-york:architecture", at, "award-one");
  const award2 = awardOpportunity(award, "luxury-columnist", "lotte-new-york-palace:wellness", at, "award-two");
  const published = recordPublication(recordPublication(award2, "luxury-columnist", "award-one", "https://publication.example/one", at), "luxury-columnist", "award-two", "https://publication.example/two", at);
  assert.throws(() => correctPublicationUrl(published, "luxury-columnist", "award-two", "https://publication.example/one"), /already recorded/);
});
