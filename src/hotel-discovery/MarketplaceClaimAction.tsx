import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { usePlanning } from "./PlanningStore";
import { managedOpportunityById } from "./planningOpportunities";
import { marketplaceToday } from "./marketplaceCalendar";
import { monthBounds } from "./planningModel";
import { expressPublisherInterest } from "./publisherAssignmentModel";

export default function MarketplaceClaimAction({ brandId, opportunityId, hotel, topic, disabled = false, topicPicker, initiallyEditing = false }: {
  brandId: string; opportunityId: string; hotel: string; topic: string; disabled?: boolean; topicPicker?: ReactNode; initiallyEditing?: boolean;
}) {
  const planning = usePlanning();
  const awards = useAwardedActivations();
  const opportunity = managedOpportunityById(planning.state, brandId, opportunityId, awards.allRecords);
  const [editing, setEditing] = useState(initiallyEditing);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!editing) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => { dialog.current?.close(); document.body.style.overflow = overflow; trigger.current?.focus(); };
  }, [editing]);
  const closed = !opportunity || opportunity.closed || planning.blocked || awards.blocked;
  const month = opportunity?.planningMonth;
  const bounds = month ? monthBounds(month) : undefined;
  const slot = planning.state.slots.find(s => s.id === opportunity?.plannedSlotId);
  const interest = slot?.interests?.find(i => i.brandId === brandId && i.topicId === opportunity?.topicId);
  useEffect(() => { setDate(interest?.proposedDate ?? ""); }, [opportunityId]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const ok = await planning.commit(state => expressPublisherInterest(state, { version: 1, articles: awards.allRecords }, brandId, opportunityId, date), planning.state.revision, awards.allRecords);
    setBusy(false);
    if (ok) setEditing(false);
  }
  return <div className="co-interest-action">
    {interest && <p role="status">Interest sent · awaiting Curacity assignment</p>}
    {closed && <p role="status">This opportunity is no longer accepting interest.</p>}
    <button ref={trigger} type="button" className="co-claim" disabled={disabled || closed} onClick={() => { setDate(interest?.proposedDate ?? ""); setEditing(true); }}>{interest ? "Update interest" : "Express interest"} →</button>
    {editing && createPortal(<dialog ref={dialog} className="co-interest-dialog" aria-labelledby="marketplace-claim-title"
      onCancel={e => { e.preventDefault(); if (!busy) setEditing(false); }}>
      <div className="co-interest-dialog__frame">
        <header className="co-interest-dialog__header"><div><p className="co-interest-dialog__eyebrow">Curacity · publisher interest</p>
          <h2 id="marketplace-claim-title">Express interest in this article</h2><p>{hotel} · {topic}</p></div>
          <button type="button" disabled={busy} className="co-interest-dialog__close" aria-label="Close without saving interest" onClick={() => setEditing(false)}>×</button></header>
        <form onSubmit={submit} className="co-interest-dialog__form">
          <div className="co-interest-dialog__body">
            {topicPicker}
            <p>Delivery month: <strong>{month}</strong> · Interest deadline: <strong>{opportunity?.claimBy}</strong>.</p>
            <p>Other publishers may also express interest. Curacity will review the interested publishers and assign one publisher to the hotel and topic. You can begin the article once it is assigned to you.</p>
            <label className="mp-field">Proposed publication date<input type="date" required value={date}
              min={bounds && [bounds.start, marketplaceToday(), ...(!opportunity?.boundaryConfirmed && opportunity?.annualStart ? [opportunity.annualStart] : [])].sort().at(-1)}
              max={bounds && [bounds.end, ...(!opportunity?.boundaryConfirmed && opportunity?.annualEnd ? [opportunity.annualEnd] : [])].sort()[0]}
              onChange={e => setDate(e.target.value)} /></label>
            <p>This date is a proposal, not a commitment. Curacity confirms the publication date when assigning the article.</p>
            {(planning.error || awards.error) && <p role="alert" className="co-date-error">{planning.error || awards.error}</p>}
          </div>
          <footer className="co-editor-actions co-interest-dialog__actions"><button className="co-claim" type="submit" disabled={busy || closed || !date}>{busy ? "Saving interest…" : "Save interest"}</button>
            <button className="co-editor-cancel" disabled={busy} type="button" onClick={() => setEditing(false)}>Cancel</button></footer>
        </form>
      </div>
    </dialog>, document.body)}
  </div>;
}
