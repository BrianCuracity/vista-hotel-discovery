import { useMemo, useState } from "react";
import "./_group.css";
import "./FocusedViews.css";
import { napaDestinationGuide, contentLayoutProvenance } from "./_shared/fixtures";
import { destinations, hotelTopics, hotels, topics } from "./_shared/catalog";
import { parseSearch, searchHotels } from "./_shared/search";
import type { SearchCriteria } from "./_shared/catalog";

type View = "included" | "discover";

const previewParams = new URLSearchParams(window.location.search);
const scenario = previewParams.get("scenario");
const fixture = scenario === "review"
  ? { ...napaDestinationGuide, purpose: { type: "review" as const, other: "" }, hotelIds: ["vale-estate"] }
  : scenario === "list"
    ? { ...napaDestinationGuide, purpose: { type: "list" as const, other: "" } }
    : scenario === "comparison"
      ? { ...napaDestinationGuide, purpose: { type: "comparison" as const, other: "" } }
    : napaDestinationGuide;
const purposeLabel = fixture.purpose.type === "review" ? "Hotel Review"
  : fixture.purpose.type === "comparison" ? "Comparison"
    : fixture.purpose.type === "list" ? "Top list" : "Destination Guide";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

export function FocusedViews() {
  const [isGathering, setIsGathering] = useState(previewParams.get("stage") === "gathering");
  const [isPublished, setIsPublished] = useState(false);
  const [showPublication, setShowPublication] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const [actualPublicationDate, setActualPublicationDate] = useState("");
  const [included, setIncluded] = useState<string[]>([...fixture.hotelIds]);
  const [saved, setSaved] = useState<string[]>([]);
  const [view, setView] = useState<View>("included");
  const [criteria, setCriteria] = useState<SearchCriteria>({ destination: "napa-valley" });
  const [query, setQuery] = useState("");
  const [broad, setBroad] = useState(false);
  const [pending, setPending] = useState<string[] | null>(null);
  const ids = pending ?? included;
  const selected = useMemo(() => ids.map((id) => hotels.find((hotel) => hotel.id === id)).filter((hotel): hotel is typeof hotels[number] => Boolean(hotel)), [ids]);
  const sharedDestination = destinations.find((destination) => selected.length > 0 && selected.every((hotel) => hotel.destinationIds.includes(destination.id)));
  const sharedTopic = topics.find((topic) => selected.length > 0 && selected.every((hotel) =>
    hotelTopics.some((association) => association.hotelId === hotel.id && association.topicId === topic.id),
  ));
  const [storyTopicId, setStoryTopicId] = useState(sharedTopic?.id ?? "fine-dining");
  const [pendingTopicId, setPendingTopicId] = useState<string | null>(null);
  const activeTopicId = pendingTopicId ?? storyTopicId;
  const activeTopic = topics.find((topic) => topic.id === activeTopicId);
  const minimumHotels = fixture.purpose.type === "comparison" || fixture.purpose.type === "list" ? 2 : 1;
  const selectionMeetsContentType = fixture.purpose.type === "review" ? ids.length === 1 : ids.length >= minimumHotels;
  const unmatchedHotels = selected.filter((hotel) =>
    !hotelTopics.some((association) => association.hotelId === hotel.id && association.topicId === activeTopicId),
  );
  const selectionFitsTopic = unmatchedHotels.length === 0;
  const pageTitle = fixture.purpose.type === "comparison"
    ? selected.map((hotel) => hotel.name).join(" vs. ") || "Choose two hotels"
    : fixture.purpose.type === "review" ? selected[0]?.name ?? "Choose a hotel" : sharedDestination?.name ?? "Choose a destination";
  const focusBannerLabel = fixture.purpose.type === "comparison" ? "COMPARISON FOCUS"
    : fixture.purpose.type === "list" ? "LIST TOPIC" : "HOTEL FOCUS";
  const focusDescription = fixture.purpose.type === "comparison"
    ? `Compare the selected hotels' ${activeTopic?.name.toLowerCase() ?? "story"} experiences.`
    : fixture.purpose.type === "list" ? `A curated selection of stays for your ${activeTopic?.name.toLowerCase() ?? "hotel"} list.`
      : fixture.purpose.type === "review" ? `A firsthand look at the ${activeTopic?.name.toLowerCase() ?? "standout"} experience at this hotel.`
        : `Hotels chosen for their standout ${activeTopic?.name.toLowerCase() ?? "hotel"} experiences.`;
  const draftingLabel = fixture.purpose.type === "destination" ? "Drafting guide"
    : fixture.purpose.type === "comparison" ? "Drafting comparison"
      : fixture.purpose.type === "list" ? "Drafting top list" : "Drafting review";
  const selectionHeading = fixture.purpose.type === "destination" ? "Hotels selected for this guide"
    : fixture.purpose.type === "comparison" ? "Hotels being compared"
      : fixture.purpose.type === "list" ? "Hotels selected for this top list" : "The hotel in this review";
  const localToday = new Date().toISOString().slice(0, 10);
  const candidates = useMemo(() => {
    const parsed = parseSearch(query);
    const scope = broad ? { ...criteria, destination: undefined } : criteria;
    const matches = parsed.query?.toLowerCase().split(/\s+/)
      .map((term) => term.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
      .filter(Boolean) ?? [];
    return searchHotels({ ...scope, topic: activeTopicId, hotelId: parsed.hotelId })
      .filter((result) => !matches.length || matches.every((term) => {
        const evidence = hotelTopics.filter((item) => item.hotelId === result.hotel.id).map((item) => item.differentiatingFact).join(" ");
        const topicName = topics.find((topic) => topic.id === result.association.topicId)?.name ?? "";
        return `${result.hotel.name} ${result.hotel.city} ${result.hotel.region} ${result.hotel.country} ${result.hotel.overview} ${topicName} ${evidence}`.toLowerCase().includes(term);
      }))
      .filter((result) => !ids.includes(result.hotel.id));
  }, [criteria, broad, query, ids, activeTopicId]);
  const hasChanges = (pending !== null && JSON.stringify(pending) !== JSON.stringify(included)) ||
    (pendingTopicId !== null && pendingTopicId !== storyTopicId);

  const editSelection = (next: string[]) => setPending(next);
  const addOrReplace = (id: string) => {
    if (fixture.purpose.type === "review") editSelection([id]);
    else if (!ids.includes(id)) editSelection([...ids, id]);
  };
  const remove = (id: string) => editSelection(ids.filter((item) => item !== id));
  const cancelChanges = () => { setPending(null); setPendingTopicId(null); };
  const saveChanges = () => {
    if (!selectionFitsTopic || !selectionMeetsContentType) return;
    if (pending !== null) setIncluded([...pending]);
    setStoryTopicId(activeTopicId);
    setPending(null);
    setPendingTopicId(null);
  };
  const toggleSaved = (id: string) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  return <div className="content-layouts-group hd-app fv-app">
    <main className="fv-shell">
      <div className="fv-preview-note" role="note"><span className="fv-note-mark" aria-hidden="true">i</span><span>{contentLayoutProvenance}</span></div>
      <header className="fv-topline">
        <div className="fv-crumb"><span className="fv-brand-dot" aria-hidden="true" /> My Content <span aria-hidden="true">/</span> {isGathering ? "Gathering hotels" : "In progress"}</div>
        <span className="fv-local-label">LOCAL PREVIEW</span>
      </header>

      <section className="fv-piece-head" aria-labelledby="fv-title">
        <div className="fv-heading-copy">
          <p className="fv-kicker">{purposeLabel.toUpperCase()} <span>·</span> {isGathering ? "GATHERING HOTELS" : isPublished ? "PUBLISHED" : "IN PROGRESS"}</p>
          <div className="fv-title-line"><h1 id="fv-title">{pageTitle}</h1><span className={`fv-status-pill ${isPublished ? "is-published" : isGathering ? "is-gathering" : ""}`}>{isPublished ? "Published" : isGathering ? "Gathering" : "Drafting"}</span></div>
          <p className="fv-deck">{isGathering ? "Gather and organize hotels for this piece." : isPublished ? "Your article is live. Its publication details are recorded here." : `Your hotels are selected. Your ${fixture.purpose.type === "destination" ? "destination guide" : fixture.purpose.type === "list" ? "top list" : fixture.purpose.type} is being drafted.`}</p>
        </div>
        <div className="fv-piece-meta">
          <div className="fv-meta-type"><span className="fv-meta-symbol" aria-hidden="true">▧</span><span><small>CONTENT TYPE</small><strong>{purposeLabel}</strong></span></div>
          <div className="fv-meta-date"><span className="fv-meta-symbol" aria-hidden="true">◷</span><span><small>PLANNED PUBLICATION</small><strong>{dateLabel(fixture.expectedDate)}</strong></span></div>
        </div>
      </section>

      <nav className="fv-stages" aria-label="Piece progress">
        <div className={`fv-stage ${isGathering ? "fv-stage-active" : "fv-stage-done"}`} aria-current={isGathering ? "step" : undefined}><span className="fv-stage-number">1</span><span>{isGathering ? "Gathering hotels" : "Hotels selected"}</span>{!isGathering && <span className="fv-stage-check" aria-hidden="true">✓</span>}</div>
        <div className={`fv-stage ${isGathering ? "" : isPublished ? "fv-stage-done" : "fv-stage-active"}`} aria-current={!isGathering && !isPublished ? "step" : undefined}><span className="fv-stage-number">2</span><strong>{draftingLabel}</strong>{isPublished && <span className="fv-stage-check" aria-hidden="true">✓</span>}</div>
        <div className={`fv-stage ${isPublished ? "fv-stage-active" : ""}`} aria-current={isPublished ? "step" : undefined}><span className="fv-stage-number">3</span><span>Published</span></div>
      </nav>

      <section className="fv-focus-banner" aria-label="What this piece covers">
        <div className="fv-focus-copy"><span>{focusBannerLabel}</span><strong>{activeTopic?.name ?? "Choose a topic"}</strong><p>{focusDescription}</p></div>
        <div className="fv-focus-count"><strong>{ids.length} {ids.length === 1 ? "hotel" : "hotels"} selected</strong></div>
      </section>

      <section className="fv-workspace">
        <div className="fv-view-head">
          <div>
            <p className="fv-kicker">{view === "included" ? "YOUR EDITORIAL SELECTION" : "DISCOVERY"}</p>
            <h2>{view === "included" ? selectionHeading : "Find a hotel to add"}</h2>
            <p>{view === "included"
              ? `Why each hotel fits your ${activeTopic?.name.toLowerCase() ?? "story"} focus.`
              : `Browse the ${broad ? "wider collection" : "Napa Valley"} collection. Selected hotels are always kept out of results.`}</p>
          </div>
          {isGathering
            ? <div className="fv-stage-actions">
              <div className="fv-view-switch" role="tablist" aria-label="Hotel workspace view">
                <button type="button" role="tab" aria-selected={view === "included"} className={view === "included" ? "is-active" : ""} onClick={() => setView("included")}>Your hotels <span>{ids.length}</span></button>
                <button type="button" role="tab" aria-selected={view === "discover"} className={view === "discover" ? "is-active" : ""} onClick={() => setView("discover")}>Find hotels <span aria-hidden="true">＋</span></button>
              </div>
              <button type="button" className="fv-stage-action" disabled={hasChanges} title={hasChanges ? "Save or cancel your selection changes before returning." : undefined} onClick={() => { setView("included"); setIsGathering(false); }}>Return to In progress</button>
            </div>
            : !isPublished && <button type="button" className="fv-stage-action" onClick={() => { setView("included"); setIsGathering(true); }}>Edit hotel selection</button>}
        </div>

        {hasChanges && <div className="fv-changes-bar" role="status">
          <span><strong>Selection changed</strong> · {selectionFitsTopic && selectionMeetsContentType ? "Review and save to apply these changes." : "Choose hotels that match the story topic and content type before saving."}</span>
          <div><button type="button" className="fv-cancel" onClick={cancelChanges}>Cancel</button><button type="button" className="fv-save" disabled={!selectionFitsTopic || !selectionMeetsContentType} onClick={saveChanges}>Save changes</button></div>
        </div>}
        {view === "included" ? <div className="fv-included-view">
           {selected.length ? <div className="fv-hotel-list">
           {selected.map((hotel, index) => <HotelCard key={hotel.id} hotel={hotel} included index={index} saved={saved.includes(hotel.id)} onSave={() => toggleSaved(hotel.id)} onRemove={isGathering ? () => remove(hotel.id) : undefined} focusTopicId={activeTopicId} />)}
           </div> : <div className="fv-empty-included"><span className="fv-empty-icon" aria-hidden="true">＋</span><div><strong>No hotels selected yet</strong><p>{isGathering ? "Explore the Napa Valley collection to find stays for this piece." : "Hotels can only be added while gathering your selection."}</p></div>{isGathering && <button type="button" onClick={() => setView("discover")}>Find hotels</button>}</div>}
           {isGathering && <button type="button" className="fv-add-another" onClick={() => setView("discover")}><span aria-hidden="true">＋</span>{fixture.purpose.type === "review" ? "Replace hotel" : "Find another hotel"}<small>Browse distinct stays for this piece</small></button>}
        </div> : <div className="fv-discover-view">
          <div className="fv-search-panel">
            <label className="fv-search-label" htmlFor="fv-search">Search stays or editorial themes</label>
            <div className="fv-search-wrap"><span aria-hidden="true" className="fv-search-icon">⌕</span><input id="fv-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “farm dining” or a hotel name" /><button type="button" aria-label="Clear search" onClick={() => setQuery("")} disabled={!query}>Clear</button></div>
            <div className="fv-filter-row">
              <label><span>Destination</span><select value={criteria.destination ?? ""} onChange={(event) => { setCriteria((c) => ({ ...c, destination: event.target.value || undefined })); if (event.target.value) setBroad(false); }}>
                <option value="">All destinations</option>{destinations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select></label>
              <label><span>Topic for this piece</span><select value={activeTopicId} onChange={(event) => {
                const nextTopicId = event.target.value;
                setPendingTopicId(nextTopicId === storyTopicId ? null : nextTopicId);
                setQuery("");
              }}>
                {topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select></label>
              <span className="fv-scope-chip"><i aria-hidden="true" />{broad ? "All destinations" : destinations.find((d) => d.id === (criteria.destination ?? "napa-valley"))?.name ?? "All destinations"}</span>
            </div>
          </div>
          <div className="fv-results-heading"><div><strong>{candidates.length} {candidates.length === 1 ? "stay" : "stays"}</strong><span> to explore</span></div><span>Not yet in this piece</span></div>
          {candidates.length ? <div className="fv-candidate-list">{candidates.map((result, index) =>
             <HotelCard key={result.hotel.id} hotel={result.hotel} resultIndex={index} saved={saved.includes(result.hotel.id)} onSave={() => toggleSaved(result.hotel.id)} onAdd={() => addOrReplace(result.hotel.id)} review={fixture.purpose.type === "review"} focusTopicId={activeTopicId} />
          )}</div> : <div className="fv-empty-candidates">
            <span className="fv-empty-icon" aria-hidden="true">⌕</span><strong>No unselected stays match this search</strong>
            <p>Try another topic or destination. Your selection will stay unchanged.</p>
            <button type="button" onClick={() => { setQuery(""); setCriteria({ topic: undefined, destination: "napa-valley" }); setBroad(false); }}>Clear search and filters</button>
          </div>}
          {!broad && <div className="fv-broaden"><div><strong>Looking beyond Napa Valley?</strong><span>Expand discovery to see stays in other destinations.</span></div><button type="button" onClick={() => { setBroad(true); setCriteria((c) => ({ ...c, destination: undefined })); }}>Search all destinations <span aria-hidden="true">→</span></button></div>}
          {broad && <button type="button" className="fv-scope-return" onClick={() => { setBroad(false); setCriteria((c) => ({ ...c, destination: "napa-valley" })); }}>← Return to Napa Valley search</button>}
          <button type="button" className="fv-back-selection" onClick={() => setView("included")}>← Back to your hotels</button>
        </div>}
      </section>

      <footer className="fv-foot"><span>Curacity <i>·</i> Editorial workspace</span><span>Illustrative prototype data</span></footer>
      <div className="fv-publish-rail">
         <span><strong>{isGathering ? "Gathering hotels" : isPublished ? "Published" : "In progress"}</strong><small>{isGathering ? "Add and adjust hotels here. Start drafting when the selection is ready." : isPublished ? `${publishedUrl} · Published ${dateLabel(actualPublicationDate)}` : "When your article is live, record its URL and publication date."}</small></span>
         {isGathering
           ? <button className="fv-publish-next" type="button" disabled={hasChanges || !selectionMeetsContentType || !selectionFitsTopic} onClick={() => { setIsGathering(false); setView("included"); }}>Start drafting <span aria-hidden="true">→</span></button>
           : !isPublished && <button className="fv-publish-next fv-mark-published" type="button" onClick={() => setShowPublication(true)}>Mark as published</button>}
       </div>
       {showPublication && <div className="fv-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowPublication(false); }}>
         <section className="fv-publication-dialog" role="dialog" aria-modal="true" aria-labelledby="fv-publication-title">
           <button type="button" className="fv-modal-close" aria-label="Close publication form" onClick={() => setShowPublication(false)}>×</button>
           <p className="fv-kicker">FINAL STAGE</p><h2 id="fv-publication-title">Record the published article</h2>
           <p>Mark this piece Published once it is live. The content type and selected hotels are carried forward.</p>
           <form onSubmit={(event) => { event.preventDefault(); setIsPublished(true); setShowPublication(false); setIsGathering(false); setView("included"); }}>
             <label>Public article URL<input type="url" required value={publishedUrl} onChange={(event) => setPublishedUrl(event.target.value)} placeholder="https://publisher.example/story" /></label>
             <label>Actual publication date<input type="date" required max={localToday} value={actualPublicationDate} onChange={(event) => setActualPublicationDate(event.target.value)} /></label>
             <button type="submit" className="fv-stage-action">Confirm publication</button>
           </form>
         </section>
       </div>}
    </main>
  </div>;
}

function HotelCard({ hotel, included = false, resultIndex = 0, index = 0, saved, onSave, onAdd, onRemove, review = false, focusTopicId }: {
  hotel: typeof hotels[number];
  included?: boolean;
  resultIndex?: number;
  index?: number;
  saved: boolean;
  onSave: () => void;
  onAdd?: () => void;
  onRemove?: () => void;
  review?: boolean;
  focusTopicId: string;
}) {
  const location = [hotel.city, hotel.region].filter((part, i, all) => all.indexOf(part) === i).join(", ");
  const associations = hotelTopics.filter((item) => item.hotelId === hotel.id).sort((a, b) =>
    a.topicId === focusTopicId ? -1 : b.topicId === focusTopicId ? 1 : 0,
  ).slice(0, 2);
  const topicNames = associations.map((association) => topics.find((topic) => topic.id === association.topicId)?.name).filter(Boolean);
  const focusAssociation = associations.find((association) => association.topicId === focusTopicId);
  const focusTopicName = topics.find((topic) => topic.id === focusTopicId)?.name ?? "story topic";
  const image = associations[0]?.featuredImage ?? hotel.primaryImage;
  const card = <article className={`fv-hotel-card ${included ? "fv-included-card" : "fv-candidate-card"}`} data-testid={included ? "included-hotel" : "candidate-hotel"} data-hotel-id={hotel.id}>
    <div className="fv-card-photo">
      <img src={image} alt="" />
      <span className="fv-photo-index">{String(included ? index + 1 : resultIndex + 1).padStart(2, "0")}</span>
      <button type="button" className={`fv-heart ${saved ? "is-saved" : ""}`} aria-label={`${saved ? "Remove bookmark for" : "Bookmark"} ${hotel.name}`} aria-pressed={saved} onClick={onSave}><span aria-hidden="true">{saved ? "♥" : "♡"}</span></button>
    </div>
    <div className="fv-card-copy">
      <div className="fv-card-title-line"><div><h3>{hotel.name}</h3><p className="fv-location">{location}</p></div>
      </div>
      {topicNames.length > 0 && <div className="fv-topic-tags">{topicNames.map((name) => <span key={name}>{name}</span>)}</div>}
       {focusAssociation
          ? <p className="fv-fact" key={focusAssociation.topicId}><span>WHY IT FITS · {focusTopicName}</span><strong>{focusAssociation.differentiatingFact}</strong></p>
         : included && <p className="fv-fact fv-topic-mismatch"><span>DOES NOT MATCH {focusTopicName.toUpperCase()}</span>Choose a different story topic or replace this hotel.</p>}
      <div className="fv-card-actions">
         {!included ? <button type="button" className="fv-add-button" aria-label={review ? `Replace with ${hotel.name}` : `Add ${hotel.name} to piece`} onClick={onAdd}>{review ? "Replace hotel" : "Add to piece"} <span aria-hidden="true">＋</span></button>
           : onRemove && <button type="button" className="fv-remove-button" aria-label={`Remove ${hotel.name} from piece`} onClick={onRemove}><span aria-hidden="true">−</span> Remove from this piece</button>}
        {!included && <span className="fv-card-context">Illustrative hotel profile</span>}
      </div>
    </div>
  </article>;
  return card;
}
