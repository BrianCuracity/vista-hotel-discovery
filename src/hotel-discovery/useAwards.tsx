import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { awardStorageKey, completeAward, decodeAwards, emptyAwards, openAward, readAwards, simulateAward, type AwardArticle, type AwardScope, type AwardState } from "./awardModel";
import { readCuratedScope } from "./awardScope";
import { readInterests, useCuratedInterest } from "./CuratedInterest";
import { readPublisherProfile } from "./publisherProfile";
import { readContent } from "./contentModel";

function readBrowserAwards() {
  try { return readAwards(window.localStorage); }
  catch { return { state: emptyAwards(), blocked: true, error: "Browser award storage is unavailable. No award changes can be saved." }; }
}
function useAwardStore() {
  const [store, setStore] = useState(readBrowserAwards);
  const refresh = useCallback(() => setStore(readBrowserAwards()), []);
  useEffect(() => {
    const storage = (event: StorageEvent) => {
      if (event.key === awardStorageKey || event.key === null) refresh();
    };
    window.addEventListener("storage", storage);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [refresh]);
  function commit(scope: AwardScope, change: (state: AwardState) => AwardState): boolean {
    try {
      if (readPublisherProfile().publisher?.id !== scope.publisherId || readCuratedScope() !== scope.brandId)
        throw new Error("The publisher or publishing brand changed. Review the current workspace before retrying.");
      const latest = readAwards(window.localStorage);
      if (latest.blocked) { setStore(latest); return false; }
      if (JSON.stringify(latest.state) !== JSON.stringify(store.state)) {
        setStore({ ...latest, error: "Awards changed in another tab. The latest records are loaded; review them before retrying." });
        return false;
      }
      const next = change(latest.state);
      const raw = JSON.stringify(next);
      decodeAwards(raw);
      window.localStorage.setItem(awardStorageKey, raw);
      setStore({ state: next, blocked: false, error: "" });
      return true;
    } catch (error) {
      setStore(current => ({ ...current, error: error instanceof Error && !["QuotaExceededError", "SecurityError"].includes(error.name)
        ? error.message : "Your browser could not save this award change. Nothing was committed; enable or free browser storage and retry." }));
      return false;
    }
  }
  return { ...store, commit };
}
const Context = createContext<ReturnType<typeof useAwardStore> | null>(null);
export function AwardProvider({ children }: { children: ReactNode }) {
  const store = useAwardStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useAwards() {
  const store = useContext(Context);
  if (!store) throw new Error("Awards require the award provider.");
  const { activeBrandId } = useCuratedInterest();
  const publisherId = readPublisherProfile().publisher?.id ?? "";
  const scope = { publisherId, brandId: activeBrandId };
  return {
    articles: store.state.articles.filter(item => item.publisherId === publisherId && item.brandId === activeBrandId),
    blocked: store.blocked || !publisherId,
    error: store.error,
    award(opportunityId: string): string | null {
      const id = `award-${crypto.randomUUID()}`;
      return store.commit(scope, state => {
        const interests = readInterests();
        if (interests.error) throw new Error(interests.error);
        return simulateAward(state, scope, opportunityId, interests.interests[activeBrandId] ?? [], id);
      }) ? id : null;
    },
    open(article: AwardArticle): boolean { return store.commit(scope, state => openAward(state, article, scope)); },
    complete(article: AwardArticle, url: string): boolean {
      return store.commit(scope, state => {
        const legacy = readContent(window.localStorage);
        if (legacy.blocked) throw new Error("Earlier content could not be read. Publication recording is blocked to avoid creating a duplicate article.");
        const urls = legacy.state.projects.filter(item => item.publisherId === publisherId && item.publication).map(item => item.publication!.url);
        return completeAward(state, article, scope, url, urls);
      });
    },
  };
}
