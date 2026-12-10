import { useState } from "react";
import "./_topic-workspace.css";
import { HotelHeroCarousel } from "./_HotelHeroCarousel";
import { PropertyReference } from "./_PropertyReference";
import { hotelProfileOpportunity } from "./_hotelProfileData";

export function TopicWorkspace() {
  const item = hotelProfileOpportunity;
  const [interested, setInterested] = useState(false);
  const [feedback, setFeedback] = useState("");
  const facts = [...new Set([item.standout, item.source.url ? item.source.evidence : ""].filter(Boolean))];

  function toggleInterest() {
    const next = !interested;
    setInterested(next);
    setFeedback(next
      ? "Interest recorded · awaiting Curacity assignment."
      : "Interest removed.");
  }

  return (
    <main className="tw-root">
      <div className="tw-shell">
        <nav className="tw-topline" aria-label="Breadcrumb">
          <a href="/?browse=hotels&amp;brand=luxury-columnist"><span aria-hidden="true">←</span> Back to hotels</a>
          <span className="tw-topline-context">CURACITY VISTA <i aria-hidden="true" /> HOTEL RESEARCH</span>
        </nav>

        <header className="tw-property-header">
          <div className="tw-title-block">
            <p className="tw-kicker">PROPERTY PROFILE <span>·</span> {item.type.toUpperCase()}</p>
            <h1>{item.hotel}</h1>
            <p className="tw-location">{item.city}, {item.region}</p>
          </div>
          <nav className="tw-jump-links" aria-label="On this page">
            <a href="#tw-topic">Matched topic <span aria-hidden="true">↓</span></a>
            <a href="#co-reference-facts-title">Property facts <span aria-hidden="true">↓</span></a>
            <a href="#co-reference-assets-title">Writer resources <span aria-hidden="true">↓</span></a>
          </nav>
        </header>

        <section className="tw-feature" aria-label="Hotel image and matched opportunity">
          <div className="tw-image-column">
            <HotelHeroCarousel key={item.id} image={item.image} hotel={item.hotel} />
          </div>
          <article className="tw-topic-card" id="tw-topic">
            <div className="tw-topic-head">
              <div>
                <p className="tw-kicker">MATCHED ARTICLE OPPORTUNITY</p>
                <h2>{item.topic}</h2>
              </div>
              <span className="tw-match-mark" aria-hidden="true">V</span>
            </div>
            <div className="tw-topic-meta">
              <div><span>Publication window</span><strong>{item.publication}</strong></div>
              <div className="tw-deadline"><span>Express interest by</span><strong>{item.claimBy}</strong></div>
            </div>
            <ul className="tw-topic-facts">
              {facts.map(fact => <li key={fact}>{fact}</li>)}
            </ul>
            <div className="tw-topic-footer">
              <a className="tw-source-link" href={item.source.url} target="_blank" rel="noreferrer">
                Topic source <span aria-hidden="true">↗</span>
              </a>
              <div className="tw-action-wrap">
                <button className={`tw-interest${interested ? " is-active" : ""}`} type="button" aria-pressed={interested} onClick={toggleInterest}>
                  {interested ? "Edit interest" : "Express interest"} <span aria-hidden="true">{interested ? "↗" : "→"}</span>
                </button>
                <p>Interest is not an assignment. Curacity reviews publishers and assigns one publisher to the article.</p>
              </div>
            </div>
          </article>
        </section>

        <section className="tw-reference-wrap" id="tw-facts" aria-label="Property facts and writer resources">
          <PropertyReference item={item} />
        </section>
        <p className="tw-feedback" role="status">{feedback}</p>
        <footer className="tw-footnote">
          <span className="tw-footnote-mark" aria-hidden="true">i</span>
          Property facts link to their sources; planned pairings without official sources remain unverified. Images are illustrative, not property photography. Confirm time-sensitive details before publication.
        </footer>
      </div>
    </main>
  );
}
