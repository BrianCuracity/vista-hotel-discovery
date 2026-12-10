import type { AwardState } from "./awardedActivationModel.ts";
import { publishingBrands } from "./curatedOpportunities.ts";
import { calendarPhase, marketplaceToday } from "./marketplaceCalendar.ts";
import { slotMonth, slotOffers, validatePlanning, type PlanningState } from "./planningModel.ts";

/** Fictional signals on untouched demo offers only; never edits staff work or assignments. */
export function sharedInterestExamples(state: PlanningState, awards: AwardState, now = new Date(), excludedHotels: ReadonlySet<string> = new Set()): PlanningState | null {
  if (state.sharedInterestExamplesVersion === 1) return null;
  const occupied = new Set(awards.articles.map(a => a.opportunitySnapshot?.plannedSlotId));
  const knownBrands = new Set(publishingBrands.map(b => b.id));
  const hotels = new Set<string>();
  const today = marketplaceToday(now);
  let created = 0;
  const slots = state.slots.map(slot => {
    const period = state.periods.find(p => p.id === slot.periodId);
    if (created >= 3 || !period?.id.startsWith("demo-period-") || excludedHotels.has(slot.hotelId) ||
      hotels.has(slot.hotelId) || occupied.has(slot.id) || slot.systemGenerated !== true ||
      slot.status !== "visible" || slot.history?.length || slot.notes || slot.interests?.length ||
      slot.claimDeadlineOverride || slot.allocation === "bonus" ||
      calendarPhase(slotMonth(slot), slot.interestBy, now) !== "Open") return slot;
    const offer = slotOffers(slot).find(o => o.recipients.filter(id => knownBrands.has(id)).length >= 2 &&
      state.definitions.some(d => d.id === o.topicId && !d.retired && d.kind === "topic"));
    if (!offer) return slot;
    const month = slotMonth(slot);
    const proposedDate = `${month}-23` < today ? today : `${month}-23`;
    hotels.add(slot.hotelId);
    created++;
    return { ...slot, systemGenerated: false,
      interests: offer.recipients.filter(id => knownBrands.has(id)).slice(0, created === 1 ? 3 : 2).map(brandId => ({
        brandId, topicId: offer.topicId, proposedDate, expressedAt: now.toISOString(),
      })),
      history: [{ at: now.toISOString(), text: "Fictional shared-interest example: multiple publishers interested in the same hotel and topic; no assignment or commitment." }],
    };
  });
  if (!created) return null;
  return validatePlanning({ ...state, slots, sharedInterestExamplesVersion: 1, revision: state.revision + 1 });
}
