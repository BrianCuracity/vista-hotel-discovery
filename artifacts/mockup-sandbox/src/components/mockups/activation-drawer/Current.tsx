import { useState } from "react";
import "./_group.css";

type Topic = { id: string; name: string; rank: string; rate: string; performance: "Needs attention" | "Performing well"; recs: string[] };
type Publisher = { id: string; name: string };

const topics: Topic[] = [
  { id: "ski", name: "Ski & Mountain", rank: "5th of 10", rate: "13%", performance: "Needs attention", recs: ["Outside"] },
  { id: "wellness", name: "Wellness & Spa", rank: "7th of 9", rate: "16%", performance: "Needs attention", recs: ["Travel + Leisure", "Forbes Travel Guide", "Outside", "Food & Wine", "Well+Good"] },
  { id: "eco", name: "Eco & Sustainability", rank: "4th of 7", rate: "8%", performance: "Needs attention", recs: ["Outside", "Travel + Leisure"] },
  { id: "beach", name: "Beach & Ocean", rank: "2nd of 8", rate: "34%", performance: "Performing well", recs: ["Travel + Leisure", "Outside", "Luxury Columnist"] },
  { id: "dining", name: "Island Dining", rank: "6th of 11", rate: "12%", performance: "Needs attention", recs: ["Food & Wine", "Table Notebook", "Travel + Leisure"] },
  { id: "culture", name: "Culture & Local Heritage", rank: "8th of 12", rate: "9%", performance: "Needs attention", recs: ["Forbes Travel Guide", "Travel + Leisure"] },
];
const publishers: Publisher[] = [
  { id: "outside", name: "Outside" }, { id: "travel", name: "Travel + Leisure" },
  { id: "forbes", name: "Forbes Travel Guide" }, { id: "food", name: "Food & Wine" },
  { id: "wellgood", name: "Well+Good" }, { id: "luxury", name: "Luxury Columnist" },
  { id: "openair", name: "Open Air Journal" }, { id: "table", name: "Table Notebook" },
  { id: "design", name: "Design Dispatch" }, { id: "city", name: "City Weekender" },
  { id: "slow", name: "Slow Stays" }, { id: "wellnessnotes", name: "Wellness Notes" },
];

export function Current() {
  const [topicId, setTopicId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [month, setMonth] = useState("2027-04");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const selectedTopic = topics.find(topic => topic.id === topicId);
  const togglePublisher = (id: string, checked: boolean) => setSelected(current => checked ? [...new Set([...current, id])] : current.filter(item => item !== id));
  const applySuggestions = () => {
    if (selectedTopic) {
      setSelected(selectedTopic.recs.map(name => publishers.find(publisher => publisher.name === name)?.id).filter((id): id is string => !!id));
      setFeedback("Topic suggestions applied to the selected publisher list.");
    }
  };
  return <main className="activation-drawer">
    <section className="ad-panel" aria-label="Current monthly article planning drawer">
      <header className="ad-header">
        <div><h1>One&amp;Only Reethi Rah</h1><p className="ad-subtitle">April 2027 · Elite <span className="ad-sample">Sample data</span></p></div>
        <button className="ad-close" type="button" aria-label="Close schedule panel" onClick={() => setFeedback("Schedule drawer closed.")}>×</button>
      </header>
      <div className="ad-status" aria-label="Activation status">
        <span>Unassigned</span><span className="is-active">Matched</span><span>Committed</span><span>Published</span>
      </div>
      <div className="ad-body">
        <p className="ad-kicker">Article planning</p>
        <div className="ad-fields">
          <section className="ad-topic-fields" aria-label="Topic planning fields">
            <p className="ad-muted">Illustrative prototype configuration, performance and brand ordering. Not live analytics or AI matching.</p>
            <label className="ad-field">Hotel topic
              <select aria-label="Hotel topic" value={topicId} onChange={event => { setTopicId(event.target.value); setSelected([]); setFeedback(""); }}>
                <option value="">Choose a configured topic</option>
                {topics.map(topic => <option key={topic.id} value={topic.id}>{topic.name} · {topic.rank} · {topic.rate} recommendation rate{topic.performance === "Performing well" ? " · Performing well" : ""}</option>)}
              </select>
            </label>
            {selectedTopic && <section className="ad-topic-insight" aria-label="Topic performance">
              <div><p className="ad-section-label">Competitive position</p><strong>{selectedTopic.rank}</strong></div>
              <div><p className="ad-section-label">Recommendation rate</p><strong>{selectedTopic.rate}</strong></div>
              <span className={`ad-performance${selectedTopic.performance === "Performing well" ? " well" : ""}`}>{selectedTopic.performance}</span>
            </section>}
            <section className="ad-brands">
              <div className="ad-brands-head">
                <div><p className="ad-section-label">Suggested for this topic</p><p>Suggestions are a starting point, not the selected publisher list.</p></div>
                <button className="ad-button secondary" type="button" disabled={!selectedTopic} onClick={applySuggestions}>Apply suggestions</button>
              </div>
              {selectedTopic ? <div className="ad-suggestions">{selectedTopic.recs.map((name, index) => <span className="ad-suggestion" key={name}><i>{index + 1}</i>{name}</span>)}</div> : <p className="ad-muted">Choose a configured topic to see its initial suggestions.</p>}
            </section>
            <fieldset className="ad-picker">
              <legend>Selected publishers</legend>
              <p className="ad-muted">Choose any number of known publishers. Saved choices stay selected when you reopen this plan.</p>
              <div className="ad-recipient-list">{publishers.map(publisher => <label className="ad-recipient" key={publisher.id}>
                <input type="checkbox" checked={selected.includes(publisher.id)} onChange={event => togglePublisher(publisher.id, event.target.checked)} />{publisher.name}
              </label>)}</div>
            </fieldset>
          </section>
          <label className="ad-field">Planning month<input type="month" value={month} onChange={event => setMonth(event.target.value)} /></label>
          <label className="ad-field">Interest deadline<input type="date" value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
          <label className="ad-field">Staff notes<textarea value={notes} maxLength={2000} onChange={event => setNotes(event.target.value)} placeholder="Internal context for the editorial team" /></label>
        </div>
        {feedback && <p className="ad-feedback" role="status">{feedback}</p>}
      </div>
      <footer className="ad-footer">
        <p className="ad-footer-note">Choose a topic first. No publication date until commitment.</p>
        <button className="ad-button" type="button" onClick={() => setFeedback(`Monthly plan saved for ${month}.`)}>Save monthly plan</button>
      </footer>
    </section>
  </main>;
}

export default Current;
