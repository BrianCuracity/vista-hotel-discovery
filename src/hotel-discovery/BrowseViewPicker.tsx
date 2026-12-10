import "./browseViewPicker.css";

export type BrowseView = "topics" | "hotels" | "combo";
export default function BrowseViewPicker({ value, onChange }: { value: BrowseView; onChange: (view: BrowseView) => void }) {
  return <nav className="browse-view-picker" aria-label="Search results layout">
    <span>Browse by</span>
    <div role="group" aria-label="Browse by">
      {([["topics", "Topics"], ["hotels", "Hotels"], ["combo", "Hotel/Topic combo"]] as const).map(([view, label]) =>
        <button key={view} type="button" aria-pressed={value === view} onClick={() => onChange(view)}>{label}</button>)}
    </div>
  </nav>;
}
