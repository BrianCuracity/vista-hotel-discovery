import type { CollectionFilter } from "./collectionFilters";
import "./collection-filters.css";

export default function CollectionFilterRail({ title, allLabel, filters, selectedId, onSelect }: {
  title: string;
  allLabel: string;
  filters: readonly CollectionFilter[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return <aside className="hd-collection-rail" aria-label={title}>
    <h2>{title}</h2>
    <div className="hd-collection-rail-options">
      {[{ id: "", label: allLabel }, ...filters].map((filter) => <button
        key={filter.id}
        type="button"
        className={`hd-collection-rail-button${selectedId === filter.id ? " is-active" : ""}`}
        aria-pressed={selectedId === filter.id}
        aria-controls="discovery-collection"
        onClick={() => onSelect(filter.id)}
      >{filter.label}</button>)}
    </div>
  </aside>;
}
