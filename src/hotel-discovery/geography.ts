export type GeographyKind = "region" | "country" | "territory" | "state" | "city" | "travel-area";
export type Geography = { id: string; name: string; kind: GeographyKind; parentId?: string };

// Geographic containment for this fictional inventory, not inferred from names.
export const geographies: Geography[] = [
  { id: "north-america", name: "North America", kind: "region" },
  { id: "europe", name: "Europe", kind: "region" },
  { id: "caribbean", name: "Caribbean", kind: "region" },
  { id: "united-states", name: "United States", kind: "country", parentId: "north-america" },
  ...[
    ["new-york", "New York"], ["florida", "Florida"], ["california", "California"],
    ["illinois", "Illinois"], ["louisiana", "Louisiana"], ["south-carolina", "South Carolina"], ["washington", "Washington"],
  ].map(([id, name]): Geography => ({ id, name, kind: "state", parentId: "united-states" })),
  ...[
    ["italy", "Italy"], ["france", "France"], ["austria", "Austria"], ["portugal", "Portugal"],
    ["united-kingdom", "United Kingdom"], ["spain", "Spain"],
  ].map(([id, name]): Geography => ({ id, name, kind: "country", parentId: "europe" })),
  ...[
    ["saint-lucia", "Saint Lucia"], ["barbados", "Barbados"], ["jamaica", "Jamaica"],
  ].map(([id, name]): Geography => ({ id, name, kind: "country", parentId: "caribbean" })),
  // Geographic region is Caribbean; Puerto Rico is a United States territory,
  // not a sovereign country and not part of the mainland US browsing filter.
  { id: "puerto-rico", name: "Puerto Rico", kind: "territory", parentId: "caribbean" },
  ...[
    ["new-york-city", "New York City", "new-york"], ["miami", "Miami", "florida"],
    ["san-francisco", "San Francisco", "california"], ["chicago", "Chicago", "illinois"],
    ["new-orleans", "New Orleans", "louisiana"], ["charleston", "Charleston", "south-carolina"],
    ["seattle", "Seattle", "washington"], ["san-juan", "San Juan", "puerto-rico"],
    ["soufriere", "Soufrière", "saint-lucia"], ["bridgetown", "Bridgetown", "barbados"],
    ["port-antonio", "Port Antonio", "jamaica"], ["florence", "Florence", "italy"],
    ["lyon", "Lyon", "france"], ["innsbruck", "Innsbruck", "austria"],
    ["evora", "Évora", "portugal"], ["london", "London", "united-kingdom"],
    ["paris", "Paris", "france"], ["lisbon", "Lisbon", "portugal"], ["barcelona", "Barcelona", "spain"],
  ].map(([id, name, parentId]): Geography => ({ id, name, kind: "city", parentId })),
  { id: "napa-valley", name: "Napa Valley", kind: "travel-area", parentId: "california" },
  { id: "big-sur", name: "Big Sur", kind: "travel-area", parentId: "california" },
];

export function geographyAncestors(id: string): Geography[] {
  const place = geographies.find((item) => item.id === id);
  if (!place) return [];
  return [place, ...(place.parentId ? geographyAncestors(place.parentId) : [])];
}

// Explicit editorial configuration for the CURRENT fictional inventory. Single
// city fixtures use a country/territory fallback here; London and Barcelona are
// deliberately retained as useful city choices. No popularity/coverage ranking.
export const fallbackDestinationIds = ["italy", "austria", "saint-lucia", "barbados", "jamaica", "puerto-rico"] as const;
export const preferredDestinationIds = [
  "new-york-city", "miami", "napa-valley", "san-francisco", "big-sur",
  "chicago", "new-orleans", "charleston", "seattle",
  "puerto-rico", "saint-lucia", "barbados", "jamaica",
  "italy", "lyon", "austria", "evora", "london", "paris", "lisbon", "barcelona",
] as const;

export function destinationContext(id: string): string {
  const [place, ...parents] = geographyAncestors(id);
  if (!place) return "";
  if (fallbackDestinationIds.some((value) => value === id)) {
    return place.kind === "territory" ? "Territory fallback · United States territory · Caribbean" : `Country fallback · ${parents[0]?.name}`;
  }
  return [place.kind === "travel-area" ? "Travel area" : place.kind[0].toUpperCase() + place.kind.slice(1), ...parents.map((item) => item.name)].join(" · ");
}

export function browseDestinationIds(parentId = ""): readonly string[] {
  if (!parentId) return preferredDestinationIds;
  return geographies.filter((place) => ["city", "travel-area"].includes(place.kind) && geographyAncestors(place.id).some((parent) => parent.id === parentId)).map((place) => place.id);
}
