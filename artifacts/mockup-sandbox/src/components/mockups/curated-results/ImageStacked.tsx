import { useState } from "react";
import { fixtures } from "./_fixtures";
import "./_image-stacked.css";

const timing: Record<string, { claim: string; publication: string }> = {
  "mercer-house:fine-dining": { claim: "Nov 2, 2026", publication: "Nov 6–13, 2026" },
  "mercer-house:architecture": { claim: "Nov 3, 2026", publication: "Nov 7–13, 2026" },
  "hudson-sanctuary:wellness": { claim: "Nov 4, 2026", publication: "Nov 8–13, 2026" },
  "cypress-overlook:adventure": { claim: "Nov 5, 2026", publication: "Nov 9–13, 2026" },
};

export default function ImageStacked() {
  const [topic, setTopic] = useState("");
  const [destination, setDestination] = useState("");
  const [claimed, setClaimed] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const topics = Array.from(new Map(fixtures.map((item) => [item.topic.id, item.topic])).values());
  const places = Array.from(new Set(fixtures.map((item) => item.hotel.city)));
  const visible = fixtures.filter((item) => (!topic || item.topic.id === topic) && (!destination || item.hotel.city === destination));

  function toggleInterest(id: string, name: string) {
    const removing = claimed.includes(id);
    setClaimed((current) => removing ? current.filter((item) => item !== id) : [...current, id]);
    setFeedback(removing ? `Interest removed for ${name}.` : `Interest noted for ${name}. This is a preview only.`);
  }

  function reset() {
    setTopic("");
    setDestination("");
  }

  return <main className="cr-stack">
    <header className="crs-header">
      <img src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
      <span>Publisher workspace</span>
    </header>
    <section className="crs-intro">
      <p className="crs-eyebrow">CURATED OPPORTUNITIES <i /></p>
      <h1>Stories worth pursuing.</h1>
      <p>Hotel stays with a distinct point of view, ready to explore.</p>
    </section>
    <section className="crs-refine" aria-label="Optional result filters">
      <div><strong>Refine your search</strong><span>Or browse every opportunity.</span></div>
      <label>Topic<select aria-label="Filter by topic" value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">All topics</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Destination<select aria-label="Filter by destination" value={destination} onChange={(event) => setDestination(event.target.value)}><option value="">All destinations</option>{places.map((place) => <option key={place}>{place}</option>)}</select></label>
      <button type="button" onClick={reset} disabled={!topic && !destination}>Reset</button>
    </section>
    <div className="crs-results-meta"><strong>{visible.length} {visible.length === 1 ? "opportunity" : "opportunities"}</strong><span>Each hotel and topic has its own dates.</span></div>
    {visible.length ? <div className="crs-grid" aria-live="polite">
      {visible.map((item) => {
        const id = `${item.hotel.id}:${item.topic.id}`;
        const dates = timing[id];
        const isClaimed = claimed.includes(id);
        const location = [item.hotel.city, item.hotel.region].filter(Boolean).join(", ");
        return <article className="crs-card" key={id}>
          <div className="crs-image">
            {failedImages.includes(id) ? <div className="crs-image-fallback" role="img" aria-label={`${item.topic.name} image unavailable`}>{item.topic.name}</div> : <img src={item.association.featuredImage} alt={`Illustrative ${item.topic.name.toLowerCase()} scene at ${item.hotel.name}`} onError={() => setFailedImages((current) => [...current, id])} />}
            <span>{location}</span>
          </div>
          <div className="crs-card-copy">
            <p className="crs-topic">{item.topic.name}</p>
            <h2>{item.hotel.name}</h2>
            <p className="crs-special"><span>What stands out</span>{item.association.differentiatingFact}</p>
            <div className="crs-dates">
              <div><span>Claim interest by</span><strong>{dates.claim}</strong></div>
              <div><span>Expected publication</span><strong>{dates.publication}</strong></div>
            </div>
            <button className={`crs-claim${isClaimed ? " is-active" : ""}`} type="button" aria-pressed={isClaimed} aria-label={`${isClaimed ? "Remove interest in" : "Claim interest in"} ${item.topic.name} at ${item.hotel.name}`} onClick={() => toggleInterest(id, `${item.topic.name} at ${item.hotel.name}`)}>
              {isClaimed ? "Interest noted" : "Claim interest"} <span aria-hidden="true">{isClaimed ? "✓" : "→"}</span>
            </button>
          </div>
        </article>;
      })}
    </div> : <div className="crs-empty"><h2>No opportunities in this mix.</h2><p>Try another topic or destination.</p><button type="button" onClick={reset}>Show all opportunities</button></div>}
    <p className="crs-live" role="status" aria-live="polite">{feedback}</p>
    <footer className="crs-footnote">Illustrative hotel details, topic associations, images, and dates. Claim-interest selections in this preview do not reserve a hotel or create a commitment.</footer>
  </main>;
}
