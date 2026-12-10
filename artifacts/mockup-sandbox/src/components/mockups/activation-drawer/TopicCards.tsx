import { useState } from "react";
import "./_group.css";
import "./TopicCards.css";

type Topic = { id: string; name: string; rank: number; total: number; rate: number; well: boolean; publishers: string[] };
type Stage = "Unassigned" | "Matched" | "Committed" | "Published";
const allPublishers = [
  "Outside", "Travel + Leisure", "Forbes Travel Guide", "Food & Wine", "Well+Good",
  "Luxury Columnist", "Open Air Journal", "Table Notebook", "Design Dispatch",
  "City Weekender", "Slow Stays", "Wellness Notes",
];
const initialTopics: Topic[] = [
  { id: "ski", name: "Ski & Mountain", rank: 5, total: 10, rate: 13, well: false, publishers: ["Outside"] },
  { id: "wellness", name: "Wellness & Spa", rank: 7, total: 9, rate: 16, well: false, publishers: ["Travel + Leisure", "Forbes Travel Guide", "Outside", "Food & Wine", "Well+Good"] },
  { id: "eco", name: "Eco & Sustainability", rank: 4, total: 7, rate: 8, well: false, publishers: ["Outside", "Travel + Leisure", "Well+Good"] },
  { id: "beach", name: "Beach & Ocean", rank: 2, total: 8, rate: 34, well: true, publishers: ["Travel + Leisure", "Outside", "Forbes Travel Guide", "Open Air Journal"] },
  { id: "dining", name: "Island Dining", rank: 6, total: 11, rate: 12, well: false, publishers: ["Food & Wine", "Travel + Leisure", "Table Notebook"] },
  { id: "culture", name: "Culture & Local Heritage", rank: 8, total: 12, rate: 9, well: false, publishers: ["Forbes Travel Guide", "Travel + Leisure", "Luxury Columnist"] },
];

