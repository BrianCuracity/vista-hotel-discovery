import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities";
import { usePlanning } from "./PlanningStore";
import { visibleOpportunity } from "./planningOpportunities";
import { slotOffers } from "./planningModel";

// Keep the existing key and accept its original brand -> opportunity-id format.
const storageKey = "curacity-curated-interest-v1";
const brandKey = "curacity-curated-active-brand";
type Interests = Record<string, string[]>;
export type ProposedRange = { startDate: string; endDate: string };
type Proposals = Record<string, Record<string, ProposedRange>>;
type InterestStore = { interests: Interests; proposals: Proposals; error: string };

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readInterests(): InterestStore {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { interests: {}, proposals: {}, error: "" };
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid interest data");
    const record = value as Record<string, unknown>;
    const isVersioned = record.version === 2;
    const rawInterests = isVersioned ? record.interests : value;
    const rawProposals = isVersioned ? record.proposals : {};
    if (!rawInterests || typeof rawInterests !== "object" || Array.isArray(rawInterests) ||
      Object.values(rawInterests).some(ids => !Array.isArray(ids) || ids.some(id => typeof id !== "string")))
      throw new Error("Invalid interest data");
    if (!rawProposals || typeof rawProposals !== "object" || Array.isArray(rawProposals))
      throw new Error("Invalid proposed dates");
    const interests = rawInterests as Interests;
    const proposals = rawProposals as Proposals;
    for (const [brandId, brandProposals] of Object.entries(proposals)) {
      if (!brandProposals || typeof brandProposals !== "object" || Array.isArray(brandProposals)) throw new Error("Invalid proposed dates");
      for (const [opportunityId, range] of Object.entries(brandProposals)) {
        if (!interests[brandId]?.includes(opportunityId) || !range || !validDate(range.startDate) ||
          !validDate(range.endDate) || range.endDate < range.startDate) throw new Error("Invalid proposed dates");
      }
    }
    return { interests, proposals, error: "" };
  } catch {
    return { interests: {}, proposals: {}, error: "Interested hotel topics could not be read. Existing browser data has not been changed." };
  }
}
function initialBrand() {
  const queryBrand = new URLSearchParams(window.location.search).get("brand");
  if (publishingBrands.some(brand => brand.id === queryBrand)) return queryBrand!;
  try {
    const saved = localStorage.getItem(brandKey);
    if (publishingBrands.some(brand => brand.id === saved)) return saved!;
  } catch { /* Interest persistence reports its own storage errors. */ }
  return publishingBrands[0].id;
}
type InterestContext = {
  activeBrandId: string;
  setActiveBrand: (id: string) => void;
  interests: Interests;
  proposals: Proposals;
  error: string;
  feedback: string;
  brandNotice: string;
  clearFeedback: () => void;
  toggleInterest: (brandId: string, id: string, hotel: string) => void;
  saveInterest: (brandId: string, id: string, hotel: string, range?: ProposedRange) => boolean;
  removeInterest: (brandId: string, id: string, hotel: string) => boolean;
};
const Context = createContext<InterestContext | null>(null);

export function CuratedInterestProvider({ children }: { children: ReactNode }) {
  const planning = usePlanning();
  const [stored, setStored] = useState(readInterests);
  const [activeBrandId, setBrandId] = useState(initialBrand);
  const [feedback, setFeedback] = useState("");
  const [brandNotice, setBrandNotice] = useState("");
  const setActiveBrand = useCallback((id: string) => {
    if (!publishingBrands.some(brand => brand.id === id)) return;
    setBrandId(id);
    try { localStorage.setItem(brandKey, id); setBrandNotice(""); }
    catch { setBrandNotice("Your publishing brand preference is available in this session only."); }
  }, []);
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setStored(readInterests());
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  function commitInterest(brandId: string, id: string, hotel: string, range?: ProposedRange) {
    const current = readInterests();
    if (current.error) { setStored(current); return false; }
    const brand = publishingBrands.find(item => item.id === brandId);
    const opportunity = visibleOpportunity(planning.state, brandId, id);
    const existing = current.interests[brandId]?.includes(id);
    if (opportunity?.plannedSlotId) { setFeedback("Scheduled offers require an explicit article commitment and publication date, not interest."); return false; }
    if (!brand || planning.blocked || (!opportunity && !existing)) {
      setFeedback("This opportunity is no longer available to this brand. Existing interest and activation history are retained."); return false;
    }
    if (range && (!validDate(range.startDate) || !validDate(range.endDate) || range.endDate < range.startDate)) return false;
    const interests = { ...current.interests, [brandId]: [...new Set([...(current.interests[brandId] ?? []), id])] };
    const proposals = { ...current.proposals, [brandId]: { ...(current.proposals[brandId] ?? {}) } };
    if (range) proposals[brandId][id] = range;
    else delete proposals[brandId][id];
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 2, interests, proposals }));
      setStored({ interests, proposals, error: "" });
      setFeedback(`Interest recorded for ${hotel}, for ${brand.name}. This is not an assignment. Prototype only: saved in this browser, not submitted to Curacity.`);
      return true;
    } catch {
      setFeedback("Your interest could not be saved. Please check your browser storage settings and try again.");
      return false;
    }
  }
  function removeInterest(brandId: string, id: string, hotel: string) {
    const current = readInterests();
    if (current.error) { setStored(current); return false; }
    const brand = publishingBrands.find(item => item.id === brandId);
    if (!brand || !current.interests[brandId]?.includes(id)) return false;
    const interests = { ...current.interests, [brandId]: (current.interests[brandId] ?? []).filter(item => item !== id) };
    const proposals = { ...current.proposals, [brandId]: { ...(current.proposals[brandId] ?? {}) } };
    delete proposals[brandId][id];
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 2, interests, proposals }));
      setStored({ interests, proposals, error: "" });
      setFeedback(`Interest removed for ${hotel}, for ${brand.name}.`);
      return true;
    } catch {
      setFeedback("Your interest could not be removed. Please check your browser storage settings and try again.");
      return false;
    }
  }
  const saveInterest = (brandId: string, id: string, hotel: string, range?: ProposedRange) => commitInterest(brandId, id, hotel, range);
  const toggleInterest = (brandId: string, id: string, hotel: string) => {
    const current = readInterests();
    if (current.interests[brandId]?.includes(id)) removeInterest(brandId, id, hotel);
    else commitInterest(brandId, id, hotel);
  };
  return <Context.Provider value={{ activeBrandId, setActiveBrand, interests: stored.interests, proposals: stored.proposals, error: stored.error, feedback, brandNotice, clearFeedback: () => setFeedback(""), toggleInterest, saveInterest, removeInterest }}>{children}</Context.Provider>;
}

export function useCuratedInterest(brandId?: string) {
  const planning = usePlanning();
  const context = useContext(Context);
  if (!context) throw new Error("Curated interest must be used inside its provider.");
  const id = brandId ?? context.activeBrandId;
  const managed = planning.state.slots.flatMap(s => (s.interests ?? []).filter(i => i.brandId === id).map(i => `${s.hotelId}:${i.topicId}:${s.id}`));
  const selected = [...new Set([...(context.interests[id] ?? []), ...managed])].filter(item => curatedOpportunities.some(o => o.id === item) ||
    planning.state.slots.some(s => [...slotOffers(s), ...(s.retiredOffers ?? [])].some(o => `${s.hotelId}:${o.topicId}:${s.id}` === item)));
  return { ...context, selected };
}
