import { awardOpportunity, type AwardState } from "./awardedActivationModel.ts";
import { planningOpportunity, slotOpportunityId, visibleOpportunity } from "./planningOpportunities.ts";
import { configuredTopics } from "./hotelTopicPlanning.ts";
import { monthBounds, slotMonth, slotOffers, validatePlanning, type PlanningState } from "./planningModel.ts";
import { marketplaceToday } from "./marketplaceCalendar.ts";
import { validDate } from "./contentModel.ts";

/** Interest never creates an article or closes another publisher's offer. */
export function expressPublisherInterest(state: PlanningState, awards: AwardState, brandId: string, opportunityId: string, proposedDate: string, now = new Date()): PlanningState {
  const opportunity = visibleOpportunity(state, brandId, opportunityId, awards.articles, now);
  if (!opportunity?.plannedSlotId) throw new Error("This opportunity is no longer accepting interest.");
  const slot = state.slots.find(s => s.id === opportunity.plannedSlotId)!;
  const bounds = monthBounds(slotMonth(slot));
  if (!validDate(proposedDate) || proposedDate < marketplaceToday(now) || proposedDate < bounds.start || proposedDate > bounds.end)
    throw new Error("Choose a proposed publication date within the delivery month, today or later.");
  const interest = { brandId, topicId: opportunity.topicId, proposedDate, expressedAt: now.toISOString() };
  return validatePlanning({ ...state, slots: state.slots.map(s => s.id !== slot.id ? s : {
    ...s, interests: [...(s.interests ?? []).filter(i => i.brandId !== brandId || i.topicId !== opportunity.topicId), interest],
  }) });
}

/** Staff may assign after the interest cutoff; they cannot assign a closed or replaced offer. */
export function assignInterestedPublisher(state: PlanningState, awards: AwardState, slotId: string, topicId: string, brandId: string, dueDate: string, now = new Date(), id: string = crypto.randomUUID()): AwardState {
  const slot = state.slots.find(s => s.id === slotId);
  if (!slot || slot.status !== "visible" || !slot.interests?.some(i => i.brandId === brandId && i.topicId === topicId) ||
      !slotOffers(slot).some(o => o.topicId === topicId && o.recipients.includes(brandId)))
    throw new Error("Choose an interested publisher who is still eligible for this topic.");
  if (awards.articles.some(a => a.opportunitySnapshot?.plannedSlotId === slotId))
    throw new Error("This activation has already been assigned. Reopen the current record.");
  const opportunityId = slotOpportunityId(slot, topicId);
  // Validate current topic configuration, but deliberately do not apply the interest cutoff to staff assignment.
  const opportunity = planningOpportunity(state, slot, topicId);
  if (!opportunity || !configuredTopics(slot.hotelId).some(t => t.topicId === topicId) || state.definitions.find(d => d.id === topicId)?.retired)
    throw new Error("This topic is no longer available for assignment.");
  return awardOpportunity(awards, brandId, opportunityId, now.toISOString(), id, opportunity, dueDate);
}
