import { useCallback, useEffect, useMemo, useState } from "react";
import { hotels } from "./catalog";
import type { SearchCriteria } from "./catalog";
import { criteriaFromParams, criteriaToParams, searchHotels } from "./search";
import { safeSavedReturn } from "./savedGroups";

type Route = { page: "home" | "discovery-reference" | "discover" | "hotel" | "saved" | "interested" | "topics" | "destinations" | "profile" | "content" | "content-new" | "content-detail" | "mission-control" | "not-found"; activationTab?: "in-progress" | "past"; hotelId?: string; projectId?: string; seedHotelId?: string; seedHotelIds?: string[]; draftId?: string; returnTo?: string };
function readLocation() {
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  let route: Route;
  const known: Record<string, Route["page"]> = {
    "/": "home", "/discover": "discover", "/saved": "saved",
    "/topics": "topics", "/destinations": "destinations", "/profile": "profile",
    "/content": "content", "/discovery-reference": "discovery-reference", "/interested": "interested", "/mission-control": "mission-control",
  };
  if (known[path]) route = { page: known[path] };
  else if (path === "/content/new") {
    const params = new URLSearchParams(window.location.search);
    const returnTo = params.get("returnTo");
    route = { page: "content-new", seedHotelId: params.has("hotel") ? params.get("hotel")! : undefined,
      seedHotelIds: params.has("hotel") ? [...new Set(params.getAll("hotel"))] : undefined, draftId: params.get("draft") || undefined,
       returnTo: safeSavedReturn(returnTo) ?? (returnTo && /^\/hotels\/[a-z0-9-]+(?:\?[^#]*)?$/.test(returnTo) ? returnTo : undefined) };
  }
  else if (path.startsWith("/content/")) route = { page: "content-detail", projectId: decodeURIComponent(path.slice(9)) };
  else if (path.startsWith("/hotels/")) route = { page: "hotel", hotelId: decodeURIComponent(path.slice(8)) };
  else route = { page: "not-found" };
  const params = new URLSearchParams(window.location.search);
  if (route.page === "mission-control") route.projectId = params.get("activation") ?? undefined;
  if (route.page === "content" || route.page === "content-new") {
    route.activationTab = params.get("tab") === "past" ? "past" : "in-progress";
  }
  // Hide settings belong to discovery, never Saved or PDP navigation from Saved.
  const savedContext = route.page === "saved" || (route.page === "hotel" && Boolean(safeSavedReturn(params.get("savedReturn"))));
  return { route, criteria: criteriaFromParams(params), hideCovered: !savedContext && (params.get("hideCovered") === "1" || params.get("hideActive") === "1") };
}

const savedKey = "curacity-discovery-saved-hotels";
const storageMessage = "Your browser could not store saved hotels. Changes are available in this session only.";
function readSaved() {
  try {
    const raw = window.localStorage.getItem(savedKey);
    if (!raw) return { ids: [] as string[], error: "" };
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || !value.every((id) => typeof id === "string")) throw new Error("Invalid saved data");
    return { ids: [...new Set(value)].filter((id) => hotels.some((hotel) => hotel.id === id)), error: "" };
  } catch {
    return { ids: [] as string[], error: storageMessage };
  }
}

export function useDiscovery() {
  const [location, setLocation] = useState(readLocation);
  const [saved, setSaved] = useState(readSaved);
  const [loading, setLoading] = useState(location.route.page === "discover");
  const route = location.route;
  const criteria = location.criteria;
  const hideCovered = location.hideCovered;
  const results = useMemo(() => searchHotels(criteria), [criteria]);

  useEffect(() => {
    const onPopState = () => setLocation(readLocation());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (route.page !== "discover") {
      setLoading(false);
      return;
    }
    // Local rendering state, not a simulated API request.
    setLoading(true);
    const frame = window.setTimeout(() => setLoading(false), 100);
    return () => window.clearTimeout(frame);
  }, [location, route.page]);

  const navigate = useCallback((path: string, options?: { scroll?: boolean }) => {
    window.history.pushState({}, "", path);
    setLocation(readLocation());
    if (options?.scroll !== false) window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const replace = useCallback((path: string) => {
    window.history.replaceState({}, "", path);
    setLocation(readLocation());
  }, []);

  const runSearch = useCallback((next: SearchCriteria) => {
    const params = criteriaToParams(next);
    const query = new URLSearchParams(params);
    if (hideCovered) query.set("hideCovered", "1");
    navigate(`/discover${query.size ? `?${query}` : ""}`);
  }, [navigate, hideCovered]);

  const setHideCovered = useCallback((checked: boolean) => {
    const query = new URLSearchParams(window.location.search);
    if (checked) query.set("hideCovered", "1"); else query.delete("hideCovered");
    query.delete("hideActive");
    navigate(`/discover${query.size ? `?${query}` : ""}`);
  }, [navigate]);

  const updateFilters = useCallback((changes: Partial<SearchCriteria>) => {
    runSearch({ ...criteria, ...changes });
  }, [criteria, runSearch]);

  const toggleSave = useCallback((hotelId: string) => {
    if (!hotels.some((hotel) => hotel.id === hotelId)) return;
    setSaved((current) => {
      const ids = current.ids.includes(hotelId) ? current.ids.filter((id) => id !== hotelId) : [...current.ids, hotelId];
      try {
        window.localStorage.setItem(savedKey, JSON.stringify(ids));
        return { ids, error: "" };
      } catch {
        return { ids, error: storageMessage };
      }
    });
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === savedKey) setSaved(readSaved());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return {
    route, criteria, results, hideCovered, setHideCovered, savedIds: saved.ids, storageError: saved.error, loading,
    navigate, replace, runSearch, updateFilters, toggleSave,
  };
}
