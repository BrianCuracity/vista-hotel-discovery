import { awardOpportunity, awardStorageKey, decodeAwards, type AwardState } from "./awardedActivationModel.ts";
import { decodePlanning, planningKey, type PlanningState } from "./planningModel.ts";
import { visibleOpportunity } from "./planningOpportunities.ts";
import { marketplaceLock } from "./marketplaceStorage.ts";

export function claimReservation(planning: PlanningState, awards: AwardState, brandId: string, opportunityId: string, dueDate: string, now = new Date(), id: string = crypto.randomUUID()) {
  const opportunity = visibleOpportunity(planning, brandId, opportunityId, awards.articles, now);
  if (!opportunity?.plannedSlotId) throw new Error("This offer is closed, not yet open, already committed, or no longer eligible. No commitment was created.");
  return awardOpportunity(awards, brandId, opportunityId, now.toISOString(), id, opportunity, dueDate);
}
export type ClaimStorage = Pick<Storage, "getItem" | "setItem">;
/** One atomic storage write: the activation reserves the slot and closes siblings.
 * No separate mutable closed flags can become partially saved.
 */
export async function saveMarketplaceClaim(storage: ClaimStorage, locks: LockManager | undefined, brandId: string, opportunityId: string, dueDate: string, clock = () => new Date()) {
  if (!locks) throw new Error("Safe browser locking is unavailable. No commitment was created. Use a browser with Web Locks support.");
  return locks.request(marketplaceLock, { mode: "exclusive" }, () => {
    const planningRaw = storage.getItem(planningKey);
    if (!planningRaw) throw new Error("Saved planning data is unavailable. No commitment was created.");
    const planning = decodePlanning(planningRaw);
    const awardsRaw = storage.getItem(awardStorageKey);
    const next = claimReservation(planning, decodeAwards(awardsRaw), brandId, opportunityId, dueDate, clock());
    const raw = JSON.stringify(next);
    decodeAwards(raw);
    if (storage.getItem(planningKey) !== planningRaw || storage.getItem(awardStorageKey) !== awardsRaw)
      throw new Error("Saved data changed. Review the current offer before claiming.");
    storage.setItem(awardStorageKey, raw);
    if (storage.getItem(awardStorageKey) !== raw) throw new Error("The saved commitment could not be verified. Reload saved data before retrying.");
    return next;
  });
}
