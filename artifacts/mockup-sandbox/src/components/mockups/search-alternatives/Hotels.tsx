import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Search } from "lucide-react";
import { hotels, pairings, sampleToday, topics, type Pairing } from "./_data";
import { Topics } from "./Topics";
import "./_hotels.css";
import "./Hotels.css";

type Hotel = typeof hotels[number];
const hotelPairings = (id: string) => pairings.filter(pairing => pairing.hotelId === id);
const topicName = (id: string) => topics.find(topic => topic.id === id)?.name ?? id;
const daysLeft = (pairing: Pairing) => Math.round((Date.parse(pairing.deadline + " 12:00:00 GMT") - Date.parse(sampleToday + "T12:00:00Z")) / 86400000);
const nearestPairing = (items: Pairing[]) => [...items].sort((a, b) => daysLeft(a) - daysLeft(b))[0];

function HotelImage({ hotel }: { hotel: Hotel }) {
  const [failed, setFailed] = useState(false);
  return <figure className="vh-image">
    {failed ? <div className="vh-image-fallback">Illustrative image unavailable</div> : <img src={hotel.image} alt={`Illustrative scene; not a photograph of ${hotel.name}`} onError={() => setFailed(true)} />}
    <figcaption>Illustrative image · not this property</figcaption>
  </figure>;
}

