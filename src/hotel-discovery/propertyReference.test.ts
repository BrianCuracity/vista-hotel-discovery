import test from "node:test";
import assert from "node:assert/strict";
import { buildFactSheet, factCategories, factSourceIds, getPropertyReference, practicalFacts, profileAttributes, propertyProfileFact, referenceMonths, referenceSources, seasonalityFact, unavailableFact, type PracticalFact, type PropertySeasonality, type ReferenceOpportunity } from "./propertyReference.ts";

const fixtures = [
  ["lotte-new-york-palace", "wellness"],
  ["walker-hotel-greenwich-village", "fine-dining"],
  ["aman-new-york", "architecture"],
  ["ventana-big-sur", "adventure"],
];
function opportunity(hotelId: string, topicId: string): ReferenceOpportunity {
  return { id: `${hotelId}:${topicId}:planned-slot`, hotel: hotelId, city: "City", region: "Region", topicId, topic: topicId,
    source: { title: "Selected-topic source", url: "https://example.com/topic", checkedOn: "2026-10-30", evidence: "Neutral selected-topic evidence." } };
}
function fact(hotelId: string, label: PracticalFact["label"]) {
  return practicalFacts(getPropertyReference(hotelId)).find(item => item.label === label)!;
}
test("all real properties have balanced facts with resolvable dated official provenance", () => {
  for (const [hotelId] of fixtures) {
    const reference = getPropertyReference(hotelId);
    const facts = practicalFacts(reference);
    assert.equal(facts.length, 6);
    assert.deepEqual(facts.map(f => f.label), ["Property Profile", "Rooms & Suites", "Restaurants & Bars", "Amenities & Experiences", "Location & Attractions", "Seasonality & Pricing"]);
    for (const fact of facts) {
      assert.ok(!["Location", "Property type", "Featured topic"].includes(fact.label));
      if (factSourceIds(fact).length) {
        for (const id of factSourceIds(fact)) assert.ok(reference.sources.some(s => s.id === id));
      } else {
        assert.deepEqual(fact, seasonalityFact());
      }
    }
    assert.ok(reference.contact);
    const contact = reference.contact;
    assert.equal(contact.isDemo, true);
    assert.match(contact.name, /^\S+ \S+$/);
    assert.match(contact.department, /Marketing/);
    assert.match(contact.email, /^[a-z]+\.[a-z]+@[a-z-]+\.example$/);
    for (const s of reference.sources) {
      assert.match(s.url, /^https:\/\//);
      assert.ok(["2026-11-16", "2026-11-25"].includes(s.checkedOn));
    }
    assert.equal(new Set(reference.sources.map(s => s.id)).size, reference.sources.length);
    assert.equal(reference.sources.find(s => s.id === "dining" || s.id === "factsheet")?.checkedOn, "2026-11-25");
    assert.doesNotMatch(facts.map(f => `${f.label}: ${f.value}`).join("\n"), /Check.in|Check.out|Parking|Additional amenities|Wi-Fi|minutes? walk/i);
    const attractions = facts.find(f => f.label === "Location & Attractions")!;
    assert.ok(attractions.sourceId);
    assert.ok(attractions.value.split(/, | and /).length >= 2);
    assert.doesNotMatch(attractions.value, /\d|miles|minutes|walking/i);
  }
});
test("fact sheet shares all displayed facts, contacts, notes and provenance without adding a standout", () => {
  for (const [hotelId, topicId] of fixtures) {
    const item = opportunity(hotelId, topicId);
    const reference = getPropertyReference(hotelId);
    const sheet = buildFactSheet(item);
    for (const fact of practicalFacts(reference)) assert.ok(sheet.includes(`${fact.label}: ${fact.value}`));
    for (const s of referenceSources(item)) {
      assert.ok(sheet.includes(s.url));
      assert.ok(sheet.includes(s.checkedOn));
      if (s.note) assert.ok(sheet.includes(s.note));
    }
    assert.ok(sheet.includes(item.source.evidence));
    assert.ok(sheet.includes(reference.contact!.department));
    assert.ok(sheet.includes(reference.contact!.name));
    assert.ok(sheet.includes(reference.contact!.email));
    const contactSection = sheet.split("HOTEL CONTACT\n")[1]?.split("\nPROVENANCE")[0];
    assert.ok(contactSection);
    assert.doesNotMatch(contactSection, /demo|fictional|disclosure/i);
    assert.doesNotMatch(contactSection, /Source:|Verified \d|Telephone:|reservations@|frontdesk@/);
    assert.match(sheet, /Compiled by Curacity\./);
    assert.doesNotMatch(sheet, /not a hotel-issued|No image assets|No hotel-issued media kit|not property photography/i);
    assert.doesNotMatch(sheet, /Book now|world.class|story angle|Mara Chen|thehoxton|Check.in|Check.out|Parking|Additional amenities/i);
  }
});
test("unknown properties and unsourced topics remain explicitly unavailable", () => {
  const item = opportunity("unknown-hotel", "wellness");
  item.source = { title: "Illustrative fixture", evidence: "An invented spa", checkedOn: "", url: "" };
  const reference = getPropertyReference("unknown-hotel");
  assert.deepEqual(practicalFacts(reference), factCategories.map(label => label === "Property Profile" ? propertyProfileFact() : label === "Seasonality & Pricing" ? seasonalityFact() : { label, value: unavailableFact }));
  assert.equal(reference.contact, undefined);
  const sheet = buildFactSheet(item);
  assert.match(sheet, /No hotel contact listed/);
  assert.match(sheet, /no verified official property evidence/);
  assert.ok(!sheet.includes("An invented spa"));
  assert.deepEqual(referenceSources(item), []);
});
test("known missing facts and historical inventory qualifications remain honest", () => {
  assert.match(fact("walker-hotel-greenwich-village", "Rooms & Suites").value, /Grove Queen.*total inventory and suite count: Not verified/);
  assert.match(fact("walker-hotel-greenwich-village", "Amenities & Experiences").value, /outside provider Complete Body Fitness.*On-site spa facilities: Not verified.*The Parlour/);
  assert.doesNotMatch(fact("walker-hotel-greenwich-village", "Amenities & Experiences").value, /no spa|on-site gym/i);
  assert.match(fact("aman-new-york", "Rooms & Suites").value, /83 hotel suites.*Homes.*June 2026/);
  assert.match(fact("aman-new-york", "Restaurants & Bars").value, /Arva.*Italian.*Akari.*Japanese/);
  assert.match(fact("aman-new-york", "Amenities & Experiences").value, /On-site Aman Spa.*20-metre indoor pool.*Garden Terrace.*Jazz Club/);
  assert.match(fact("lotte-new-york-palace", "Rooms & Suites").value, /2021.*not reconfirmed/);
  assert.equal(fact("ventana-big-sur", "Rooms & Suites").value, "54 guest rooms and suites");
  assert.equal(getPropertyReference("ventana-big-sur").sources.find(s => s.id === "faq")?.checkedOn, "2026-11-16");
  assert.match(getPropertyReference("lotte-new-york-palace").sources.find(s => s.id === "inventory")!.note!, /May 24, 2021.*historical/);
});
test("partial references keep all six categories and do not imply absent facilities", () => {
  const partial = { facts: [{ label: "Rooms & Suites" as const, value: "A sourced room type", sourceId: "rooms" }], sources: [] };
  const facts = practicalFacts(partial);
  assert.deepEqual(facts.map(fact => fact.label), factCategories);
  assert.equal(facts.filter(fact => fact.value === "Not verified").length, 3);
  assert.equal(facts[0].value.split("\n").filter(line => line.endsWith("Not verified")).length, 4);
  assert.deepEqual(facts.at(-1), seasonalityFact());
});
test("Property Profile includes four factual attributes without inferred classes or opening dates", () => {
  for (const [hotelId, topicId] of fixtures) {
    const reference = getPropertyReference(hotelId);
    const profile = practicalFacts(reference).find(fact => fact.label === "Property Profile")!;
    assert.deepEqual(profile.value.split("\n").map(line => line.split(":")[0]), profileAttributes);
    assert.match(profile.value, /Hotel class: Not verified/);
    assert.ok(reference.sources.some(source => source.id === profile.sourceId));
    assert.ok(buildFactSheet(opportunity(hotelId, topicId)).includes(profile.value));
  }
  assert.match(fact("lotte-new-york-palace", "Property Profile").value, /1981.*2015/);
  assert.match(fact("ventana-big-sur", "Property Profile").value, /1975 as Ventana Inn/);
  for (const id of ["aman-new-york", "walker-hotel-greenwich-village"]) {
    assert.match(fact(id, "Property Profile").value, /Opening date: Not verified/);
  }
});
test("merged amenities retain all citations and seasonality does not invent rates or events", () => {
  for (const [hotelId, topicId] of fixtures) {
    const amenities = fact(hotelId, "Amenities & Experiences");
    const ids = factSourceIds(amenities);
    assert.equal(ids.length, hotelId === "aman-new-york" ? 1 : 2);
    assert.ok(buildFactSheet(opportunity(hotelId, topicId)).includes(`[${ids.join(", ")}]`));
    const seasonal = fact(hotelId, "Seasonality & Pricing");
    assert.deepEqual(seasonal, seasonalityFact());
    assert.equal(seasonal.value.split("\n").filter(line => line.endsWith("Not verified")).length, 3);
    assert.doesNotMatch(seasonal.value, /\$|peak season|best time|festival/i);
  }
  assert.deepEqual(factSourceIds({ label: "Amenities & Experiences", value: "", sourceId: "spa", relatedSourceIds: ["spa", "pools"] }), ["spa", "pools"]);
  assert.deepEqual(factSourceIds(seasonalityFact()), []);
});
test("monthly seasons group matching months without inventing classifications for gaps", () => {
  const result = seasonalityFact({ months: {
    Jan: { season: "Low", sourceId: "calendar" }, Feb: { season: "Low", sourceId: "calendar" },
    Mar: { season: "Shoulder", sourceId: "calendar" }, Apr: { season: "Shoulder", sourceId: "calendar" },
    Jul: { season: "High", sourceId: "calendar" }, Aug: { season: "High", sourceId: "calendar" },
    Dec: { season: "Low", sourceId: "winter" },
  } });
  assert.equal(result.value, [
    "Jan–Feb, Dec: Low", "Mar–Apr: Shoulder", "May–Jun, Sep–Nov: Not verified", "Jul–Aug: High",
    "Rate Range: Not verified", "Demand-driving events: Not verified",
  ].join("\n"));
  assert.deepEqual(factSourceIds(result), ["calendar", "winter"]);
});
test("complete monthly seasons and a sourced nightly rate range share the factual-reference pipeline", () => {
  const seasonality: PropertySeasonality = {
    months: Object.fromEntries(referenceMonths.map(month => [month, { season: "High" as const, sourceId: "calendar" }])),
    rateRange: { value: "USD 500–800 per room/night · 2026 indicative, excluding taxes", sourceId: "rates" },
    events: { value: "A dated, sourced event", sourceId: "calendar" },
  };
  const result = practicalFacts({ facts: [], sources: [], seasonality }).at(-1)!;
  assert.equal(result.value, "Jan–Dec: High\nRate Range: USD 500–800 per room/night · 2026 indicative, excluding taxes\nDemand-driving events: A dated, sourced event");
  assert.deepEqual(factSourceIds(result), ["calendar", "rates"]);
  assert.equal(seasonalityFact().value, "Jan–Dec: Not verified\nRate Range: Not verified\nDemand-driving events: Not verified");
});
