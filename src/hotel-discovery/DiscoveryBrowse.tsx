import { useEffect, useRef, useState, type MouseEvent } from "react";
import { DiscoveryImage } from "./DiscoveryComponents";
import { publishingBrands } from "./curatedOpportunities";
import { usePlanning } from "./PlanningStore";
import { useCuratedInterest, type ProposedRange } from "./CuratedInterest";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { opportunitiesForBrand, type ManagedOpportunity } from "./planningOpportunities";
import { deadlineLabel, filterBrowseOpportunities, groupBrowseOpportunities, opportunityHotelId } from "./discoveryBrowseModel";
import CuratedInterestAction from "./CuratedInterestAction";
import PropertyReference from "./PropertyReference";
import HotelPhotoCollage from "./HotelPhotoCollage";
import { propertyResultPhoto } from "./propertyPhotos";
import "./curatedResults.css";
import "./discoveryBrowse.css";

function shortDate(value?: string) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(value.length === 10 ? `${value}T12:00:00Z` : value),
  );
}

function formatProposedTiming(range?: ProposedRange, singleDate?: string) {
  if (range?.startDate && range?.endDate) {
    if (range.startDate === range.endDate) return shortDate(range.startDate);
    return `${shortDate(range.startDate)} – ${shortDate(range.endDate)}`;
  }
  if (singleDate) return shortDate(singleDate);
  return "Flexible timing";
}

