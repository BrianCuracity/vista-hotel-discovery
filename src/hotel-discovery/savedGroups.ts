import { destinations, hotelTopics, topics, type Hotel } from "./catalog.ts";

export type SavedView = "destination" | "topic" | "all";
export type SavedGroup = { id: string; name: string; hotels: Hotel[]; explanation: string };
const alphabetical = (a: { name: string; id: string }, b: { name: string; id: string }) =>
  a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id, "en");

/** Exact catalog memberships only. Missing or unknown metadata never implies a match. */
export function groupSavedHotels(
  visible: Hotel[], kind: "destination" | "topic",
  named = kind === "destination" ? destinations : topics,
  associations: { hotelId: string; topicId: string }[] = hotelTopics,
) {
  const unique = [...new Map(visible.map((hotel) => [hotel.id, hotel])).values()].sort(alphabetical);
  const groups: SavedGroup[] = [...new Map(named.map((item) => [item.id, item])).values()].flatMap((item) => {
    const members = unique.filter((hotel) => kind === "destination"
      ? hotel.destinationIds?.includes(item.id)
      : associations.some((association) => association.hotelId === hotel.id && association.topicId === item.id));
    return members.length < 2 ? [] : [{
      id: item.id, name: item.name, hotels: members,
      explanation: kind === "destination"
        ? `These hotels share the recorded destination ${item.name}.`
        : `Each hotel has a recorded ${item.name} topic association. This is not an inferred reason for saving.`,
    }];
  }).sort((a, b) => b.hotels.length - a.hotels.length || alphabetical(a, b));
  const matched = new Set(groups.flatMap((group) => group.hotels.map((hotel) => hotel.id)));
  return { groups, other: unique.filter((hotel) => !matched.has(hotel.id)), hotels: unique };
}

export function initialSavedView(): SavedView {
  return "topic";
}

export function savedView(value: string | null): SavedView | undefined {
  return value === "destination" || value === "topic" || value === "all" ? value : undefined;
}

/** Narrow return-path allowlist, shared by PDP and content entry. No redirects to arbitrary paths. */
export function safeSavedReturn(value: string | null): string | undefined {
  if (!value || !/^\/saved(?:\?[^#]*)?$/.test(value)) return undefined;
  const params = new URLSearchParams(value.split("?")[1] ?? "");
  // Accept older Saved links without restoring or forwarding their hide setting.
  params.delete("hideCovered");
  params.delete("hideActive");
  for (const [key, entry] of params) {
    if (key === "view" ? !savedView(entry)
      : key === "group" ? ![...destinations, ...topics].some((item) => item.id === entry)
      : key === "selection" ? entry !== "1"
      : key === "selected" ? !/^[a-z0-9-]+$/.test(entry)
      : true) return undefined;
    if (key !== "selected" && params.getAll(key).length !== 1) return undefined;
  }
  if (params.has("group")) {
    const named = params.get("view") === "topic" ? topics : params.get("view") === "destination" ? destinations : [];
    if (!named.some((item) => item.id === params.get("group"))) return undefined;
  }
  return `/saved${params.size ? `?${params}` : ""}`;
}
