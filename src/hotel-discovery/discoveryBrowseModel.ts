import type { ManagedOpportunity } from "./planningOpportunities.ts";

export const opportunityHotelId = (item: ManagedOpportunity) => item.id.split(":")[0];
export function deadlineDate(item: ManagedOpportunity) {
  const parsed = Date.parse(item.claimBy.match(/^\d{4}-\d{2}-\d{2}$/) ? `${item.claimBy}T12:00:00Z` : `${item.claimBy} 12:00:00 GMT`);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString().slice(0, 10) : undefined;
}
export function deadlineLabel(item: ManagedOpportunity) {
  const date = deadlineDate(item);
  return date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "Not specified";
}
const isRealHotelGroup = (matches: ManagedOpportunity[]) => matches.some(item => Boolean(item.source?.url?.trim()));

export function groupBrowseOpportunities(items: ManagedOpportunity[], by: "hotels" | "topics") {
  const groups = new Map<string, ManagedOpportunity[]>();
  for (const item of items) {
    if (item.closed) continue;
    const key = by === "hotels" ? opportunityHotelId(item) : item.topicId;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([id, matches]) => ({
    id,
    items: [...matches].sort((a, b) => (deadlineDate(a) ?? "9999").localeCompare(deadlineDate(b) ?? "9999")),
  })).sort((a, b) => {
    if (by === "hotels") {
      const rankDiff = (isRealHotelGroup(a.items) ? 0 : 1) - (isRealHotelGroup(b.items) ? 0 : 1);
      if (rankDiff !== 0) return rankDiff;
    }
    return (deadlineDate(a.items[0]) ?? "9999").localeCompare(deadlineDate(b.items[0]) ?? "9999");
  });
}
export function filterBrowseOpportunities(items: ManagedOpportunity[], query: string, topic: string, destination: string) {
  const search = query.trim().toLowerCase();
  return items.filter(item => !item.closed && (!topic || item.topicId === topic) &&
    (!destination || item.city === destination) &&
    `${item.hotel} ${item.city} ${item.region} ${item.topic}`.toLowerCase().includes(search));
}
