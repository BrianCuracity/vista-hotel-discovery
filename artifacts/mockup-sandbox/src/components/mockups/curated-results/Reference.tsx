import { useState } from "react";
import { DiscoveryImage, Header, PhotoSaveButton } from "./_ReferenceComponents";
import { UniversalSearch, type SearchCriteria } from "./_ReferenceSearch";
import { fixtures } from "./_fixtures";
import "./_group.css";
import "./_reference.css";

/** Real Header, UniversalSearch and ResultCard snapshots; only routing/history/catalog adapters are local. */
export default function Reference() {
  const [criteria, setCriteria] = useState<SearchCriteria>({});
  const [saved, setSaved] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const visible = fixtures.filter((f) =>
    (!criteria.topic || f.topic.id === criteria.topic) &&
    (!criteria.destination || f.hotel.city === criteria.destination) &&
    (!criteria.hotelId || f.hotel.id === criteria.hotelId) &&
    (!criteria.query || `${f.hotel.name} ${f.hotel.city} ${f.topic.name}`.toLowerCase().includes(criteria.query.toLowerCase()))
  );
  const navigate = () => setStatus("Reference only · navigation stays in this extracted snapshot.");
  return <div className="hd-app" onClickCapture={(event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      event.preventDefault();
      navigate();
    }
  }}>
    <aside style={{ padding: "10px 24px", background: "var(--indigo-light)", fontSize: 12 }}>
      Reference · current-results sample · sandbox-only state
    </aside>
    <Header savedCount={saved.length} navigate={navigate} />
    <main className="hd-shell cr-reference">
      <header className="hd-page-head">
        <button className="hd-breadcrumb" onClick={navigate}>← Back to discovery</button>
        <p className="hd-eyebrow">The Curacity field guide</p>
        <h1>{fixtures.find((f) => f.topic.id === criteria.topic)?.topic.name || criteria.destination || criteria.query || "Discover exceptional hotels"}</h1>
      </header>
      <div className="hd-results-search"><UniversalSearch onSearch={setCriteria} /></div>
      <div className="hd-filterbar" aria-label="Refine your search">
        <span className="hd-filter-label">Refine</span>
        <select className="hd-filter-select" aria-label="Filter by topic" value={criteria.topic ?? ""} onChange={(e) => setCriteria({ ...criteria, topic: e.target.value || undefined })}>
          <option value="">All topics</option>
          {fixtures.map((f) => <option key={f.topic.id} value={f.topic.id}>{f.topic.name}</option>)}
        </select>
        <select className="hd-filter-select" aria-label="Filter by destination" value={criteria.destination ?? ""} onChange={(e) => setCriteria({ ...criteria, destination: e.target.value || undefined })}>
          <option value="">All destinations</option>
          {[...new Set(fixtures.map((f) => f.hotel.city))].map((city) => <option key={city}>{city}</option>)}
        </select>
        <label className="hd-coverage-filter"><input type="checkbox" disabled /> Hide hotels in active or published content</label>
        {(criteria.query || criteria.topic || criteria.destination || criteria.hotelId) && <button className="hd-filter-clear" onClick={() => setCriteria({})}>Clear filters ×</button>}
      </div>
      <div className="hd-results-meta" role="status"><strong>{visible.length} story angles</strong><span>Editorial discovery · no booking listings</span></div>
      {visible.length ? <div className="cr-reference-cards">
        {visible.map(({ hotel, topic, association }) => {
          const location = [hotel.city, hotel.region, hotel.country].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
          return <article className="cr-reference-card" key={`${hotel.id}:${topic.id}`}>
            <div className="cr-reference-photo">
              <button className="cr-reference-photo-open" onClick={navigate} aria-label={`View ${hotel.name}`}>
                <DiscoveryImage src={association.featuredImage} alt={`Illustrative ${topic.name} experience at ${hotel.name}`} fallbackLabel={`${topic.name} image unavailable`} />
              </button>
              <PhotoSaveButton hotelName={hotel.name} saved={saved.includes(hotel.id)}
                onSave={() => setSaved((old) => old.includes(hotel.id) ? old.filter((id) => id !== hotel.id) : [...old, hotel.id])} />
            </div>
            <div className="cr-reference-copy">
              <span className="cr-reference-topic">{topic.name}</span>
              <h2><button onClick={navigate}>{hotel.name}</button></h2>
              <p className="cr-reference-location">{location} · {hotel.facts.propertyType}</p>
              <div className="cr-reference-angle">
                <span>Standout for this topic</span>
                <p>{association.differentiatingFact}</p>
              </div>
            </div>
          </article>;
        })}
      </div> : <div className="hd-empty"><h2>No hotels on this trail yet.</h2><button className="hd-primary-button" onClick={() => setCriteria({})}>Clear filters</button></div>}
      <p role="status" aria-live="polite">{status}</p>
    </main>
  </div>;
}
