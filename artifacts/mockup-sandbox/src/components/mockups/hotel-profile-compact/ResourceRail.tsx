import { useState } from "react";
import "./_resource-rail.css";
import { HotelHeroCarousel } from "./_HotelHeroCarousel";
import { factTextParts } from "./_factEmphasis";
import { hotelProfileOpportunity } from "./_hotelProfileData";
import { buildFactSheet, factSourceIds, getPropertyReference, practicalFacts, referenceNotes, referenceSources } from "./_propertyReference";

const hotelId = hotelProfileOpportunity.id.split(":")[0] ?? "";
const reference = getPropertyReference(hotelId);
const facts = practicalFacts(reference);
const sources = referenceSources(hotelProfileOpportunity);
const factSheetName = `${hotelId}-${hotelProfileOpportunity.topicId}-fact-sheet.txt`;

function ResourceLink({ label, href, status, disabled = false, download }: { label: string; href?: string; status: string; disabled?: boolean; download?: string }) {
  if (disabled || !href) {
    return <button className="rr-resource" type="button" disabled aria-label={`${label}: ${status}`}><span>{label}</span><small>{status}</small></button>;
  }
  return <a className="rr-resource" href={href} target={download ? undefined : "_blank"} rel={download ? undefined : "noreferrer"} download={download}>
    <span>{label}</span><small>{status}<b aria-hidden="true">{download ? " ↓" : " ↗"}</b></small>
  </a>;
}

function ResourcePanel() {
  return <aside className="rr-rail" aria-labelledby="rr-resources-heading">
    <div className="rr-rail-heading">
      <div className="rr-kicker">For your reporting</div>
      <h2 id="rr-resources-heading">Writer resources</h2>
      <p>Reference material attached to this property.</p>
    </div>
    <div className="rr-resources">
      <ResourceLink label="Fact Sheet" href={`data:text/plain;charset=utf-8,${encodeURIComponent(buildFactSheet(hotelProfileOpportunity))}`} status="Download" download={factSheetName} />
      <ResourceLink label="Press Kit" status="Unavailable" disabled />
      <ResourceLink label="Photo Library" status="Unavailable" disabled />
    </div>
    <div className="rr-rail-note"><span className="rr-note-mark" aria-hidden="true">i</span><span>Images shown are illustrative, not photography of this property.</span></div>
    {reference.contact ? <div className="rr-contact">
      <span className="rr-contact-label">Hotel contact <em>Demo contact</em></span>
      <strong>{reference.contact.name}</strong>
      <span>{reference.contact.department}</span>
      <a href={`mailto:${reference.contact.email}`}>{reference.contact.email}</a>
    </div> : <div className="rr-contact"><span className="rr-contact-label">Hotel contact</span><strong>No verified contact listed</strong></div>}
  </aside>;
}

function FactTile({ fact }: { fact: (typeof facts)[number] }) {
  const linkedSources = factSourceIds(fact).map(id => sources.find(source => source.id === id)).filter((source): source is (typeof sources)[number] => Boolean(source));
  return <article className="rr-fact">
    <div className="rr-fact-label">{fact.label}</div>
    <p className={fact.label === "Property Profile" || fact.label === "Seasonality & Pricing" ? "rr-fact-multiline" : undefined}>{factTextParts(fact).map((part, index) => part.emphasized ? <strong key={index}>{part.text}</strong> : part.text)}</p>
    {linkedSources.length ? <a className="rr-source-tag" href="#rr-source-record" onClick={() => {
      const panel = document.getElementById("rr-source-record");
      if (panel instanceof HTMLDetailsElement) panel.open = true;
    }}>{linkedSources.length > 1 ? `${linkedSources.length} sources` : "View source"} <span aria-hidden="true">↗</span></a> : null}
  </article>;
}

