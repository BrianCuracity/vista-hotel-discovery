import type { AdminArticle } from "./adminArticleProjection.ts";
import { managementHotels } from "./missionControlModel.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";
import { capacityTotals, slotOffers, tiers, type Fulfillment, type PlanningState } from "./planningModel.ts";

export type PacingStatus = "on-pace" | "behind" | "watch" | "fully-scheduled";
export type HotelPacingRow = {
  hotelId: string; hotel: string; status: PacingStatus | "review";
  target: number; committed: number; expected: number; start: string; end: string; reason?: string;
};
export type HotelPacingSummary = { today: string; hotels: HotelPacingRow[]; filtered: boolean };
type Filters = { hotel?: string; publisher?: string; search?: string };
const day = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000;
function urlKey(value: string | undefined) {
  if (!value) return "";
  try {
    const url = new URL(value);
    url.hash = ""; url.hostname = url.hostname.replace(/^www\./, "");
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.href;
  } catch { return ""; }
}

/** Hotel cohort filters do not shrink a hotel's annual numerator or denominator.
 * A linked commitment belongs to its recorded subscription year, never to an
 * inferred year from a corrected hotel/date. Bonuses are outside the contract. */
export function hotelPacing(state: PlanningState, articles: Fulfillment[], rows: AdminArticle[], now = new Date(), filters: Filters = {}): HotelPacingSummary {
  const today = marketplaceToday(now);
  const query = filters.search?.trim().toLowerCase() ?? "";
  const catalog = new Map(managementHotels.map(h => [h.id, h.name]));
  for (const period of state.periods) if (!catalog.has(period.hotelId)) catalog.set(period.hotelId, period.hotelId);
  const hotels: HotelPacingRow[] = [];
  const seenUrls = new Set<string>();
  const deduped = articles.filter(article => {
    if (!article.published) return true;
    const key = urlKey(article.url);
    if (!key || seenUrls.has(key)) return false;
    seenUrls.add(key); return true;
  });
  for (const [hotelId, hotel] of catalog) {
    if (filters.hotel && filters.hotel !== hotelId) continue;
    const hotelRows = rows.filter(r => r.hotelId === hotelId);
    const slots = state.slots.filter(s => s.hotelId === hotelId);
    const searchable = [
      ...hotelRows.map(r => ({ publishers: [r.publisherId], text: `${hotel} ${r.topic} ${r.publisher} ${r.url ?? ""}` })),
      ...slots.flatMap(s => slotOffers(s).map(o => ({
        publishers: o.recipients,
        text: `${hotel} ${state.definitions.find(d => d.id === o.topicId)?.name ?? o.topicId} ${o.recipients.map(id => publishingBrands.find(b => b.id === id)?.name ?? id).join(" ")}`,
      }))),
      { publishers: [] as string[], text: hotel },
    ];
    if (!searchable.some(r => (!filters.publisher || r.publishers.includes(filters.publisher)) && (!query || r.text.toLowerCase().includes(query)))) continue;
    const periods = state.periods.filter(p => p.hotelId === hotelId && p.start <= today && p.end >= today);
    const row: HotelPacingRow = { hotelId, hotel, status: "review", target: 0, committed: 0, expected: 0, start: "", end: "" };
    const review = (reason: string) => { hotels.push({ ...row, reason }); };
    if (periods.length !== 1) { review(periods.length ? "Overlapping subscription years" : "No active subscription year"); continue; }
    const period = periods[0];
    row.start = period.start; row.end = period.end; row.target = tiers[period.tier];
    if (!row.target || !Number.isFinite(day(period.start)) || !Number.isFinite(day(period.end))) { review("Contract information needs review"); continue; }
    if (capacityTotals(state, period, articles).reviewRequired || hotelRows.some(r => !r.planningEligible)) {
      review("Historical article allocation needs review"); continue;
    }
    // Match the same identity used by the planning ledger; never multiply topic
    // offers or credit the same reservation twice.
    const relevant = deduped.filter(a => {
      const slot = a.slotId ? state.slots.find(s => s.id === a.slotId) : undefined;
      if (slot) return slot.periodId === period.id && slot.hotelId === hotelId && slot.allocation === "base";
      return a.hotelId === hotelId && !!a.date && a.date >= period.start && a.date <= period.end;
    });
    const uncertain = articles.some(a => {
      const slot = a.slotId ? state.slots.find(s => s.id === a.slotId) : undefined;
      return slot ? slot.periodId === period.id && (!slot.allocation || slot.hotelId !== a.hotelId)
        : a.hotelId === hotelId && !a.date;
    });
    if (uncertain) { review("Commitment date or annual allocation needs review"); continue; }
    const identities = new Set(relevant.map(a => a.slotId ? `slot:${a.slotId}` : `article:${a.id}`));
    row.committed = identities.size;
    const elapsed = Math.min(1, Math.max(0, (day(today) - day(period.start) + 1) / (day(period.end) - day(period.start) + 1)));
    row.expected = Math.floor(row.target * elapsed);
    const shortfall = row.expected - row.committed;
    row.status = row.committed >= row.target ? "fully-scheduled" : shortfall <= 0 ? "on-pace" : shortfall === 1 ? "watch" : "behind";
    hotels.push(row);
  }
  return { today, hotels, filtered: !!(filters.hotel || filters.publisher || query) };
}
