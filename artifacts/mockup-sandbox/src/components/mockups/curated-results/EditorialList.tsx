import { useState } from "react";
import { fixtures } from "./_fixtures";
import "./_editorial-list.css";

const timing: Record<string, { claim: string; publication: string }> = {
  "walker-hotel-greenwich-village:fine-dining": { claim: "Nov 2, 2026", publication: "Nov 6–13, 2026" },
  "aman-new-york:architecture": { claim: "Nov 3, 2026", publication: "Nov 7–13, 2026" },
  "lotte-new-york-palace:wellness": { claim: "Nov 4, 2026", publication: "Nov 8–13, 2026" },
  "ventana-big-sur:adventure": { claim: "Nov 5, 2026", publication: "Nov 9–13, 2026" },
};
const realHotelExamples: Record<string, { id: string; name: string; type: string; standout: string }> = {
  "fine-dining": {
    id: "walker-hotel-greenwich-village",
    name: "Walker Hotel Greenwich Village",
    type: "Boutique hotel",
    standout: "A possible dining story: explore how Walker Hotel Greenwich Village's food and beverage offering connects with the neighborhood's restaurant scene.",
  },
  architecture: {
    id: "aman-new-york",
    name: "Aman New York",
    type: "Luxury hotel",
    standout: "A possible design story: examine how Aman New York's interiors reinterpret the landmark Crown Building.",
  },
  wellness: {
    id: "lotte-new-york-palace",
    name: "Lotte New York Palace",
    type: "Luxury hotel",
    standout: "A possible wellness story: explore the hotel's wellness offerings and how they shape a Midtown stay.",
  },
  adventure: {
    id: "ventana-big-sur",
    name: "Ventana Big Sur",
    type: "Coastal resort",
    standout: "A possible outdoor story: explore how a stay at Ventana Big Sur connects guests with the surrounding landscape.",
  },
};
const publishingBrands = [
  {
    id: "luxury-columnist",
    name: "Luxury Columnist",
    focus: "City stays, thoughtful design, and memorable dining.",
    topics: ["fine-dining", "architecture", "wellness"],
  },
  {
    id: "open-air-journal",
    name: "Open Air Journal",
    focus: "Coastal escapes and stays shaped by the outdoors.",
    topics: ["adventure"],
  },
];

