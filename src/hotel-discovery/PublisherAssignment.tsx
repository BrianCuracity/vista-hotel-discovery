import { useState } from "react";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { usePlanning } from "./PlanningStore";
import { publishingBrands } from "./curatedOpportunities";
import { monthBounds, slotMonth, slotOffers, type Slot } from "./planningModel";
import { marketplaceToday } from "./marketplaceCalendar";

/** Staff-only surface, rendered inside the Mission Control reservation drawer. */
export default function PublisherAssignment({ slot }: { slot: Slot }) {
  const planning = usePlanning();
  const awards = useAwardedActivations();
  const [choice, setChoice] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const eligible = (slot.interests ?? []).filter(i => slot.status === "visible" &&
    slotOffers(slot).some(o => o.topicId === i.topicId && o.recipients.includes(i.brandId)) &&
    !planning.state.definitions.find(d => d.id === i.topicId)?.retired);
  const selected = eligible.find(i => `${i.brandId}:${i.topicId}` === choice);
  const bounds = monthBounds(slotMonth(slot));
  if (!slot.interests?.length) return null;
  return <section className="aam-assignment" aria-label="Interested publishers">
    <h3>Interested publishers</h3>
    <p>Review the proposed dates, then assign one publisher and topic. The other offers stay open until assignment.</p>
    {eligible.length ? <form onSubmit={async event => {
      event.preventDefault();
      if (!selected || busy) return;
      setBusy(true);
      await awards.assign(slot.id, selected.topicId, selected.brandId, date);
      setBusy(false);
    }}>
      <fieldset disabled={busy || planning.blocked || awards.blocked}>
        <legend>Choose a publisher and topic</legend>
        {eligible.map(interest => {
          const key = `${interest.brandId}:${interest.topicId}`;
          return <label className="aam-interest-option" key={key}>
            <input type="radio" name="assignment" value={key} checked={choice === key} onChange={() => { setChoice(key); setDate(interest.proposedDate); }} />
            <span><strong>{publishingBrands.find(b => b.id === interest.brandId)?.name}</strong>
              <span>{planning.state.definitions.find(d => d.id === interest.topicId)?.name}</span>
              <span>Proposed publication: {new Date(`${interest.proposedDate}T12:00:00Z`).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" })}</span>
            </span>
          </label>;
        })}
        <label className="aam-field">Assigned publication date
          <input type="date" required value={date} min={[bounds.start, marketplaceToday()].sort().at(-1)} max={bounds.end} onChange={e => setDate(e.target.value)} />
        </label>
        <p>Assignment confirms this publisher’s delivery date, closes the other offers for this article, and adds it to their activations.</p>
        <button className="aam-action" type="submit" disabled={!selected || !date}>{busy ? "Assigning…" : "Assign activation"}</button>
      </fieldset>
    </form> : <p>No currently eligible interest. Review this article’s topic and publisher eligibility before assigning.</p>}
    {awards.error && <p role="alert" className="aam-feedback">{awards.error}</p>}
  </section>;
}
