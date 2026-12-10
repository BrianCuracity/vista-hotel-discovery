import { hotels, hotelTopics, topics } from "./catalog.ts";
import { topicCategoryFilters } from "./collectionFilters.ts";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities.ts";
import { validDate } from "./contentModel.ts";
import { configuredTopics } from "./hotelTopicPlanning.ts";
import { calendarPhase, claimDeadline } from "./marketplaceCalendar.ts";

export const planningKey = "curacity-mission-planning-v1";
export type Definition = { id: string; kind: "category" | "topic" | "intent"; name: string; description: string; relatedIds: string[]; retired: boolean; source: string };
export type Period = { id: string; hotelId: string; start: string; end: string; tier: "Select" | "Premier" | "Elite"; reservationsInitialized?: boolean; bonuses: { amount: number; reason: string; at: string; id?: string; retired?: boolean }[]; history: { at: string; text: string }[] };
export type TopicOffer = { topicId: string; recipients: string[] };
export type PublisherInterest = { brandId: string; topicId: string; proposedDate: string; expressedAt: string };
export type Slot = { id: string; periodId: string; hotelId: string; topicId: string; target: string; planningMonth?: string; legacyTarget?: string; boundaryConfirmed?: boolean; history?: { at: string; text: string }[]; interestBy: string; recipients: string[]; offers?: TopicOffer[]; retiredOffers?: TopicOffer[]; interests?: PublisherInterest[]; claimDeadlineOverride?: boolean; systemGenerated?: boolean; status: "draft" | "visible" | "withdrawn"; everVisible?: boolean; allocation?: "base" | "bonus"; bonusId?: string; notes?: string; sampleStage?: "published" | "claimed" | "available" | "unassigned" };
export const slotOffers = (slot: Slot): TopicOffer[] => slot.offers ?? (slot.topicId ? [{ topicId: slot.topicId, recipients: slot.recipients }] : []);
export type PlanningState = { version: 1; revision: number; definitions: Definition[]; periods: Period[]; slots: Slot[]; hotelSetupVersion?: 1; exampleTimelineVersion?: 1; pastPublicationExamplesVersion?: 1; sharedInterestExamplesVersion?: 1 };
export const tiers = { Select: 4, Premier: 8, Elite: 12 };
export const planningHotels = [...new Map([...hotels, ...curatedOpportunities.map(o => ({ id: o.id.split(":")[0], name: o.hotel, city: o.city, region: o.region, country: o.country ?? "United States" }))].map(h => [h.id, h])).values()];
export function initialPlanning(): PlanningState {
  return { version: 1, revision: 0, periods: [], slots: [], definitions: [
    ...topicCategoryFilters.map(c => ({ id: c.id, kind: "category" as const, name: c.label, description: "", relatedIds: [...c.itemIds], retired: false, source: "Existing discovery category" })),
    ...topics.map(t => ({ id: t.id, kind: "topic" as const, name: t.name, description: t.description, relatedIds: [], retired: false, source: "Existing discovery topic" })),
  ] };
}
const fail = (message: string): never => { throw new Error(message); };
export const validMonth = (value: unknown): value is string => typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) > 0;
export const slotMonth = (slot: Slot) => slot.planningMonth ?? slot.target.slice(0, 7);
export const planningLabel = (slot: Slot) => validMonth(slotMonth(slot))
  ? new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${slotMonth(slot)}-01T12:00:00Z`)) : "Month not set";
export function monthBounds(month: string) {
  const end = new Date(`${month}-01T12:00:00Z`); end.setUTCMonth(end.getUTCMonth() + 1); end.setUTCDate(0);
  return { start: `${month}-01`, end: end.toISOString().slice(0, 10) };
}
export const slotInPeriod = (slot: Slot, period: Period) => validMonth(slotMonth(slot))
  && slotMonth(slot) >= period.start.slice(0, 7) && slotMonth(slot) <= period.end.slice(0, 7);
export function validatePlanning(s: PlanningState) {
  if (!s || s.version !== 1 || !Number.isSafeInteger(s.revision) || s.revision < 0 || !Array.isArray(s.definitions) || !Array.isArray(s.periods) || !Array.isArray(s.slots)) fail("Invalid planning data. Stored records were not changed.");
  if (s.hotelSetupVersion !== undefined && s.hotelSetupVersion !== 1) fail("Invalid hotel setup metadata.");
  const unique = (items: { id: string }[]) => items.every(x => x && typeof x.id === "string" && !!x.id) && new Set(items.map(x => x.id)).size === items.length;
  if (![s.definitions, s.periods, s.slots].every(unique)) fail("Duplicate or missing planning identities.");
  for (const d of s.definitions) {
    if (!["category", "topic", "intent"].includes(d.kind) || typeof d.name !== "string" || !d.name.trim() || typeof d.description !== "string" || typeof d.source !== "string" || typeof d.retired !== "boolean" || !Array.isArray(d.relatedIds) || new Set(d.relatedIds).size !== d.relatedIds.length) fail("Invalid taxonomy definition.");
    if (d.relatedIds.some(id => !s.definitions.some(t => t.id === id && t.kind === "topic"))) fail("Map definitions explicitly to existing hotel topics.");
  }
  for (const p of s.periods) {
    if (p.reservationsInitialized !== undefined && typeof p.reservationsInitialized !== "boolean") fail("Invalid reservation initialization metadata.");
    if (!planningHotels.some(h => h.id === p.hotelId) || !Object.hasOwn(tiers, p.tier) || !validDate(p.start) || !validDate(p.end) || p.start > p.end || !Array.isArray(p.bonuses) || !Array.isArray(p.history)) fail("Set a hotel, tier, and valid annual period.");
    const anniversary = new Date(`${p.start}T12:00:00Z`); anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
    if (Date.parse(`${p.end}T12:00:00Z`) !== anniversary.getTime() - 86400000) fail("The annual period must end the day before its next anniversary.");
    if (s.periods.some(q => q.id !== p.id && q.hotelId === p.hotelId && q.start <= p.end && q.end >= p.start)) fail("Annual periods for a hotel cannot overlap.");
    if (p.bonuses.some(b => !Number.isSafeInteger(b.amount) || b.amount < 0 || !b.reason?.trim() || !Number.isFinite(Date.parse(b.at))) || p.history.some(h => !h.text?.trim() || !Number.isFinite(Date.parse(h.at)))) fail("Bonus counts must be nonnegative integers with a reason and date.");
    const bonusIds = p.bonuses.filter(b => b.id !== undefined).map(b => b.id);
    if (bonusIds.some(id => typeof id !== "string" || !id || id.startsWith("legacy:")) || new Set(bonusIds).size !== bonusIds.length ||
        p.bonuses.some(b => b.retired !== undefined && typeof b.retired !== "boolean")) fail("Invalid bonus identities or retirement metadata.");
  }
  for (const slot of s.slots) {
    if (slot.interests !== undefined && (!Array.isArray(slot.interests) ||
      new Set(slot.interests.map(i => `${i.brandId}:${i.topicId}`)).size !== slot.interests.length ||
      slot.interests.some(i => !i || !publishingBrands.some(b => b.id === i.brandId) ||
        !s.definitions.some(d => d.id === i.topicId && d.kind === "topic") ||
        !validDate(i.proposedDate) || !Number.isFinite(Date.parse(i.expressedAt)))))
      fail("Invalid publisher interest data. Stored records were not changed.");
    if (slot.systemGenerated !== undefined && typeof slot.systemGenerated !== "boolean") fail("Invalid reservation origin metadata.");
    if (slot.claimDeadlineOverride !== undefined && typeof slot.claimDeadlineOverride !== "boolean") fail("Invalid deadline override.");
    for (const offers of [slot.offers, slot.retiredOffers]) if (offers !== undefined && (!Array.isArray(offers) || new Set(offers.map(o => o.topicId)).size !== offers.length ||
      offers.some(o => !o || !s.definitions.some(d => d.id === o.topicId && d.kind === "topic") ||
        !Array.isArray(o.recipients) || new Set(o.recipients).size !== o.recipients.length ||
        o.recipients.some(id => !publishingBrands.some(b => b.id === id))))) fail("Choose distinct topics and known publisher brands for each offer.");
    if (slot.planningMonth !== undefined && (!validMonth(slot.planningMonth) || slot.target !== "")) fail("Month-only plans must not contain a generated publication date.");
    if (slot.legacyTarget !== undefined && !validDate(slot.legacyTarget)) fail("Invalid historical planning date.");
    if (slot.boundaryConfirmed !== undefined && typeof slot.boundaryConfirmed !== "boolean") fail("Invalid annual allocation review.");
    if (slot.history !== undefined && (!Array.isArray(slot.history) || slot.history.some(h => !h.text?.trim() || !Number.isFinite(Date.parse(h.at))))) fail("Invalid article planning history.");
    if (slot.everVisible !== undefined && typeof slot.everVisible !== "boolean") fail("Invalid opportunity visibility history.");
    if (slot.allocation !== undefined && !["base", "bonus"].includes(slot.allocation)) fail("Invalid slot entitlement attribution.");
    if (slot.notes !== undefined && (typeof slot.notes !== "string" || slot.notes.length > 2000)) fail("Scheduling notes must be at most 2,000 characters.");
    const p = s.periods.find(p => p.id === slot.periodId);
    if (!p || slot.hotelId !== p.hotelId || !["draft", "visible", "withdrawn"].includes(slot.status) ||
      (slot.planningMonth ? !slotInPeriod(slot, p) : !validDate(slot.target) || slot.target < p.start || slot.target > p.end) ||
      typeof slot.topicId !== "string" || (slot.topicId && !s.definitions.some(d => d.id === slot.topicId && d.kind === "topic")) ||
      typeof slot.interestBy !== "string" || (slot.interestBy && (!validDate(slot.interestBy) ||
        slot.interestBy > (slot.planningMonth ? monthBounds(slot.planningMonth).end : slot.target)))) fail("Choose a planning month within its period and an interest deadline on or before publication planning ends.");
    if (!Array.isArray(slot.recipients) || new Set(slot.recipients).size !== slot.recipients.length || slot.recipients.some(id => !publishingBrands.some(b => b.id === id))) fail("Choose distinct known publisher brands. Duplicate recipients are not allowed.");
    if (slot.status === "visible" && (!slot.topicId || !slot.interestBy || !slot.recipients.length || slotOffers(slot).some(o => !o.recipients.length || s.definitions.find(d => d.id === o.topicId)?.retired))) fail("A visible opportunity needs an active topic, planning month, interest deadline, and at least one brand.");
    if (slot.allocation === "bonus") {
      const grant = p && bonusGrant(p, slot.bonusId);
      if (!grant || (grant.retired && slot.status !== "withdrawn")) fail("Choose an existing active bonus allotment for this slot.");
    } else if (slot.bonusId !== undefined) fail("Only a bonus slot can reference bonus entitlement.");
  }
  return s;
}
export function decodePlanning(raw: string | null) { return raw === null ? initialPlanning() : validatePlanning(JSON.parse(raw)); }
/** Additive migration: retain identities, recipient choices and original date as history.
 * Awards are read first; if they cannot be read, the store must not migrate anything.
 */
export function migratePlanningMonths(state: PlanningState, committedSlotIds: ReadonlySet<string>): PlanningState {
  let changed = false;
  const slots = state.slots.map(slot => {
    if (slot.planningMonth || committedSlotIds.has(slot.id)) return slot;
    changed = true;
    return { ...slot, planningMonth: slot.target.slice(0, 7), legacyTarget: slot.target, target: "",
      history: [...(slot.history ?? []), { at: new Date().toISOString(), text: `Previous planning target ${slot.target} retained as history, not a contractual deadline. Plan now uses month and year.` }] };
  });
  return changed ? validatePlanning({ ...state, slots, revision: state.revision + 1 }) : state;
}
export function saveDefinition(s: PlanningState, d: Definition): PlanningState {
  const previous = s.definitions.find(x => x.id === d.id);
  if (previous && previous.kind !== d.kind) fail("Definition type cannot change.");
  if ((!previous || previous.name.trim().toLowerCase() !== d.name.trim().toLowerCase()) && s.definitions.some(x => x.id !== d.id && x.kind === d.kind && x.name.trim().toLowerCase() === d.name.trim().toLowerCase())) fail("A definition with this name already exists.");
  // Seed relationships and identities are retained; retirement never deletes them.
  if (previous && previous.source !== "Staff definition" && previous.relatedIds.some(id => !d.relatedIds.includes(id))) fail("Existing taxonomy relationships must be preserved.");
  return validatePlanning({ ...s, definitions: previous ? s.definitions.map(x => x.id === d.id ? { ...d, source: previous.source } : x) : [...s.definitions, d] });
}
export function savePeriod(s: PlanningState, p: Period): PlanningState {
  const previous = s.periods.find(x => x.id === p.id);
  if (previous && (previous.hotelId !== p.hotelId || previous.start !== p.start || previous.end !== p.end)) fail("Existing period boundaries and hotel are locked. Create a separate annual ledger.");
  if (previous && (previous.bonuses.some((b, i) => JSON.stringify(b) !== JSON.stringify(p.bonuses[i])) || previous.history.some((h, i) => JSON.stringify(h) !== JSON.stringify(p.history[i])))) fail("Existing bonus and change history cannot be discarded.");
  if (previous && previous.tier !== p.tier && p.history.length === previous.history.length) fail("Record the tier change in the ledger history.");
  return validatePlanning({ ...s, periods: previous ? s.periods.map(x => x.id === p.id ? p : x) : [...s.periods, p] });
}
export function saveSlot(s: PlanningState, slot: Slot): PlanningState {
  const previous = s.slots.find(x => x.id === slot.id);
  if (previous?.interests) slot = { ...slot, interests: previous.interests };
  if (slot.planningMonth && !slot.claimDeadlineOverride) slot = { ...slot, interestBy: claimDeadline(slot.planningMonth) };
  if (slot.offers) {
    const offers = slot.offers;
    const retired = [...(previous?.retiredOffers ?? []), ...slotOffers(previous ?? { ...slot, offers: [], topicId: "" })
      .filter(o => !slot.offers!.some(n => n.topicId === o.topicId))];
    slot = { ...slot, retiredOffers: [...new Map(retired.map(o => [o.topicId, o])).values()] };
    for (const offer of offers) {
      if ((!slotOffers(previous ?? { ...slot, offers: [], topicId: "" }).some(o => o.topicId === offer.topicId) || slot.status === "visible") &&
        !configuredTopics(slot.hotelId).some(t => t.topicId === offer.topicId)) fail("Choose one of this property's configured topics.");
      if (slot.status === "visible" && (!offer.recipients.length || s.definitions.find(d => d.id === offer.topicId)?.retired))
        fail("Every offered topic needs an active topic and at least one known publisher.");
    }
    const first = offers[0];
    slot = { ...slot, topicId: first?.topicId ?? "", recipients: first?.recipients ?? [] };
  }
  if (previous && (previous.periodId !== slot.periodId || previous.hotelId !== slot.hotelId)) fail("A saved slot must retain its hotel and annual period.");
  if (previous && (previous.allocation !== slot.allocation || previous.bonusId !== slot.bonusId)) fail("Use explicit entitlement attribution to change a slot's allocation.");
  if (previous?.history?.some((h, i) => JSON.stringify(h) !== JSON.stringify(slot.history?.[i]))) fail("Existing article planning history cannot be discarded.");
  if (slot.topicId && slot.topicId !== previous?.topicId && !configuredTopics(slot.hotelId).some(t => t.topicId === slot.topicId))
    fail("Choose one of this property's configured topics. Existing saved topics are retained for review.");
  if (slot.status === "visible" && slot.topicId && !configuredTopics(slot.hotelId).some(t => t.topicId === slot.topicId))
    fail("Review this saved topic's property configuration before offering the article. Save it as a draft to retain it.");
  // Each reservation belongs to exactly one annual period through periodId.
  // Month-only planning does not require a second allocation confirmation.
  const next = { ...slot, everVisible: !!(previous?.everVisible || previous?.status === "visible" || slot.status === "visible") };
  if (previous && previous.status !== "withdrawn" && slot.status === "withdrawn")
    next.history = [...(slot.history ?? []), { at: new Date().toISOString(), text: "Planned article cancelled. Prior planning and offer history retained." }];
  return validatePlanning({ ...s, slots: previous ? s.slots.map(x => x.id === slot.id ? next : x) : [...s.slots, next] });
}
export function suggestedSlots(s: PlanningState, periodId: string, count: number, articles: Fulfillment[] = []): PlanningState {
  const p = s.periods.find(p => p.id === periodId) ?? fail("Set up an annual ledger first.");
  if (!Number.isSafeInteger(count) || count < 0 || count > 500) fail("Invalid available slot count.");
  if (capacityTotals(s, p, articles).reviewRequired) fail("Review legacy bonus attribution before suggesting slots.");
  // Use only wholly covered months. An anniversary year often has eleven:
  // multiple articles can share a month, but allocation must never be guessed.
  const fullMonths: string[] = [];
  let cursor = p.start.slice(0, 7);
  while (cursor <= p.end.slice(0, 7)) {
    const bounds = monthBounds(cursor);
    if (bounds.start >= p.start && bounds.end <= p.end) fullMonths.push(cursor);
    const [year, month] = cursor.split("-").map(Number);
    cursor = `${month === 12 ? year + 1 : year}-${String(month === 12 ? 1 : month + 1).padStart(2, "0")}`;
  }
  if (count && !fullMonths.length) fail("No fully covered planning month is available. Schedule manually and confirm annual allocation.");
  let next = s;
  for (let i = 0; i < count; i++) {
    const baseAvailable = capacityTotals(next, p, articles).baseRemaining > 0;
    const bonusIndex = p.bonuses.findIndex((b, index) => !b.retired && b.amount > next.slots.filter(x => x.periodId === p.id && x.bonusId === bonusGrantId(p, index) && slotActive(x, articles)).length);
    if (!baseAvailable && bonusIndex < 0) fail("No remaining annual capacity for suggested slots.");
    const month = fullMonths[Math.floor((i + .5) * fullMonths.length / count)];
    const slot: Slot = { id: crypto.randomUUID(), periodId, hotelId: p.hotelId, topicId: "", target: "", planningMonth: month, systemGenerated: true,
      interestBy: "", recipients: [], status: "draft", allocation: baseAvailable ? "base" : "bonus",
      ...(!baseAvailable ? { bonusId: bonusGrantId(p, bonusIndex) } : {}) };
    next = saveScheduledSlot(next, slot, articles);
  }
  return next;
}
export type Fulfillment = { id: string; hotelId: string; date?: string; url?: string; published: boolean; slotId?: string };
function countedPeriodArticles(p: Period, articles: Fulfillment[]) {
  // Deduplicate globally before hotel/period selection: no multi-hotel allocation is inferred.
  const urls = new Set<string>();
  const deduped = articles.filter(a => {
    if (!a.published || !a.url) return true;
    let key: string; try { const u = new URL(a.url); u.hash = ""; u.hostname = u.hostname.replace(/^www\./, ""); u.pathname = u.pathname.replace(/\/+$/, "") || "/"; key = u.href; } catch { return false; }
    if (urls.has(key)) return false; urls.add(key); return true;
  });
  return deduped.filter(a => a.hotelId === p.hotelId && a.date && a.date >= p.start && a.date <= p.end && (!a.published || a.url));
}
export function periodTotals(s: PlanningState, p: Period, articles: Fulfillment[]) {
  const relevant = countedPeriodArticles(p, articles);
  const completed = relevant.filter(a => a.published && a.url).length;
  const committed = relevant.filter(a => !a.published).length;
  const linkedSlots = new Set(articles.map(a => a.slotId).filter(Boolean));
  const scheduled = s.slots.filter(x => x.periodId === p.id && x.status !== "withdrawn" && !linkedSlots.has(x.id)).length;
  const base = tiers[p.tier], bonus = p.bonuses.reduce((n, b) => n + (b.retired ? 0 : b.amount), 0);
  return { base, bonus, completed, committed, scheduled, remaining: base + bonus - completed - committed - scheduled };
}
export function slotProgress(slot: Slot, articles: Fulfillment[], now = new Date()): "Unassigned" | "Available to publishers" | "Interested" | "Assigned" | "Published" {
  const linked = articles.filter(a => a.slotId === slot.id);
  if (linked.some(a => a.published && !!a.url)) return "Published";
  if (linked.length) return "Assigned";
  if (slot.status === "visible" && slot.interests?.some(interest => slotOffers(slot).some(offer => offer.topicId === interest.topicId && offer.recipients.includes(interest.brandId)))) return "Interested";
  const cutoff = slot.claimDeadlineOverride ? slot.interestBy : claimDeadline(slotMonth(slot));
  return slot.status === "visible" && slotOffers(slot).some(offer => offer.recipients.length > 0) &&
    calendarPhase(slotMonth(slot), cutoff, now) === "Open" ? "Available to publishers" : "Unassigned";
}
export const slotActive = (slot: Slot, articles: Fulfillment[]) =>
  slot.status !== "withdrawn" || articles.some(a => a.slotId === slot.id);
export const bonusGrantId = (p: Period, index: number) => p.bonuses[index]?.id ?? `legacy:${index}`;
function bonusGrant(p: Period, id?: string) {
  return p.bonuses.find((_, i) => bonusGrantId(p, i) === id);
}
export function capacityTotals(s: PlanningState, p: Period, articles: Fulfillment[]) {
  const slots = s.slots.filter(x => x.periodId === p.id);
  const active = slots.filter(x => slotActive(x, articles));
  const legacy = p.bonuses.some(b => !b.id && b.amount > 0 && !b.retired);
  const unattributed = legacy ? slots.filter(x => !x.allocation).length : 0;
  const assignedBonus = active.filter(x => x.allocation === "bonus" && !bonusGrant(p, x.bonusId)?.retired).length;
  const totals = periodTotals(s, p, articles);
  // Award identity reserves its originating slot even if staff correct its hotel,
  // its date moves outside the period, or URL deduplication excludes its receipt.
  // Only awards actually included in this period's fulfillment totals offset a
  // reservation; matching dates alone do not establish that they were counted.
  const countedSlotIds = new Set(countedPeriodArticles(p, articles).map(a => a.slotId).filter(Boolean));
  const linkedReservations = active.filter(x => articles.some(a => a.slotId === x.id) && !countedSlotIds.has(x.id)).length;
  const used = totals.completed + totals.committed + totals.scheduled + linkedReservations;
  return { baseRemaining: totals.base - used + assignedBonus, bonusRemaining: totals.bonus - assignedBonus,
    unattributed, reviewRequired: unattributed > 0 };
}
function assertCapacity(before: PlanningState, after: PlanningState, p: Period, articles: Fulfillment[]) {
  const old = capacityTotals(before, before.periods.find(x => x.id === p.id) ?? p, articles);
  const next = capacityTotals(after, p, articles);
  if (next.baseRemaining < Math.min(0, old.baseRemaining) || next.bonusRemaining < Math.min(0, old.bonusRemaining)) fail("This change would overcommit annual capacity. Review the tier, bonus attribution, or existing schedule first.");
  for (const [index, grant] of p.bonuses.entries()) {
    const id = bonusGrantId(p, index);
    const used = after.slots.filter(x => x.periodId === p.id && x.bonusId === id && slotActive(x, articles)).length;
    if (used > (grant.retired ? 0 : grant.amount)) fail("This bonus allotment has no remaining capacity.");
  }
}
export function saveScheduledSlot(s: PlanningState, slot: Slot, articles: Fulfillment[]): PlanningState {
  const p = s.periods.find(p => p.id === slot.periodId) ?? fail("Set up an annual ledger first.");
  const previous = s.slots.find(x => x.id === slot.id);
  if (previous && articles.some(a => a.slotId === slot.id) &&
      JSON.stringify({ ...previous, notes: undefined }) !== JSON.stringify({ ...slot, notes: undefined })) fail("Awarded or published activations are view-only here. Award deadlines are managed separately.");
  if ((!previous || (!slotActive(previous, articles) && slotActive(slot, articles))) && capacityTotals(s, p, articles).reviewRequired)
    fail("Review legacy bonus attribution before adding scheduled capacity.");
  if (!previous && !slot.allocation) fail("Choose base or bonus entitlement explicitly.");
  const next = saveSlot(s, slot);
  assertCapacity(s, next, p, articles);
  return next;
}
/** Move one reservation, never its allowance, sibling offers or commitments. */
export function moveScheduledSlot(s: PlanningState, slotId: string, month: string, articles: Fulfillment[], deadline?: string): PlanningState {
  const slot = s.slots.find(item => item.id === slotId) ?? fail("This activation no longer exists. Refresh and review the schedule.");
  if (slot.status === "withdrawn" || articles.some(article => article.slotId === slotId))
    fail("This activation is cancelled, assigned or published and cannot be moved. Refresh and review its current record.");
  if (!slot.allocation) fail("This historical activation needs allocation review before it can be moved.");
  const period = s.periods.find(item => item.id === slot.periodId)!;
  if (!validMonth(month) || month < period.start.slice(0, 7) || month > period.end.slice(0, 7))
    fail("Choose a delivery month within this activation's existing subscription year.");
  if (month === slotMonth(slot)) return s;
  const interestBy = slot.claimDeadlineOverride ? (deadline ?? slot.interestBy) : claimDeadline(month);
  if (!validDate(interestBy) || interestBy > monthBounds(month).end)
    fail("The staff claim deadline is not valid for this month. Explicitly choose a valid replacement on or before the target month ends.");
  return saveScheduledSlot(s, {
    ...slot, target: "", planningMonth: month, interestBy,
    history: [...(slot.history ?? []), { at: new Date().toISOString(),
      text: `Delivery month moved from ${slotMonth(slot)} to ${month}. Interest deadline: ${interestBy}${slot.claimDeadlineOverride ? interestBy === slot.interestBy ? " (staff override retained)" : ` (staff override changed from ${slot.interestBy})` : ""}.` }],
  }, articles);
}
export function addBonusSlot(s: PlanningState, slot: Slot, reason: string, articles: Fulfillment[]): PlanningState {
  if (!reason.trim()) fail("Enter an allotment reason for the bonus activation.");
  if (s.slots.some(x => x.id === slot.id)) fail("Create a new activation for a new bonus allotment.");
  const p = s.periods.find(p => p.id === slot.periodId) ?? fail("Set up an annual ledger first.");
  const id = `bonus-${slot.id}`, at = new Date().toISOString();
  const nextPeriod = { ...p, bonuses: [...p.bonuses, { id, amount: 1, reason: reason.trim(), at }],
    history: [...p.history, { at, text: `Bonus activation allotted and scheduled (${slot.id}): ${reason.trim()}` }] };
  const next = saveSlot(savePeriod(s, nextPeriod), { ...slot, allocation: "bonus", bonusId: id });
  assertCapacity(s, next, nextPeriod, articles);
  return next;
}
export function attributeSlot(s: PlanningState, slotId: string, allocation: "base" | "bonus", bonusId: string | undefined, articles: Fulfillment[]): PlanningState {
  const slot = s.slots.find(x => x.id === slotId) ?? fail("This slot no longer exists. Reopen the schedule.");
  const p = s.periods.find(p => p.id === slot.periodId)!;
  if (slot.allocation) fail("This slot has already been attributed. Its entitlement history is retained.");
  const at = new Date().toISOString();
  const candidate = { ...slot, allocation, ...(allocation === "bonus" ? { bonusId } : {}) };
  const next = validatePlanning({ ...s, slots: s.slots.map(x => x.id === slotId ? candidate : x),
    periods: s.periods.map(x => x.id === p.id ? { ...p, history: [...p.history, { at, text: `Explicit entitlement review: ${slotId} attributed to ${allocation}${allocation === "bonus" ? ` (${bonusId})` : ""}.` }] } : x) });
  // Attribution can resolve a provisional base overcommit, never worsen it.
  assertCapacity(s, next, next.periods.find(x => x.id === p.id)!, articles);
  return next;
}
export function removeBonusSlot(s: PlanningState, slotId: string, articles: Fulfillment[], reason: string): PlanningState {
  const slot = s.slots.find(x => x.id === slotId) ?? fail("This bonus activation no longer exists.");
  if (articles.some(a => a.slotId === slotId)) fail("Awarded or published bonus activations cannot be removed.");
  const p = s.periods.find(p => p.id === slot.periodId)!;
  const grant = bonusGrant(p, slot.bonusId) ?? fail("Choose an existing bonus allotment.");
  if (slot.allocation !== "bonus" || grant.retired || !reason.trim()) fail("Choose an active bonus activation and give a removal reason.");
  const at = new Date().toISOString();
  // Legacy multi-slot grants are append-only. Preserve the original amount and
  // retire it, replacing the remaining capacity with a reviewed identified grant.
  const index = p.bonuses.indexOf(grant), replacementId = `bonus-remainder-${slot.id}`;
  const bonuses = p.bonuses.map((b, i) => i === index ? { ...b, retired: true } : b);
  if (grant.amount > 1) bonuses.push({ id: replacementId, amount: grant.amount - 1, reason: `Remaining from ${slot.bonusId}: ${reason.trim()}`, at });
  const nextPeriod = { ...p, bonuses, history: [...p.history, { at, text: `Bonus activation removed from schedule and allotment reduced by one (${slotId}): ${reason.trim()}. Original records retained.` }] };
  const next = validatePlanning({ ...s, periods: s.periods.map(x => x.id === p.id ? nextPeriod : x),
    slots: s.slots.map(x => x.id === slotId ? { ...x, status: "withdrawn" as const } :
      x.periodId === p.id && x.bonusId === slot.bonusId && slotActive(x, articles) ? { ...x, bonusId: replacementId } : x) });
  assertCapacity(s, next, nextPeriod, articles);
  return next;
}
export function references(s: PlanningState, id: string) {
  return s.definitions.filter(d => d.relatedIds.includes(id)).length + s.slots.filter(x => slotOffers(x).some(o => o.topicId === id)).length + hotelTopics.filter(x => x.topicId === id).length + curatedOpportunities.filter(x => x.topicId === id).length;
}
