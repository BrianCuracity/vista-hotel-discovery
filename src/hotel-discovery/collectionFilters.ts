import { browseDestinationIds, geographyAncestors } from "./geography.ts";

export type CollectionFilter = {
  id: string;
  label: string;
  itemIds: readonly string[];
};

// Group the existing discovery catalog without replacing its topic identities
// with production taxonomy IDs or changing its hotel associations.
export const topicCategoryFilters: readonly CollectionFilter[] = [
  { id: "hotel-styles", label: "Hotel Styles", itemIds: ["architecture", "boutique", "historic", "art-hotels"] },
  { id: "adventure-activities", label: "Adventure & Activities", itemIds: ["adventure", "mountain-retreats"] },
  { id: "dining-bars-nightlife", label: "Dining, Bars & Nightlife", itemIds: ["fine-dining", "rooftop-bars", "farm-to-table", "wine-country"] },
  { id: "wellness-retreats", label: "Wellness & Retreats", itemIds: ["wellness", "romantic", "urban-retreats"] },
  { id: "amenities-views-service", label: "Amenities, Views & Service", itemIds: ["sustainability", "arts-culture", "beachfront", "notable-pools", "waterfront"] },
];

export const regionFilters: readonly CollectionFilter[] = [
  ...[
    ["united-states", "United States"], ["caribbean", "Caribbean"], ["europe", "Europe"],
  ].map(([id, label]) => ({
    id, label, itemIds: browseDestinationIds().filter((destination) => geographyAncestors(destination).some((place) => place.id === id)),
  })),
];

export function browseDestinations<T extends { id: string }>(items: readonly T[], regionId = "", parentId = ""): T[] {
  const choices = browseDestinationIds(parentId);
  const region = regionFilters.some((item) => item.id === regionId) ? regionId : "";
  return items.filter((item) => choices.includes(item.id) && (!region || geographyAncestors(item.id).some((place) => place.id === region)));
}

export function filterCollection<T extends { id: string }>(
  items: readonly T[],
  filters: readonly CollectionFilter[],
  selectedId: string,
): T[] {
  const selected = filters.find((filter) => filter.id === selectedId);
  return items.filter((item) => !selected || selected.itemIds.includes(item.id));
}