export default function DiscoveryBrowse({ navigate }: { navigate: (path: string) => void }) {
  const params = new URLSearchParams(window.location.search);
  const hotelId = params.get("hotel");
  const planning = usePlanning();
  const awards = useAwardedActivations();
  const interest = useCuratedInterest();
  const requestedBrand = params.get("brand");
  const brandId = publishingBrands.some(b => b.id === requestedBrand) ? requestedBrand! : interest.activeBrandId;
  const brand = publishingBrands.find(b => b.id === brandId)!;
  const { selected: interestedOpportunityIds, proposals } = useCuratedInterest(brandId);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [topicFilter, setTopicFilter] = useState(params.get("filterTopic") ?? "");
  const [destination, setDestination] = useState(params.get("filterDestination") ?? "");
  const heading = useRef<HTMLHeadingElement>(null);
  const blocked = planning.blocked || awards.blocked;
  const opportunities = blocked ? [] : opportunitiesForBrand(planning.state, brandId, [], awards.allRecords).filter(item => !item.closed);
  const filtered = filterBrowseOpportunities(opportunities, query, topicFilter, destination);
  const groups = groupBrowseOpportunities(filtered, "hotels");
  const detailItems = opportunities.filter(item => opportunityHotelId(item) === hotelId);
  const representative = detailItems[0];
  useEffect(() => { if (brandId !== interest.activeBrandId) interest.setActiveBrand(brandId); }, [brandId, interest.activeBrandId, interest.setActiveBrand]);
  useEffect(() => { setQuery(params.get("q") ?? ""); setTopicFilter(params.get("filterTopic") ?? ""); setDestination(params.get("filterDestination") ?? ""); }, [window.location.search]);
  useEffect(() => { if (hotelId) heading.current?.focus({ preventScroll: true }); }, [hotelId]);
  function path(overrides: Record<string, string | undefined> = {}) {
    const next = new URLSearchParams({ browse: "hotels", brand: brandId });
    if (query) next.set("q", query);
    if (topicFilter) next.set("filterTopic", topicFilter);
    if (destination) next.set("filterDestination", destination);
    for (const [key, value] of Object.entries(overrides)) value ? next.set(key, value) : next.delete(key);
    return `/?${next}`;
  }
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); navigate(event.currentTarget.getAttribute("href")!);
  }
  function reset() { setQuery(""); setTopicFilter(""); setDestination(""); }
  const uniqueHotels = new Set(filtered.map(opportunityHotelId)).size;
  const uniqueTopics = new Set(filtered.map(item => item.topicId)).size;

  function interestStateFor(item: ManagedOpportunity): { interested: boolean; timingLabel: string } {
    if (item.plannedSlotId) {
      const slot = planning.state.slots.find(s => s.id === item.plannedSlotId);
      const slotInterest = slot?.interests?.find(i => i.brandId === brandId && i.topicId === item.topicId);
      if (slotInterest) return { interested: true, timingLabel: formatProposedTiming(undefined, slotInterest.proposedDate) };
    }
    if (interestedOpportunityIds.includes(item.id)) {
      return { interested: true, timingLabel: formatProposedTiming(proposals[brandId]?.[item.id]) };
    }
    return { interested: false, timingLabel: "" };
  }

  function image(item: ManagedOpportunity, label = item.topic) {
    const photo = propertyResultPhoto(item.hotel, item.image, label);
    return <figure className="db-image">
      <DiscoveryImage {...photo} fallbackLabel="Hotel image unavailable" />
    </figure>;
  }
  function opportunityPanel(item: ManagedOpportunity) {
    const state = interestStateFor(item);
    return <article className={`db-opportunity${state.interested ? " db-opportunity--interested" : ""}`} key={item.id}>
      <div className="db-opportunity-main">
        <div className="db-opportunity-head">
          <div>
            <p className="db-opportunity-kicker">Matched topic · {item.topic}</p>
            <h3>{item.topic}</h3>
          </div>
          {state.interested && (
            <span className="db-interested-badge">
              <span className="db-interested-dot" aria-hidden="true" />
              Interested
            </span>
          )}
        </div>
        {item.planningMonth && <p className="db-market">Delivery month · {new Date(`${item.planningMonth}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}</p>}
        <p className="db-profile-topic-fact">{item.standout}</p>
        {state.interested && (
          <div className="db-opportunity-interest-summary">
            <p className="db-interest-status-line">
              Interest expressed <span aria-hidden="true">·</span> Awaiting Curacity assignment
            </p>
            <p className="db-interest-timing-line">
              Your proposed timing: <strong>{state.timingLabel}</strong>
            </p>
          </div>
        )}
      </div>
      <aside className="db-opportunity-aside">
        {!state.interested && <div className="db-deadline"><span>Express interest by</span><strong>{deadlineLabel(item)}</strong></div>}
        <CuratedInterestAction brandId={brandId} opportunityId={item.id} hotel={item.hotel} topic={item.topic} disabled={!!interest.error} />
      </aside>
    </article>;
  }
  return <main className={`db-page${hotelId ? " db-profile-collage-page" : ""}`}>
    {(planning.error || awards.error || interest.error) && <p className="db-error" role="alert">{planning.error || awards.error || interest.error}</p>}
    {interest.brandNotice && <p role="status">{interest.brandNotice}</p>}
    {hotelId ? <>
      <a className="db-back" href={path()} onClick={follow}>← Back to hotels</a>
      {representative ? <>
        <header className="db-detail-heading">
          <div className="db-detail-copy">
            <h1 ref={heading} tabIndex={-1}>{representative.hotel}</h1>
            <p className="db-detail-location">{representative.city}, {representative.region}</p>
          </div>
          <span className="db-profile-label">Hotel profile</span>
        </header>
        <HotelPhotoCollage image={representative.image} hotel={representative.hotel} />
        <div className="db-profile-section-heading"><p className="db-eyebrow">Coverage opportunity</p><h2>Matched {new Set(detailItems.map(i => i.topicId)).size === 1 ? "topic" : "topics"}</h2></div>
        <section className="db-opportunities" aria-label="Matched hotel topics">{detailItems.map(opportunityPanel)}</section>
        <p className="db-profile-assignment-note">Interest is not an assignment. Curacity reviews publisher interest and assigns one publisher to the article.</p>
        <section className="db-profile-research" aria-label="Property facts and resource kits">
          <div className="db-profile-section-heading db-profile-research-heading"><div><p className="db-eyebrow">Writer reference</p><h2>Property facts &amp; resource kits</h2></div><a href="#co-reference-assets-title">Jump to resources ↓</a></div>
          <PropertyReference item={representative} />
        </section>
      </> : <section className="db-empty"><h1 ref={heading} tabIndex={-1}>{blocked ? "Opportunities unavailable" : "No current matches"}</h1><p>{blocked ? "Eligibility could not be checked. Resolve the data error above before continuing." : "This selection is no longer available to this publishing brand. Return to the results to choose another."}</p></section>}
    </> : <>
      <section className="db-intro"><div><p className="db-eyebrow">Your curated hotel directory</p>
        <h1>Hotels for <strong>{brand.name}</strong></h1>
        <p>Explore properties and express interest in the matched topics you would like to cover.</p>
      </div><div className="db-summary"><strong>{uniqueHotels} hotels · {uniqueTopics} topics</strong><span>{filtered.length} dated hotel–topic offers</span></div></section>
      <section className="db-controls" aria-label="Filter curated results">
        <label className="db-search">Search topics, hotels or markets<input type="search" placeholder="Topic, hotel or market" value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label>Topic<select value={topicFilter} onChange={e => setTopicFilter(e.target.value)}><option value="">All matched topics</option>{[...new Map(opportunities.map(i => [i.topicId, i.topic])).entries()].map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Destination<select value={destination} onChange={e => setDestination(e.target.value)}><option value="">All destinations</option>{[...new Set(opportunities.map(i => i.city))].map(city => <option key={city}>{city}</option>)}</select></label>
        <button className="db-reset" onClick={reset} disabled={!query && !topicFilter && !destination}>Reset</button>
      </section>
      <div className="db-meta" aria-live="polite"><strong>{groups.length} hotels · {filtered.length} hotel–topic offers</strong><span>Ordered by nearest deadline</span></div>
      <section className="db-results db-results--hotels" aria-label="Curated hotels">
        {groups.map(group => {
          const first = group.items[0];
          const topics = [...new Map(group.items.map(i => [i.topicId, i])).values()];
          const target = path({ hotel: group.id });
          const interestedOffers = group.items
            .map(item => ({ item, state: interestStateFor(item) }))
            .filter(entry => entry.state.interested);
          const hasInterest = interestedOffers.length > 0;
          const primaryInterested = interestedOffers[0];
          const interestedTopicIds = new Set(interestedOffers.map(entry => entry.item.topicId));
          return <article className={`db-card${hasInterest ? " db-card--interested" : ""}`} key={group.id}>
            {image(first)}
            <div className="db-card-body">
              <div className="db-card-topline">
                <p className="db-market">{first.city}, {first.region}</p>
                {hasInterest && (
                  <span className="db-interested-badge">
                    <span className="db-interested-dot" aria-hidden="true" />
                    Interested
                  </span>
                )}
              </div>
              <h2><a href={target} onClick={follow}>{first.hotel}</a></h2>
              <div className="db-pills" aria-label="Matched topics">
                {topics.slice(0, 3).map(i => {
                  const topicInterested = interestedTopicIds.has(i.topicId);
                  return (
                    <span key={i.id} className={topicInterested ? "db-pill--interested" : ""}>
                      {topicInterested && <span className="db-pill-check" aria-hidden="true">✓</span>}
                      {i.topic}
                    </span>
                  );
                })}
                {topics.length > 3 && <span>+{topics.length - 3} more</span>}
              </div>
              <div className="db-card-footer">
                {hasInterest && primaryInterested ? (
                  <div className="db-proposed-timing-box">
                    <span className="db-proposed-timing-label">Your proposed timing</span>
                    <strong className="db-proposed-timing-value">{primaryInterested.state.timingLabel}</strong>
                  </div>
                ) : (
                  <div className="db-card-deadline"><span>Express interest by</span><strong>{deadlineLabel(first)}</strong></div>
                )}
                <div className="db-card-actions">
                  <CuratedInterestAction key={`${brandId}:${group.id}`} brandId={brandId} opportunityId={primaryInterested?.item.id ?? first.id} hotel={first.hotel} topic={primaryInterested?.item.topic ?? first.topic} options={group.items} disabled={!!interest.error} />
                </div>
              </div>
            </div>
          </article>;
        })}
        {!groups.length && <section className="db-empty"><h2>{blocked ? "Opportunities unavailable" : "No matches in this selection"}</h2><p>{blocked ? "Eligibility could not be verified. Please resolve the error above." : "Try another hotel name, topic, destination or publishing brand."}</p>{!blocked && <button onClick={reset}>Clear search and filters</button>}</section>}
      </section>
    </>}
    <p role="status" className="db-feedback">{interest.feedback}</p>
    <footer className="db-note">Property facts link to their sources; planned pairings without official sources remain unverified. Walker Hotel Greenwich Village, Aman New York, and Lotte New York Palace use official property photography; other images remain illustrative. Photo reuse rights require confirmation before public use. Articles are assigned by Curacity after publishers express interest.</footer>
  </main>;
}
