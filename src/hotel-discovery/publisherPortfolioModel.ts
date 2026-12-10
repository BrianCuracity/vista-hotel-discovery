import type { AdminArticle } from "./adminArticleProjection.ts";
import type { AwardedActivation } from "./awardedActivationModel.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";
import { managementHotels } from "./missionControlModel.ts";
import { marketplaceReservations, marketplaceTopicRows } from "./activationWorkspaceModel.ts";
import { managedOpportunityById, slotOpportunityId } from "./planningOpportunities.ts";
import { slotActive, slotMonth, slotOffers, type Fulfillment, type PlanningState } from "./planningModel.ts";

export const portfolioStages = [
  { key: "eligible", label: "Eligible" },
  { key: "visible", label: "Visible" }, { key: "interested", label: "Interested" },
  { key: "assigned", label: "Assigned" }, { key: "published", label: "Published" },
] as const;
export type PortfolioStage = typeof portfolioStages[number]["key"];
export const portfolioStatuses = ["Eligible", "Available", "Interested", "Assigned", "Overdue", "Published"] as const;
export type PortfolioStatus = typeof portfolioStatuses[number];
export type PortfolioOpportunity = {
  id: string; hotelId: string; hotel: string; topic: string; month: string;
  status: Exclude<PortfolioStatus, "Overdue"> | "Unassigned";
  eligible: string[]; visible: string[]; interested: string[]; publisher: string; dueDate?: string;
};
export type PortfolioData = {
  opportunities: PortfolioOpportunity[]; publishers: { id: string; name: string }[]; today: string; hasSharedInterestExamples?: boolean;
};

/** Read-only projection: no sample records, inferred recipients, or duplicate sibling offers after assignment. */
export function publisherPortfolio(
  state: PlanningState, awards: AwardedActivation[], rows: AdminArticle[], articles: Fulfillment[], now = new Date(),
): PortfolioData {
  const opportunities: PortfolioOpportunity[] = [];
  const handled = new Set<string>();
  for (const row of rows) {
    if (handled.has(row.key)) continue;
    handled.add(row.key);
    const slot = state.slots.find(s => s.id === row.slotId);
    opportunities.push({
      id: row.key, hotelId: row.hotelId, hotel: row.hotel, topic: row.topic || "Topic not recorded",
      month: slot ? slotMonth(slot) : row.dueDate?.slice(0, 7) || "",
      status: row.published ? "Published" : "Assigned", eligible: [], visible: [], interested: [],
      publisher: row.publisherId, dueDate: row.dueDate,
    });
  }
  const occupied = new Set([
    ...rows.map(r => r.slotId), ...articles.map(a => a.slotId),
    ...awards.map(a => a.opportunitySnapshot?.plannedSlotId),
  ].filter(Boolean));
  const market = marketplaceTopicRows(marketplaceReservations(state, awards, now));
  for (const slot of state.slots) {
    if (occupied.has(slot.id) || !slotActive(slot, articles)) continue;
    const offers = slotOffers(slot);
    for (const offer of offers.length ? offers : [{ topicId: "", recipients: [] }]) {
      const row = market.find(r => r.slot.id === slot.id && r.topicId === offer.topicId);
      const interested = row ? [...new Set(slot.interests?.filter(i =>
        i.topicId === offer.topicId && row.recipients.includes(i.brandId)).map(i => i.brandId) ?? [])] : [];
      const visible = row ? [...new Set(row.recipients.filter(id =>
        !interested.includes(id) && managedOpportunityById(state, id, slotOpportunityId(slot, offer.topicId), awards, now)?.closed === false))] : [];
      // A configured match is not marketplace access. Keep only active-topic,
      // known-publisher matches that have not progressed to a later stage.
      const eligible = state.definitions.some(d => d.id === offer.topicId && !d.retired)
        ? [...new Set(offer.recipients.filter(id => publishingBrands.some(p => p.id === id)
          && !visible.includes(id) && !interested.includes(id)))] : [];
      opportunities.push({
        id: `${slot.id}:${offer.topicId}`, hotelId: slot.hotelId, hotel: managementHotels.find(h => h.id === slot.hotelId)?.name ?? slot.hotelId,
        topic: state.definitions.find(d => d.id === offer.topicId)?.name ?? (offer.topicId || "Topic not selected"),
        month: slotMonth(slot), status: interested.length ? "Interested" : visible.length ? "Available" : eligible.length ? "Eligible" : "Unassigned",
        eligible, visible, interested, publisher: "",
      });
    }
  }
  const publishers = new Map(publishingBrands.map(p => [p.id, p.name]));
  for (const row of rows) if (row.publisherId) publishers.set(row.publisherId, row.publisher);
  return { opportunities, publishers: [...publishers].map(([id, name]) => ({ id, name })), today: marketplaceToday(now), hasSharedInterestExamples: state.sharedInterestExamplesVersion === 1 };
}

export function inPortfolioStage(o: PortfolioOpportunity, publisher: string, stage: PortfolioStage) {
  if (stage === "eligible") return o.eligible.includes(publisher);
  if (stage === "visible") return o.visible.includes(publisher);
  if (stage === "interested") return o.interested.includes(publisher);
  return o.publisher === publisher && o.status === (stage === "assigned" ? "Assigned" : "Published");
}
export function portfolioMatches(o: PortfolioOpportunity, status: PortfolioStatus | "", today: string, publisher = "") {
  if (!status) return true;
  if (status === "Overdue") return o.status === "Assigned" && !!o.dueDate && o.dueDate < today;
  if (publisher && status === "Eligible") return inPortfolioStage(o, publisher, "eligible");
  if (publisher && status === "Available") return inPortfolioStage(o, publisher, "visible");
  if (publisher && status === "Interested") return inPortfolioStage(o, publisher, "interested");
  return o.status === status;
}

/** Group after filtering: a hotel counts once per publisher/stage across topics and months. */
export function portfolioHotels(opportunities: PortfolioOpportunity[]) {
  const hotels = new Map<string, { id: string; name: string; topics: string[] }>();
  for (const opportunity of opportunities) {
    const id = opportunity.hotelId ? `id:${opportunity.hotelId}` : `name:${opportunity.hotel}`;
    let hotel = hotels.get(id);
    if (!hotel) {
      hotel = { id, name: opportunity.hotel, topics: [] };
      hotels.set(id, hotel);
    }
    if (!hotel.topics.includes(opportunity.topic)) hotel.topics.push(opportunity.topic);
  }
  return [...hotels.values()];
}
