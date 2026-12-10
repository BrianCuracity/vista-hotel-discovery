import { awardOpportunity, awardStorageKey, decodeAwards, recordPublication, type AwardState } from "./awardedActivationModel.ts";
import { configuredTopics, suggestedBrands } from "./hotelTopicPlanning.ts";
import { claimDeadline, marketplaceToday } from "./marketplaceCalendar.ts";
import { decodePlanning, planningKey, slotMonth, validatePlanning, type PlanningState } from "./planningModel.ts";
import { planningOpportunity } from "./planningOpportunities.ts";
import { planningFulfillment } from "./planningFulfillment.ts";
import { sharedInterestExamples } from "./sharedInterestExamples.ts";

export const exampleReferenceDate = "2026-11-01";
const stages = [
  { month: "2026-10", stage: "published" },
  { month: "2026-11", stage: "claimed" },
  { month: "2026-12", stage: "available" },
  { month: "2027-01", stage: "unassigned" },
] as const;

/** Explicit sample scenario, not inferred claims or real publication history.
 * Reuses untouched demo reservations only; never replaces staff-owned work.
 */
export function activationExamples(state: PlanningState, awards: AwardState, excludedHotels: ReadonlySet<string> = new Set()) {
  if (state.exampleTimelineVersion === 1) return null;
  const linked = new Set(awards.articles.map(a => a.opportunitySnapshot?.plannedSlotId));
  const groups = state.periods.filter(period => period.id.startsWith("demo-period-") &&
    period.start <= "2026-10-01" && period.end >= "2027-01-31" &&
    !awards.articles.some(a => a.opportunityId.split(":")[0] === period.hotelId) &&
    !excludedHotels.has(period.hotelId) && configuredTopics(period.hotelId).length)
    .map(period => ({ period, slots: state.slots.filter(slot => slot.periodId === period.id &&
      slot.systemGenerated === true && slot.status !== "withdrawn" && !linked.has(slot.id) &&
      !slot.notes && !slot.history?.length && slot.allocation !== "bonus" && !slot.claimDeadlineOverride) }))
    .filter(group => group.slots.length >= stages.length).slice(0, 2);
  if (!groups.length) return null;
  let planning = structuredClone(state);
  let nextAwards = structuredClone(awards);
  for (const { period, slots } of groups) {
    const topic = configuredTopics(period.hotelId).find(t => t.topicId === "fine-dining") ?? configuredTopics(period.hotelId)[0];
    const recipients = suggestedBrands(period.hotelId, topic.topicId);
    if (!recipients.length) continue;
    const brand = recipients.includes("luxury-columnist") ? "luxury-columnist" : recipients[0];
    for (const [index, { month, stage }] of stages.entries()) {
      const original = slots.find(slot => slotMonth(slot) === month && !planning.slots.find(s => s.id === slot.id)?.sampleStage) ??
        slots.find(slot => !planning.slots.find(s => s.id === slot.id)?.sampleStage)!;
      const sample = { ...original, target: "", planningMonth: month, topicId: topic.topicId, recipients,
        offers: [{ topicId: topic.topicId, recipients }], interestBy: claimDeadline(month),
        status: stage === "unassigned" ? "draft" as const : "visible" as const,
        everVisible: stage !== "unassigned", systemGenerated: false, sampleStage: stage,
        history: [{ at: "2026-11-01T12:00:00Z", text: `Illustrative ${stage} activation in the November 1, 2026 sample timeline.` }] };
      planning = { ...planning, slots: planning.slots.map(slot => slot.id === sample.id ? sample : slot) };
      if (stage !== "claimed" && stage !== "published") continue;
      const opportunity = planningOpportunity(planning, sample)!;
      const awardId = `sample-timeline-${period.id}-${index}`;
      nextAwards = awardOpportunity(nextAwards, brand, opportunity.id, `${month}-${stage === "claimed" ? "01" : "05"}T12:00:00Z`, awardId, opportunity, `${month}-23`);
      if (stage === "published") nextAwards = recordPublication(nextAwards, brand, awardId,
        `https://example.com/articles/${period.hotelId}-${month}`, `${month}-24T12:00:00Z`, `${month}-23`);
    }
  }
  if (!planning.slots.some(slot => slot.sampleStage)) return null;
  planning = validatePlanning({ ...planning, exampleTimelineVersion: 1, revision: planning.revision + 1 });
  return { planning, awards: decodeAwards(JSON.stringify(nextAwards)) };
}

/** One-time fictional history for untouched demo reservations only.
 * Existing claims, publications, manually edited plans and real ledgers stay intact.
 */