export function ResourceRail() {
  const [interested, setInterested] = useState(false);
  const [feedback, setFeedback] = useState("");
  const item = hotelProfileOpportunity;
  const topFacts = facts.slice(0, 3);

  function toggleInterest() {
    const next = !interested;
    setInterested(next);
    setFeedback(next ? "Interest recorded · awaiting Curacity assignment." : "Interest removed.");
  }

  return <main className="rr-page">
    <header className="rr-topbar">
      <a className="rr-wordmark" href="#hotel-profile" aria-label="Curacity VISTA home"><span className="rr-logo">C</span><span>CURACITY <b>VISTA</b></span></a>
      <nav aria-label="Workspace navigation">
        <a href="#hotel-profile">Hotels</a><a href="#rr-topic">Opportunities</a><span className="rr-avatar" aria-label="Luxury Columnist workspace">LC</span>
      </nav>
    </header>

    <div className="rr-breadcrumb"><a href="#hotel-profile">← Hotels</a><span aria-hidden="true">/</span><span>Hotel profile</span></div>
    <section className="rr-identity" id="hotel-profile">
      <div>
        <div className="rr-overline"><span className="rr-pin" aria-hidden="true"></span> PROPERTY RESEARCH</div>
        <h1>{item.hotel}</h1>
        <p>{item.city}, {item.region}<span aria-hidden="true"> · </span>{item.type}</p>
      </div>
      <div className="rr-identity-meta"><span className="rr-context-label">Research for</span><strong>Luxury Columnist</strong><span>City stays, thoughtful design, and memorable dining.</span></div>
    </section>

    <section className="rr-workspace" aria-label="Property imagery and writer resources">
      <div className="rr-image-area">
        <div className="rr-image-caption"><span>VISUAL REFERENCE</span><span>Illustrative collection</span></div>
        <HotelHeroCarousel key={item.id} image={item.image} hotel={item.hotel} />
      </div>
      <ResourcePanel />
    </section>

    <section className="rr-glance" aria-labelledby="rr-glance-title">
      <header className="rr-section-head">
        <div><div className="rr-kicker">A quick read</div><h2 id="rr-glance-title">Property facts</h2></div>
        <a href="#rr-full-record">Full property reference <span aria-hidden="true">↓</span></a>
      </header>
      <div className="rr-fact-strip">{topFacts.map((fact, index) => <FactTile key={`${fact.label}-${index}`} fact={fact} />)}</div>
      <p className="rr-provenance-note">{referenceNotes.compilation} Confirm time-sensitive information before publication. Details marked “Not verified” have no supporting source recorded.</p>
    </section>

    <section className="rr-topic" id="rr-topic" aria-labelledby="rr-topic-title">
      <div className="rr-topic-main">
        <div className="rr-kicker">Matched article opportunity <span className="rr-match-count">01</span></div>
        <h2 id="rr-topic-title">{item.topic}</h2>
        <p className="rr-topic-angle">{item.standout}</p>
        <a className="rr-topic-source" href={item.source.url} target="_blank" rel="noreferrer">{item.source.title} <span aria-hidden="true">↗</span></a>
      </div>
      <aside className="rr-interest">
        <div className="rr-deadline"><span>Express interest by</span><strong>{item.claimBy}</strong></div>
        <button className={`rr-interest-button${interested ? " is-selected" : ""}`} type="button" aria-pressed={interested} onClick={toggleInterest}>
          {interested ? "Edit interest" : "Express interest"} <span aria-hidden="true">→</span>
        </button>
        <p>Interest is not an assignment. Curacity reviews interested publishers and assigns one publisher to the article.</p>
      </aside>
    </section>
    <p role="status" className="rr-feedback">{feedback}</p>

    <section className="rr-full-reference" id="rr-full-record" aria-labelledby="rr-full-title">
      <header className="rr-section-head">
        <div><div className="rr-kicker">Research record</div><h2 id="rr-full-title">At a glance</h2></div>
        <span className="rr-record-caption">Factual context · source-linked</span>
      </header>
      <div className="rr-all-facts">{facts.map((fact, index) => <FactTile key={`full-${fact.label}-${index}`} fact={fact} />)}</div>
      <details className="rr-source-details" id="rr-source-record">
        <summary><span>Official supporting sources</span><span>{sources.length} records <b aria-hidden="true">＋</b></span></summary>
        <ol className="rr-source-list">{sources.map(source => <li key={source.id}>
          <div><a href={source.url} target="_blank" rel="noreferrer">{source.title} <span aria-hidden="true">↗</span></a>{source.note ? <p>{source.note}</p> : null}</div>
          <time dateTime={source.checkedOn}>Checked {source.checkedOn}</time>
        </li>)}</ol>
      </details>
    </section>

    <footer className="rr-footer">Property facts link to their sources; planned pairings without official sources remain unverified. Images are illustrative, not property photography. Article assignments are made by Curacity after publishers express interest.</footer>
  </main>;
}

