import { publishingBrands } from "./curatedOpportunities.ts";

// Scope checks must use the current browser value, not a stale rendered selector.
export function readCuratedScope(): string {
  const saved = window.localStorage.getItem("curacity-curated-active-brand");
  if (publishingBrands.some(item => item.id === saved)) return saved!;
  const query = new URLSearchParams(window.location.search).get("brand");
  return publishingBrands.find(item => item.id === query)?.id ?? publishingBrands[0].id;
}
