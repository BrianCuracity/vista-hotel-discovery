import test from "node:test";
import assert from "node:assert/strict";
import { factTextParts } from "./factEmphasis.ts";
import { getPropertyReference, practicalFacts } from "./propertyReference.ts";

test("fact emphasis preserves the exact text while highlighting only selected information", () => {
  for (const id of ["lotte-new-york-palace", "walker-hotel-greenwich-village", "aman-new-york", "ventana-big-sur"]) {
    for (const fact of practicalFacts(getPropertyReference(id))) {
      const parts = factTextParts(fact);
      assert.equal(parts.map(part => part.text).join(""), fact.value);
      for (const term of fact.emphasis ?? []) assert.ok(fact.value.includes(term));
      assert.ok(parts.some(part => !part.emphasized));
      assert.ok(parts.filter(part => part.emphasized).every(part => part.text !== "Not verified"));
      if (fact.label === "Restaurants & Bars" || fact.label === "Rooms & Suites") {
        assert.deepEqual(parts.filter(part => part.emphasized).map(part => part.text), fact.emphasis);
      }
    }
  }
});
test("structured fields emphasize labels, not their values or entire lines", () => {
  const profile = practicalFacts(getPropertyReference("aman-new-york"))[0];
  assert.deepEqual(factTextParts(profile).filter(part => part.emphasized).map(part => part.text),
    ["Property type:", "Hotel class:", "Brand affiliation:", "Opening date:"]);
});
test("plain facts, repeated terms, overlapping names and regex characters stay literal", () => {
  assert.deepEqual(factTextParts({ label: "Rooms & Suites", value: "Not verified" }), [{ text: "Not verified", emphasized: false }]);
  const value = "A+B (Cafe); A+B. <not markup>";
  const parts = factTextParts({ label: "Restaurants & Bars", value, emphasis: ["A+B", "A+B (Cafe)"] });
  assert.equal(parts.map(part => part.text).join(""), value);
  assert.deepEqual(parts.filter(part => part.emphasized).map(part => part.text), ["A+B (Cafe)", "A+B"]);
});
