import { useEffect, useState } from "react";
import { hotels, type Hotel } from "./catalog";
import { CoverageNotice } from "./Coverage";
import type { CoverageHistory } from "./contentModel";
import { DiscoveryImage, HeartGlyph, PhotoSaveButton, ResultCard } from "./DiscoveryComponents";
import { searchHotels } from "./search";
import { groupSavedHotels, initialSavedView, savedView } from "./savedGroups";
import "./savedGroups.css";

export default function SavedPage({ savedIds, history, onSave, navigate, replace }: {
  savedIds: string[]; history: CoverageHistory; onSave: (id: string) => void;
  navigate: (path: string) => void; replace: (path: string) => void;
}) {
  const all = hotels.filter((hotel) => savedIds.includes(hotel.id));
  const params = new URLSearchParams(window.location.search);
  const [initialView] = useState(() => initialSavedView());
  const view = savedView(params.get("view")) ?? initialView;
  const model = groupSavedHotels(all, view === "topic" ? "topic" : "destination");
  const path = (query: URLSearchParams) => {
    query.delete("hideCovered"); query.delete("hideActive");
    return `/saved${query.size ? `?${query}` : ""}`;
  };
  const eligibleKey = all.map((hotel) => hotel.id).join("|");
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (!query.has("view") || query.has("hideCovered") || query.has("hideActive") || query.has("selection") || query.has("selected")) {
      query.set("view", view);
      query.delete("selected");
      query.delete("selection");
      replace(path(query));
    }
  }, [eligibleKey, view, replace]);
  const renderHotels = (members: Hotel[], groupId?: string) => <div className="hd-results">
    {members.map((hotel) => {
      const result = searchHotels({ hotelId: hotel.id, ...(view === "topic" && groupId ? { topic: groupId } : {}) })[0];
      const open = () => {
        const back = new URLSearchParams(window.location.search);
        if (groupId) back.set("group", groupId); else back.delete("group");
        const query = new URLSearchParams({ savedReturn: path(back) });
        if (groupId && view !== "all") query.set(view, groupId);
        navigate(`/hotels/${hotel.id}?${query}`);
      };
      return <div key={hotel.id} className="hd-saved-card-wrap">
        {result ? <ResultCard result={result} history={history} saved onSave={() => onSave(hotel.id)} onOpen={open} /> : <article className="hd-result">
          <div className="hd-result-image-wrap"><button className="hd-photo-open" onClick={open} aria-label={`View ${hotel.name}`}><DiscoveryImage src={hotel.primaryImage} alt={`Illustrative image for ${hotel.name}`} /></button><PhotoSaveButton hotelName={hotel.name} saved onSave={() => onSave(hotel.id)} /></div>
          <div className="hd-result-info"><h2><button className="hd-hotel-name" onClick={open}>{hotel.name}</button></h2><CoverageNotice history={history} hotelId={hotel.id} /><p className="hd-result-fact">No known topic association yet. You can still research this hotel.</p></div>
        </article>}
      </div>;
    })}
  </div>;
  return <main className="hd-shell">
    <header className="hd-page-head"><p className="hd-eyebrow">Bookmarks for later consideration</p><h1>Saved Hotels</h1><p>A personal collection held in this browser. Groups show recorded shared destinations or topics, not your reason for saving or a ready-made article. Bookmarks are not awards and do not set a publication deadline. Awarded work is delivered separately in My Activations.</p>
      <div className="hd-saved-actions"><button className="hd-primary-button" onClick={() => navigate("/content")}>View My Activations</button></div>
    </header>
    <div className="hd-saved-views" role="group" aria-label="Saved hotel view">
      {([["topic", "By topic"], ["destination", "By destination"], ["all", "All hotels"]] as const).map(([value, label]) => <button key={value} aria-pressed={view === value} onClick={() => {
        const next = new URLSearchParams(window.location.search); next.set("view", value); next.delete("group"); replace(path(next));
      }}>{label}</button>)}
    </div>
    <div className="hd-saved-meta" role="status" aria-live="polite">{all.length} saved {all.length === 1 ? "hotel" : "hotels"}</div>
    {all.length ? view === "all" ? renderHotels(model.hotels) : <>
      {!model.groups.length && <p className="hd-saved-group-note" role="status">No shared {view} yet among these saved hotels. Every hotel is still available below. Try {view === "topic" ? "By destination" : "By topic"} or All hotels.</p>}
      {model.groups.map((group) => <section className="hd-saved-group" key={group.id} aria-label={`${group.name} group`}>
        <div className="hd-saved-group-head"><div><h2>{group.name} <span className="hd-saved-group-count">{group.hotels.length} hotels</span></h2><p>{group.explanation}</p></div>
        </div>{renderHotels(group.hotels, group.id)}
      </section>)}
      {model.other.length > 0 && <section className="hd-saved-group" aria-label="Other saved hotels"><div className="hd-saved-group-head"><div><h2>Other saved hotels <span className="hd-saved-group-count">{model.other.length} {model.other.length === 1 ? "hotel" : "hotels"}</span></h2><p>These hotels do not yet share a recorded {view} with another saved hotel. They may belong to separate pieces.</p></div></div>{renderHotels(model.other)}</section>}
    </> : <div className="hd-empty">
      <span className="hd-empty-mark" aria-hidden="true"><HeartGlyph /></span>
      <h2>A collection begins with a detail.</h2>
      <p>Save hotels as you explore and return to the characteristics that caught your eye.</p>
      {view !== "all" && <div className="hd-empty-actions">
        <button className="hd-primary-button" onClick={() => navigate(view === "topic" ? "/topics" : "/destinations")}>
          {view === "topic" ? "Explore topics" : "Explore destinations"}
        </button>
      </div>}
    </div>}
  </main>;
}
