import { useState } from "react";
import { fixtures } from "./_fixtures";
import "./_group.css";
import "./_curated.css";

const opportunityTiming = {
  "mercer-house:fine-dining": { claimBy: "Nov 2, 2026", publication: "Nov 6–13, 2026" },
  "mercer-house:architecture": { claimBy: "Nov 3, 2026", publication: "Nov 7–13, 2026" },
  "hudson-sanctuary:wellness": { claimBy: "Nov 4, 2026", publication: "Nov 8–13, 2026" },
  "cypress-overlook:adventure": { claimBy: "Nov 5, 2026", publication: "Nov 9–13, 2026" },
} as const;

export default function Curated() {
  const [topic, setTopic] = useState("");
  const [destination, setDestination] = useState("");
  const [interested, setInterested] = useState<string[]>([]);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");

  const topics = Array.from(new Map(fixtures.map(({ topic: item }) => [item.id, item])).values());
  const destinations = Array.from(new Map(fixtures.map(({ hotel }) => [hotel.city, hotel.city])).values());
  const visible = fixtures.filter(({ hotel, topic: item }) =>
    (!topic || item.id === topic) && (!destination || hotel.city === destination)
  );

  function toggleInterest(id: string, hotelName: string, topicName: string) {
    const wasInterested = interested.includes(id);
    setInterested((current) => wasInterested
      ? current.filter((item) => item !== id)
      : [...current, id]);
    setFeedback(wasInterested
      ? `Interest removed for ${topicName} at ${hotelName}.`
      : `Interest noted for ${topicName} at ${hotelName}. This selection lasts for this session only.`);
  }

  function resetFilters() {
    setTopic("");
    setDestination("");
  }

  return (
    <main className="curated-proposal">
      <header className="cr-header">
        <div className="cr-brand">
          <img src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
          <span className="cr-brand-divider" aria-hidden="true" />
          <span className="cr-brand-caption">Publisher field guide</span>
        </div>
        <div className="cr-session">Publisher workspace</div>
      </header>

        <section className="cr-intro" aria-labelledby="cr-title">
        <p className="cr-eyebrow"><span>Curated opportunities</span><span className="cr-eyebrow-rule" /></p>
        <div className="cr-intro-main">
          <div>
            <h1 id="cr-title">Stories worth pursuing.</h1>
          <p className="cr-intro-copy">Distinctive hotel stays, selected for the detail that makes each one worth covering.</p>
          </div>
        </div>
      </section>

      <section className="cr-controls" aria-label="Refine curated opportunities">
        <div className="cr-control-heading">
          <span className="cr-control-title">A little more specific?</span>
          <span>Optional filters. Start with the full list.</span>
        </div>
        <div className="cr-filter-fields">
          <label className="cr-select-wrap">
            <span>Topic</span>
            <select value={topic} onChange={(event) => setTopic(event.target.value)} aria-label="Filter by topic">
              <option value="">Every topic</option>
              {topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="cr-select-wrap">
            <span>Destination</span>
            <select value={destination} onChange={(event) => setDestination(event.target.value)} aria-label="Filter by destination">
              <option value="">Everywhere</option>
              {destinations.map((place) => <option key={place} value={place}>{place}</option>)}
            </select>
          </label>
          <button type="button" className="cr-reset" onClick={resetFilters} disabled={!topic && !destination}>Reset</button>
        </div>
      </section>

      <p className="cr-basis">Each hotel and topic pairing has its own interest deadline and expected publication window.</p>

      <div className="cr-results-bar">
        <p><strong>{visible.length.toString().padStart(2, "0")}</strong> {visible.length === 1 ? "opportunity" : "opportunities"} <span>·</span> Curated for editorial fit</p>
        <p className="cr-results-assist">Compare what stands out, claim-by dates, and publication windows.</p>
      </div>

      <div className="cr-results" aria-live="polite">
        {visible.map((result) => {
          const id = `${result.hotel.id}:${result.topic.id}`;
           const timing = opportunityTiming[id as keyof typeof opportunityTiming];
          const location = [result.hotel.city, result.hotel.region, result.hotel.country]
            .filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
          const isInterested = interested.includes(id);
          return (
            <article className="cr-card" key={id}>
              <div className="cr-image-frame">
                {failedImages.includes(id) ? <div className="cr-image-error" role="img" aria-label={`${result.topic.name} illustrative image unavailable`}>Illustrative {result.topic.name.toLowerCase()} image unavailable</div> : <img
                  src={result.association.featuredImage}
                  alt={`Illustrative ${result.topic.name.toLowerCase()} scene for ${result.hotel.name}`}
                  loading="lazy"
                  onError={() => setFailedImages((old) => [...old, id])}
                />}
              </div>
              <div className="cr-card-body">
                <div className="cr-card-kicker">
                  <span className="cr-topic">{result.topic.name}</span>
                  <span className="cr-place">{result.hotel.city}</span>
                </div>
                <h2>{result.hotel.name}</h2>
                <p className="cr-location">{location} <span>·</span> {result.hotel.facts.propertyType}</p>
                <div className="cr-angle">
                  <span className="cr-angle-label">What stands out</span>
                  <p>{result.association.differentiatingFact}</p>
                </div>

                <div className="cr-timing" aria-label={`Claim interest by ${timing.claimBy}; expected publication ${timing.publication}`}>
                  <div className="cr-claim-date">
                    <span>Claim interest by</span>
                    <strong>{timing.claimBy}</strong>
                  </div>
                  <div className="cr-pub-date">
                    <span>Expected publication</span>
                    <strong>{timing.publication}</strong>
                  </div>
                </div>
                <div className="cr-interest-area">
                  <button
                    type="button"
                    className={`cr-interest${isInterested ? " is-selected" : ""}`}
                    aria-label={isInterested
                      ? `Remove interest in ${result.topic.name} at ${result.hotel.name}`
                      : `Claim interest in ${result.topic.name} at ${result.hotel.name}`}
                    aria-pressed={isInterested}
                    onClick={() => toggleInterest(id, result.hotel.name, result.topic.name)}
                  >
                    {isInterested ? "Interest noted" : "Claim interest"}
                    <span aria-hidden="true">{isInterested ? "✓" : "→"}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 && (
        <section className="cr-empty" aria-live="polite">
          <span className="cr-empty-index">No match on this pass</span>
          <h2>Nothing in this particular mix.</h2>
          <p>Try another topic or destination. Every opportunity returns when you clear the filters.</p>
          <button type="button" className="cr-reset cr-empty-reset" onClick={resetFilters}>Show all opportunities</button>
        </section>
      )}

      <p className="cr-feedback" role="status" aria-live="polite">{feedback}</p>

      <footer className="cr-footnotes">
        <p><strong>Timing note.</strong> These are fixed illustrative calendar windows, not recalculated when interest is expressed. Whether timing should be relative to interest or fixed remains unresolved; this is not product policy.</p>
        <p>Hotels, details, differentiating facts, and dates are illustrative. Photography is illustrative.</p>
      </footer>
    </main>
  );
}
