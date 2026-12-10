import { useEffect, useRef, useState } from "react";
import { opportunities, publishers, snapshotDate, monthLabel, dateLabel, publisherName, isOpen, isOverdue, type Opportunity } from "./_shared/data";
import "./_CoverageMatrix.css";

type Relationship = { kind: string; label: string; detail?: string };
function relationship(o: Opportunity, publisher: string): Relationship {
  if (o.assigned?.publisher === publisher) {
    return o.status === "Published"
      ? { kind: "published", label: "Published", detail: o.published ? dateLabel(o.published.date) : undefined }
      : { kind: "assigned", label: "Assigned", detail: `Confirmed ${dateLabel(o.assigned.due)}` };
  }
  if (o.assigned && o.audience.includes(publisher)) return { kind: "historical", label: "Past audience", detail: "Not selected" };
  if (isOpen(o) && o.audience.includes(publisher)) {
    const interest = o.interests.find(i => i.publisher === publisher);
    return interest ? { kind: "interested", label: "Interested", detail: `Proposed ${dateLabel(interest.date)}` } : { kind: "visible", label: "Visible" };
  }
  return { kind: "none", label: "—", detail: "No access" };
}
const statuses = ["Unassigned", "Available to publishers", "Interested", "Assigned", "Published"];

export function CoverageMatrix() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [publisher, setPublisher] = useState("");
  const [selected, setSelected] = useState<{ opportunity: Opportunity; publisher: string } | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ Hotels: true, Distribution: true, Reporting: false });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (selected && !dialog.current?.open) dialog.current?.showModal(); }, [selected]);
  const reset = () => { setSearch(""); setStatus(""); setPublisher(""); };
  const close = () => { dialog.current?.close(); setSelected(null); };
  const shownPublishers = publishers.filter(p => !publisher || p.id === publisher);
  const rows = opportunities.filter(o => {
    const query = search.trim().toLowerCase();
    return (!status || o.status === status)
      && (!query || `${o.hotel} ${o.topic} ${o.audience.map(publisherName).join(" ")} ${o.assigned?.creator ?? ""}`.toLowerCase().includes(query));
  });
  const open = opportunities.filter(isOpen).length;
  const assigned = opportunities.filter(o => o.status === "Assigned").length;
  const overdue = opportunities.filter(isOverdue).length;
  const published = opportunities.filter(o => o.status === "Published").length;
  const relation = selected ? relationship(selected.opportunity, selected.publisher) : null;
  const chosen = selected?.opportunity;
  const selectedInterest = chosen?.interests.find(i => i.publisher === selected?.publisher);
  const isResponsible = chosen?.assigned?.publisher === selected?.publisher;
  const snapshot = new Date(`${snapshotDate}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  return <div className="cvm">
    <aside className="cvm-sidebar" aria-label="Mission Control navigation">
      <div className="cvm-brand">Curacity <span>VISTA</span></div>
      <div className="cvm-sidebar-content">
        <p className="cvm-caption">MISSION CONTROL</p>
        <span className="cvm-nav-item">Vista AI Topics</span>
        {[
          { title: "Hotels", items: ["Hotel Configurations", "Onboarding Flow", "Reconciliation"] },
          { title: "Distribution", items: ["Publisher Config", "Activation Scheduler", "Publisher coverage", "Newsletter Scheduler", "Content Builder"] },
          { title: "Reporting", items: ["GRR", "QBR", "Report Builder", "Churn Risk"] },
        ].map(group => <section className="cvm-nav-group" key={group.title}>
          <button onClick={() => setExpanded(v => ({ ...v, [group.title]: !v[group.title] }))} aria-expanded={expanded[group.title]}>{group.title}<span aria-hidden="true">{expanded[group.title] ? "−" : "+"}</span></button>
          {expanded[group.title] && <div className="cvm-nav-children">{group.items.map(item => <span key={item} className={`cvm-nav-item ${item === "Publisher coverage" ? "cvm-active" : ""}`} aria-current={item === "Publisher coverage" ? "page" : undefined}>{item}</span>)}</div>}
        </section>)}
      </div>
      <div className="cvm-admin"><span>Curacity Admin · Concept</span></div>
    </aside>
    <main className="cvm-main">
      <p className="cvm-eyebrow">Distribution <span>/</span> Publisher coverage</p>
      <header className="cvm-header">
        <div><h1>Who sees what.</h1><p className="cvm-intro">Compare publisher access, review interest, and see who is responsible for each article.</p></div>
        <div className="cvm-snapshot">Sample planning snapshot<span>{snapshot}</span></div>
      </header>
      <section className="cvm-overview" aria-label="Snapshot totals">
        <div className="cvm-metric"><strong>{opportunities.length}</strong><span>articles planned</span></div>
        <div className="cvm-metric"><strong>{open}</strong><span>open to publishers</span></div>
        <div className="cvm-metric"><strong>{assigned}</strong><span>assigned <span className="cvm-attention">· {overdue} overdue</span></span></div>
        <div className="cvm-metric"><strong>{published}</strong><span>published</span></div>
      </section>
      <div className="cvm-toolbar">
        <label>Search opportunities<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Hotel, topic or publisher" /></label>
        <label>Article status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Publisher columns<select value={publisher} onChange={e => setPublisher(e.target.value)}><option value="">All publishers</option>{publishers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button className="cvm-reset" onClick={reset}>Reset</button>
      </div>
      <div className="cvm-table-heading"><h2>Publisher coverage matrix</h2><p aria-live="polite">{rows.length} of {opportunities.length} articles · {shownPublishers.length} publishers · Select a cell to inspect</p></div>
      <div className="cvm-legend" aria-label="Relationship legend">
        {[["visible", "Visible"], ["interested", "Interested · proposed"], ["assigned", "Assigned · confirmed"], ["published", "Published"], ["historical", "Past audience · no access"], ["none", "No access"]].map(([kind, label]) => <span key={kind}><i className={`cvm-dot ${kind}`} />{label}</span>)}
      </div>
      <div className="cvm-table-scroll" role="region" aria-label="Publisher relationship comparison. Scroll horizontally to compare all publishers." tabIndex={0}>
        {rows.length ? <table>
          <thead><tr><th scope="col">Article opportunity<small>Hotel · topic · delivery month</small></th>{shownPublishers.map(p => <th key={p.id} scope="col">{p.name}<small>Publisher</small></th>)}</tr></thead>
          <tbody>{rows.map(o => <tr key={o.id}>
            <th scope="row"><span className="cvm-hotel">{o.hotel}</span><span className="cvm-topic">{o.topic}</span><div className="cvm-row-meta"><span>{monthLabel(o.month)}</span><span className="cvm-row-status">{o.status === "Available to publishers" ? "Available" : o.status}</span>{isOverdue(o) && <span className="cvm-attention">Overdue</span>}</div></th>
            {shownPublishers.map(p => {
              const r = relationship(o, p.id);
              return <td key={p.id}><button className={`cvm-cell ${r.kind}`} onClick={() => setSelected({ opportunity: o, publisher: p.id })} aria-label={`${o.hotel}, ${o.topic}, ${p.name}: ${r.kind === "none" ? "No access" : r.label}${r.detail ? `, ${r.detail}` : ""}`}><span>{r.label}</span>{r.detail && <small>{r.detail}</small>}</button></td>;
            })}
          </tr>)}</tbody>
        </table> : <div className="cvm-empty"><h3>No matching opportunities</h3><p>Try another hotel, topic or publisher, or return to all article statuses.</p><button className="cvm-reset" onClick={reset}>Clear filters</button></div>}
      </div>
      <p className="cvm-footnote">Fixed opportunity labels · Scroll the publisher columns to compare. Past audience is historical, not current marketplace access.</p>
      <div className="cvm-policy"><b>Interest is not a commitment.</b><span>Only a staff assignment creates responsibility. Once assigned, the article is no longer available to competing publishers. One article is one deliverable and one payment.</span></div>
      <p className="cvm-footnote">Illustrative local concept only. No notifications, assignment writes or payment actions.</p>
    </main>
    <dialog className="cvm-dialog" ref={dialog} aria-labelledby="cvm-detail-title" onCancel={e => { e.preventDefault(); close(); }} onClose={() => setSelected(null)}>
      <button className="cvm-close" onClick={close} aria-label="Close relationship detail">×</button>
      {selected && chosen && relation && <>
        <p className="cvm-eyebrow">PUBLISHER RELATIONSHIP</p>
        <h2 id="cvm-detail-title">{publisherName(selected.publisher)}</h2>
        <p className="cvm-intro">{chosen.hotel}<br />{chosen.topic} · {monthLabel(chosen.month)}</p>
        <span className={`cvm-cell ${relation.kind}`}>{relation.kind === "none" ? "No access" : relation.label}</span>
        <dl>
          <div><dt>Article status</dt><dd>{chosen.status}</dd></div>
          <div><dt>Current eligibility</dt><dd>{isOpen(chosen) && chosen.audience.includes(selected.publisher) ? "Available to this publisher" : chosen.assigned ? "Closed to marketplace" : "Not in the current audience"}<small>{chosen.status === "Unassigned" ? "Scheduled only. No publisher audience has been selected." : chosen.assigned ? "An assigned or published article is not available to competitors." : chosen.audience.includes(selected.publisher) ? "Included in this opportunity’s publisher audience." : "This publisher has no access to this opportunity."}</small></dd></div>
          <div><dt>Audience history</dt><dd>{chosen.audience.includes(selected.publisher) ? chosen.assigned ? "Included before assignment" : "In current audience" : "Not included"}{relation.kind === "historical" && <small>Not selected. Historical inclusion does not grant current access.</small>}</dd></div>
          <div><dt>Proposed date</dt><dd>{selectedInterest ? dateLabel(selectedInterest.date) : "No proposal recorded"}{selectedInterest && <small>{chosen.assigned ? "Historical proposal — not an independent commitment." : "Proposal only. No responsibility until staff assignment."}</small>}</dd></div>
          <div><dt>Confirmed responsibility</dt><dd>{chosen.assigned ? publisherName(chosen.assigned.publisher) : "Not assigned"}<small>{chosen.assigned ? `Confirmed delivery: ${dateLabel(chosen.assigned.due)}${isOverdue(chosen) ? " · Overdue as of snapshot" : ""}` : "No confirmed delivery date."}</small></dd></div>
          <div><dt>Creator</dt><dd>{isResponsible ? chosen.assigned?.creator ?? "Not recorded" : "Not recorded"}<small>{isResponsible && chosen.assigned?.creator ? "Explicitly fictional creator in sample data." : "A publisher is not a named individual creator."}</small></dd></div>
          {chosen.published && <div><dt>Publication</dt><dd>{dateLabel(chosen.published.date)}<small>Recorded publication date · Sample article URL</small><small>{chosen.published.url}</small></dd></div>}
        </dl>
        <p className="cvm-dialog-note">This relationship is one part of a single article record, not an additional deliverable or payment. Read-only sample; no changes are written.</p>
        <button className="cvm-reset" onClick={close}>Done</button>
      </>}
    </dialog>
  </div>;
}
