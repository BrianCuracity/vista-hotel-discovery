import { useEffect, useRef, useState } from "react";
import "./_group.css";
import { HotelHeroCarousel } from "./_HotelHeroCarousel";
import { PropertyReference } from "./_PropertyReference";
import { hotelProfileOpportunity } from "./_hotelProfileData";

function OpportunityPanel({ interested, onInterest }: { interested: boolean; onInterest: () => void }) {
  const item = hotelProfileOpportunity;
  const facts = [...new Set([item.standout, item.source.url ? item.source.evidence : ""].filter(Boolean))];

  return (
    <article className="db-opportunity">
      <div>
        <h2>{item.topic}</h2>
        <p className="db-market">{item.city}, {item.region} · {item.type}</p>
        <ul className="db-facts">{facts.map(fact => <li key={fact}>{fact}</li>)}</ul>
        <div className="db-source-links">
          <a href={item.source.url} target="_blank" rel="noreferrer">Property source ↗</a>
          <a href="#co-reference-facts-title">Hotel facts &amp; asset pack →</a>
        </div>
      </div>
      <aside className="db-opportunity-aside">
        <div className="db-deadline"><span>Express interest by</span><strong>{item.claimBy}</strong></div>
        <div className="co-interest-action">
          <div className="co-interest-controls">
            <button className={`co-claim${interested ? " is-active" : ""}`} type="button" aria-pressed={interested} onClick={onInterest}>
              {interested ? "Edit interest" : "Express interest"} <span aria-hidden="true">{interested ? "↗" : "→"}</span>
            </button>
          </div>
        </div>
        <p className="db-action-note">Interest is not an assignment. Curacity reviews interested publishers and assigns one publisher to the article.</p>
      </aside>
    </article>
  );
}

export function Current() {
  const heading = useRef<HTMLHeadingElement>(null);
  const [interested, setInterested] = useState(false);
  const [feedback, setFeedback] = useState("");
  const item = hotelProfileOpportunity;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  function toggleInterest() {
    const next = !interested;
    setInterested(next);
    setFeedback(next
      ? "Interest recorded · awaiting Curacity assignment."
      : "Interest removed.");
  }

  return (
    <main className="db-page">
      <a className="db-back" href="/?browse=hotels&amp;brand=luxury-columnist">← Back to hotels</a>
      <>
        <section className="db-detail-heading has-image">
          <div className="db-detail-copy">
            <h1 ref={heading} tabIndex={-1}>{item.hotel}</h1>
            <p className="db-detail-location">{item.city}, {item.region}</p>
          </div>
          <HotelHeroCarousel key={item.id} image={item.image} hotel={item.hotel} />
        </section>
        <div className="db-meta"><strong>1 matched topic</strong><span>Each dated offer has its own deadline.</span></div>
        <section className="db-opportunities" aria-label="Matched hotel topics">
          <OpportunityPanel interested={interested} onInterest={toggleInterest} />
        </section>
        <PropertyReference item={item} />
      </>
      <p role="status" className="db-feedback">{feedback}</p>
      <footer className="db-note">Property facts link to their sources; planned pairings without official sources remain unverified. Images are illustrative, not property photography. Articles are assigned by Curacity after publishers express interest.</footer>
    </main>
  );
}
