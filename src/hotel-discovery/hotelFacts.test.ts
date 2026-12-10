import test from "node:test";
import assert from "node:assert/strict";
import { hotels } from "./catalog.ts";
import { prototypeHotelFacts } from "./hotelFacts.ts";

test("all fictional hotels have structured illustrative general facts", () => {
  assert.equal(hotels.length, 28);
  for (const hotel of hotels) {
    assert.ok(hotel.facts.propertyType);
    assert.ok(Number.isInteger(hotel.facts.roomCount) && hotel.facts.roomCount > 0);
    assert.ok(hotel.facts.checkIn && hotel.facts.checkOut);
    assert.ok(hotel.facts.amenities.length > 0);
  }
});

test("missing prototype inventory fails explicitly rather than inventing facts", () => {
  assert.throws(() => prototypeHotelFacts("unknown-property"), /Missing illustrative hotel facts/);
});
