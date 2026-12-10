import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import "./_group.css";
import "./Overview.css";
import { napaDestinationGuide } from "./_shared/fixtures";
import { destinations, hotels, hotelTopics, topics } from "./_shared/catalog";
import type { SearchCriteria } from "./_shared/catalog";
import type { ContentType } from "./_shared/contentModel";
import { searchHotels } from "./_shared/search";

const dateText = (value: string) =>
  new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
const purposeLabels: Record<string, string> = {
  destination: "Destination Guide", review: "Hotel Review", list: "Curated List",
  comparison: "Hotel Comparison", other: "Other",
};

export function Overview() {
  const scenario = new URLSearchParams(window.location.search).get("scenario");
  const seed = scenario === "review"
    ? { ...napaDestinationGuide, purpose: { type: "review" as const, other: "" }, hotelIds: ["vale-estate"] }
    : scenario === "list"
      ? { ...napaDestinationGuide, purpose: { type: "list" as const, other: "" } }
      : napaDestinationGuide;
  const initialPurpose: ContentType = scenario === "review" ? "review" : scenario === "list" ? "list" : "destination";
  const [purpose, setPurpose] = useState<ContentType>(initialPurpose);
  const [hotelIds, setHotelIds] = useState<string[]>(seed.hotelIds);
  const [committedPurpose, setCommittedPurpose] = useState<ContentType>(initialPurpose);
  const [committedHotelIds, setCommittedHotelIds] = useState<string[]>(seed.hotelIds);
  const [saved, setSaved] = useState<string[]>([]);
  const [destination, setDestination] = useState("napa-valley");
  const [topic, setTopic] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [publicationOpen, setPublicationOpen] = useState(false);
  const [publicationMessage, setPublicationMessage] = useState("");
  const [publicationUrl, setPublicationUrl] = useState("");
  const [publicationDate, setPublicationDate] = useState("");

  const selected = useMemo(
    () => hotelIds.map((id) => hotels.find((hotel) => hotel.id === id)).filter((hotel): hotel is typeof hotels[number] => Boolean(hotel)),
    [hotelIds],
  );
  const candidates = useMemo(() => {
    const criteria: SearchCriteria = {
      ...(destination ? { destination } : {}),
      ...(topic ? { topic } : {}),
      ...(query.trim() ? { query: query.trim() } : {}),
    };
    return searchHotels(criteria).filter(({ hotel }) => !hotelIds.includes(hotel.id));
  }, [destination, topic, query, hotelIds]);
  const isReview = purpose === "review";
  const canSave = purpose !== "review" || selected.length === 1;
  const pieceCountIssue = purpose === "list" || purpose === "comparison" ? selected.length < 2 : selected.length < 1;
  const pending = editing;

  const beginEdit = () => setEditing(true);
  const discardEdit = () => {
    setHotelIds([...committedHotelIds]);
    setPurpose(committedPurpose);
    setEditing(false);
  };
  const saveSelection = () => {
    if (!canSave || pieceCountIssue) return;
    setCommittedHotelIds([...hotelIds]);
    setCommittedPurpose(purpose);
    setEditing(false);
  };
  const addHotel = (id: string) => {
    if (hotelIds.includes(id)) return;
    setHotelIds((current) => isReview ? [id] : [...current, id]);
    setEditing(true);
  };
  const removeHotel = (id: string) => {
    setHotelIds((current) => current.filter((item) => item !== id));
    setEditing(true);
  };
  const factFor = (hotelId: string) => {
    const associations = hotelTopics.filter((item) => item.hotelId === hotelId);
    const preferred = associations.find((item) => item.topicId === topic) ?? associations[0];
    return preferred;
  };
  const hotelPhoto = (hotelId: string) => factFor(hotelId)?.featuredImage ?? hotels.find((hotel) => hotel.id === hotelId)?.primaryImage ?? "";
  const broaden = () => {
    setDestination("");
    setTopic("");
    setQuery("");
  };
  const previewPublication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPublicationMessage("Preview only. Nothing has been published or changed.");
  };

  return <div className="content-layouts-group hd-app overview-app">
    <div className="overview-topline"><span className="overview-brand">curacity<span>.</span></span><span>Publisher workspace</span><span className="overview-prototype">Illustrative workspace</span></div>
    <main className="overview-page">
      <div className="overview-provenance" role="note"><span className="overview-note-mark" aria-hidden="true">i</span><span>Fictional hotel names, details and photography are for prototype exploration.</span></div>

      <section className="overview-intro" aria-labelledby="piece-title">
        <div className="overview-intro-copy">
          <p className="overview-kicker">My Content <span>/</span> In progress</p>
          <h1 id="piece-title">{purposeLabels[purpose] ?? "Editorial piece"}</h1>
          <p className="overview-lede">A Napa Valley guide shaped around thoughtful stays, working landscapes and the places that bring them to life.</p>
        </div>
        <div className="overview-date"><span>Planned publication</span><strong>{dateText(napaDestinationGuide.expectedDate)}</strong><small>Friday, October 30, 2026</small></div>
      </section>

      <nav className="overview-stages" aria-label="Piece workflow">
        <div className="overview-stage"><span className="overview-stage-number">01</span><span>Gathering hotels</span></div>
        <div className="overview-stage active" aria-current="step"><span className="overview-stage-number">02</span><span>In progress</span></div>
        <div className="overview-stage"><span className="overview-stage-number">03</span><span>Published</span></div>
      </nav>

      <section className="overview-piece-meta" aria-label="Piece details">
        <div><span className="overview-meta-label">Content type</span>
          <label className="overview-select-wrap"><span className="overview-sr-only">Content type</span>
            <select value={purpose} onChange={(event) => { setPurpose(event.target.value as ContentType); setEditing(true); }}>
              <option value="destination">Destination Guide</option><option value="review">Hotel Review</option>
              <option value="list">Curated List</option><option value="comparison">Hotel Comparison</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>
        <p className="overview-type-help">{purpose === "review" ? "One hotel is selected for this review." : purpose === "list" || purpose === "comparison" ? "Choose at least two hotels for this format." : "A focused guide to the stay and its sense of place."}</p>
        {pending && <span className="overview-unsaved">Selection changes not saved</span>}
      </section>

      <section className="overview-included" aria-labelledby="included-title">
        <div className="overview-section-heading">
          <div><p className="overview-kicker">The piece</p><h2 id="included-title">Included hotels <span>{selected.length}</span></h2>
            <p>These stays anchor your story. Save edits explicitly when your selection is ready.</p></div>
          {!pending && <button className="overview-outline-button" type="button" onClick={beginEdit}>Edit selection</button>}
        </div>
        {pieceCountIssue && <p className="overview-inline-alert" role="status">{purpose === "review" ? "A Hotel Review needs exactly one included hotel." : "This format needs at least two included hotels."}</p>}
        {selected.length ? <div className="overview-hotel-list">
          {selected.map((hotel, index) => {
            const fact = factFor(hotel.id);
            const factTopic = topics.find((item) => item.id === fact?.topicId);
            const bookmarked = saved.includes(hotel.id);
            return <article className={`overview-hotel-card ${index === 0 ? "overview-hotel-card-featured" : ""}`} key={hotel.id} data-testid="included-hotel" data-hotel-id={hotel.id}>
              <div className="overview-hotel-photo-wrap">
                <img className="overview-hotel-photo" src={hotelPhoto(hotel.id)} alt={`Illustrative scene representing ${hotel.name}`} />
                <span className="overview-photo-label">Included in this piece</span>
                <button type="button" className={`overview-heart ${bookmarked ? "is-saved" : ""}`} aria-pressed={bookmarked} aria-label={`${bookmarked ? "Remove bookmark for" : "Save"} ${hotel.name}`} onClick={() => setSaved((current) => current.includes(hotel.id) ? current.filter((id) => id !== hotel.id) : [...current, hotel.id])}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.7c0 4.1-8.8 10-8.8 10s-8.8-5.9-8.8-10A4.5 4.5 0 0 1 12 6.2a4.5 4.5 0 0 1 8.8 2.5Z" /></svg>
                </button>
                {pending && <button type="button" className="overview-remove" aria-label={`Remove ${hotel.name} from piece`} onClick={() => removeHotel(hotel.id)}>Remove</button>}
              </div>
              <div className="overview-hotel-copy">
                <div className="overview-hotel-title-row"><div><span className="overview-hotel-location">{hotel.city}, {hotel.region}</span><h3>{hotel.name}</h3></div><span className="overview-place-index">0{index + 1}</span></div>
                {fact && <div className="overview-hotel-fact"><span>{factTopic?.name ?? "Story detail"}</span><p>{fact.differentiatingFact}</p></div>}
                <details className="overview-hotel-context"><summary>About this hotel</summary><p>{hotel.overview}</p></details>
              </div>
            </article>;
          })}
        </div> : <div className="overview-empty-included"><strong>No hotels included yet</strong><p>Choose a stay below to shape this piece. Your current selection remains unchanged until you save.</p></div>}

        {pending && <div className="overview-save-bar" role="group" aria-label="Save selection changes">
          <span>Review the selection, then save or undo your edits.</span>
          <div><button type="button" className="overview-text-button" onClick={discardEdit}>Cancel</button><button type="button" className="overview-primary-button" disabled={!canSave || pieceCountIssue} onClick={saveSelection}>Save changes</button></div>
        </div>}
      </section>

      <section className="overview-discovery" aria-labelledby="discovery-title">
        <div className="overview-discovery-heading"><div><p className="overview-kicker">Explore the collection</p><h2 id="discovery-title">Find another stay</h2><p>Search stays to consider for this piece. Your included hotels stay in place while you browse.</p></div><span className="overview-results-count">{candidates.length} {candidates.length === 1 ? "stay" : "stays"}</span></div>
        <div className="overview-search-controls">
          <label className="overview-search-field"><span className="overview-sr-only">Search hotels by name or place</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.4 4.4" /></svg><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try a hotel, place or idea" /></label>
          <label className="overview-filter-field"><span>Destination</span><select value={destination} onChange={(event) => setDestination(event.target.value)}><option value="">All destinations</option>{destinations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label className="overview-filter-field"><span>Topic</span><select value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">All topics</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </div>
        <div className="overview-scope-row"><span className="overview-scope"><span aria-hidden="true" /> Searching {destination ? destinations.find((item) => item.id === destination)?.name : "all destinations"}</span>
          {destination && <button type="button" className="overview-text-button" onClick={broaden}>Broaden search to all destinations</button>}
        </div>
        {candidates.length ? <div className="overview-candidate-list">
          {candidates.map(({ hotel, association, topic: resultTopic }) => <article className="overview-candidate-card" key={hotel.id} data-testid="candidate-hotel" data-hotel-id={hotel.id}>
            <div className="overview-candidate-image">
              <img src={association.featuredImage || hotel.primaryImage} alt={`Illustrative scene for ${hotel.name}`} />
              <button type="button" className={`overview-heart ${saved.includes(hotel.id) ? "is-saved" : ""}`} aria-pressed={saved.includes(hotel.id)} aria-label={`${saved.includes(hotel.id) ? "Remove bookmark for" : "Save"} ${hotel.name}`} onClick={() => setSaved((current) => current.includes(hotel.id) ? current.filter((id) => id !== hotel.id) : [...current, hotel.id])}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" /></svg>
              </button>
            </div>
            <div className="overview-candidate-info"><span className="overview-hotel-location">{hotel.city}, {hotel.region}</span><h3>{hotel.name}</h3><span className="overview-candidate-topic">{resultTopic.name}</span><p>{association.differentiatingFact}</p></div>
            <button type="button" className="overview-add-button" aria-label={isReview && selected.length ? `Replace with ${hotel.name}` : `Add ${hotel.name} to piece`} onClick={() => addHotel(hotel.id)}>{isReview && selected.length ? "Replace selected hotel" : "Add to piece"}<span aria-hidden="true">+</span></button>
          </article>)}
        </div> : <div className="overview-no-results"><span className="overview-no-results-mark" aria-hidden="true">⌕</span><div><strong>No stays found in this search</strong><p>Try another search term, clear a topic, or broaden your destination.</p></div>{destination && <button type="button" className="overview-outline-button" onClick={broaden}>Search all destinations</button>}</div>}
      </section>

      <section className="overview-history">
        <details><summary><span><span className="overview-kicker">Earlier selection</span><strong>Original plan and history</strong></span><span className="overview-history-date">Started June 15, 2026</span></summary>
          <div className="overview-history-body"><p>This piece began with The Vale Estate and Juniper Farm Lodge. Your current edits are separate until saved.</p><ol><li><span>Gathering hotels</span><time>Jun 15, 2026 · 9:00 AM</time></li><li><span>Moved to In progress</span><time>Jun 15, 2026 · 9:15 AM</time></li></ol></div>
        </details>
      </section>

      <footer className="overview-footer">
        <div><p className="overview-kicker">Ready when you are</p><strong>Keep shaping the story, or record it once it is live.</strong></div>
        <button type="button" className="overview-primary-button" onClick={() => { setPublicationMessage(""); setPublicationOpen(true); }}>Record publication</button>
      </footer>
      {publicationOpen && <div className="overview-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPublicationOpen(false); }}>
        <section className="overview-publication-dialog" role="dialog" aria-modal="true" aria-labelledby="publication-title">
          <button type="button" className="overview-dialog-close" aria-label="Close publication preview" onClick={() => setPublicationOpen(false)}>×</button>
          <p className="overview-kicker">Local preview only</p><h2 id="publication-title">Record publication details</h2>
          <p>Enter the live article details to preview the publication step. This sandbox will not publish, save to an account or change the piece status.</p>
          <form onSubmit={previewPublication}>
            <label>Published article URL<input type="url" required value={publicationUrl} onChange={(event) => setPublicationUrl(event.target.value)} placeholder="https://…" /></label>
            <label>Publication date<input type="date" required value={publicationDate} onChange={(event) => setPublicationDate(event.target.value)} /></label>
            {publicationMessage && <p className="overview-publication-message" role="status">{publicationMessage}</p>}
            <div className="overview-dialog-actions"><button type="button" className="overview-outline-button" onClick={() => setPublicationOpen(false)}>Cancel</button><button type="submit" className="overview-primary-button">Preview only</button></div>
          </form>
        </section>
      </div>}
    </main>
  </div>;
}

export default Overview;