export default function EditorialList() {
  const [brandId, setBrandId] = useState(publishingBrands[0].id);
  const [topic, setTopic] = useState("");
  const [destination, setDestination] = useState("");
  const [claimed, setClaimed] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [openDetail, setOpenDetail] = useState<string | null>(null);
  const opportunities = fixtures.map((item) => {
    const example = realHotelExamples[item.topic.id];
    return {
      ...item,
      hotel: {
        ...item.hotel,
        id: example.id,
        name: example.name,
        city: item.topic.id === "adventure" ? "Big Sur" : "New York City",
        region: item.topic.id === "adventure" ? "California" : "New York",
        country: "United States",
        overview: `Illustrative editorial opportunity featuring ${example.name}. Verify hotel details before publication.`,
        primaryImage: item.association.featuredImage,
        facts: { ...item.hotel.facts, propertyType: example.type },
      },
      association: {
        ...item.association,
        hotelId: example.id,
        differentiatingFact: example.standout,
      },
    };
  });
  const activeBrand = publishingBrands.find((brand) => brand.id === brandId) ?? publishingBrands[0];
  const brandOpportunities = opportunities.filter((item) => activeBrand.topics.includes(item.topic.id));
  const topics = Array.from(new Map(brandOpportunities.map((item) => [item.topic.id, item.topic])).values());
  const places = Array.from(new Set(brandOpportunities.map((item) => item.hotel.city)));
  const visible = brandOpportunities.filter((item) => (!topic || item.topic.id === topic) && (!destination || item.hotel.city === destination));

  function toggleInterest(id: string, name: string) {
    const removing = claimed.includes(id);
    setClaimed((current) => removing ? current.filter((item) => item !== id) : [...current, id]);
    setFeedback(removing ? `Interest removed for ${name}.` : `Interest noted for ${name}. This is a preview only.`);
  }
  function reset() { setTopic(""); setDestination(""); }
  function switchBrand(nextBrand: string) {
    setBrandId(nextBrand);
    reset();
    setOpenDetail(null);
  }

  return <main className="cr-list">
    <header className="crl-header">
      <a className="crl-brand" href="/discover" aria-label="Curacity VISTA home">
        <img src="/__mockup/images/curated-results/curacity-vista.svg" alt="Curacity VISTA" />
      </a>
      <nav className="crl-nav" aria-label="Main navigation">
        <a href="/discover" aria-current="page">Discover</a>
        <a href="/saved-hotels">Saved Hotels <span>0</span></a>
        <a href="/activations">My Activations</a>
        <a href="/profile">User Profile</a>
        <a className="crl-original-link" href="/">Original experience</a>
      </nav>
      <label className="crl-brand-switcher">
        <span>Publishing brand</span>
        <select aria-label="Switch publishing brand" value={brandId} onChange={(event) => switchBrand(event.target.value)}>
          {publishingBrands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
        </select>
      </label>
    </header>
    <section className="crl-heading">
      <p>YOUR CURATED HOTEL &amp; TOPIC OPPORTUNITIES <i /></p>
      <h1>Curated for <strong>{activeBrand.name}</strong></h1>
      <span>A handpicked list of hotel and story opportunities for <strong>{activeBrand.name}</strong>. {activeBrand.focus} Switch brands above to see a different curated list.</span>
    </section>
    <section className="crl-filters" aria-label="Optional result filters">
      <div><strong>Explore every opportunity</strong><span>Choose a lens if you already have one in mind.</span></div>
      <label>Topic<select aria-label="Filter by topic" value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">All topics</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Destination<select aria-label="Filter by destination" value={destination} onChange={(event) => setDestination(event.target.value)}><option value="">All destinations</option>{places.map((place) => <option key={place}>{place}</option>)}</select></label>
      <button type="button" onClick={reset} disabled={!topic && !destination}>Reset</button>
    </section>
    <div className="crl-results-meta"><strong>{visible.length} {visible.length === 1 ? "opportunity" : "opportunities"} for {activeBrand.name}</strong><span>Claim and publication dates are specific to each hotel/topic pairing.</span></div>
    {visible.length ? <div className="crl-results" aria-live="polite">
      {visible.map((item) => {
        const id = `${item.hotel.id}:${item.topic.id}`;
        const dates = timing[id];
        const location = [item.hotel.city, item.hotel.region, item.hotel.country].filter((part, i, all) => part && all.indexOf(part) === i).join(", ");
        const isClaimed = claimed.includes(id);
        const isDetailOpen = openDetail === id;
        const detailId = `detail-${id.replace(/[^a-z0-9-]/gi, "-")}`;
        return <article className={`crl-row${isDetailOpen ? " has-details" : ""}`} key={id}>
          <div className="crl-photo">
            {failedImages.includes(id)
              ? <div className="crl-image-fallback" role="img" aria-label={`${item.topic.name} image unavailable`}>{item.topic.name}</div>
              : <img src={item.association.featuredImage} alt={`Illustrative ${item.topic.name.toLowerCase()} scene for ${item.hotel.name}`} onError={() => setFailedImages((current) => [...current, id])} />}
          </div>
          <div className="crl-copy">
            <div className="crl-titleline"><div><span className="crl-topic">{item.topic.name}</span><h2>{item.hotel.name}</h2><p>{location} <i /> {item.hotel.facts.propertyType}</p></div><span className="crl-destination">{item.hotel.city}</span></div>
            <div className="crl-detail"><span>What stands out</span><p>{item.association.differentiatingFact}</p></div>
            <div className="crl-bottom">
              <div className="crl-dates" aria-label={`Claim interest by ${dates.claim}; expected publication ${dates.publication}`}>
                <div><span>Claim interest by</span><strong>{dates.claim}</strong></div>
                <div><span>Expected publication</span><strong>{dates.publication}</strong></div>
              </div>
              <div className="crl-actions">
                <button className="crl-view" type="button" aria-expanded={isDetailOpen} aria-controls={detailId} onClick={() => setOpenDetail(isDetailOpen ? null : id)}>
                  {isDetailOpen ? "Close details" : "View hotel & topic"} <span aria-hidden="true">{isDetailOpen ? "−" : "↗"}</span>
                </button>
                <button className={`crl-claim${isClaimed ? " is-active" : ""}`} type="button" aria-pressed={isClaimed} aria-label={`${isClaimed ? "Remove interest in" : "Claim interest in"} ${item.topic.name} at ${item.hotel.name}`} onClick={() => toggleInterest(id, `${item.topic.name} at ${item.hotel.name}`)}>
                  {isClaimed ? "Interest noted" : "Claim interest"} <span aria-hidden="true">{isClaimed ? "✓" : "→"}</span>
                </button>
              </div>
            </div>
            {isDetailOpen && <section className="crl-detail-panel" id={detailId} aria-label={`${item.hotel.name} and ${item.topic.name} details`}>
              <div><span>About the property</span><p>{item.hotel.overview}</p></div>
              <div><span>Topic lens · {item.topic.name}</span><p>{item.topic.description}</p></div>
              <div><span>Hotel details</span><p>{item.hotel.facts.propertyType} · {item.hotel.facts.roomCount} rooms · Amenities: {item.hotel.facts.amenities.join(", ")}</p></div>
            </section>}
          </div>
        </article>;
      })}
    </div> : <div className="crl-empty"><h2>No opportunities in this mix.</h2><p>Try another topic or destination.</p><button type="button" onClick={reset}>Show all opportunities</button></div>}
    <p className="crl-live" role="status" aria-live="polite">{feedback}</p>
    <footer className="crl-footnote">Hotel names are real; story angles, topic associations, dates, and photography are illustrative and should be verified before publication. Claim-interest selections in this preview do not reserve a hotel or create a commitment.</footer>
  </main>;
}
