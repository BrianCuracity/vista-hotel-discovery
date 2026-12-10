import { capacityTotals, monthBounds, slotOffers, suggestedSlots, validatePlanning, type Fulfillment, type PlanningState } from "./planningModel.ts";
import { defaultTopicCandidates, suggestedBrands } from "./hotelTopicPlanning.ts";
import { claimDeadline } from "./marketplaceCalendar.ts";

/** Reconcile once per annual ledger. Never refill cancelled or staff-adjusted schedules. */
export function reconcileMarketplace(state: PlanningState, articles: Fulfillment[]): PlanningState {
  let next = state;
  for (const period of state.periods) {
    if (period.reservationsInitialized) continue;
    if (articles.some(a => a.hotelId === period.hotelId && !a.slotId && !a.date)) continue;
    const capacity = capacityTotals(next, period, articles);
    if (capacity.reviewRequired) continue;
    // Cancellation is evidence of an already-adjusted allocation, not a missing
    // default. Do not silently replace cancelled legacy base reservations.
    const cancelled = next.slots.filter(s => s.periodId === period.id && s.status === "withdrawn" && s.allocation !== "bonus" &&
      !articles.some(a => a.slotId === s.id)).length;
    const missing = Math.max(0, capacity.baseRemaining - cancelled);
    if (missing > 0) next = suggestedSlots(next, period.id, missing, articles);
    next = { ...next, periods: next.periods.map(p => p.id === period.id ? { ...p, reservationsInitialized: true } : p) };
  }
  const slots = next.slots.map(slot => {
    if (slot.status === "withdrawn" || slot.offers !== undefined || articles.some(a => a.slotId === slot.id)) return slot;
    const existing = slotOffers(slot);
    const offers = existing.length ? existing : defaultTopicCandidates(slot.hotelId)
      .filter(t => next.definitions.some(d => d.id === t.topicId && !d.retired))
      .map(t => ({ topicId: t.topicId, recipients: suggestedBrands(slot.hotelId, t.topicId) }));
    const first = offers[0];
    const period = next.periods.find(p => p.id === slot.periodId)!;
    const month = slot.planningMonth;
    // Missing fields do not establish system origin: a legacy staff draft may
    // also be completely empty. Only explicitly generated drafts auto-open.
    const automatic = slot.systemGenerated === true && slot.status === "draft" && !slot.topicId &&
      !slot.claimDeadlineOverride && !slot.recipients.length && !slot.history?.length && !slot.notes;
    // A legacy staff cutoff is an override even when earlier than policy.
    // Migrating non-binding interest must never silently extend eligibility.
    const extension = slot.claimDeadlineOverride || (!automatic && !!slot.interestBy);
    return { ...slot, offers, topicId: first?.topicId ?? slot.topicId, recipients: first?.recipients ?? slot.recipients,
      interestBy: month ? (extension ? slot.interestBy : claimDeadline(month)) : slot.interestBy,
      ...(extension ? { claimDeadlineOverride: true } : {}),
      ...(automatic && first && month && monthBounds(month).start >= period.start && monthBounds(month).end <= period.end
        ? { status: "visible" as const, everVisible: true } : {}) };
  });
  const result = { ...next, slots };
  return JSON.stringify(result) === JSON.stringify(state) ? state : validatePlanning({ ...result, revision: state.revision + 1 });
}
