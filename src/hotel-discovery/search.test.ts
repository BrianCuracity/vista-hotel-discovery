import assert from "node:assert/strict";
import { test } from "node:test";
import { destinations, hotels, hotelTopics, topics } from "./catalog.ts";
import { associationScore, criteriaFromParams, criteriaToParams, getSuggestions, parseSearch, primaryAssociation, searchHotels } from "./search.ts";

test("fictional catalog has 28 unique hotels with topic facts and explicit unverified metadata", () => {
  assert.equal(hotels.length, 28);
  assert.equal(new Set(hotels.map((hotel) => hotel.id)).size, hotels.length);
  for (const hotel of hotels) {
    const associations = hotelTopics.filter((item) => item.hotelId === hotel.id);
    assert.ok(associations.length >= 2);
    assert.ok(hotel.destinationIds.every((id) => destinations.some((item) => item.id === id)));
    for (const item of associations) {
      assert.ok(topics.some((topic) => topic.id === item.topicId));
      assert.ok(item.differentiatingFact.length > 30);
      assert.equal(item.source.verificationStatus, "illustrative");
      assert.equal(item.evidenceQuality, 0);
      assert.ok(item.featuredImage);
    }
  }
});

test("expanded discovery choices all lead to matching hotels without duplicate associations", () => {
  assert.equal(topics.length, 18);
  assert.equal(destinations.length, 34);
  assert.equal(new Set(topics.map((topic) => topic.id)).size, topics.length);
  assert.equal(new Set(destinations.map((destination) => destination.id)).size, destinations.length);
  assert.equal(new Set(hotelTopics.map((association) => `${association.hotelId}:${association.topicId}`)).size, hotelTopics.length);
  for (const topic of topics) assert.ok(searchHotels({ topic: topic.id }).length > 0, topic.name);
  for (const destination of destinations) assert.ok(searchHotels({ destination: destination.id }).length > 0, destination.name);
  assert.ok(searchHotels({ topic: "rooftop-bars", destination: "lisbon" }).some((result) => result.hotel.id === "tejo-terrace"));
  assert.ok(searchHotels({ destination: "europe" }).some((result) => result.hotel.id === "casa-lume"));
  assert.ok(searchHotels({ destination: "florence" }).some((result) => result.hotel.id === "casa-lume"));
});

test("topic-only, destination-only, and combined search honor both filters", () => {
  const byTopic = searchHotels({ topic: "fine-dining" });
  const byDestination = searchHotels({ destination: "miami" });
  const combined = searchHotels({ topic: "fine-dining", destination: "miami" });
  assert.ok(byTopic.length > combined.length);
  assert.equal(byDestination.length, 3);
  assert.equal(combined.length, 2);
  assert.ok(combined.every((item) => item.topic.id === "fine-dining" && item.hotel.city === "Miami"));
  assert.equal(new Set(combined.map((item) => item.association.featuredImage)).size, 2);
});

test("applying filters in either order gives the same results and canonical URL", () => {
  const topicFirst = { ...{ topic: "fine-dining" }, destination: "miami" };
  const destinationFirst = { ...{ destination: "miami" }, topic: "fine-dining" };
  assert.deepEqual(searchHotels(topicFirst), searchHotels(destinationFirst));
  assert.equal(criteriaToParams(topicFirst), criteriaToParams(destinationFirst));
});

test("clearing one filter leaves the other active", () => {
  const combined = { topic: "fine-dining", destination: "miami" };
  const withoutTopic = { ...combined, topic: undefined };
  const withoutDestination = { ...combined, destination: undefined };
  assert.equal(criteriaToParams(withoutTopic), "destination=miami");
  assert.equal(searchHotels(withoutTopic).length, 3);
  assert.equal(criteriaToParams(withoutDestination), "topic=fine-dining");
});

test("all results deduplicate by hotel identity, with deterministic ordering", () => {
  const results = searchHotels({});
  assert.equal(results.length, hotels.length);
  assert.equal(new Set(results.map((item) => item.hotel.id)).size, hotels.length);
  assert.deepEqual(searchHotels({}), results);
  assert.ok(results.every((item, index) => index === 0 || item.score <= results[index - 1].score));
});

test("the same hotel changes topic, image, and fact with search intent", () => {
  const dining = searchHotels({ hotelId: "mercer-house", topic: "fine-dining" })[0];
  const wellness = searchHotels({ hotelId: "mercer-house", topic: "wellness" })[0];
  assert.equal(dining.hotel.id, wellness.hotel.id);
  assert.notEqual(dining.association.featuredImage, wellness.association.featuredImage);
  assert.notEqual(dining.association.differentiatingFact, wellness.association.differentiatingFact);
  assert.equal(dining.topic.id, "fine-dining");
  assert.equal(wellness.topic.id, "wellness");
});