export function publishedHistoryExamples(state: PlanningState, awards: AwardState, today = marketplaceToday()) {
  if (state.pastPublicationExamplesVersion === 1 || !state.periods.some(p => p.id.startsWith("demo-period-"))) return null;
  let planning = structuredClone(state), nextAwards = structuredClone(awards);
  const linked = new Set(awards.articles.map(a => a.opportunitySnapshot?.plannedSlotId));
  for (const original of state.slots) {
    const period = state.periods.find(p => p.id === original.periodId && p.id.startsWith("demo-period-"));
    const month = slotMonth(original);
    if (!period || month >= today.slice(0, 7) || original.systemGenerated !== true || original.status === "withdrawn" ||
      linked.has(original.id) || original.notes || original.history?.length || original.claimDeadlineOverride) continue;
    const topicId = original.topicId || configuredTopics(original.hotelId)[0]?.topicId ||
      state.definitions.find(d => d.kind === "topic" && !d.retired)?.id;
    if (!topicId) continue;
    const recipients = suggestedBrands(original.hotelId, topicId);
    const brand = recipients[0] ?? "luxury-columnist";
    const targetDate = [`${month}-23`, period.start].sort().at(-1)!;
    const publicationDate = targetDate > period.end ? period.end : targetDate;
    const sample = { ...original, target: "", planningMonth: month, boundaryConfirmed: true, topicId,
      offers: [{ topicId, recipients: [brand] }], recipients: [brand], status: "visible" as const,
      everVisible: true, systemGenerated: false, interestBy: claimDeadline(month),
      history: [{ at: `${publicationDate}T12:00:00Z`, text: "Fictitious published article history for this demonstration." }] };
    planning = { ...planning, slots: planning.slots.map(s => s.id === sample.id ? sample : s) };
    const opportunity = planningOpportunity(planning, sample);
    if (!opportunity) continue;
    const id = `sample-history-${original.id}`;
    nextAwards = awardOpportunity(nextAwards, brand, opportunity.id, `${month}-01T12:00:00Z`, id, opportunity, publicationDate);
    nextAwards = recordPublication(nextAwards, brand, id, `https://example.com/articles/${encodeURIComponent(original.id)}`,
      `${publicationDate}T15:00:00Z`, publicationDate);
  }
  return { planning: validatePlanning({ ...planning, pastPublicationExamplesVersion: 1, revision: planning.revision + 1 }),
    awards: decodeAwards(JSON.stringify(nextAwards)) };
}

/** Called under the shared marketplace lock. Both stores are verified and any
 * interrupted write is rolled back before reporting failure.
 */
export function ensureActivationExamples(storage: Pick<Storage, "getItem" | "setItem" | "removeItem">): PlanningState | null {
  const planningRaw = storage.getItem(planningKey);
  const awardsRaw = storage.getItem(awardStorageKey);
  const state = decodePlanning(planningRaw);
  if (state.exampleTimelineVersion === 1 && state.pastPublicationExamplesVersion === 1 && state.sharedInterestExamplesVersion === 1) return null;
  const awards = decodeAwards(awardsRaw);
  const legacyHotels = new Set(planningFulfillment(storage, awards.articles).filter(a => !a.slotId).map(a => a.hotelId));
  const timeline = activationExamples(state, awards, legacyHotels);
  const history = publishedHistoryExamples(timeline?.planning ?? state, timeline?.awards ?? awards) ?? timeline;
  const shared = sharedInterestExamples(history?.planning ?? state, history?.awards ?? awards, new Date(), legacyHotels);
  const result = shared ? { planning: shared, awards: history?.awards ?? awards } : history;
  if (!result) return null;
  const plan = JSON.stringify(result.planning), articles = JSON.stringify(result.awards);
  if (storage.getItem(planningKey) !== planningRaw || storage.getItem(awardStorageKey) !== awardsRaw)
    throw new Error("Saved activations changed while preparing examples. Reload before retrying.");
  try {
    storage.setItem(awardStorageKey, articles);
    storage.setItem(planningKey, plan);
    if (storage.getItem(planningKey) !== plan || storage.getItem(awardStorageKey) !== articles)
      throw new Error("Example activations could not be verified.");
  } catch (error) {
    for (const [key, original, intended] of [[planningKey, planningRaw, plan], [awardStorageKey, awardsRaw, articles]] as const) {
      if (storage.getItem(key) === intended) {
        if (original === null) storage.removeItem(key); else storage.setItem(key, original);
      }
    }
    throw error;
  }
  return result.planning;
}
