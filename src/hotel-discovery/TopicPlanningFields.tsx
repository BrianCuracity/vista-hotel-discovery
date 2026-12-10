import { useState } from "react";
import { publishingBrands } from "./curatedOpportunities";
import { configuredTopics, performanceLabel, recommendationLabel, suggestedBrands } from "./hotelTopicPlanning";
import { slotOffers, type Definition, type Slot } from "./planningModel";
import "./annual-activation-matrix.css";
import "./topic-planning-cards.css";
import CuracityPicklist from "./CuracityPicklist";

type Props = { draft: Slot; onChange: (slot: Slot) => void; definitions: Definition[]; disabled?: boolean };

/** Topic-specific working lists stay local until their topic is selected and the plan is saved. */
export default function TopicPlanningFields({ draft, onChange, definitions, disabled = false }: Props) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const topics = configuredTopics(draft.hotelId).filter(topic => definitions.some(d => d.id === topic.topicId && !d.retired));
  const offers = slotOffers(draft);
  const recipientsFor = (id: string) => offers.find(o => o.topicId === id)?.recipients ?? suggestedBrands(draft.hotelId, id);
  const updateOffers = (next: typeof offers) => onChange({ ...draft, offers: next, topicId: next[0]?.topicId ?? "", recipients: next[0]?.recipients ?? [] });
  const selectTopic = (topicId: string) => {
    if (disabled) return;
    updateOffers(offers.some(o => o.topicId === topicId) ? offers.filter(o => o.topicId !== topicId)
      : [...offers, { topicId, recipients: [...recipientsFor(topicId)] }]);
  };
  const updateRecipients = (id: string, recipients: string[]) => {
    updateOffers(offers.some(o => o.topicId === id) ? offers.map(o => o.topicId === id ? { ...o, recipients } : o)
      : [...offers, { topicId: id, recipients }]);
  };
  return <div className="aam-topic-fields tpc">
    <div className="tpc-intro"><strong>Topics &amp; publishers</strong><span>Sample performance &amp; recommendations</span></div>
    {!topics.length && <p className="aam-topic-review">No topics are configured for this hotel.</p>}
    {!!draft.topicId && !topics.some(t => t.topicId === draft.topicId) && <p className="aam-topic-review">The saved topic is no longer configured. Select a current topic before offering this plan.</p>}
    <div className="tpc-list">
      {topics.map(topic => {
        const selected = offers.some(o => o.topicId === topic.topicId);
        const recipients = recipientsFor(topic.topicId);
        const name = definitions.find(d => d.id === topic.topicId)?.name ?? topic.topicId;
        const well = topic.performance === "performing-well";
        return <section className={`tpc-card${selected ? " is-selected" : ""}${well ? " is-well" : ""}`} key={topic.topicId} aria-label={name}>
          <header className="tpc-head">
            <div className="tpc-rank" aria-label={performanceLabel(topic)}>Ranked<strong>{topic.rank ?? "—"}</strong><small>{topic.competitiveSetSize ? `of ${topic.competitiveSetSize}` : "Unavailable"}</small></div>
            <div className="tpc-title">{name}{well && <small>Performing well</small>}</div>
            <div className="tpc-rate" aria-label={recommendationLabel(topic)}><strong>{topic.recommendationRate === undefined ? "—" : `${topic.recommendationRate}%`}</strong><small>Rec rate</small></div>
            <input type="checkbox" aria-label={`Select ${name}`} checked={selected} disabled={disabled} onChange={() => selectTopic(topic.topicId)} />
          </header>
          <div className="tpc-body">
            <ol className="tpc-brands">{recipients.map(id => <li key={id}>
              <span>{publishingBrands.find(b => b.id === id)?.name ?? id}</span>
              <button type="button" disabled={disabled} aria-label={`Remove ${publishingBrands.find(b => b.id === id)?.name ?? id} from ${name}`} onClick={() => updateRecipients(topic.topicId, recipients.filter(item => item !== id))}>×</button>
            </li>)}</ol>
            {!recipients.length && <p className="tpc-empty">No publisher suggestions yet. Add brands below.</p>}
            <div className="tpc-add">
              <CuracityPicklist label={`Add publisher to ${name}`} disabled={disabled} value={choices[topic.topicId] ?? ""} placeholder="Add publisher…" options={[{ value: "", label: "Add publisher…" }, ...publishingBrands.filter(b => !recipients.includes(b.id)).map(b => ({ value: b.id, label: b.name }))]} onChange={value => setChoices(current => ({ ...current, [topic.topicId]: value }))} />
              <button type="button" disabled={disabled || !choices[topic.topicId]} onClick={() => {
                updateRecipients(topic.topicId, [...new Set([...recipients, choices[topic.topicId]])]);
                setChoices(current => ({ ...current, [topic.topicId]: "" }));
              }}>Add</button>
            </div>
          </div>
        </section>;
      })}
    </div>
    <p className="tpc-note">Select eligible topics for one article reservation. Each selected topic keeps its own publisher list. Publishers express interest; Curacity assigns one publisher and topic, closing the other offers. Suggested topics use illustrative rank and recommendation rates, not a validated optimization model.</p>
  </div>;
}