test("geographic search uses the strongest eligible differentiator, not a random topic", () => {
  for (const result of searchHotels({ destination: "miami" })) {
    assert.deepEqual(result.association, primaryAssociation(result.hotel.id));
    const alternatives = hotelTopics.filter((item) => item.hotelId === result.hotel.id);
    assert.ok(alternatives.every((item) => associationScore(item) <= result.score));
  }
});

test("free-text parser recognizes topics, destinations, aliases, and combinations", () => {
  assert.deepEqual(parseSearch("Fine Dining"), { topic: "fine-dining" });
  assert.deepEqual(parseSearch("Miami"), { destination: "miami" });
  assert.deepEqual(parseSearch("Fine Dining in Miami"), { topic: "fine-dining", destination: "miami" });
  assert.deepEqual(parseSearch("Wellness in California"), { topic: "wellness", destination: "california" });
  assert.deepEqual(parseSearch("Architecture in NYC"), { topic: "architecture", destination: "new-york-city" });
  assert.deepEqual(parseSearch("Arts & Culture"), { topic: "arts-culture" });
  assert.deepEqual(parseSearch("The Mercer House"), { hotelId: "mercer-house" });
});

test("unknown query words are preserved instead of silently returning unrelated hotels", () => {
  assert.deepEqual(parseSearch("Fine Dining in Atlantis"), { topic: "fine-dining", query: "atlantis" });
  assert.equal(searchHotels(parseSearch("Fine Dining in Atlantis")).length, 0);
  assert.equal(searchHotels({ query: "not-a-hotel" }).length, 0);
  assert.equal(searchHotels({ topic: "not-a-topic" }).length, 0);
  assert.equal(searchHotels({ destination: "not-a-destination" }).length, 0);
  assert.equal(searchHotels({ hotelId: "not-a-hotel" }).length, 0);
});

test("autocomplete includes typed structured suggestions in all four groups", () => {
  assert.ok(getSuggestions("Fine").some((item) => item.group === "Topics" && item.criteria.topic === "fine-dining"));
  assert.ok(getSuggestions("Mia").some((item) => item.group === "Destinations" && item.criteria.destination === "miami"));
  assert.ok(getSuggestions("Mercer").some((item) => item.group === "Hotels" && item.criteria.hotelId === "mercer-house"));
  assert.ok(getSuggestions("Fine Dining in Miami").some((item) => item.group === "Suggested combined searches" && item.criteria.destination === "miami" && item.criteria.topic === "fine-dining"));
});

test("shareable search state survives a query-string round trip", () => {
  const criteria = { topic: "wellness", destination: "california", hotelId: "oak-rill", query: "Oak & Rill" };
  assert.deepEqual(criteriaFromParams(new URLSearchParams(criteriaToParams(criteria))), criteria);
});

test("legacy broad searches and new country scopes retain exact hotels and URLs", () => {
  const expected: Record<string, string[]> = {
    california: ["vale-estate", "juniper-farm", "oak-rill", "pacific-form", "cypress-overlook"],
    caribbean: ["seafern-house", "salt-cove", "mangrove-rooms", "isla-linen"],
    europe: ["casa-lume", "maison-argile", "alpine-still", "quinta-sol", "rowan-london", "cour-atelier", "tejo-terrace", "patio-forma"],
    "san-francisco": ["pacific-form"], "big-sur": ["cypress-overlook"],
    "puerto-rico": ["isla-linen"], "saint-lucia": ["seafern-house"], barbados: ["salt-cove"],
    jamaica: ["mangrove-rooms"], italy: ["casa-lume"], austria: ["alpine-still"],
    france: ["maison-argile", "cour-atelier"], portugal: ["quinta-sol", "tejo-terrace"],
  };
  for (const [destination, ids] of Object.entries(expected)) {
    const criteria = { destination };
    assert.deepEqual(searchHotels(criteria).map((result) => result.hotel.id).sort(), [...ids].sort(), destination);
    assert.deepEqual(criteriaFromParams(new URLSearchParams(criteriaToParams(criteria))), criteria);
    const name = destinations.find((place) => place.id === destination)!.name;
    assert.deepEqual(parseSearch(name), criteria);
    assert.ok(getSuggestions(name).some((suggestion) => suggestion.criteria.destination === destination));
  }
  assert.equal(searchHotels({ topic: "architecture", destination: "puerto-rico" })[0].hotel.id, "isla-linen");
  assert.match(getSuggestions("Puerto Rico").find((item) => item.id === "destination-puerto-rico")!.description, /Territory fallback/);
});
