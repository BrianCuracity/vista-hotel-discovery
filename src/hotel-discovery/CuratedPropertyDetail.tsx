import { useEffect, type MouseEvent } from "react";
import { curatedOpportunities, publishingBrands } from "./curatedOpportunities";
import { DiscoveryImage } from "./DiscoveryComponents";
import { useCuratedInterest } from "./CuratedInterest";
import CuratedInterestAction from "./CuratedInterestAction";
import PropertyReference from "./PropertyReference";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { usePlanning } from "./PlanningStore";
import { opportunitiesForBrand, type ManagedOpportunity } from "./planningOpportunities";
import { planningHotels } from "./planningModel";
import "./curatedResults.css";

export function isCuratedHotel(hotelId?: string) {
  return curatedOpportunities.some(item => item.id.split(":")[0] === hotelId) ||
    ((new URLSearchParams(window.location.search).has("opportunity") || new URLSearchParams(window.location.search).has("brand")) && planningHotels.some(h => h.id === hotelId));
}

export default function CuratedPropertyDetail({ hotelId, navigate }: { hotelId?: string; navigate: (path: string) => void }) {
  const params = new URLSearchParams(window.location.search);
  const planning = usePlanning();
  const interestContext = useCuratedInterest();
  const { records, allRecords, blocked: awardsBlocked } = useAwardedActivations();
  const requestedBrand = params.get("brand") ?? interestContext.activeBrandId;
  const managedInterests = planning.state.slots.flatMap(s => (s.interests ?? []).filter(i => i.brandId === requestedBrand).map(i => `${s.hotelId}:${i.topicId}:${s.id}`));
  const retained = [...(interestContext.interests[requestedBrand] ?? []), ...managedInterests, ...allRecords.filter(r => r.brandId === requestedBrand).map(r => r.opportunityId)];
  const hotelOpportunities = planning.blocked || awardsBlocked ? [] : opportunitiesForBrand(planning.state, requestedBrand, retained, allRecords).filter(item => item.id.split(":")[0] === hotelId);
  const item = params.has("opportunity") ? hotelOpportunities.find(entry => entry.id === params.get("opportunity")) : params.has("topic") ? hotelOpportunities.find(entry => entry.topicId === params.get("topic")) : hotelOpportunities[0];
  const brand = params.has("brand")
    ? publishingBrands.find(entry => entry.id === params.get("brand"))
    : publishingBrands.find(entry => entry.id === requestedBrand);
  const { selected, error, feedback, setActiveBrand } = useCuratedInterest(brand?.id ?? "");
  useEffect(() => { if (brand) setActiveBrand(brand.id); }, [brand, setActiveBrand]);
  const returnParams = new URLSearchParams();
  if (brand) returnParams.set("brand", brand.id);
  for (const key of ["filterTopic", "filterDestination", "browse", "q"]) {
    const value = params.get(key);
    if (value) returnParams.set(key, value);
  }
  if (params.get("browseHotel")) returnParams.set("hotel", params.get("browseHotel")!);
  if (params.get("browseTopic")) returnParams.set("topic", params.get("browseTopic")!);
  const fromInterested = params.get("from") === "interested";
  const returnBase = fromInterested ? "/interested" : "/";
  const returnPath = returnParams.size ? `${returnBase}?${returnParams}` : returnBase;
  if (!item || !brand) return <main className="hd-shell co-property">
    {planning.blocked && <p role="alert">{planning.error} Recipient eligibility cannot be verified.</p>}
    <h1>Hotel topic unavailable</h1><p>This hotel/topic pairing is not available for the selected publishing brand.</p>
    <button className="hd-text-link" onClick={() => navigate(returnPath)}>Back to curated opportunities</button>
  </main>;
  const isInterested = selected.includes(item.id);
  const activation = records.find(record => record.brandId === brand.id && record.opportunityId === item.id);
  const availableOpportunities = opportunitiesForBrand(planning.state, brand.id, [], allRecords);
  const otherTopics = availableOpportunities.filter(entry => entry.id.split(":")[0] === hotelId && entry.id !== item.id);
  const seenHotels = new Set<string>();
  const otherHotels = availableOpportunities.filter(entry => {
    const identity = entry.id.split(":")[0];
    if (entry.closed || entry.topicId !== item.topicId || identity === hotelId || seenHotels.has(identity)) return false;
    seenHotels.add(identity);
    return true;
  });
  function detailPath(opportunity: ManagedOpportunity) {
    const query = new URLSearchParams(returnParams);
    query.set("topic", opportunity.topicId);
    query.set("opportunity", opportunity.id);
    if (fromInterested) query.set("from", "interested");
    return `/hotels/${encodeURIComponent(opportunity.id.split(":")[0])}?${query}`;
  }
  function followLink(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(event.currentTarget.getAttribute("href")!);
  }
  return <main className="hd-shell co-property">
    <a className="hd-breadcrumb" href={returnPath} onClick={followLink}>{fromInterested ? "← Back to interested hotel topics" : "← Back to curated opportunities"}</a>
    <section className="co-property-hero" aria-label="Hotel and selected topic">
      <div className="hd-hotel-heading">
        <p className="hd-eyebrow">Curated for {brand.name}</p>
        <h1>{item.hotel}</h1><p className="hd-hotel-location">{item.city}, {item.region}, United States</p>
      </div>
      <section className="hd-lead-topic" aria-labelledby="curated-topic-title">
        <p className="hd-eyebrow">Selected topic · {item.topic}</p>
        <h2 id="curated-topic-title">What stands out for {item.topic}</h2>
        <article className="hd-fact hd-fact-lead"><div className="hd-fact-copy">
          <p className="co-property-standout"><strong>{item.standout}</strong></p>
          <p className="hd-source">Source: {item.source.url ? <><a href={item.source.url} target="_blank" rel="noreferrer">{item.source.title} ↗</a> · Checked {item.source.checkedOn}</> : <>{item.source.title} · not a verified property source</>}</p>
        </div></article>
      </section>
      <figure className="hd-hotel-photo">
        <DiscoveryImage src={item.image} alt={`Illustrative ${item.topic.toLowerCase()} scene, not a photograph of ${item.hotel}`} />
        <figcaption className="hd-photo-caption">Illustrative topic photography · not this property</figcaption>
      </figure>
    </section>
    <section className="hd-hotel-facts">
      <section className="co-property-claim" aria-label="Hotel topic interest">
        <div><p className="hd-eyebrow">{item.topic} · {brand.name}</p>
          <div className="co-dates"><div><span>Express interest by</span><strong>{item.claimBy}</strong></div>{item.plannedSlotId && <div><span>Target publication month</span><strong>{item.planningMonth ? item.publication : item.publicationEnd}</strong></div>}</div>
        </div>
        <CuratedInterestAction brandId={brand.id} opportunityId={item.id} hotel={item.hotel} topic={item.topic} disabled={!!error} />
        <p className="co-assignment-note">{activation ? <>{activation.status === "published" ? "Article published" : "Assigned · in progress"}. <button className="hd-text-link" onClick={() => navigate(`/content/${encodeURIComponent(activation.id)}`)}>View activation</button></> : <>{isInterested ? "Interest recorded · awaiting assignment. " : ""}Multiple publishers may express interest. Curacity assigns the hotel and topic to one publisher before work begins.</>}</p>
        {error && <p role="alert" className="co-error">{error}</p>}
        <p className="co-feedback" role="status">{feedback}</p>
      </section>
      <PropertyReference item={item} />
      <section className="hd-hotel-overview" aria-labelledby="curated-topic-evidence">
        <p className="hd-eyebrow">Supporting the selected topic</p><h2 id="curated-topic-evidence">Property-source details</h2>
        <p>{item.source.url ? item.source.evidence : "Unavailable · no verified official property evidence for this selected topic. A planning requirement or illustrative fixture is not evidence of a hotel offering."}</p>
        {item.source.url && <a href={item.source.url} target="_blank" rel="noreferrer">Read the official property source ↗</a>}
      </section>
      <div className="co-property-related">
      <section className="hd-hotel-distinction" aria-labelledby="curated-other-topics">
        <h2 id="curated-other-topics">Other topics at this hotel</h2>
        {otherTopics.length ? otherTopics.map(other => <article key={other.id}><h3>{other.topic}</h3><p>{other.standout}</p></article>) : <p>No other verified topics are recorded for this property yet. The facts above support {item.topic}, not a separate topic.</p>}
      </section>
      <section className="hd-hotel-distinction" aria-labelledby="curated-other-hotels">
        <p className="hd-eyebrow">{item.topic} · {brand.name}</p>
        <h2 id="curated-other-hotels">Other hotels for this topic</h2>
        {otherHotels.length ? <ul className="co-property-hotel-list">
          {otherHotels.map(other => <li key={other.id}>
            <h3><a href={detailPath(other)} onClick={followLink}>{other.hotel}<span aria-hidden="true"> ↗</span></a></h3>
            <p className="co-property-related-location">{other.city}, {other.region}</p>
            <p>{other.standout}</p>
          </li>)}
        </ul> : <div className="co-property-related-empty"><p>No other eligible hotels for {item.topic} are currently available to {brand.name}.</p><p>This list only includes open opportunities for this publisher.</p></div>}
      </section>
      </div>
      <p className="co-footnote">Standout facts are based on the linked official property source; confirm current offerings before publication. Photography and dates are illustrative. Prototype only: interest is browser-local and brand-specific, not submitted to Curacity. It is not a reservation or assignment.</p>
    </section>
  </main>;
}
