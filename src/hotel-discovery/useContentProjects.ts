import { useCallback, useEffect, useRef, useState } from "react";
import { contentStorageKey, decodeContent, emptyContent, readContent, type ContentState, type ContentStore } from "./contentModel";
import { articleUrlKey, readAwards } from "./awardModel";

export function useContentProjects() {
  const [store, setStore] = useState<ContentStore>(() => {
    try { return readContent(window.localStorage); }
    catch { return { state: emptyContent(), blocked: true, error: "Content storage is unavailable. Projects cannot be loaded or saved." }; }
  });
  const current = useRef(store);
  const refresh = useCallback((): ContentStore => {
    try { current.current = readContent(window.localStorage); }
    catch { current.current = { ...current.current, blocked: true, error: "Content storage is unavailable." }; }
    setStore(current.current);
    return current.current;
  }, []);
  const commit = useCallback((change: (state: ContentState) => ContentState): boolean => {
    if (current.current.blocked) return false;
    try {
      // Read again even when a queued storage event has not reached this tab.
      // Never apply a stale UI action to a newer browser-local snapshot.
      const latest = readContent(window.localStorage);
      if (latest.blocked || JSON.stringify(latest.state) !== JSON.stringify(current.current.state)) {
        current.current = {
          ...latest,
          error: latest.error || "Content changed in another tab. The latest browser data has been loaded; review it before retrying. Your stale action was not saved.",
        };
        setStore(current.current);
        return false;
      }
      const state = change(current.current.state);
      const newPublications = state.projects.filter(item => item.status === "finished" &&
        current.current.state.projects.find(previous => previous.id === item.id)?.status !== "finished");
      if (newPublications.length) {
        const awards = readAwards(window.localStorage);
        if (awards.blocked) throw new Error("Demo awards could not be read. Publication was not recorded, to avoid creating a duplicate article.");
        for (const project of newPublications) {
          const url = project.publication?.url;
          if (!url) continue;
          const otherUrls = [
            ...awards.state.articles.filter(item => item.publisherId === project.publisherId && item.publication).map(item => item.publication!.url),
            ...state.projects.filter(item => item.id !== project.id && item.publisherId === project.publisherId && item.publication).map(item => item.publication!.url),
          ];
          let key: string;
          try { key = articleUrlKey(url); } catch { continue; } // Legacy URL rules remain readable.
          if (otherUrls.some(other => { try { return articleUrlKey(other) === key; } catch { return false; } }))
            throw new Error("This article URL is already recorded for this publisher. No second article deliverable was created.");
        }
      }
      const serialized = JSON.stringify(state);
      decodeContent(serialized);
      window.localStorage.setItem(contentStorageKey, serialized);
      current.current = { state, blocked: false, error: "" };
      setStore(current.current);
      return true;
    } catch (error) {
      current.current = { ...current.current, error: error instanceof Error && !["QuotaExceededError", "SecurityError"].includes(error.name) ? error.message : "Your browser could not save this content change. It was not committed. Free browser storage or enable local storage, then retry." };
      setStore(current.current);
      return false;
    }
  }, []);
  useEffect(() => {
    const onRefresh = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== contentStorageKey && event.key !== null) return;
      refresh();
    };
    window.addEventListener("storage", onRefresh);
    window.addEventListener("pageshow", onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      window.removeEventListener("storage", onRefresh);
      window.removeEventListener("pageshow", onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, [refresh]);
  return { ...store, commit, refresh };
}
