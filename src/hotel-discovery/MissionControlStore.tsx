import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  decodeMissionControl, emptyMissionControl, extendActivationDeadline, missionControlStorageKey,
  reassignActivationHotel, recordContentUpdate, type MissionControlState,
} from "./missionControlModel";

type StoreState = { state: MissionControlState; error: string; blocked: boolean };
function readStore(): StoreState {
  try { return { state: decodeMissionControl(localStorage.getItem(missionControlStorageKey)), error: "", blocked: false }; }
  catch { return { state: emptyMissionControl(), error: "Mission Control changes could not be read. Existing browser data has not been changed; management actions are disabled.", blocked: true }; }
}
function useStore() {
  const [store, setStore] = useState(readStore);
  const current = useRef(store);
  const retry = useCallback(() => {
    current.current = readStore();
    setStore(current.current);
    return !current.current.blocked;
  }, []);
  const commit = useCallback((change: (state: MissionControlState) => MissionControlState) => {
    if (current.current.blocked) return false;
    try {
      const latest = readStore();
      if (latest.blocked) { current.current = latest; setStore(latest); return false; }
      if (JSON.stringify(latest.state) !== JSON.stringify(current.current.state)) {
        current.current = { ...latest, error: "Management data changed in another tab. The latest data was loaded; review before retrying." };
        setStore(current.current);
        return false;
      }
      const next = change(latest.state);
      const raw = JSON.stringify(next);
      decodeMissionControl(raw);
      localStorage.setItem(missionControlStorageKey, raw);
      current.current = { state: next, error: "", blocked: false };
      setStore(current.current);
      return true;
    } catch (error) {
      current.current = { ...current.current, error: error instanceof Error && !["SecurityError", "QuotaExceededError"].includes(error.name)
        ? error.message : "This change could not be saved in browser storage. It was not committed; check storage and retry." };
      setStore(current.current);
      return false;
    }
  }, []);
  const extendDeadline = useCallback((id: string, currentDue: string | undefined, nextDue: string, published: boolean) =>
    commit(state => extendActivationDeadline(state, id, currentDue, nextDue, published, new Date().toISOString())), [commit]);
  const reassignHotel = useCallback((id: string, currentHotelId: string, nextHotelId: string) =>
    commit(state => reassignActivationHotel(state, id, currentHotelId, nextHotelId, new Date().toISOString())), [commit]);
  useEffect(() => {
    const refresh = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== missionControlStorageKey && event.key !== null) return;
      current.current = readStore(); setStore(current.current);
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  const setContentUpdate = (id: string, date: string, published: boolean, originalDate?: string) =>
    commit(state => recordContentUpdate(state, id, date, published, originalDate, new Date().toISOString()));
  return { ...store, extendDeadline, reassignHotel, setContentUpdate, retry };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export function MissionControlProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useStore()}>{children}</Context.Provider>;
}
export function useMissionControl() {
  const value = useContext(Context);
  if (!value) throw new Error("Mission Control requires its provider.");
  return value;
}
