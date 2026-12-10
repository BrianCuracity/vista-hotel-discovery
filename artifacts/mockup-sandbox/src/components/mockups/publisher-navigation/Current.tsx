import { useMemo, useState } from "react";
import { opportunities, publishingBrands, type Opportunity } from "./_data";
import "./_group.css";

const logo = "/__mockup/images/curated-results/curacity-vista.svg";

export function Header({ brandId, setBrandId, interestedCount }: { brandId: string; setBrandId: (id: string) => void; interestedCount: number }) {
  const brand = publishingBrands.find(item => item.id === brandId) ?? publishingBrands[0];
  return <header className="hd-header hd-header--publisher">
    <button className="hd-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Curacity home">
      <img src={logo} alt="Curacity VISTA" />
    </button>
    <div className="hd-header-right">
      <div className="hd-view-switch" role="group" aria-label="Curacity workspace">
        <button type="button" aria-pressed="true" className="is-active">Publisher</button>
        <button type="button" aria-pressed="false">Curacity Admin</button>
      </div>
      <nav className="hd-nav" aria-label="Main navigation">
        <label className="hd-publishing-brand"><span>Publishing brand</span>
          <select aria-label="Switch publishing brand" value={brandId} onChange={event => setBrandId(event.target.value)}>
            {publishingBrands.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <button type="button" aria-current="page">Discover</button>
        <button type="button" className="hd-nav-save">Interested hotel topics <span className="hd-count" aria-label={`${interestedCount} interested hotel topics for the selected brand`}>{interestedCount}</span></button>
        <button type="button">My Activations</button>
        <button type="button" className="hd-nav-profile">User Profile</button>
      </nav>
    </div>
    <span className="sr-only">{brand.name} selected</span>
  </header>;
}

function InterestDialog({ item, options, onClose, onSave }: {
  item: Opportunity;
  options: Opportunity[];
  onClose: () => void;
  onSave: (item: Opportunity) => void;
}) {
  const [selectedId, setSelectedId] = useState(item.id);
  const [publicationDate, setPublicationDate] = useState("");
  const selected = options.find(option => option.id === selectedId) ?? item;
  return <div className="co-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="co-interest-dialog co-interest-dialog--visible" role="dialog" aria-modal="true" aria-labelledby="co-interest-dialog-title">
      <div className="co-interest-dialog__frame">
        <header className="co-interest-dialog__header">
          <div>
            <p className="co-interest-dialog__eyebrow">Curacity · interest</p>
            <h2 id="co-interest-dialog-title">Propose a publication date</h2>
            <p className="co-interest-dialog__context">{selected.hotel} · {selected.topic}</p>
          </div>
          <button className="co-interest-dialog__close" type="button" aria-label="Close without saving" onClick={onClose}>×</button>
        </header>
        <div className="co-interest-dialog__body">
          {options.length > 1 && <label className="co-topic-picker">Hotel topic
            <select aria-label={`Choose a topic at ${item.hotel}`} value={selectedId} onChange={event => setSelectedId(event.target.value)}>
              {options.map(option => <option key={option.id} value={option.id}>{option.topic}</option>)}
            </select>
          </label>}
          <p className="co-editor-heading">Proposed timing <span>Optional</span></p>
          <p className="co-editor-note">A preference only. It does not change the opportunity deadline or assign the story.</p>
          <div className="co-date-fields">
            <label style={{ gridColumn: "1 / -1" }}>Proposed publication date<input type="date" value={publicationDate} onChange={event => setPublicationDate(event.target.value)} /></label>
          </div>
        </div>
        <footer className="co-interest-dialog__actions">
          <button className="co-claim" type="button" onClick={() => onSave(selected)}>Save interest</button>
          <button className="co-editor-cancel" type="button" onClick={onClose}>Cancel</button>
        </footer>
      </div>
    </section>
  </div>;
}

export function _Directory({ brandName = "Luxury Columnist", onInterest }: { brandName?: string; onInterest?: (item: Opportunity) => void } = {}) {
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [destination, setDestination] = useState("");
  const [dialogItem, setDialogItem] = useState<Opportunity | null>(null);
  const [feedback, setFeedback] = useState("");
  const filtered = useMemo(() => opportunities.filter(item =>
    (!topicFilter || item.topicId === topicFilter) &&
    (!destination || item.city === destination) &&
    `${item.hotel} ${item.city} ${item.region} ${item.topic}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [query, topicFilter, destination]);
  const groups = useMemo(() => {
    const grouped = new Map<string, Opportunity[]>();
    filtered.forEach(item => grouped.set(item.hotelId, [...(grouped.get(item.hotelId) ?? []), item]));
    return [...grouped].map(([id, items]) => ({
      id, items: items.sort((a, b) => Date.parse(a.claimBy) - Date.parse(b.claimBy)),
    })).sort((a, b) => Date.parse(a.items[0].claimBy) - Date.parse(b.items[0].claimBy));
  }, [filtered]);
  const topics = [...new Map(opportunities.map(item => [item.topicId, item.topic])).entries()];
  const destinations = [...new Set(opportunities.map(item => item.city))];
  const uniqueTopics = new Set(filtered.map(item => item.topicId)).size;
  const uniqueHotels = new Set(filtered.map(item => item.hotelId)).size;
  const reset = () => { setQuery(""); setTopicFilter(""); setDestination(""); };

  return <main className="db-page">
    <section className="db-intro"><div><p className="db-eyebrow">Your curated hotel directory</p>
      <h1>Hotels for <strong>{brandName}</strong></h1>
      <p>Explore properties and express interest in the matched topics you would like to cover.</p>
    </div><div className="db-summary"><strong>{uniqueHotels} hotels · {uniqueTopics} topics</strong><span>{filtered.length} dated hotel–topic offers</span></div></section>
    <section className="db-controls" aria-label="Filter curated results">
      <label className="db-search">Search topics, hotels or markets<input type="search" placeholder="Topic, hotel or market" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>Topic<select value={topicFilter} onChange={event => setTopicFilter(event.target.value)}><option value="">All matched topics</option>{topics.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label>Destination<select value={destination} onChange={event => setDestination(event.target.value)}><option value="">All destinations</option>{destinations.map(city => <option key={city}>{city}</option>)}</select></label>
      <button className="db-reset" type="button" onClick={reset} disabled={!query && !topicFilter && !destination}>Reset</button>
    </section>
    <div className="db-meta" aria-live="polite"><strong>{groups.length} hotels · {filtered.length} hotel–topic offers</strong><span>Ordered by nearest deadline</span></div>
    <section className="db-results db-results--hotels" aria-label="Curated hotels">
      {groups.map(group => {
        const first = group.items[0];
        const topicsAtHotel = [...new Map(group.items.map(item => [item.topicId, item])).values()];
        return <article className="db-card" key={group.id}>
          <figure className="db-image">
            <img className="hd-image" src={first.image} alt={`Illustrative ${first.topic.toLowerCase()} scene, not a photograph of ${first.hotel}`} />
          </figure>
          <div className="db-card-body">
            <p className="db-market">{first.city}, {first.region}</p>
            <h2><a href="#hotel" onClick={event => event.preventDefault()}>{first.hotel}</a></h2>
            <div className="db-pills" aria-label="Matched topics">
              {topicsAtHotel.slice(0, 3).map(item => <span key={item.id}>{item.topic}</span>)}
              {topicsAtHotel.length > 3 && <span>+{topicsAtHotel.length - 3} more</span>}
            </div>
            <div className="db-card-footer">
              <div className="db-card-deadline"><span>Express interest by</span><strong>{first.claimBy}</strong></div>
              <div className="db-card-actions">
                <button className="co-claim" type="button" onClick={() => setDialogItem(first)}>Express interest <span aria-hidden="true">→</span></button>
              </div>
            </div>
          </div>
        </article>;
      })}
      {!groups.length && <section className="db-empty"><h2>No matches in this selection</h2><p>Try another hotel name, topic, destination or publishing brand.</p><button type="button" onClick={reset}>Clear search and filters</button></section>}
    </section>
    <p role="status" className="db-feedback">{feedback}</p>
    <footer className="db-note">Property facts link to their sources; planned pairings without official sources remain unverified. Articles are assigned by Curacity after publishers express interest.</footer>
    {dialogItem && <InterestDialog item={dialogItem} options={opportunities.filter(item => item.hotelId === dialogItem.hotelId)} onClose={() => setDialogItem(null)} onSave={item => { setFeedback(`Interest recorded for ${item.hotel} · ${item.topic}. This is not an assignment.`); onInterest?.(item); setDialogItem(null); }} />}
  </main>;
}

export default function Current() {
  const [brandId, setBrandId] = useState(publishingBrands[0].id);
  const [interested, setInterested] = useState<string[]>([]);
  const brandName = publishingBrands.find(item => item.id === brandId)?.name ?? publishingBrands[0].name;
  const Directory = _Directory;
  return <div className="hd-app publisher-navigation">
    <Header brandId={brandId} setBrandId={setBrandId} interestedCount={interested.length} />
    <Directory brandName={brandName} onInterest={item => setInterested(current => current.includes(item.id) ? current : [...current, item.id])} />
  </div>;
}
