import { useEffect, useRef, useState } from "react";
import { DiscoveryImage } from "./DiscoveryComponents";
import { propertyResultPhoto } from "./propertyPhotos";
import { publishingBrands } from "./curatedOpportunities";
import { usePlanning } from "./PlanningStore";
import { opportunitiesForBrand, type ManagedOpportunity } from "./planningOpportunities";
import { useCuratedInterest } from "./CuratedInterest";
import CuratedInterestAction from "./CuratedInterestAction";
import { useAwardedActivations } from "./AwardedActivationsStore";
import "./curatedResults.css";

export default function CuratedResults({ navigate, interestedOnly = false }: { navigate: (path: string) => void; interestedOnly?: boolean }) {
  const params = new URLSearchParams(window.location.search);
  const { records, allRecords, blocked: awardsBlocked, error: awardsError } = useAwardedActivations();
  const planning = usePlanning();
  const { activeBrandId: brandId, setActiveBrand, selected, error, feedback, brandNotice } = useCuratedInterest();
  const requestedBrand = params.get("brand");
  useEffect(() => {
    if (requestedBrand) setActiveBrand(requestedBrand);
  }, [requestedBrand, setActiveBrand]);
  const [topic, setTopic] = useState(params.get("filterTopic") ?? "");
  const [destination, setDestination] = useState(params.get("filterDestination") ?? "");
  const previousBrand = useRef(brandId);
  useEffect(() => {
    if (previousBrand.current !== brandId) {
      setTopic(""); setDestination("");
      previousBrand.current = brandId;
    }
  }, [brandId]);
  const brand = publishingBrands.find(item => item.id === brandId)!;
  const retainedIds = [...selected, ...records.map(r => r.opportunityId)];
  const opportunities = planning.blocked || awardsBlocked ? [] : opportunitiesForBrand(planning.state, brandId, interestedOnly ? retainedIds : [], allRecords);
  const interested = opportunities.filter(item => selected.includes(item.id));
  const visible = (interestedOnly ? interested : opportunities).filter(item => (!topic || item.topicId === topic) && (!destination || item.city === destination));
  const destinations = [...new Set(opportunities.map(item => item.city))];
  function reset() { setTopic(""); setDestination(""); }
  function detailPath(item: ManagedOpportunity) {
    const query = new URLSearchParams({ topic: item.topicId, brand: brandId });
    if (!interestedOnly) query.set("browse", "combo");
    if (item.plannedSlotId) query.set("opportunity", item.id);
    if (topic) query.set("filterTopic", topic);
    if (destination) query.set("filterDestination", destination);
    if (interestedOnly) query.set("from", "interested");
    return `/hotels/${item.id.split(":")[0]}?${query}`;
  }
  return <main className="co-page">
    <section className="co-heading">
      <div><p className="co-eyebrow">{interestedOnly ? `For ${brand.name}` : "Your curated hotel & topic opportunities"}</p>
        <h1>{interestedOnly ? "Interested hotel topics" : <>Curated for <strong>{brand.name}</strong></>}</h1>
        <p>{interestedOnly ? <>Previously saved interest for <strong>{brand.name}</strong> is not a commitment. Scheduled marketplace articles require an explicit claim with a publication date.</> : <>A handpicked list of hotel and story opportunities for <strong>{brand.name}</strong>. {brand.focus}</>}</p>
      </div>
    </section>
    <section className="co-filters" aria-label="Optional result filters">
      <div><strong>{interestedOnly ? "Your interested topics" : "Explore every opportunity"}</strong><span>Choose a lens if you already have one in mind.</span></div>
      <label>Topic<select aria-label="Filter by topic" value={topic} onChange={event => setTopic(event.target.value)}>
        <option value="">All topics</option>{[...new Map(opportunities.map(item => [item.topicId, item])).values()].map(item => <option key={item.topicId} value={item.topicId}>{item.topic}</option>)}
      </select></label>
      <label>Destination<select aria-label="Filter by destination" value={destination} onChange={event => setDestination(event.target.value)}>
        <option value="">All destinations</option>{destinations.map(city => <option key={city}>{city}</option>)}
      </select></label>
      <button type="button" onClick={reset} disabled={!topic && !destination}>Reset</button>
    </section>
    {(error || awardsError) && <p role="alert" className="co-error">{error || awardsError}</p>}
    {planning.error && <p role="alert" className="co-error">{planning.error} Recipient eligibility cannot be checked.</p>}
    {brandNotice && <p role="status">{brandNotice}</p>}
    <div className="co-meta"><strong>{visible.length} {visible.length === 1 ? "opportunity" : "opportunities"} for {brand.name}</strong><span>Express interest in the hotel topics you would like to cover. Curacity reviews interested publishers and assigns each article.</span></div>
    <div className="co-results" aria-live="polite">
      {visible.map(item => {
        const isInterested = selected.includes(item.id);
        const activation = records.find(record => record.opportunityId === item.id);
        return <article className="co-card" key={item.id}>
          <div className="co-photo"><DiscoveryImage {...propertyResultPhoto(item.hotel, item.image, item.topic)} fallbackLabel="Hotel image unavailable" /></div>
          <div className="co-copy">
            <div className="co-title"><div><span className="co-topic">{item.topic}</span><h2 aria-label={item.hotel}><a className="co-property-link" aria-label={`View hotel & topic: ${item.hotel}, ${item.topic}`} href={detailPath(item)} onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate(detailPath(item)); } }}>{item.hotel}</a></h2><p>{item.city}, {item.region}, United States <i /> {item.type}</p></div><span className="co-city">{item.city}</span></div>
            <div className="co-standout"><span>What stands out</span><p>{item.standout}</p></div>
            <div className="co-bottom">
              <div className="co-dates"><div><span>Express interest by</span><strong>{item.claimBy}</strong></div>{item.plannedSlotId && <div><span>Target publication month</span><strong>{item.planningMonth ? item.publication : item.publicationEnd}</strong></div>}</div>
              <div className="co-actions"><CuratedInterestAction brandId={brandId} opportunityId={item.id} hotel={item.hotel} topic={item.topic} disabled={!!error} /></div>
            </div>
            {activation ? <p className="co-interest-state">{activation.status === "published" ? "Article published" : "Assigned · in progress"}</p> : isInterested && <p className="co-interest-state">Interest recorded · awaiting Curacity assignment</p>}
          </div>
        </article>;
      })}
      {!visible.length && !error && <section className="co-empty"><h2>{interestedOnly && !interested.length ? "No interested hotel topics yet." : "No opportunities in this mix."}</h2><p>{interestedOnly && !interested.length ? `Choose “I’m interested” on a hotel topic for ${brand.name} to see it here. Curacity’s assignment is a separate step.` : "Try another topic or destination."}</p><button type="button" className="co-view" onClick={interestedOnly && !interested.length ? () => navigate(`/?brand=${brandId}`) : reset}>{interestedOnly && !interested.length ? "Explore opportunities" : "Reset filters"}</button></section>}
    </div>
    <p className="co-feedback" role="status">{feedback}</p>
      <footer className="co-footnote"><p>Property facts with linked sources are based on those sources. Staff-planned pairings may have unverified supporting facts. Walker Hotel Greenwich Village, Aman New York, and Lotte New York Palace use official property photography; other images are illustrative. Photo reuse rights require confirmation before public use. Expressing interest does not reserve an article. Your activation begins when Curacity assigns it to you.</p>{!interestedOnly && <button type="button" onClick={() => navigate("/discovery-reference")}>Earlier discovery experience ↗</button>}</footer>
  </main>;
}
