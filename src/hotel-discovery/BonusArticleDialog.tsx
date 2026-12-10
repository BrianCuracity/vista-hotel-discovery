import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { planningHotels, type Period } from "./planningModel";
import CuracityPicklist from "./CuracityPicklist";

type Props = {
  periods: Period[]; initialHotel: string; initialMonth: string; blocked: boolean; onClose: () => void;
  onSave: (value: { hotelId: string; month: string; periodId: string; reason: string }) => Promise<boolean>;
};
export default function BonusArticleDialog({ periods, initialHotel, initialMonth, blocked, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const [hotelId, setHotelId] = useState(initialHotel);
  const [month, setMonth] = useState(initialMonth);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const period = periods.filter(p => p.hotelId === hotelId && p.start.slice(0, 7) <= month && p.end.slice(0, 7) >= month)
    .sort((a, b) => b.start.localeCompare(a.start))[0];
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.querySelector<HTMLButtonElement>('[role="combobox"]')?.focus();
    return () => { document.body.style.overflow = overflow; if (opener?.isConnected) opener.focus(); };
  }, []);
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); if (!saving) onClose(); }
    if (event.key !== "Tab") return;
    const items = [...(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled):not([role='option']),input:not(:disabled),textarea:not(:disabled)") ?? [])];
    const first = items[0], last = items.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!period || !reason.trim()) { setError("Choose a hotel and delivery month with an active subscription, and enter a reason."); return; }
    setSaving(true); setError("");
    try {
      if (await onSave({ hotelId, month, periodId: period.id, reason })) onClose();
      else setError("The bonus article could not be saved. Review the current schedule and try again.");
    } catch (e) { setError(e instanceof Error ? e.message : "The bonus article could not be saved."); }
    finally { setSaving(false); }
  };
  return <div className="aam-bonus-shade" onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}>
    <div ref={dialog} className="aam-bonus-dialog" role="dialog" aria-modal="true" aria-labelledby="bonus-article-title" onKeyDown={onKeyDown}>
    <form onSubmit={submit}>
      <header><div><p className="aam-section-label">Additional annual allotment</p><h2 id="bonus-article-title">Add bonus article</h2></div>
        <button type="button" className="aam-close" aria-label="Close bonus article" disabled={saving} onClick={onClose}>×</button></header>
      <label className="aam-field">Hotel<CuracityPicklist label="Hotel" required value={hotelId} placeholder="Choose a hotel" disabled={saving || blocked} options={[{ value: "", label: "Choose a hotel" }, ...planningHotels.map(h => ({ value: h.id, label: h.name }))]} onChange={setHotelId} /></label>
      <label className="aam-field">Delivery month<input type="month" required value={month} disabled={saving || blocked} onChange={e => setMonth(e.target.value)} /></label>
      {!!hotelId && !period && <p role="status">No annual subscription period covers this month. Set up its annual plan before adding a bonus.</p>}
      <label className="aam-field">Bonus reason<textarea required maxLength={2000} value={reason} disabled={saving || blocked} onChange={e => setReason(e.target.value)} /></label>
      {error && <p role="alert">{error}</p>}
      <footer><button type="submit" className="aam-action" disabled={blocked || saving || !period || !reason.trim()}>{saving ? "Saving…" : "Add bonus article"}</button>
        <button type="button" className="aam-action secondary" disabled={saving} onClick={onClose}>Cancel</button></footer>
    </form>
    </div>
  </div>;
}
