import type { AdminArticle } from "./adminArticleProjection.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { validDate } from "./contentModel.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";
import { managementHotels } from "./missionControlModel.ts";
import { slotActive, slotMonth, slotOffers, slotProgress, type Fulfillment, type PlanningState } from "./planningModel.ts";

export const overviewStatuses = ["Unassigned", "Available to publishers", "Interested", "Assigned", "Published"] as const;
export type OverviewStatus = typeof overviewStatuses[number];
export type ActivationOverviewSummary = {
  today: string;
  months: { month: string; label: string; total: number; counts: Record<OverviewStatus, number> }[];
  recent: { start: string; end: string; rows: AdminArticle[]; total: number; hotelCount: number; publisherCount: number; undatedCount: number };
};
type Filters = { hotel?: string; publisher?: string; search?: string };

/** Read-only summary of the same reservations and article history as the other tabs.
 * Topic offers never multiply a reservation. Date windows use New York calendar days. */
export function activationOverview(
  state: PlanningState, articles: Fulfillment[], rows: AdminArticle[], now = new Date(), filters: Filters = {},
): ActivationOverviewSummary {
  const today = marketplaceToday(now);
  const start = new Date(`${today}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 59);
  const recentStart = start.toISOString().slice(0, 10);
  const query = filters.search?.trim().toLowerCase() ?? "";
  const matches = (hotel: string, publishers: string[], text: string) =>
    (!filters.hotel || filters.hotel === hotel) && (!filters.publisher || publishers.includes(filters.publisher))
      && (!query || text.toLowerCase().includes(query));
  const matchesRow = (row: AdminArticle) => matches(row.hotelId, [row.publisherId], `${row.hotel} ${row.topic} ${row.publisher} ${row.url ?? ""}`);
  const monthDate = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  const months: ActivationOverviewSummary["months"] = [0, 1].map(offset => {
    const date = new Date(monthDate);
    date.setUTCMonth(date.getUTCMonth() + offset);
    return {
      month: date.toISOString().slice(0, 7),
      label: date.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
      total: 0, counts: { Unassigned: 0, "Available to publishers": 0, Interested: 0, Assigned: 0, Published: 0 },
    };
  });
  for (const slot of state.slots) {
    if (!slotActive(slot, articles)) continue;
    const month = months.find(item => item.month === slotMonth(slot));
    if (!month) continue;
    const linked = rows.filter(row => row.slotId === slot.id);
    // Once committed, only the winning publisher/topic is relevant, not closed sibling offers.
    const recipients = linked.length ? linked.map(row => row.publisherId) : slotOffers(slot).flatMap(offer => offer.recipients);
    const hotelId = linked[0]?.hotelId ?? slot.hotelId;
    const hotel = linked[0]?.hotel ?? managementHotels.find(item => item.id === hotelId)?.name ?? hotelId;
    const topics = linked.length ? linked.map(row => row.topic).join(" ") : slotOffers(slot).map(offer =>
      state.definitions.find(definition => definition.id === offer.topicId)?.name ?? offer.topicId).join(" ");
    const publisherNames = recipients.map(id => publishingBrands.find(brand => brand.id === id)?.name ?? linked.find(row => row.publisherId === id)?.publisher ?? id);
    if (!matches(hotelId, recipients, `${hotel} ${topics} ${publisherNames.join(" ")} ${linked.map(row => row.url ?? "").join(" ")}`)) continue;
    month.counts[slotProgress(slot, articles, now)]++;
    month.total++;
  }
  // Existing articles with no surviving plan reservation still appear in Marketplace / Past Activations.
  const slotIds = new Set(state.slots.map(slot => slot.id));
  for (const row of rows) {
    if (row.slotId && slotIds.has(row.slotId) || !matchesRow(row)) continue;
    const month = months.find(item => item.month === row.dueDate?.slice(0, 7));
    if (!month) continue;
    month.counts[row.published ? "Published" : "Assigned"]++;
    month.total++;
  }
  const published = rows.filter(row => row.published && matchesRow(row));
  const recentRows = published.filter(row => validDate(row.actualDate ?? "") && row.actualDate! >= recentStart && row.actualDate! <= today)
    .sort((a, b) => b.actualDate!.localeCompare(a.actualDate!) || a.hotel.localeCompare(b.hotel));
  return {
    today, months,
    recent: {
      start: recentStart, end: today, rows: recentRows, total: recentRows.length,
      hotelCount: new Set(recentRows.map(row => row.hotelId || row.hotel)).size,
      publisherCount: new Set(recentRows.map(row => row.publisherId || row.publisher)).size,
      undatedCount: published.filter(row => !validDate(row.actualDate ?? "")).length,
    },
  };
}
