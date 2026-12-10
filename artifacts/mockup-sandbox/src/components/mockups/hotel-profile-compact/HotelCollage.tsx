import { useState } from "react";
import "./_topic-workspace.css";
import "./hotel-collage.css";
import { PropertyReference } from "./_PropertyReference";
import { hotelProfileOpportunity } from "./_hotelProfileData";

const collageImages = [
  {
    src: "/__mockup/images/content-layouts/new-york.jpg",
    alt: "Illustrative New York hotel interior, not a photograph of Aman New York",
    label: "Illustrative image · not this property",
    hero: true,
  },
  {
    src: "/__mockup/images/content-layouts/architecture-exterior.jpg",
    alt: "Illustrative architectural detail, not a photograph of Aman New York",
  },
  {
    src: "/__mockup/images/content-layouts/dining-garden.jpg",
    alt: "Illustrative dining scene, not a photograph of Aman New York",
  },
  {
    src: "/__mockup/images/content-layouts/wellness-pool.jpg",
    alt: "Illustrative wellness scene, not a photograph of Aman New York",
  },
  {
    src: "/__mockup/images/content-layouts/culture-gallery.jpg",
    alt: "Illustrative art and culture scene, not a photograph of Aman New York",
  },
];

export function HotelCollage() {
  const item = hotelProfileOpportunity;
  const [interested, setInterested] = useState(false);
  const [feedback, setFeedback] = useState("");

  function toggleInterest() {
    const next = !interested;
    setInterested(next);
    setFeedback(next ? "Interest recorded · awaiting Curacity assignment." : "Interest removed.");
  }

  return (
    <main className="tw-root hc-root">
      <div className="tw-shell hc-shell">
        <nav className="tw-topline hc-topline" aria-label="Breadcrumb">
          <a href="/?browse=hotels&amp;brand=luxury-columnist"><span aria-hidden="true">←</span> Back to hotels</a>
          <span className="tw-topline-context">CURACITY VISTA <i aria-hidden="true" /> HOTEL RESEARCH</span>
        </nav>

        <header className="hc-property-heading">
          <div>
            <h1>{item.hotel}</h1>
            <p>{item.city}, {item.region}</p>
          </div>
          <span>Hotel profile</span>
        </header>

        <section className="hc-collage" aria-label={`Illustrative five-image collage for ${item.hotel}`}>
          {collageImages.map((photo) => (
            <figure className={`hc-photo${photo.hero ? " hc-photo--hero" : ""}`} key={photo.src}>
              <img src={photo.src} alt={photo.alt} />
              <span className="hc-image-disclaimer">Illustrative image</span>
            </figure>
          ))}
        </section>

        <p className="hc-image-note">Illustrative imagery only · none of these images depict this property.</p>

        <section className="hc-topics" id="hc-topics" aria-labelledby="hc-topics-heading">
          <header className="hc-section-heading">
            <div>
              <p className="tw-kicker">COVERAGE OPPORTUNITY</p>
              <h2 id="hc-topics-heading">Matched topic</h2>
            </div>
          </header>
          <article className="hc-topic-row">
            <div className="hc-topic-title">
              <div>
                <h3>{item.topic}</h3>
                <p>Aman New York occupies the Crown Building, whose Neo-Classical façade features French Renaissance detailing.</p>
              </div>
            </div>
            <div className="hc-interest">
              <span>Interest by <strong>{item.claimBy}</strong></span>
              <button className={`tw-interest${interested ? " is-active" : ""}`} type="button" aria-pressed={interested} onClick={toggleInterest}>
                {interested ? "Edit interest" : "Express interest"} <span aria-hidden="true">{interested ? "↗" : "→"}</span>
              </button>
            </div>
          </article>
          <p className="hc-assignment-note">Interest is not an assignment. Curacity reviews publisher interest and assigns one publisher to the article.</p>
          <p className="hc-feedback" role="status">{feedback}</p>
        </section>

        <section className="hc-research" aria-labelledby="hc-research-heading">
          <header className="hc-section-heading hc-research-heading">
            <div>
              <p className="tw-kicker">WRITER REFERENCE</p>
              <h2 id="hc-research-heading">Property facts &amp; resource kits</h2>
            </div>
            <a href="#co-reference-assets-title">Jump to resources <span aria-hidden="true">↓</span></a>
          </header>
          <PropertyReference item={item} />
        </section>

        <footer className="hc-footer">
          Property facts link to their sources; unsupported details remain unverified. Confirm time-sensitive details before publication.
        </footer>
      </div>
    </main>
  );
}
