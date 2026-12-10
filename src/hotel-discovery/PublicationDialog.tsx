import { useEffect, useRef, useState } from "react";
import { contentTypes, contentRuleErrors, publicationError, type Project, type Publication } from "./contentModel";
import { ContentRuleFields } from "./ContentRuleFields";
import { requiresScope, requiresTopic } from "./contentRules";
import { hotels } from "./catalog";

export function PublicationDialog({ project, today, blocked, onClose, onConfirm }: {
  project: Project; today: string; blocked: boolean; onClose: () => void; onConfirm: (publication: Publication) => boolean;
}) {
  const dialog = useRef<HTMLElement>(null);
  const [url, setUrl] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(() => ({
    purpose: project.purpose, hotelIds: [...project.hotelIds], topicId: project.topicId,
    destinationId: project.destinationId, intent: project.intent,
  }));
  const publication: Publication = { ...plan, url: url.trim(), actualDate: date };
  const issue = publicationError(publication, today);
  const ruleIssues = contentRuleErrors(publication);
  const changed = plan.purpose.type !== project.purpose.type || JSON.stringify(plan.hotelIds) !== JSON.stringify(project.hotelIds);
  const needsFields = changed && (requiresTopic(plan) || requiresScope(plan) || ["destination", "news", "feature", "practical", "other"].includes(plan.purpose.type));
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLElement>("input")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
      if (event.key !== "Tab") return;
      const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, a[href]') ?? []).filter((element) => element.getClientRects().length);
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; document.removeEventListener("keydown", key); previous?.focus(); };
  }, [onClose]);
  return <div className="fv-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={dialog} className="fv-publication-dialog" role="dialog" aria-modal="true" aria-labelledby="record-publication-title">
      <button type="button" className="fv-modal-close" aria-label="Close publication form" onClick={onClose}>×</button>
      <p className="fv-kicker">FINAL STAGE</p><h2 id="record-publication-title">Record the published article</h2>
      <p>Record the article once it is live. The content type and selected hotels carry forward. Curacity does not publish the article for you.</p>
      <form onSubmit={(event) => {
        event.preventDefault();
        const issue = publicationError(publication, today);
        if (issue) { setError(issue); return; }
        if (!onConfirm(publication)) setError("Publication was not recorded. Review the current piece and storage message before retrying.");
      }}>
        <label>Public article URL<input type="url" required disabled={blocked} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://publisher.example/story" /></label>
        <label>Actual publication date<input type="date" required disabled={blocked} max={today} value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <details><summary>Adjust publication details (optional)</summary>
          <p>Only change these if the live article differs from the plan. To add a hotel, return to Gathering hotels first.</p>
          <label>Published content type<select disabled={blocked} value={plan.purpose.type} onChange={(event) => setPlan((current) => ({ ...current, purpose: { ...current.purpose, type: event.target.value as Publication["purpose"]["type"] } }))}>{contentTypes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          {needsFields && <div className="fv-publication-rule-fields"><ContentRuleFields plan={plan} disabled={blocked} onChange={(patch) => setPlan((current) => ({ ...current, ...patch }))} requiredOnly /></div>}
          <fieldset><legend>Hotels actually covered</legend>{project.hotelIds.map((id) => <label key={id}><input type="checkbox" disabled={blocked} checked={plan.hotelIds.includes(id)} onChange={(event) => setPlan((current) => ({ ...current, hotelIds: event.target.checked ? [...current.hotelIds, id] : current.hotelIds.filter((item) => item !== id) }))} />{hotels.find((hotel) => hotel.id === id)?.name ?? id}</label>)}</fieldset>
        </details>
        {ruleIssues.length > 0 && <div className="fv-error" role="alert"><ul>{ruleIssues.map((message) => <li key={message}>{message}</li>)}</ul></div>}
        {ruleIssues.length === 0 && (url || date) && issue && <p className="fv-error" role="alert">{issue}</p>}
        {error && <p className="fv-error" role="alert">{error}</p>}
        <button type="submit" className="fv-stage-action" disabled={blocked || !!issue}>Confirm publication</button>
        <button type="button" className="fv-cancel" onClick={onClose}>Cancel</button>
      </form>
    </section>
  </div>;
}
