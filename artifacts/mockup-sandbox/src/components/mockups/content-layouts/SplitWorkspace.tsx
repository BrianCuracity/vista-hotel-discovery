import { useMemo, useState } from "react";
import "./_group.css";
import "./SplitWorkspace.css";
import { ContentStages } from "./_shared/ContentStages";
import { napaDestinationGuide } from "./_shared/fixtures";
import { destinations, hotels, topics } from "./_shared/catalog";
import type { SearchCriteria, Hotel } from "./_shared/catalog";
import { parseSearch, primaryAssociation, searchHotels } from "./_shared/search";
import { contentTypes, purposeLabel } from "./_shared/contentModel";
import { HeartGlyph } from "./_shared/DiscoveryComponents";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

export function SplitWorkspace() {
  const scenario = new URLSearchParams(window.location.search).get("scenario");
  const initialIds = scenario === "review" ? ["vale-estate"] : [...napaDestinationGuide.hotelIds];
  const initialPurpose = scenario === "review" ? { type: "review" as const, other: "" }
    : scenario === "list" ? { type: "list" as const, other: "" } : napaDestinationGuide.purpose;
  const [committedIds, setCommittedIds] = useState<string[]>(initialIds);
  const [pendingIds, setPendingIds] = useState<string[]>(initialIds);
  const [searchText, setSearchText] = useState("");
  const [criteria, setCriteria] = useState<SearchCriteria>({ destination: "napa-valley" });
  const [saved, setSaved] = useState<string[]>([]);
  const [publicationPreview, setPublicationPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewDate, setPreviewDate] = useState("");
  const [notice, setNotice] = useState("");

  const chosenHotels = useMemo(() => pendingIds.map((id) => hotels.find((hotel) => hotel.id === id)).filter((hotel): hotel is Hotel => Boolean(hotel)), [pendingIds]);
  const activeDestination = destinations.find((destination) => destination.id === criteria.destination);
  const searchResults = useMemo(() => {
    const results = searchHotels(criteria);
    const byHotel = new Map<string, (typeof results)[number]>();
    for (const result of results) if (!byHotel.has(result.hotel.id)) byHotel.set(result.hotel.id, result);
    return [...byHotel.values()].filter((result) => !pendingIds.includes(result.hotel.id));
  }, [criteria, pendingIds]);
  const pending = pendingIds.join("|") !== committedIds.join("|");
  const singleOnly = initialPurpose.type === "review";
  const minimumSelection = initialPurpose.type === "list" || initialPurpose.type === "comparison" ? 2 : 1;

  const runSearch = (value: string) => {
    const parsed = parseSearch(value);
    setCriteria((current) => ({
      ...parsed,
      destination: parsed.destination ?? current.destination,
    }));
  };
  const broaden = () => setCriteria((current) => ({ ...current, destination: undefined }));
  const setDestination = (destination: string) => setCriteria((current) => ({ ...current, destination: destination || undefined }));
  const toggleHotel = (id: string) => {
    setPendingIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (singleOnly) return [id];
      return [...current, id];
    });
    setNotice("");
  };
  const saveChanges = () => {
    setCommittedIds([...pendingIds]);
    setNotice("Selection changes saved to this local preview.");
  };
  const cancelChanges = () => {
    setPendingIds([...committedIds]);
    setNotice("Unsaved selection changes were discarded.");
  };
  const toggleSaved = (id: string) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  return <div className="content-layouts-group content-layout-split">
    <div className="hd-app">
      <main className="sw-shell">
        <div className="sw-preview-note"><span className="sw-note-mark" aria-hidden="true">i</span><span><strong>Illustrative local preview</strong> · Fictional hotel names and property details; photography is illustrative.</span></div>
        <header className="sw-header">
          <div className="sw-breadcrumb"><span>My Content</span><span aria-hidden="true">/</span><span>Piece workspace</span></div>
          <div className="sw-header-row">
            <div>
              <p className="sw-kicker">Editorial workspace <span>·</span> In progress</p>
              <h1>{purposeLabel(initialPurpose)}</h1>
              <p className="sw-subtitle">Shape the hotel selection for this story. Your committed list stays untouched until you save.</p>
            </div>
            <button className="sw-outline-button sw-preview-trigger" type="button" onClick={() => setPublicationPreview(true)}>Preview publication details <span aria-hidden="true">↗</span></button>
          </div>
          <div className="sw-meta-row">
            <div className="sw-meta"><span className="sw-meta-label">Content type</span><strong>{contentTypes.find((item) => item.id === initialPurpose.type)?.name}</strong></div>
            <div className="sw-meta"><span className="sw-meta-label">Planned publication</span><strong>{dateLabel(napaDestinationGuide.expectedDate)}</strong></div>
            <span className="sw-status"><i aria-hidden="true" /> In progress</span>
          </div>
        </header>

        <ContentStages stage="in-progress" />

        <div className="sw-workspace-heading">
          <div><p className="sw-kicker">The selection desk</p><h2>Included hotels <span aria-hidden="true">↔</span> Discover</h2></div>
          <p>Compare what is in the piece with nearby possibilities, side by side.</p>
        </div>

        <div className="sw-columns">
          <section className="sw-pane sw-included-pane" aria-labelledby="included-heading">
            <header className="sw-pane-header">
              <div><div className="sw-pane-eyebrow">In this piece</div><h3 id="included-heading">Included hotels <span className="sw-count">{pendingIds.length}</span></h3></div>
              <span className="sw-pane-note">{singleOnly ? "One hotel for a review" : `${minimumSelection}+ recommended`}</span>
            </header>
            {pendingIds.length < minimumSelection && <div className="sw-selection-alert" role="status">Add at least {minimumSelection} hotels for this {initialPurpose.type === "list" ? "curated list" : "piece"}.</div>}
            {chosenHotels.length ? <div className="sw-included-list">
              {chosenHotels.map((hotel) => {
                const fact = primaryAssociation(hotel.id, criteria.topic) ?? primaryAssociation(hotel.id);
                const topic = fact && topics.find((item) => item.id === fact.topicId);
                return <article className="sw-hotel-card sw-included-card" data-testid="included-hotel" data-hotel-id={hotel.id} key={hotel.id}>
                  <div className="sw-photo-wrap">
                    <img src={fact?.featuredImage ?? hotel.primaryImage} alt="" />
                    <span className="sw-photo-index">{String(chosenHotels.findIndex((item) => item.id === hotel.id) + 1).padStart(2, "0")}</span>
                    <button type="button" className="sw-save-button" aria-label={`${saved.includes(hotel.id) ? "Remove bookmark for" : "Bookmark"} ${hotel.name}`} aria-pressed={saved.includes(hotel.id)} onClick={() => toggleSaved(hotel.id)}><HeartGlyph filled={saved.includes(hotel.id)} /></button>
                  </div>
                  <div className="sw-card-copy">
                    <div className="sw-hotel-overline">{hotel.city}, {hotel.region}</div>
                    <div className="sw-card-title-row"><h4>{hotel.name}</h4>
                      <button type="button" className="sw-remove-button" aria-label={`Remove ${hotel.name} from piece`} onClick={() => toggleHotel(hotel.id)}>{singleOnly ? "Replace" : "Remove"}</button>
                    </div>
                    {topic && fact && <div className="sw-fact"><span>{topic.name}</span><p>{fact.differentiatingFact}</p></div>}
                    <details className="sw-hotel-context"><summary>Hotel context</summary><p>{hotel.overview}</p><span className="sw-fiction-tag">Illustrative fixture detail</span></details>
                  </div>
                </article>;
              })}
            </div> : <div className="sw-empty-included"><span className="sw-empty-glyph" aria-hidden="true">+</span><strong>No hotels in this piece yet</strong><p>Add a candidate from discovery to build your selection.</p></div>}
          </section>

          <section className="sw-pane sw-discovery-pane" aria-labelledby="discover-heading">
            <header className="sw-pane-header">
              <div><div className="sw-pane-eyebrow">Research, then decide</div><h3 id="discover-heading">Discover hotels <span className="sw-count">{searchResults.length}</span></h3></div>
              <span className="sw-pane-note">Not added until selected</span>
            </header>
            <div className="sw-discovery-controls">
              <form className="sw-search-form" onSubmit={(event) => { event.preventDefault(); runSearch(searchText); }}>
                <label className="sw-sr-only" htmlFor="sw-search">Search hotels, topics or places</label>
                <span className="sw-search-icon" aria-hidden="true">⌕</span>
                <input id="sw-search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search hotels, topics or places" />
                {searchText && <button type="button" className="sw-clear-search" aria-label="Clear search" onClick={() => { setSearchText(""); runSearch(""); }}>×</button>}
                <button className="sw-search-submit" type="submit">Search</button>
              </form>
              <div className="sw-filter-row">
                <label><span>Area</span><select value={criteria.destination ?? ""} onChange={(event) => setDestination(event.target.value)}><option value="">All destinations</option>{destinations.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}</select></label>
                <label><span>Topic</span><select value={criteria.topic ?? ""} onChange={(event) => setCriteria((current) => ({ ...current, topic: event.target.value || undefined }))}><option value="">All topics</option>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
              </div>
            </div>
            <div className="sw-scope-line"><span className="sw-scope-dot" aria-hidden="true" /> Showing <strong>{activeDestination?.name ?? "all destinations"}</strong>{criteria.topic && <span> · {topics.find((topic) => topic.id === criteria.topic)?.name}</span>}</div>
            {searchResults.length ? <div className="sw-candidate-list">
              {searchResults.map(({ hotel }) => {
                const fact = primaryAssociation(hotel.id, criteria.topic) ?? primaryAssociation(hotel.id);
                const topic = fact && topics.find((item) => item.id === fact.topicId);
                return <article className="sw-hotel-card sw-candidate-card" data-testid="candidate-hotel" data-hotel-id={hotel.id} key={hotel.id}>
                  <div className="sw-photo-wrap">
                    <img src={fact?.featuredImage ?? hotel.primaryImage} alt="" />
                    <button type="button" className="sw-save-button" aria-label={`${saved.includes(hotel.id) ? "Remove bookmark for" : "Bookmark"} ${hotel.name}`} aria-pressed={saved.includes(hotel.id)} onClick={() => toggleSaved(hotel.id)}><HeartGlyph filled={saved.includes(hotel.id)} /></button>
                  </div>
                  <div className="sw-card-copy">
                    <div className="sw-hotel-overline">{hotel.city}, {hotel.region}</div>
                    <div className="sw-card-title-row"><h4>{hotel.name}</h4><button type="button" className="sw-add-button" aria-label={singleOnly ? `Replace with ${hotel.name}` : `Add ${hotel.name} to piece`} onClick={() => toggleHotel(hotel.id)}>{singleOnly ? "Replace hotel" : "Add to piece"} <span aria-hidden="true">+</span></button></div>
                    {topic && fact ? <div className="sw-candidate-fact"><span>{topic.name}</span><p>{fact.differentiatingFact}</p></div> : <p className="sw-candidate-overview">{hotel.overview}</p>}
                  </div>
                </article>;
              })}
            </div> : <div className="sw-empty-candidates">
              <span className="sw-empty-glyph" aria-hidden="true">⌕</span><strong>No candidates in this view</strong>
              <p>{pendingIds.length ? "All matching hotels are already included, or no properties match these filters." : "Try another topic or search phrase."}</p>
              {criteria.destination && <button type="button" className="sw-broaden-button" onClick={broaden}>Broaden search to all destinations <span aria-hidden="true">→</span></button>}
              {criteria.topic && <button type="button" className="sw-broaden-button" onClick={() => setCriteria((current) => ({ ...current, topic: undefined }))}>Clear topic filter</button>}
            </div>}
          </section>
        </div>

        <div className="sw-edit-footer" aria-live="polite">
          <div><span className={pending ? "sw-save-indicator is-pending" : "sw-save-indicator"} aria-hidden="true" />{pending ? <span>Selection has unsaved changes</span> : <span>{notice || "Selection is up to date"}</span>}</div>
          {pending && <div className="sw-edit-actions"><button type="button" className="sw-cancel-button" onClick={cancelChanges}>Cancel</button><button type="button" className="sw-save-changes" disabled={pendingIds.length < minimumSelection} onClick={saveChanges}>Save changes</button></div>}
        </div>

        <details className="sw-history">
          <summary><span>Original selection &amp; activity</span><span className="sw-history-secondary">Secondary details <span aria-hidden="true">+</span></span></summary>
          <div className="sw-history-body"><div><span className="sw-meta-label">Started with</span><p>{initialIds.map((id) => hotels.find((hotel) => hotel.id === id)?.name).join(" · ")}</p></div><div><span className="sw-meta-label">Workflow history</span><p>Gathering hotels <span aria-hidden="true">→</span> In progress · 15 Jun 2026</p></div><p className="sw-history-note">Local fixture only. Editing this prototype does not update a production piece.</p></div>
        </details>
      </main>
      {publicationPreview && <div className="sw-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPublicationPreview(false); }}>
        <section className="sw-publication-dialog" role="dialog" aria-modal="true" aria-labelledby="sw-pub-title">
          <button type="button" className="sw-dialog-close" aria-label="Close publication preview" onClick={() => setPublicationPreview(false)}>×</button>
          <p className="sw-kicker">Preview only · no production change</p><h2 id="sw-pub-title">Publication details</h2>
          <p className="sw-dialog-intro">A publication form is shown only when requested. This preview does not publish or save anything.</p>
          <label className="sw-dialog-field"><span>Article URL</span><input value={previewUrl} onChange={(event) => setPreviewUrl(event.target.value)} placeholder="https://" /></label>
          <label className="sw-dialog-field"><span>Actual publication date</span><input type="date" value={previewDate} onChange={(event) => setPreviewDate(event.target.value)} /></label>
          <div className="sw-dialog-foot"><span>Preview values remain in this screen only.</span><button type="button" className="sw-save-changes" onClick={() => { setPublicationPreview(false); setPreviewUrl(""); setPreviewDate(""); }}>Cancel preview</button></div>
        </section>
      </div>}
    </div>
  </div>;
}

export default SplitWorkspace;
