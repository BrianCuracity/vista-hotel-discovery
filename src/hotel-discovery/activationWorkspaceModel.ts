import type { PlanningState, Slot } from "./planningModel.ts";
import { slotOffers, slotMonth } from "./planningModel.ts";
import { managedOpportunityById, slotOpportunityId } from "./planningOpportunities.ts";
import type { AwardedActivation } from "./awardedActivationModel.ts";

export type ActivationView = "overview" | "plan" | "marketplace" | "ledger" | "publishers";
export type MarketplaceReservation = {
  slot: Slot; award: AwardedActivation | undefined;
  status: "Assigned" | "Interested" | "Available to publishers"; offers: ReturnType<typeof slotOffers>;
};
export function activationView(params: URLSearchParams): ActivationView {
  if (params.get("section") === "publishers") return "publishers";
  const view = params.get("view");
  if (view === "overview" || view === "plan" || view === "marketplace" || view === "ledger" || view === "publishers") return view;
  if (params.get("section") === "upcoming") return "marketplace";
  if (params.get("section") === "activations" || params.has("activation")) return "ledger";
  return params.get("section") === "annual" ? "plan" : "overview";
}
/** A projection, never a migration: one slot is one reservation, not one article per offer. */
export function marketplaceReservations(state: PlanningState, awards: AwardedActivation[], now = new Date()) {
  return state.slots.flatMap<MarketplaceReservation>(slot => {
    const award = awards.find(a => a.opportunitySnapshot?.plannedSlotId === slot.id);
    if (award) return award.status === "published" ? [] : [{ slot, award, status: "Assigned" as const, offers: slotOffers(slot) }];
    const offers = slotOffers(slot).filter(offer => offer.recipients.some(brandId => {
      const opportunity = managedOpportunityById(state, brandId, slotOpportunityId(slot, offer.topicId), awards, now);
      return !!opportunity && (!opportunity.closed || slot.status === "visible" && !!slot.interests?.some(i => i.topicId === offer.topicId && i.brandId === brandId));
    }));
    return offers.length ? [{ slot, award: undefined, status: slot.interests?.some(i => offers.some(o => o.topicId === i.topicId && o.recipients.includes(i.brandId))) ? "Interested" as const : "Available to publishers" as const, offers }] : [];
  });
}
export const reservationMonth = (slot: Slot) => slotMonth(slot);

/** Topic rows share their reservation identity; expanding the view never adds payable articles. */
export function marketplaceTopicRows(reservations: MarketplaceReservation[]) {
  return reservations.flatMap(reservation => {
    if (reservation.award) {
      const topicId = reservation.award.opportunitySnapshot?.topicId ?? reservation.slot.topicId;
      return [{ ...reservation, key: `${reservation.slot.id}:${topicId}`, topicId,
        recipients: [reservation.award.brandId] }];
    }
    return reservation.offers.map(offer => ({
      ...reservation, status: reservation.slot.interests?.some(i => i.topicId === offer.topicId && offer.recipients.includes(i.brandId)) ? "Interested" as const : "Available to publishers" as const, key: `${reservation.slot.id}:${offer.topicId}`,
      topicId: offer.topicId, recipients: offer.recipients,
    }));
  });
}
