import { createContext, useContext, useState, useRef, useCallback, useEffect, type ReactNode } from "react";
import { decodePlanning, initialPlanning, migratePlanningMonths, planningKey, validatePlanning, type PlanningState, type Fulfillment } from "./planningModel";
import { includeSourceTaxonomy } from "./sourceTaxonomy";
import { awardStorageKey, decodeAwards, type AwardedActivation } from "./awardedActivationModel";
import { initializeDemoHotels } from "./demoPlanning";
import { contentStorageKey, decodeContent } from "./contentModel";
import { decodeMissionControl, missionControlStorageKey } from "./missionControlModel";
import { reconcileMarketplace } from "./marketplacePlanning";
import { withMarketplaceLock } from "./marketplaceStorage";
import { planningFulfillment } from "./planningFulfillment";
import { nextMarketplaceBoundary } from "./marketplaceCalendar";
import { ensureActivationExamples } from "./activationExamples";
function read() {
  let original: PlanningState | undefined;
  try {
    const raw = localStorage.getItem(planningKey);
    let state = includeSourceTaxonomy(decodePlanning(raw));
    original = state;
    const awardsRaw = localStorage.getItem(awardStorageKey);
    const awards = decodeAwards(awardsRaw).articles;
    if (state.hotelSetupVersion !== 1) {
      const hotelsWithWork = new Set<string>();
      for (const award of awards) {
        hotelsWithWork.add(award.opportunityId.split(":")[0]);
        award.supportingHotelIds.forEach(id => hotelsWithWork.add(id));
      }
      const contentRaw = localStorage.getItem(contentStorageKey);
      if (contentRaw) {
        const content = decodeContent(contentRaw);
        for (const item of [...content.projects, ...content.drafts]) item.hotelIds.forEach(id => hotelsWithWork.add(id));
      }
      for (const override of Object.values(decodeMissionControl(localStorage.getItem(missionControlStorageKey)).overrides)) {
        if (override.hotelId) hotelsWithWork.add(override.hotelId);
      }
      const initialized = initializeDemoHotels(state, new Date(), Math.random, hotelsWithWork);
      state = initialized;
    }
    state = migratePlanningMonths(state, new Set(awards.map(a => a.opportunitySnapshot?.plannedSlotId).filter((id): id is string => !!id)));
    state = reconcileMarketplace(state, planningFulfillment(localStorage, awards));
    if (JSON.stringify(state) !== JSON.stringify(original)) {
      if (localStorage.getItem(planningKey) !== raw) throw new Error("Planning data changed during migration. Reload to review the latest saved data.");
      if (localStorage.getItem(awardStorageKey) !== awardsRaw) throw new Error("Awards changed during planning migration. Reload to review current commitments.");
      localStorage.setItem(planningKey, JSON.stringify(state));
      if (localStorage.getItem(planningKey) !== JSON.stringify(state)) throw new Error("Planning migration could not be verified.");
    }
    const examples = ensureActivationExamples(localStorage);
    if (examples) {
      state = examples;
      window.dispatchEvent(new Event("marketplace-change"));
    }
    return { state, blocked: false, error: "" };
  }
  catch { return { state: original ?? initialPlanning(), blocked: true, error: original
    ? "Hotel subscription setup could not be completed safely. Existing saved records were not overwritten. Restore browser storage access and valid activation data, then retry saved data."
    : "Planning data could not be read safely. No records were overwritten. Restore storage access or repair the saved data, then reload." }; }
}
function useStore() {
  const [store, setStore] = useState(() => ({ state: initialPlanning(), blocked: true, error: "" }));
  const current = useRef(store); current.current = store;
  const commit = useCallback(async (change: (s: PlanningState, articles: Fulfillment[]) => PlanningState, expectedRevision: number, expectedAwards?: AwardedActivation[]) => {
    if (current.current.blocked) return false;
    try {
      return await withMarketplaceLock(() => {
      const latest = read();
      if (latest.blocked) { setStore(latest); return false; }
      if (expectedAwards && JSON.stringify(decodeAwards(localStorage.getItem(awardStorageKey)).articles) !== JSON.stringify(expectedAwards)) {
        setStore(s => ({ ...s, error: "Assignments changed; this activation may now be assigned or published. Your edit was not saved. Refresh and reopen the schedule to review current records." }));
        return false;
      }
      if (latest.state.revision !== expectedRevision || JSON.stringify(latest.state) !== JSON.stringify(current.current.state)) {
        setStore({ ...latest, error: "Planning data changed. Your edit was not saved. Cancel and reopen the form to review the latest record." }); return false;
      }
      const awards = decodeAwards(localStorage.getItem(awardStorageKey)).articles;
       const fulfillment = planningFulfillment(localStorage, awards);
       const updated = change(latest.state, fulfillment);
       if (updated === latest.state) return true;
       const changed = reconcileMarketplace(updated, fulfillment);
      const state = validatePlanning({ ...changed, revision: latest.state.revision + 1 });
      localStorage.setItem(planningKey, JSON.stringify(state));
      if (localStorage.getItem(planningKey) !== JSON.stringify(state)) throw new Error("The planning save could not be verified.");
      setStore({ state, blocked: false, error: "" }); return true;
      });
    } catch (e) { setStore(s => ({ ...s, error: e instanceof Error && !["SecurityError", "QuotaExceededError"].includes(e.name) ? e.message : "Browser storage denied this save. Nothing was committed." })); return false; }
  }, []);
  const retry = useCallback(async () => {
    try { await withMarketplaceLock(() => setStore(read())); }
    catch { setStore(s => ({ ...s, blocked: true, error: "Safe browser locking or storage is unavailable. Saved records have not been overwritten. Restore browser access, then retry saved data." })); }
  }, []);
  useEffect(() => {
    void retry();
    const refresh = (e: Event) => { if (!(e instanceof StorageEvent) || [planningKey, awardStorageKey, contentStorageKey, missionControlStorageKey, null].includes(e.key)) void retry(); };
    window.addEventListener("storage", refresh); window.addEventListener("focus", refresh);
    window.addEventListener("marketplace-change", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(() => { void retry(); }, 30000);
    let boundaryTimer: number;
    const armBoundary = () => {
      const now = new Date();
      boundaryTimer = window.setTimeout(() => { void retry(); armBoundary(); }, Math.max(1, nextMarketplaceBoundary(now).getTime() - now.getTime()));
    };
    armBoundary();
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh);
      window.clearTimeout(boundaryTimer); window.removeEventListener("pageshow", refresh);
      window.removeEventListener("marketplace-change", refresh); window.removeEventListener("storage", refresh); window.removeEventListener("focus", refresh); };
  }, [retry]);
  return { ...store, commit, retry };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function PlanningProvider({ children }: { children: ReactNode }) { return <Context.Provider value={useStore()}>{children}</Context.Provider>; }
export function usePlanning() { const context = useContext(Context); if (!context) throw new Error("Planning provider required."); return context; }