export function TopicCards() {
  const [topics, setTopics] = useState(initialTopics);
  const [selectedId, setSelectedId] = useState("");
  const [stage, setStage] = useState<Stage>("Unassigned");
  const [addChoice, setAddChoice] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  const togglePublisher = (topicId: string, name: string) => setTopics(current => current.map(topic =>
    topic.id === topicId ? { ...topic, publishers: topic.publishers.filter(publisher => publisher !== name) } : topic));
  const addPublisher = (topicId: string) => {
    const name = addChoice[topicId];
    if (!name) return;
    setTopics(current => current.map(topic => topic.id === topicId && !topic.publishers.includes(name)
      ? { ...topic, publishers: [...topic.publishers, name] } : topic));
    setAddChoice(current => ({ ...current, [topicId]: "" }));
  };
  const previewStage = (nextStage: Stage) => {
    setStage(nextStage);
    if (nextStage !== "Unassigned" && !selectedId) setSelectedId("wellness");
    setFeedback("");
  };
  const committedTopic = topics.find(topic => topic.id === selectedId) ?? topics[1];
  const publisher = "Travel + Leisure";
  return <main className="activation-drawer">
    <section className="ad-panel" aria-label="Monthly topic and publisher plan">
      <header className="ad-header">
        <div><h1>One&amp;Only Reethi Rah</h1><p className="ad-subtitle">April 2027 · Elite <span className="ad-sample">Sample data</span></p></div>
        <button className="ad-close" type="button" aria-label="Close schedule panel" onClick={() => setFeedback("Schedule drawer closed.")}>×</button>
      </header>
      <div className="ad-status" role="tablist" aria-label="Preview monthly planning status">
        {(["Unassigned", "Matched", "Committed", "Published"] as Stage[]).map(item =>
          <button type="button" role="tab" aria-selected={stage === item} className={stage === item ? "is-active" : ""}
            key={item} onClick={() => previewStage(item)}>{item}</button>)}
      </div>
      <div className="ad-body">
        {stage === "Unassigned" || stage === "Matched" ? <>
        <div className="ad-stage-intro"><p className="ad-kicker">{stage === "Unassigned" ? "Choose this month’s topic" : "Matched for publisher review"}</p>
          <p>{stage === "Unassigned" ? "Compare topic performance, then select who should see each opportunity." : "Each topic has its own publisher fit. Review the selected topic and its recipients below."}</p></div>
        <div className="ad-topic-list" role="radiogroup" aria-label="Select a topic for the monthly plan">
          {[...topics].sort((a, b) => Number(a.well) - Number(b.well)).map(topic => {
            const selected = selectedId === topic.id;
            const available = allPublishers.filter(name => !topic.publishers.includes(name));
            return <article className={`ad-topic-card${selected ? " is-selected" : ""}${topic.well ? " is-well" : ""}`} key={topic.id}>
              <div className="ad-card-head">
                <span className="ad-rank" aria-label={`Ranked ${topic.rank} of ${topic.total}`}>Ranked<strong>{topic.rank}</strong><small>of {topic.total}</small></span>
                <span className="ad-topic-title">{topic.name}{topic.well && <small style={{ display: "block", marginTop: 4, color: "#48715c", fontSize: 11, fontWeight: 500 }}>Performing well</small>}</span>
                <span className="ad-card-right" aria-label={`${topic.rate}% recommendation rate`}>
                  <i className={`ad-rating-dot${topic.well ? " well" : topic.rate < 10 ? " alert" : ""}`} aria-hidden="true" />
                  <strong className="ad-rate">{topic.rate}%</strong><small className="ad-rate-label">Rec rate</small>
                </span>
                <button className="ad-topic-select" type="button" role="radio" aria-checked={selected}
                  aria-label={`Select ${topic.name}${selected ? ", selected" : ""}`} onClick={() => setSelectedId(topic.id)}>
                  <span className="ad-sr-only">{selected ? "Selected" : "Select topic"}</span>
                </button>
              </div>
              <div className="ad-card-body">
                <div className="ad-brand-rows" aria-label={`${topic.name} recommended publishers`}>
                  {topic.publishers.length ? topic.publishers.map((name, index) => <div className="ad-brand-row" key={name}>
                    <span className="ad-brand-index">{index + 1}</span><span>{name}</span>
                    <button type="button" aria-label={`Remove ${name} from ${topic.name}`} onClick={() => togglePublisher(topic.id, name)}>×</button>
                  </div>) : <p className="ad-empty">No publishers selected for this topic.</p>}
                </div>
                <div className="ad-add-row">
                  <select aria-label={`Add publisher to ${topic.name}`} value={addChoice[topic.id] ?? ""}
                    onChange={event => setAddChoice(current => ({ ...current, [topic.id]: event.target.value }))}>
                    <option value="">Add publisher...</option>
                    {available.map(name => <option key={name} value={name}>{name}</option>)}
                  </select>
                  <button type="button" disabled={!addChoice[topic.id]} onClick={() => addPublisher(topic.id)}>Add</button>
                </div>
              </div>
            </article>;
          })}
        </div>
        <p className="ad-cards-footer-note">Recommendations are a starting point, not an award. A publisher and delivery date are set only when committed.</p>
        </> : <section className={`ad-delivery-record ${stage === "Published" ? "is-published" : "is-committed"}`} aria-label={`${stage} article details`}>
          <div className="ad-record-topline"><span>{stage === "Committed" ? "AWARDED ACTIVATION" : "PUBLISHED ARTICLE"}</span><span className="ad-record-state">{stage}</span></div>
          <h2>{committedTopic.name}</h2>
          <dl className="ad-record-grid">
            <div><dt>Hotel</dt><dd>One&amp;Only Reethi Rah</dd></div>
            <div><dt>Topic</dt><dd>{committedTopic.name}</dd></div>
            <div><dt>Publisher</dt><dd>{publisher}</dd></div>
            {stage === "Committed"
              ? <div className="ad-record-emphasis"><dt>Committed delivery date</dt><dd>May 16, 2027</dd></div>
              : <><div><dt>Launch date</dt><dd>May 12, 2027</dd></div>
                <div className="ad-record-url"><dt>Published article URL</dt><dd><a href="https://example.com/reethi-rah-wellness" target="_blank" rel="noreferrer">travelandleisure.com/reethi-rah-wellness</a></dd></div></>}
          </dl>
          {stage === "Committed" && <p className="ad-record-note">One publisher is assigned. The date shown is the delivery date they committed to.</p>}
          {stage === "Published" && <p className="ad-record-note">The live article is recorded with its launch date and URL.</p>}
        </section>}
        {feedback && <p className="ad-feedback" role="status">{feedback}</p>}
      </div>
      {(stage === "Unassigned" || stage === "Matched") && <footer className="ad-footer">
        <p className="ad-footer-note">{selectedId ? `Selected: ${topics.find(topic => topic.id === selectedId)?.name}` : "Select a topic to include in this plan."}</p>
        <button className="ad-button" type="button" onClick={() => {
          if (!selectedId) return setFeedback("Select a topic before saving the monthly plan.");
          setStage("Matched");
          setFeedback(`Monthly plan matched for ${topics.find(topic => topic.id === selectedId)?.name}.`);
        }}>{stage === "Matched" ? "Save matched plan" : "Match publishers"}</button>
      </footer>}
    </section>
  </main>;
}

export default TopicCards;
