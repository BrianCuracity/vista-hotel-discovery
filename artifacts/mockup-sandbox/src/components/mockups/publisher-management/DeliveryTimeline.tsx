import { useEffect, useRef, useState } from "react";
import { opportunities, publishers, publisherName, monthLabel, dateLabel, isOverdue, isOpen, snapshotDate, type Opportunity } from "./_shared/data";
import "./_DeliveryTimeline.css";

const states: Opportunity["status"][] = ["Unassigned", "Available to publishers", "Interested", "Assigned", "Published"];
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function DeliveryTimeline() {
  const [search, setSearch] = useState("");
  const [publisher, setPublisher] = useState("");
  const [month, setMonth] = useState("");
  const [state, setState] = useState("");
  const [reviewTab, setReviewTab] = useState("Interested");
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!selected) return;
    previousFocus.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handle = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      if (event.key === "Tab") {
        const elements = Array.from(document.querySelectorAll<HTMLElement>(".vdt-detail button,.vdt-detail a,.vdt-detail summary"));
        const first = elements[0], last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", handle);
    return () => { document.body.style.overflow = oldOverflow; document.removeEventListener("keydown", handle); previousFocus.current?.focus(); };
  }, [selected]);
  const reset = () => { setSearch(""); setPublisher(""); setMonth(""); setState(""); };
  const filtered = opportunities.filter(o => {
    const publisherMatches = !publisher || (o.assigned ? o.assigned.publisher === publisher : o.audience.includes(publisher));
    const stateMatches = !state || (state === "Overdue" ? isOverdue(o) : o.status === state);
    const text = `${o.hotel} ${o.topic} ${o.assigned ? publisherName(o.assigned.publisher) : o.audience.map(publisherName).join(" ")} ${o.assigned?.creator ?? "Not recorded"} ${o.published?.url ?? ""}`;
    return publisherMatches && (!month || o.month === month) && stateMatches && text.toLowerCase().includes(search.trim().toLowerCase());
  });
  const overdue = filtered.filter(isOverdue);
  const upcoming = filtered.filter(o => o.status === "Assigned" && !isOverdue(o)).sort((a,b) => a.assigned!.due.localeCompare(b.assigned!.due));
  const published = filtered.filter(o => o.status === "Published").sort((a,b) => b.published!.date.localeCompare(a.published!.date));
  const queue = filtered.filter(o => !o.assigned && o.status === reviewTab);
  const scheduledCount = filtered.filter(o => !!o.assigned).length;
  const article = (o: Opportunity) => {
    const overdueDays = o.assigned ? daysBetween(o.assigned.due, snapshotDate) : 0;
    return <div className="vdt-row" key={o.id}>
      <div className="vdt-date"><strong>{o.assigned?.due.slice(-2)}</strong><span>{o.assigned ? dateLabel(o.assigned.due).split(" ")[0] : ""}</span></div>
      <button className={`vdt-article ${isOverdue(o) ? "vdt-overdue" : ""} ${o.published ? "vdt-published" : ""}`} onClick={() => setSelected(o)} aria-label={`Open ${o.hotel}, ${o.topic}`}>
        <div className="vdt-cardtop"><span className={`vdt-pill ${isOverdue(o) ? "vdt-overdue" : ""} ${o.published ? "vdt-published" : ""}`}>{isOverdue(o) ? `${overdueDays} days overdue` : o.status}</span><span>{o.published ? `Published ${dateLabel(o.published.date)}` : `Confirmed · ${dateLabel(o.assigned!.due)}`}</span></div>
        <h3>{o.hotel}</h3><p className="vdt-topic">{o.topic}</p>
        <div className="vdt-owner"><strong>{publisherName(o.assigned!.publisher)}</strong><span>Creator: {o.assigned!.creator ?? "Not recorded"} <span aria-hidden="true">↗</span></span></div>
      </button>
    </div>;
  };
  return <div className="vdt">
    <aside className="vdt-sidebar" aria-label="Mission Control navigation">
      <div className="vdt-brand"><span>Curacity <b>VISTA</b></span><span className="vdt-mark" aria-hidden="true">ııı</span></div>
      <div className="vdt-sidebody"><p className="vdt-caption">MISSION CONTROL</p><p className="vdt-sidetopic" aria-disabled="true">Vista AI Topics</p>
        {[{ label: "Hotels", items: ["Hotel Configurations", "Onboarding Flow", "Reconciliation"] }, { label: "Distribution", items: ["Publisher Config", "Activation Scheduler", "Newsletter Scheduler", "Content Builder"] }, { label: "Reporting", items: ["GRR", "QBR", "Report Builder", "Churn Risk"] }].map(group => <details className="vdt-sidegroup" key={group.label} open><summary>{group.label}</summary><div className="vdt-sideitems">{group.items.map(item => <span key={item} className={item === "Activation Scheduler" ? "vdt-sideactive" : ""} aria-current={item === "Activation Scheduler" ? "page" : undefined} aria-disabled={item !== "Activation Scheduler" || undefined}>{item}</span>)}</div></details>)}
      </div><div className="vdt-sidefoot"><span>Curacity Admin</span></div>
    </aside>
    <main className="vdt-main">
      <p className="vdt-eyebrow">Distribution / Activation Scheduler / Publisher delivery</p>
      <header className="vdt-header"><div><h1>Delivery timeline</h1><p>A clear line from staff assignment to published article.<br />Confirmed commitments first. Proposals kept separate.</p></div><div className="vdt-snapshot">Sample planning snapshot<strong>November 18, 2026</strong></div></header>
      <div className="vdt-stats" aria-label="Snapshot totals">
        <div className="vdt-stat vdt-urgent"><strong>{opportunities.filter(isOverdue).length}</strong><span>Overdue<br />needs attention</span></div>
        <div className="vdt-stat"><strong>{opportunities.filter(o => o.status === "Assigned" && !isOverdue(o)).length}</strong><span>Upcoming<br />confirmed delivery</span></div>
        <div className="vdt-stat"><strong>{opportunities.filter(o => o.status === "Published").length}</strong><span>Published<br />in the record</span></div>
        <div className="vdt-stat"><strong>{opportunities.filter(o => o.status === "Interested").length}</strong><span>Awaiting review<br />not commitments</span></div>
      </div>
      <div className="vdt-filters">
        <label>Search<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Hotel, topic, creator…" /></label>
        <label>Publisher<select value={publisher} onChange={e => setPublisher(e.target.value)}><option value="">All publishers</option>{publishers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Delivery month<select value={month} onChange={e => setMonth(e.target.value)}><option value="">All months</option>{[...new Set(opportunities.map(o => o.month))].sort().map(m => <option value={m} key={m}>{monthLabel(m)}</option>)}</select></label>
        <label>State<select value={state} onChange={e => { setState(e.target.value); if (["Interested","Available to publishers","Unassigned"].includes(e.target.value)) setReviewTab(e.target.value); }}><option value="">All states</option><option>Overdue</option>{states.map(s => <option key={s}>{s}</option>)}</select></label>
      </div>
      <div className="vdt-result"><span role="status">{filtered.length} of {opportunities.length} articles match · {scheduledCount} on the delivery timeline</span><button className="vdt-textbutton" onClick={reset}>Reset filters</button></div>
      <div className="vdt-columns">
        <section aria-labelledby="vdt-confirmed"><div className="vdt-sectionhead"><h2 id="vdt-confirmed">Confirmed delivery</h2><span className="vdt-live"><i className="vdt-dot" /> Staff-assigned only</span></div><p className="vdt-subtext">Each article has one responsible publisher and one confirmed date.</p>
          <div className="vdt-schedule">
            {!!overdue.length && <><div className="vdt-period">Overdue · {monthLabel(snapshotDate.slice(0,7))}</div>{overdue.map(article)}</>}
            <div className="vdt-today"><i className="vdt-dot" /> Snapshot · {dateLabel(snapshotDate)}</div>
            {!!upcoming.length && <><div className="vdt-period">Upcoming commitments</div>{upcoming.map(article)}</>}
            {!!published.length && <><div className="vdt-period">Published record · earlier delivery</div>{published.map(article)}</>}
            {!scheduledCount && <div className="vdt-empty"><h3>No confirmed articles in this view</h3><p>Proposals and unassigned plans appear in “Before assignment.” Try another publisher or delivery month.</p><button className="vdt-textbutton" onClick={reset}>Show all articles</button></div>}
          </div>
          <div className="vdt-legend" aria-label="Timeline legend"><span><i className="vdt-dot" style={{background:"#b56a37"}} /> Overdue assignment</span><span><i className="vdt-dot" /> Confirmed assignment</span><span><i className="vdt-dot" style={{background:"#5a8768"}} /> Published</span></div>
        </section>
        <section className="vdt-planning" aria-labelledby="vdt-before"><h2 id="vdt-before">Before assignment</h2><p className="vdt-subtext">Interest is not responsibility. Only a staff assignment creates a delivery commitment.</p>
          <div className="vdt-reviewtabs" role="tablist" aria-label="Planning state">{[["Interested","Interest"],["Available to publishers","Available"],["Unassigned","Plan"]].map(([id,label]) => <button role="tab" key={id} aria-selected={reviewTab === id} onClick={() => setReviewTab(id)}>{label} <small>{filtered.filter(o => o.status === id).length}</small></button>)}</div>
          <div role="tabpanel" aria-label={reviewTab}>
            {queue.map(o => <button key={o.id} className="vdt-proposal" onClick={() => setSelected(o)}>
              <span className="vdt-subtext">{monthLabel(o.month)} · {o.status === "Interested" ? "Interest to review" : o.status}</span><h3>{o.hotel}</h3><p className="vdt-topic">{o.topic}</p>
              {o.interests.map(i => <div className="vdt-proposaldate" key={i.publisher}><span>{publisherName(i.publisher)}</span><span>{dateLabel(i.date)}<br /><small>Proposed</small></span></div>)}
              {!o.interests.length && <div className="vdt-proposaldate"><span>{isOpen(o) ? `${o.audience.length} publishers have access` : "No publisher assigned"}</span><span aria-hidden="true">↗</span></div>}
            </button>)}
            {!queue.length && <div className="vdt-empty"><h3>No {reviewTab === "Interested" ? "interest to review" : reviewTab === "Unassigned" ? "unassigned plans" : "available articles"}</h3><p>No articles match this planning state and the filters above.</p><button className="vdt-textbutton" onClick={reset}>Clear filters</button></div>}
          </div>
          <p className="vdt-planningnote">Proposed dates never appear on the confirmed timeline. Multiple expressions of interest still represent one article.</p>
        </section>
      </div>
      <p className="vdt-footnote">Illustrative local concept · One article = one deliverable and one payment. No assignments, notifications or payments are created here.</p>
    </main>
    {selected && <div className="vdt-modalback" onClick={e => { if(e.target === e.currentTarget) setSelected(null); }}><section className="vdt-detail" role="dialog" aria-modal="true" aria-labelledby="vdt-detail-title">
      <div className="vdt-detailhead"><span className="vdt-subtext">Article record · {monthLabel(selected.month)}</span><button ref={closeRef} className="vdt-close" onClick={() => setSelected(null)}>Close ×</button></div>
      <span className={`vdt-pill ${selected.published ? "vdt-published" : ""}`}>{selected.status}</span><h2 id="vdt-detail-title">{selected.hotel}</h2><p className="vdt-topic">{selected.topic}</p>
      <dl><div><dt>Publisher · responsible for delivery</dt><dd>{selected.assigned ? publisherName(selected.assigned.publisher) : "Not assigned"}</dd></div><div><dt>Creator</dt><dd>{selected.assigned?.creator ?? "Not recorded"}{selected.assigned?.creator && <small> · fictional sample creator</small>}</dd></div>
        <div><dt>Confirmed publication date</dt><dd>{selected.assigned ? `${dateLabel(selected.assigned.due)}, ${selected.assigned.due.slice(0,4)}` : "Not confirmed — no staff assignment"}{isOverdue(selected) && <span className="vdt-pill vdt-overdue" style={{marginLeft:10}}>{daysBetween(selected.assigned!.due,snapshotDate)} days overdue</span>}</dd></div>
        <div><dt>Current marketplace access</dt><dd>{selected.assigned ? "Closed — not available to competing publishers" : isOpen(selected) ? selected.audience.map(publisherName).join(", ") : "Not available — unassigned plan"}</dd></div>
        {selected.published && <><div><dt>Published on</dt><dd>{dateLabel(selected.published.date)}, {selected.published.date.slice(0,4)}</dd></div><div><dt>Recorded article URL · sample only</dt><dd><a href={selected.published.url} target="_blank" rel="noreferrer">{selected.published.url}</a></dd></div></>}
      </dl>
      {!!selected.interests.length && <details className="vdt-history" open={!selected.assigned}><summary>{selected.assigned ? "Historical audience & interest" : "Publisher proposals"}</summary>{selected.assigned && <p>Historical audience: {selected.audience.map(publisherName).join(", ")}. This does not grant current access.</p>}{selected.interests.map(i => <div className="vdt-proposaldate" key={i.publisher}><span>{publisherName(i.publisher)}</span><span>{dateLabel(i.date)} · proposed</span></div>)}<p>{selected.assigned ? "Previous proposals are retained for context, not additional commitments." : "No publisher is committed. Staff have not assigned this article."}</p></details>}
      <p className="vdt-detailnote">{selected.assigned ? "One article, one responsible publisher. The recorded creator is separate from the publishing brand." : "This article is outside the confirmed schedule until staff assign a publisher and confirm a date."} Read-only sample record.</p>
    </section></div>}
  </div>;
}
