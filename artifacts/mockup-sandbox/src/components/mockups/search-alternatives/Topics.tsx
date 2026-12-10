import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Search } from "lucide-react";
import { hotels, pairings, sampleToday, topics } from "./_data";
import "./_topics.css";

export function Topics() {
  const [activeTopic, setActiveTopic] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [market, setMarket] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const previousTopic = useRef<string | null>(null);
  const cardButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const topic = topics.find(item => item.id === activeTopic);
  const markets = [...new Set(hotels.map(hotel => hotel.market))];
  const totalHotels = new Set(pairings.map(item => item.hotelId)).size;
  const totalTopics = new Set(pairings.map(item => item.topicId)).size;
  const sampleDate = new Date(`${sampleToday}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const visibleTopics = topics.map(item => {
    const associated = pairings.filter(pairing => pairing.topicId === item.id);
    const associatedHotels = hotels.filter(hotel => associated.some(pairing => pairing.hotelId === hotel.id));
    const eligibleHotels = associatedHotels.filter(hotel => !market || hotel.market === market);
    const search = query.toLowerCase().trim();
    const matchesTopic = item.name.toLowerCase().includes(search);
    const matches = eligibleHotels.filter(hotel => matchesTopic || `${hotel.name} ${hotel.market}`.toLowerCase().includes(search));
    return { ...item, associated, associatedHotels, matches };
  }).filter(item => item.matches.length > 0);
  const activePairings = pairings.filter(item => item.topicId === activeTopic);
  const visiblePairingCount = visibleTopics.reduce((sum, item) => sum + item.associated.length, 0);

  useEffect(() => {
    if (activeTopic) {
      detailHeading.current?.focus();
      previousTopic.current = activeTopic;
    } else if (previousTopic.current) {
      cardButtons.current[previousTopic.current]?.focus();
      previousTopic.current = null;
    }
  }, [activeTopic]);

  function openTopic(id: string) {
    setFeedback("");
    setActiveTopic(id);
  }
  function back() {
    setFeedback("");
    setActiveTopic(null);
  }
  function toggleInterest(id: string, hotelName: string) {
    const wasSelected = selected.includes(id);
    setSelected(current => wasSelected ? current.filter(item => item !== id) : [...current, id]);
    setFeedback(`${wasSelected ? "Interest removed" : "Interest recorded"} for ${hotelName} · ${topic?.name}. ${wasSelected ? "" : "This is not an assignment or a payment."}`);
  }
  function reset() { setQuery(""); setMarket(""); }

  return <div className="st-page">
    <header className="st-header">
      <div className="st-header-inner">
        <img className="st-logo" src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
        <div className="st-publisher"><span className="st-monogram" aria-hidden="true">LC</span><div><small>Publishing brand</small><strong>Luxury Columnist</strong></div></div>
      </div>
    </header>
    <main className="st-main">
      {topic ? <>
        <button type="button" className="st-back" onClick={back}><ArrowLeft size={18} aria-hidden="true" /> Back to all topics</button>
        <section className="st-detail-top">
          <p className="st-eyebrow">Topic detail · Luxury Columnist</p>
          <h1 ref={detailHeading} tabIndex={-1} className="st-detail-heading">{topic.name}</h1>
          <p className="st-description">Review the property facts and comparison data for this topic. Express interest separately for each hotel.</p>
        </section>
        <div className="st-detail-count"><strong>{new Set(activePairings.map(item => item.hotelId)).size} hotels need coverage</strong><span>Sample metrics, tiers and deadlines · Interest is not an assignment or a payment.</span></div>
        <section className="st-hotel-list" aria-label={`${topic.name} hotel opportunities`}>
          {activePairings.map(pairing => {
            const hotel = hotels.find(item => item.id === pairing.hotelId)!;
            const isSelected = selected.includes(pairing.id);
            return <article className="st-hotel-row" key={pairing.id}>
              <div>
                <h2>{hotel.name}</h2>
                <p className="st-market">{hotel.market} · {hotel.tier} tier <span>(sample)</span></p>
                <ul className="st-facts">{pairing.facts.slice(0, 3).map(fact => <li key={fact}>{fact}</li>)}</ul>
                <a className="st-source" href={pairing.source} target="_blank" rel="noreferrer">Property source <span aria-hidden="true">↗</span><span className="st-source-context"> — opens in a new tab</span></a>
              </div>
              <div className="st-hotel-aside">
                <div className="st-deadline"><strong>{pairing.days} days left</strong><span>Express interest by {pairing.deadline}</span></div>
                <div className="st-upside"><span>Competitive upside · sample</span><strong>{pairing.upside}</strong><p>Rank {pairing.rank} of {pairing.competitors} in comparison set<br />{pairing.rate}% recommendation rate</p></div>
                <button type="button" className="st-interest" aria-pressed={isSelected} aria-label={`${isSelected ? "Remove interest" : "Express interest"}: ${hotel.name}, ${topic.name}`} onClick={() => toggleInterest(pairing.id, hotel.name)}>{isSelected && <Check size={18} aria-hidden="true" />}{isSelected ? "Interest selected" : "Express interest"}</button>
                <p className="st-interest-note">{isSelected ? "Recorded in this prototype. Click again to remove." : "No commitment or publication date."}</p>
              </div>
            </article>;
          })}
        </section>
        <p className="st-status" role="status" aria-live="polite">{feedback}</p>
      </> : <>
        <section className="st-intro">
          <div><p className="st-eyebrow">Curated coverage · Topic index</p><h1>Hotel topics for <strong>Luxury Columnist</strong></h1><p className="st-description">Start with a subject. Compare the hotels that need coverage, then express interest in a hotel and topic.</p></div>
          <div className="st-summary"><strong>{totalTopics} topics · {totalHotels} hotels</strong><span>{pairings.length} hotel–topic opportunities</span></div>
        </section>
        <section className="st-controls" aria-label="Find a coverage topic">
          <label className="st-search">Search topics or hotels<span className="st-search-field"><Search size={18} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Topic, hotel or market" /></span></label>
          <label className="st-destination">Destination<select value={market} onChange={event => setMarket(event.target.value)}><option value="">All destinations</option>{markets.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
          <button type="button" className="st-reset" onClick={reset} disabled={!query && !market}>Reset</button>
        </section>
        <div className="st-results-head" aria-live="polite"><strong>{visibleTopics.length} {visibleTopics.length === 1 ? "topic" : "topics"} · {visiblePairingCount} hotel–topic opportunities</strong><span>Sample pairings and deadlines · Open a topic to review</span></div>
        <section className="st-list" aria-label="Coverage topics">
          {visibleTopics.map((item, index) => {
            const nearest = [...item.associated].sort((a, b) => a.days - b.days)[0];
            const hotelCount = item.associatedHotels.length;
            const interestedCount = item.associated.filter(pairing => selected.includes(pairing.id)).length;
            return <article className="st-card" key={item.id}>
              <figure className="st-image"><img src={item.image} alt={`Illustrative ${item.name.toLowerCase()} scene, not a property photograph`} /><figcaption>Illustrative image</figcaption></figure>
              <div className="st-card-main">
                <div className="st-card-top"><span className="st-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><h2><button ref={element => { cardButtons.current[item.id] = element; }} type="button" className="st-open" onClick={() => openTopic(item.id)} aria-label={`View ${item.name}: ${hotelCount} ${hotelCount === 1 ? "hotel" : "hotels"} need coverage`}>{item.name}</button></h2></div>
                <p><strong>{hotelCount} {hotelCount === 1 ? "hotel needs" : "hotels need"} coverage</strong>{interestedCount > 0 && <span> · {interestedCount} interest selected</span>}</p>
                <div className="st-chips">{item.associatedHotels.slice(0, 3).map(hotel => <span className="st-chip" key={hotel.id}>{hotel.name}</span>)}{hotelCount > 3 && <span className="st-chip">+{hotelCount - 3} more</span>}</div>
              </div>
              <div className="st-card-end"><span>Nearest deadline</span><strong>{nearest.deadline}</strong><span>{nearest.days} days left</span><em>View hotels <ArrowRight aria-hidden="true" /></em></div>
            </article>;
          })}
          {!visibleTopics.length && <div className="st-empty"><h2>No matching topics</h2><p>Try a hotel name, another subject or all destinations.</p><button type="button" onClick={reset}>Clear search and filters</button></div>}
        </section>
      </>}
      <footer className="st-note">
        <p><strong>Sample data.</strong> Pairings, ranks, recommendation rates, upside labels, tiers and deadlines are illustrative. Days remaining are relative to {sampleDate}.</p>
        <p>Images illustrate topics; they are not photographs of the listed hotels. Property facts are linked to their sources in topic detail. Interest is held only while this prototype is open.</p>
      </footer>
    </main>
  </div>;
}
