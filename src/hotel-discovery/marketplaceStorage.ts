/** Shared exclusion for claims and all planning/activation mutations. */
export const marketplaceLock = "curacity-marketplace-claim";
export async function withMarketplaceLock<T>(operation: () => T, locks = navigator.locks): Promise<T> {
  if (!locks) throw new Error("Safe browser locking is unavailable. Nothing was committed.");
  return locks.request(marketplaceLock, { mode: "exclusive" }, operation);
}
