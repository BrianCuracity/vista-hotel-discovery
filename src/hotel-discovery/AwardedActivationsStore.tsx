import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useCuratedInterest } from "./CuratedInterest";
import { awardOpportunity, awardStorageKey, correctPublicationUrl, decodeAwards, emptyAwards, normalizedArticleUrl, recordPublication, type AwardState } from "./awardedActivationModel";
import { usePlanning } from "./PlanningStore";
import { visibleOpportunity } from "./planningOpportunities";
import { assignInterestedPublisher } from "./publisherAssignmentModel";
import { decodePlanning, planningKey } from "./planningModel";
import { withMarketplaceLock } from "./marketplaceStorage";
import { contentStorageKey, decodeContent, emptyContent } from "./contentModel";

type Store = { state: AwardState; error: string; blocked: boolean };
function read(): Store {
  try { return { state: decodeAwards(localStorage.getItem(awardStorageKey)), error: "", blocked: false }; }
  catch { return { state: emptyAwards(), error: "Awarded activations could not be read. Existing browser data has not been changed. Saving is disabled until this is resolved.", blocked: true }; }
}
function useStore() {
  const planning = usePlanning();
  const { activeBrandId, selected, error: interestError } = useCuratedInterest();
  const [store, setStore] = useState(read);
  const ref = useRef(store);
  const update = useCallback(async (change: (state: AwardState) => AwardState): Promise<boolean> => {
    try {
      return await withMarketplaceLock(() => {
      const latest = read();
      if (latest.blocked) { ref.current = latest; setStore(latest); return false; }
      if (JSON.stringify(latest.state) !== JSON.stringify(ref.current.state)) {
        ref.current = { ...latest, error: "Activations changed in another tab. The latest data has been loaded; review it before retrying." };
        setStore(ref.current); return false;
      }
      const next = change(latest.state);
      const raw = JSON.stringify(next);
      decodeAwards(raw);
      localStorage.setItem(awardStorageKey, raw);
      if (localStorage.getItem(awardStorageKey) !== raw) throw new Error("The activation save could not be verified. Reload before retrying.");
      ref.current = { state: next, error: "", blocked: false };
      setStore(ref.current);
      window.dispatchEvent(new Event("marketplace-change"));
      return true;
      });
    } catch (error) {
      const message = error instanceof Error && !["SecurityError", "QuotaExceededError"].includes(error.name)
        ? error.message : "This activation change could not be saved in your browser. It was not committed. Please check browser storage and retry.";
      ref.current = { ...ref.current, error: message };
      setStore(ref.current);
      return false;
    }
  }, []);
  useEffect(() => {
    const refresh = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== awardStorageKey && event.key !== null) return;
      ref.current = read(); setStore(ref.current);
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("marketplace-change", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("marketplace-change", refresh);
    };
  }, []);
  const records = store.state.articles.filter(item => item.brandId === activeBrandId);
  const awardDemo = async (opportunityId: string, dueDate?: string) => {
    const opportunity = visibleOpportunity(planning.state, activeBrandId, opportunityId, store.state.articles);
    if (interestError || planning.blocked || !opportunity || !selected.includes(opportunityId)) return false;
    if (opportunity.plannedSlotId) return false;
    return update(state => awardOpportunity(state, activeBrandId, opportunityId, new Date().toISOString(), `award-${crypto.randomUUID()}`, opportunity, dueDate));
  };
  const assign = (slotId: string, topicId: string, brandId: string, dueDate: string) => update(state => {
    if (planning.blocked) throw new Error("Planning data is unavailable. No assignment was created.");
    const raw = localStorage.getItem(planningKey);
    if (!raw) throw new Error("Saved planning data is unavailable.");
    return assignInterestedPublisher(decodePlanning(raw), state, slotId, topicId, brandId, dueDate);
  });
  const markSeen = async (id: string) => {
    if (records.find(item => item.id === id)?.seenAt) return true;
    return update(state => ({ ...state, articles: state.articles.map(item => item.id === id && item.brandId === activeBrandId ? { ...item, seenAt: new Date().toISOString() } : item) }));
  };
  const checkLegacyUrl = (url: string) => {
    const raw = localStorage.getItem(contentStorageKey);
    const content = raw === null ? emptyContent() : decodeContent(raw);
    const key = normalizedArticleUrl(url);
    const urls = [...content.projects.flatMap(p => [p.publication?.url, p.delivery?.url]), ...content.drafts.map(d => d.delivery?.url)];
    if (urls.some(value => value && normalizedArticleUrl(value) === key))
      throw new Error("This article URL is already recorded in saved publication history. One article is one payable deliverable.");
  };
  const publish = (id: string, url: string, launchDate?: string) => update(state => {
    checkLegacyUrl(url);
    return recordPublication(state, activeBrandId, id, url, new Date().toISOString(), launchDate);
  });
  const correctUrl = (id: string, url: string) => update(state => {
    checkLegacyUrl(url);
    return correctPublicationUrl(state, activeBrandId, id, url);
  });
  return { records, allRecords: store.state.articles, unreadCount: records.filter(item => item.status === "in-progress" && !item.seenAt).length,
    error: store.error, blocked: store.blocked, awardDemo, assign, markSeen, publish, correctUrl };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function AwardedActivationsProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useAwardedActivations() {
  const value = useContext(Context);
  if (!value) throw new Error("Awarded activations require their provider.");
  return value;
}
