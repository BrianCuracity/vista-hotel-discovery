import { categories } from "../../artifacts/mockup-sandbox/src/components/mockups/topic-discovery/_shared/taxonomy";
import type { Definition, PlanningState } from "./planningModel";

// Retain the supplied UUIDs, names, and category membership verbatim. Discovery
// fixtures are a separate namespace, not a guessed mapping to the source taxonomy.
export const sourceDefinitions: Definition[] = categories.filter(c => c.domain === "Hotels").flatMap(c => [
  { id: c.category_id, kind: "category", name: c.category_name, description: "", relatedIds: c.topics.map(t => t.topic_id), retired: false, source: "Supplied local hotel taxonomy CSV" },
  ...c.topics.map(t => ({ id: t.topic_id, kind: "topic" as const, name: t.topic_name, description: "", relatedIds: [], retired: false, source: "Supplied local hotel taxonomy CSV" })),
]);
export function includeSourceTaxonomy(state: PlanningState): PlanningState {
  for (const original of sourceDefinitions) {
    const stored = state.definitions.find(d => d.id === original.id);
    if (stored && (stored.kind !== original.kind || original.relatedIds.some(id => !stored.relatedIds.includes(id)))) {
      throw new Error("The supplied taxonomy identifiers or relationships were changed. Stored records have not been overwritten.");
    }
  }
  const existing = new Set(state.definitions.map(d => d.id));
  return { ...state, definitions: [...state.definitions, ...sourceDefinitions.filter(d => !existing.has(d.id))] };
}
