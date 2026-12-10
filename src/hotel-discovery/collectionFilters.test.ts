import assert from "node:assert/strict";
import { test } from "node:test";
import { topics, destinations, hotels } from "./catalog.ts";
import { browseDestinations, filterCollection, topicCategoryFilters, regionFilters } from "./collectionFilters.ts";
import { browseDestinationIds, destinationContext, fallbackDestinationIds, geographies, geographyAncestors } from "./geography.ts";

test("collection rails assign each browse choice to one group without changing topics", () => {
  for (const [items, filters] of [[topics, topicCategoryFilters], [browseDestinations(destinations), regionFilters]] as const) {
    assert.deepEqual(filterCollection(items, filters, ""), items);
    const ids = filters.flatMap((filter) => [...filter.itemIds]);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual([...ids].sort(), items.map((item) => item.id).sort());
    for (const filter of filters) {
      assert.deepEqual(filterCollection(items, filters, filter.id).map((item) => item.id).sort(), [...filter.itemIds].sort());
    }
  }
});

test("regions and California organize choices rather than appearing as tiles", () => {
  const visible = browseDestinations(destinations);
  for (const id of ["europe", "caribbean", "california"]) {
    assert.ok(!visible.some((place) => place.id === id));
    assert.ok(destinations.some((place) => place.id === id), `${id} remains a search identity`);
  }
  assert.deepEqual(browseDestinations(destinations, "united-states", "california").map((place) => place.id).sort(), ["big-sur", "napa-valley", "san-francisco"]);
  assert.deepEqual(browseDestinations(destinations, "europe", "california"), []);
  assert.deepEqual(browseDestinations(destinations, "stale-region"), visible);
});

test("explicit inventory fallbacks replace child tiles only in the broad browsing scope", () => {
  const visible = browseDestinationIds();
  for (const id of fallbackDestinationIds) {
    assert.ok(visible.includes(id));
    const children = browseDestinations(destinations, "", id);
    assert.ok(children.length > 0);
    assert.ok(children.every((place) => !visible.includes(place.id)));
    const parentHotels = hotels.filter((hotel) => hotel.destinationIds.includes(id));
    assert.ok(parentHotels.length > 0);
    assert.deepEqual(new Set(children.flatMap((place) => hotels.filter((hotel) => hotel.destinationIds.includes(place.id)).map((hotel) => hotel.id))), new Set(parentHotels.map((hotel) => hotel.id)));
  }
  for (const id of ["paris", "lyon", "lisbon", "evora", "london", "barcelona"]) assert.ok(visible.includes(id));
  assert.match(destinationContext("puerto-rico"), /^Territory fallback · United States territory/);
  assert.equal(geographies.find((place) => place.id === "puerto-rico")?.kind, "territory");
  assert.match(destinationContext("san-juan"), /Puerto Rico · Caribbean/);
});

test("every regional choice and child scope has exact, nonempty geographic inventory", () => {
  assert.equal(new Set(geographies.map((place) => place.id)).size, geographies.length);
  for (const place of geographies) {
    if (place.parentId) assert.ok(geographies.some((parent) => parent.id === place.parentId));
    assert.equal(new Set(geographyAncestors(place.id).map((parent) => parent.id)).size, geographyAncestors(place.id).length);
  }
  for (const region of regionFilters) for (const destination of browseDestinations(destinations, region.id)) {
    const matches = hotels.filter((hotel) => hotel.destinationIds.includes(destination.id));
    assert.ok(matches.length > 0);
    assert.ok(geographyAncestors(destination.id).some((place) => place.id === region.id));
    for (const hotel of matches) {
      if (region.id === "europe") assert.ok(hotel.destinationIds.includes("europe"));
      else if (region.id === "caribbean") assert.ok(hotel.destinationIds.includes("caribbean"));
      else assert.equal(hotel.country, "United States");
    }
  }
});

test("a stale category cannot leave a collection empty", () => {
  assert.deepEqual(filterCollection(destinations, regionFilters, "hotel-styles"), destinations);
});
