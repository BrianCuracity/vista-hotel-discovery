import { curatedOpportunities, publishingBrands } from "./curatedOpportunities.ts";
import { hotels, hotelTopics, topics } from "./catalog.ts";
import { planningLabel, planningHotels, slotOffers, slotMonth, type PlanningState, type Slot } from "./planningModel.ts";
import { configuredTopics } from "./hotelTopicPlanning.ts";
import { calendarPhase, claimDeadline, releaseDate } from "./marketplaceCalendar.ts";
import type { AwardedActivation } from "./awardedActivationModel.ts";

export type ManagedOpportunity = typeof curatedOpportunities[number] & { plannedSlotId?: string; planningMonth?: string; annualStart?: string; annualEnd?: string; boundaryReview?: boolean; boundaryConfirmed?: boolean; opensOn?: string; closed?: boolean };
export const slotOpportunityId = (slot: Slot, topicId = slot.topicId) => `${slot.hotelId}:${topicId}:${slot.id}`;
export const cutoffFor = (slot: Slot) => slot.claimDeadlineOverride ? slot.interestBy : claimDeadline(slotMonth(slot));
export function planningOpportunity(state: PlanningState, slot: Slot, topicId = slot.topicId): ManagedOpportunity | null {
  const hotel = planningHotels.find(h => h.id === slot.hotelId);
  const topic = state.definitions.find(d => d.id === topicId && d.kind === "topic");
  if (!hotel || !topic) return null;
  const verified = curatedOpportunities.find(o => o.id === `${hotel.id}:${topic.id}`);
  const association = hotelTopics.find(a => a.hotelId === hotel.id && a.topicId === topic.id);
  const image = verified?.image ?? association?.featuredImage ?? topics.find(t => t.id === topic.id)?.image ?? hotels.find(h => h.id === hotel.id)?.primaryImage ?? topics[0].image;
  const period = state.periods.find(p => p.id === slot.periodId);
  return {
    id: slotOpportunityId(slot, topicId), plannedSlotId: slot.id, hotel: hotel.name, city: hotel.city, region: hotel.region, type: verified?.type ?? "Planned hotel topic",
    topicId: topic.id, topic: topic.name, image, standout: verified?.standout ?? association?.differentiatingFact ?? "Staff-selected publication topic. Supporting property facts have not yet been verified for this pairing.",
    source: verified?.source ?? { title: association ? "Illustrative discovery fixture" : "Staff publication plan", url: "", checkedOn: "", evidence: association?.differentiatingFact ?? "This planning requirement is not evidence of a hotel amenity or offering. Confirm supporting facts before publication." },
    claimBy: cutoffFor(slot), opensOn: releaseDate(slotMonth(slot)), publication: slot.planningMonth ? `${planningLabel(slot)} · publication date confirmed on assignment` : slot.target,
    publicationStart: slot.planningMonth ? "" : slot.target, publicationEnd: slot.planningMonth ? "" : slot.target,
    ...(slot.planningMonth ? { planningMonth: slot.planningMonth, annualStart: period?.start, annualEnd: period?.end } : {}),
  };
}
export function opportunitiesForBrand(state: PlanningState, brandId: string, retainedIds: string[] = [], awards: AwardedActivation[] = [], now = new Date()) {
  const brand = publishingBrands.find(b => b.id === brandId);
  if (!brand) return [];
  const retained = new Set(retainedIds);
  const seeds: ManagedOpportunity[] = curatedOpportunities.filter(o => retained.has(o.id) || (
    (o.brandIds ? o.brandIds.includes(brandId) : brand.topics.includes(o.topicId)) && !state.definitions.find(d => d.id === o.topicId)?.retired && !state.slots.some(s => [...slotOffers(s), ...(s.retiredOffers ?? [])].some(t => `${s.hotelId}:${t.topicId}` === o.id) && (s.status === "visible" || s.everVisible))
  ));
  const managed = state.slots.flatMap(s => [...slotOffers(s), ...(s.retiredOffers ?? []).filter(o => !slotOffers(s).some(n => n.topicId === o.topicId))].flatMap(offer => {
    const id = slotOpportunityId(s, offer.topicId);
    const preliminaryClosed = !slotOffers(s).some(o => o.topicId === offer.topicId) || s.status !== "visible" ||
      !offer.recipients.includes(brandId) || awards.some(a => a.opportunitySnapshot?.plannedSlotId === s.id) ||
      calendarPhase(slotMonth(s), cutoffFor(s), now) !== "Open" ||
      !!state.definitions.find(d => d.id === offer.topicId)?.retired || !configuredTopics(s.hotelId).some(t => t.topicId === offer.topicId);
    if (preliminaryClosed && !retained.has(id)) return [];
    const opportunity = planningOpportunity(state, s, offer.topicId);
    if (!opportunity) return [];
    const closed = preliminaryClosed || !!opportunity.boundaryReview;
    return retained.has(id) || !closed ? [{ ...opportunity, closed }] : [];
  }));
  return [...seeds, ...managed];
}
/** Direct lookup avoids rebuilding the entire marketplace for every card action. */
export function managedOpportunityById(state: PlanningState, brandId: string, id: string, awards: AwardedActivation[], now = new Date()) {
  const [hotelId, topicId, slotId] = id.split(":");
  const slot = state.slots.find(s => s.id === slotId && s.hotelId === hotelId);
  if (!slot) return undefined;
  const opportunity = planningOpportunity(state, slot, topicId);
  if (!opportunity) return undefined;
  return { ...opportunity, closed: slot.status !== "visible" || !!opportunity.boundaryReview ||
    !slotOffers(slot).some(o => o.topicId === topicId && o.recipients.includes(brandId)) ||
    !configuredTopics(slot.hotelId).some(t => t.topicId === topicId) ||
    !!state.definitions.find(d => d.id === topicId)?.retired || awards.some(a => a.opportunitySnapshot?.plannedSlotId === slot.id) ||
    calendarPhase(slotMonth(slot), cutoffFor(slot), now) !== "Open" };
}
export function visibleOpportunity(state: PlanningState, brandId: string, id: string, awards: AwardedActivation[] = [], now = new Date()) {
  if (id.split(":").length > 2) {
    const opportunity = managedOpportunityById(state, brandId, id, awards, now);
    return opportunity && !opportunity.closed ? opportunity : undefined;
  }
  return opportunitiesForBrand(state, brandId, [], awards, now).find(o => o.id === id && !o.closed);
}