function HotelDirectory() {
  const [activeHotelId, setActiveHotelId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [interested, setInterested] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ id: string; text: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const restoreId = useRef<string | null>(null);
  const scrollPosition = useRef(0);
  const activeHotel = hotels.find(hotel => hotel.id === activeHotelId);
  const matched = pairings.filter(pairing => !topicFilter || pairing.topicId === topicFilter);
  const visibleHotels = hotels.filter(hotel => matched.some(pairing => pairing.hotelId === hotel.id) && `${hotel.name} ${hotel.market}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => daysLeft(nearestPairing(hotelPairings(a.id))) - daysLeft(nearestPairing(hotelPairings(b.id))));
  const visiblePairings = matched.filter(pairing => visibleHotels.some(hotel => hotel.id === pairing.hotelId));
  const uniqueTopics = new Set(pairings.map(pairing => pairing.topicId));
  const nearest = nearestPairing(pairings);

  useEffect(() => {
    if (activeHotelId) {
      headingRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (restoreId.current) {
      cardRefs.current[restoreId.current]?.focus({ preventScroll: true });
      window.scrollTo({ top: scrollPosition.current, behavior: "instant" });
      restoreId.current = null;
    }
  }, [activeHotelId]);

  function openHotel(id: string) {
    scrollPosition.current = window.scrollY;
    restoreId.current = id;
    setActiveHotelId(id);
  }

  function toggleInterest(pairing: Pairing) {
    const selected = interested.includes(pairing.id);
    setInterested(current => selected ? current.filter(id => id !== pairing.id) : [...current, pairing.id]);
    setFeedback({ id: pairing.id, text: selected ? `Interest removed for ${topicName(pairing.topicId)}.` : `Interest recorded for ${topicName(pairing.topicId)} for Luxury Columnist. Session only.` });
  }

  return <div className="vh-app">
    <header className="vh-header">
      <img className="vh-logo" src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
      <div className="vh-header-context"><span>Publisher workspace</span><span className="vh-publisher">Luxury Columnist</span></div>
    </header>
    <main className="vh-main">
      {!activeHotel ? <>
        <section className="vh-intro" aria-labelledby="vh-title">
          <div><p className="vh-eyebrow">Your curated hotel directory</p>
            <h1 id="vh-title">Hotels for <strong>Luxury Columnist</strong></h1>
            <p className="vh-description">Explore properties, then review the facts behind each matched topic.</p>
          </div>
          <div className="vh-overview"><strong>{new Set(pairings.map(pairing => pairing.hotelId)).size}</strong> hotels <span aria-hidden="true">/</span> <strong>{uniqueTopics.size}</strong> topics</div>
        </section>
        <section className="vh-controls" aria-label="Filter the hotel directory">
          <label className="vh-search"><Search size={21} aria-hidden="true" /><input aria-label="Search hotels or markets" placeholder="Search hotels or markets" value={query} onChange={event => setQuery(event.target.value)} type="search" /></label>
          <label className="vh-select">Topic <select value={topicFilter} onChange={event => setTopicFilter(event.target.value)}><option value="">All matched topics</option>{topics.filter(topic => uniqueTopics.has(topic.id)).map(topic => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label>
        </section>
        <div className="vh-results-heading"><strong aria-live="polite">{visibleHotels.length} {visibleHotels.length === 1 ? "hotel" : "hotels"} · {visiblePairings.length} matched {visiblePairings.length === 1 ? "topic" : "topics"}</strong><span>Ordered by nearest hotel deadline</span></div>
        <div className="vh-directory">
          {visibleHotels.map(hotel => {
            const matches = hotelPairings(hotel.id);
            const deadline = nearestPairing(matches);
            return <article key={hotel.id} className="vh-card">
              <HotelImage hotel={hotel} />
              <div className="vh-card-body">
                <div className="vh-card-top"><p className="vh-market">{hotel.market}</p></div>
                <h2><button type="button" ref={node => { cardRefs.current[hotel.id] = node; }} className="vh-open" onClick={() => openHotel(hotel.id)} aria-label={`View ${hotel.name} and ${matches.length} matched topics`}>{hotel.name}</button></h2>
                <div className="vh-pills" aria-label="Matched topics">{matches.map(pairing => <span className="vh-pill" key={pairing.id}>{topicName(pairing.topicId)}{interested.includes(pairing.id) ? " · Interest recorded" : ""}</span>)}</div>
                <div className="vh-card-footer"><span className="vh-deadline">Nearest deadline <strong>{deadline.deadline}</strong> · {daysLeft(deadline)} days left</span><span className="vh-view">View hotel <ArrowRight size={18} aria-hidden="true" /></span></div>
              </div>
            </article>;
          })}
          {!visibleHotels.length && <section className="vh-empty"><Search size={30} aria-hidden="true" /><h2>No hotels in this selection</h2><p>Try another hotel name, market or topic.</p><button onClick={() => { setQuery(""); setTopicFilter(""); }}>Clear search & filters</button></section>}
        </div>
        <p className="vh-note"><strong>Sample data.</strong> Topic matches, subscription tiers and deadlines are illustrative, as of {new Date(sampleToday + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}. The next deadline is {nearest.deadline}. Images are illustrative, not property photography.</p>
      </> : <>
        <button className="vh-back" type="button" onClick={() => setActiveHotelId(null)}><ArrowLeft size={18} aria-hidden="true" /> Back to hotels</button>
        <section className="vh-detail-hero">
          <div><p className="vh-eyebrow">For Luxury Columnist</p><h1 ref={headingRef} tabIndex={-1} className="vh-detail-title">{activeHotel.name}</h1><p className="vh-description">{activeHotel.market}</p><span className="vh-tier">{activeHotel.tier} subscription · sample tier</span><p className="vh-description">Review the sourced facts and sample coverage indicators for each matched topic below.</p></div>
          <HotelImage key={activeHotel.id} hotel={activeHotel} />
        </section>
        <div className="vh-detail-intro"><h2>{hotelPairings(activeHotel.id).length} matched topics</h2><p>Interest is recorded separately for each topic.</p></div>
        <p className="vh-note"><strong>Sample data.</strong> Pairings, subscription tier, ranks, comparison sets, recommendation rates, upside labels and deadlines are illustrative. Days left are relative to {new Date(sampleToday + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}, not today.</p>
        {hotelPairings(activeHotel.id).map(pairing => {
          const selected = interested.includes(pairing.id);
          return <section key={pairing.id} className="vh-topic-section" aria-labelledby={`vh-topic-${pairing.id}`}>
            <div><h3 id={`vh-topic-${pairing.id}`}>{topicName(pairing.topicId)}</h3><ul>{pairing.facts.map(fact => <li key={fact}>{fact}</li>)}</ul><a className="vh-source" href={pairing.source} target="_blank" rel="noreferrer">View property source <ExternalLink size={16} aria-hidden="true" /><span className="vh-sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}> (opens in new tab)</span></a></div>
            <div className="vh-topic-panel"><p className="vh-upside">{pairing.upside} · sample indicator</p>
              <dl className="vh-metrics"><div><dt>Rank in comparison set</dt><dd>{pairing.rank} of {pairing.competitors}</dd></div><div><dt>Recommendation rate</dt><dd>{pairing.rate}%</dd></div></dl>
              <p className="vh-deadline">Express interest by <strong>{pairing.deadline}</strong><br />{daysLeft(pairing)} days left · sample deadline</p>
              <button type="button" className="vh-interest" aria-pressed={selected} onClick={() => toggleInterest(pairing)} aria-label={`${selected ? "Remove interest" : "Express interest"} in ${topicName(pairing.topicId)} at ${activeHotel.name}`}>{selected ? <><Check size={17} aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px", marginRight: 7 }} />Interest recorded · remove</> : "Express interest"}</button>
              <p className="vh-nonbinding">Interest only. Not an award, payment or publishing commitment.</p>
              <p className="vh-feedback" role="status">{feedback?.id === pairing.id ? feedback.text : selected ? "Interest recorded for Luxury Columnist. Session only." : ""}</p>
            </div>
          </section>;
        })}
        <p className="vh-note">Property facts are adapted from the linked sources. Interest selections last for this prototype session only.</p>
      </>}
    </main>
  </div>;
}

export function Hotels() {
  const [layout, setLayout] = useState<"hotels" | "topics">("hotels");
  return <div className="sr-layout-shell">
    <nav className="sr-layout-switcher" aria-label="Choose a search results layout">
      <span className="sr-layout-label">Browse by</span>
      <div className="sr-layout-options" role="group" aria-label="Search results layout">
        <button type="button" aria-pressed={layout === "topics"} onClick={() => setLayout("topics")}>Topics</button>
        <button type="button" aria-pressed={layout === "hotels"} onClick={() => setLayout("hotels")}>Hotels</button>
      </div>
    </nav>
    {layout === "topics" ? <Topics /> : <HotelDirectory />}
  </div>;
}

export default Hotels;
