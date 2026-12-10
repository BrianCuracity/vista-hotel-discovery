import { Fragment, useRef, useState } from "react";
import { Building2, ChevronRight, Clock3, Layers3, Mail, SlidersHorizontal, X } from "lucide-react";
import { opportunities, publishers, snapshotDate, dateLabel, monthLabel, isOpen, isOverdue, type Opportunity } from "./_shared/data";
import "./_PublisherPortfolio.css";

const visible = (o: Opportunity, p: string) => isOpen(o) && o.audience.includes(p);
const assigned = (o: Opportunity, p: string) => o.status === "Assigned" && o.assigned?.publisher === p;
const published = (o: Opportunity, p: string) => o.status === "Published" && o.assigned?.publisher === p;

type FunnelStage = "visible" | "interest" | "assigned" | "published";
type KpiFilter = "" | Opportunity["status"] | "Overdue";
const kpis: { value: KpiFilter; label: string; match: (o: Opportunity) => boolean; tone?: string }[] = [
  { value: "Unassigned", label: "Unassigned", match: o => o.status === "Unassigned" },
  { value: "Available to publishers", label: "Available", match: o => o.status === "Available to publishers" },
  { value: "Interested", label: "Interested", match: o => o.status === "Interested" },
  { value: "Assigned", label: "Assigned", match: o => o.status === "Assigned" },
  { value: "Overdue", label: "Overdue", match: isOverdue, tone: "alert" },
  { value: "Published", label: "Published", match: o => o.status === "Published" },
];
const funnelStages: { key: FunnelStage; label: string; caption: string }[] = [
  { key: "visible", label: "Visible", caption: "In marketplace" },
  { key: "interest", label: "Interested", caption: "Publisher response" },
  { key: "assigned", label: "Assigned", caption: "Confirmed by staff" },
  { key: "published", label: "Published", caption: "Article live" },
];

function stageOpportunities(stage: FunnelStage, publisher: string) {
  return opportunities.filter(o => {
    if (stage === "visible") return visible(o, publisher) && !o.interests.some(i => i.publisher === publisher);
    if (stage === "interest") return isOpen(o) && o.interests.some(i => i.publisher === publisher);
    if (stage === "assigned") return assigned(o, publisher);
    return published(o, publisher);
  });
}

export function PublisherPortfolio() {
  const [activeKpi, setActiveKpi] = useState<KpiFilter>("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedPublisher, setSelectedPublisher] = useState("");
  const [selectedBucket, setSelectedBucket] = useState<{ publisher: string; stage: FunnelStage } | null>(null);
  const opportunitiesDialog = useRef<HTMLDialogElement>(null);
  const openOpportunities = (publisher: string, stage: FunnelStage) => {
    setSelectedBucket({ publisher, stage });
    opportunitiesDialog.current?.showModal();
  };
  const months = [...new Set(opportunities.map(opportunity => opportunity.month))].sort();
  const inSelectedMonth = (opportunity: Opportunity) => !selectedMonth || opportunity.month === selectedMonth;
  const publisherScopedIds = selectedPublisher
    ? new Set(funnelStages.flatMap(stage => stageOpportunities(stage.key, selectedPublisher).map(opportunity => opportunity.id)))
    : null;
  const matchesPublisherAndMonth = (opportunity: Opportunity) =>
    inSelectedMonth(opportunity) && (!publisherScopedIds || publisherScopedIds.has(opportunity.id));
  const scopedOpportunities = opportunities.filter(matchesPublisherAndMonth);
  const matchesKpi = (opportunity: Opportunity) =>
    matchesPublisherAndMonth(opportunity)
    && (!activeKpi || kpis.find(kpi => kpi.value === activeKpi)?.match(opportunity) === true);
  const unassigned = opportunities.filter(opportunity =>
    opportunity.status === "Unassigned"
    && inSelectedMonth(opportunity)
    && (!activeKpi || activeKpi === "Unassigned"));
  const resetFilters = () => {
    setSelectedMonth("");
    setSelectedPublisher("");
    setActiveKpi("");
    setSelectedBucket(null);
  };

  return <div className="pp-workspace"><div className="pp-layout">
    <aside className="pp-sidebar">
      <div className="pp-brand"><span>Curacity <b>VISTA</b></span><Layers3 size={22} aria-hidden="true" /></div>
      <nav aria-label="Mission Control"><p className="pp-caption">MISSION CONTROL</p>
        <span className="pp-nav-static"><SlidersHorizontal size={18} />Vista AI Topics</span>
        <details className="pp-nav-group" open><summary><Building2 size={19} />Hotels<span aria-hidden="true">⌄</span></summary><div className="pp-nav-children"><span>Hotel Configurations</span><span>Onboarding Flow</span><span>Reconciliation</span></div></details>
        <details className="pp-nav-group" open><summary><Mail size={19} />Distribution<span aria-hidden="true">⌄</span></summary><div className="pp-nav-children"><span>Publisher Config</span><span>Activation Scheduler</span><span className="pp-nav-active" aria-current="page">Publisher portfolio</span><span>Newsletter Scheduler</span><span>Content Builder</span></div></details>
        <details className="pp-nav-group"><summary><Layers3 size={19} />Reporting<span aria-hidden="true">⌄</span></summary><div className="pp-nav-children"><span>GRR</span><span>QBR</span><span>Report Builder</span><span>Churn Risk</span></div></details>
      </nav><div className="pp-admin"><span>Curacity Admin</span></div>
    </aside>
    <main className="pp-content">
      <div className="pp-topline"><span>Distribution / Publishers</span><span className="pp-snapshot"><Clock3 size={15} />Sample planning snapshot · Nov 18, 2026</span></div>
      <header className="pp-heading"><h1>Publisher portfolio</h1><p>Follow opportunities from publisher visibility to live article.</p></header>

      <section className="pp-portfolio-filters" aria-label="Filter publisher opportunities">
        <label className="pp-filter-control">
          <span>Delivery month</span>
          <select value={selectedMonth} onChange={event => { setSelectedMonth(event.target.value); setSelectedBucket(null); }}>
            <option value="">All months</option>
            {months.map(month => <option value={month} key={month}>{monthLabel(month)}</option>)}
          </select>
        </label>
        <label className="pp-filter-control">
          <span>Publisher</span>
          <select value={selectedPublisher} onChange={event => { setSelectedPublisher(event.target.value); setSelectedBucket(null); }}>
            <option value="">All publishers</option>
            {publishers.map(publisher => <option value={publisher.id} key={publisher.id}>{publisher.name}</option>)}
          </select>
        </label>
        {(selectedMonth || selectedPublisher || activeKpi) && <button className="pp-reset-filters" type="button" onClick={resetFilters}>Clear filters</button>}
      </section>

      <section className="pp-summary" aria-label="Filter opportunities by status">
        {kpis.map(kpi => <button
          key={kpi.value}
          type="button"
          className={`pp-stat ${kpi.tone === "alert" ? "pp-stat-alert" : ""} ${activeKpi === kpi.value ? "is-selected" : ""}`}
          aria-pressed={activeKpi === kpi.value}
          onClick={() => {
            setActiveKpi(activeKpi === kpi.value ? "" : kpi.value);
            setSelectedBucket(null);
          }}
        >
          <strong>{kpi.value === "Unassigned"
            ? opportunities.filter(opportunity => opportunity.status === "Unassigned" && inSelectedMonth(opportunity)).length
            : scopedOpportunities.filter(kpi.match).length}</strong><span>{kpi.label}</span>
        </button>)}
      </section>
      <p className="pp-kpi-note">Select a count in the table to see its hotel opportunities. Overdue is included in Assigned. Unassigned opportunities are shared, so the publisher filter does not apply to that list.</p>

      {activeKpi === "Unassigned" ? <section className="pp-unassigned-results" aria-label="Unassigned opportunities">
        <div className="pp-unassigned-results-heading"><h2>Unassigned opportunities</h2><span>{unassigned.length}</span></div>
        {unassigned.length ? <div className="pp-opportunity-table-wrap"><table className="pp-opportunity-table">
          <thead><tr><th scope="col">Hotel</th><th scope="col">Topic</th><th scope="col">Month</th><th scope="col">Status</th></tr></thead>
          <tbody>{unassigned.map(opportunity => <tr key={opportunity.id}><td>{opportunity.hotel}</td><td>{opportunity.topic}</td><td>{monthLabel(opportunity.month)}</td><td>No publisher selected</td></tr>)}</tbody>
        </table></div> : <p className="pp-filter-empty">No unassigned opportunities.</p>}
        {selectedPublisher && <p className="pp-filter-empty">The selected publisher is not applied here because these opportunities have no publisher yet.</p>}
      </section> : <section className="pp-portfolio-table-section" aria-label="Publisher opportunities">
        <div className="pp-table-heading"><div><p className="pp-eyebrow">Publisher portfolio</p><h2>Opportunity funnel</h2></div>
          {activeKpi && <button type="button" className="pp-clear-filter" onClick={() => { setActiveKpi(""); setSelectedBucket(null); }}>Clear status filter</button>}
        </div>
        <div className="pp-portfolio-table-wrap">
          <table className="pp-portfolio-table">
            <thead><tr><th scope="col">Publisher</th><th scope="col">Visible</th><th scope="col">Interested</th><th scope="col">Assigned</th><th scope="col">Published</th></tr></thead>
            <tbody>{publishers.map(publisher => {
              if (selectedPublisher && publisher.id !== selectedPublisher) return null;
              const stageRecords = Object.fromEntries(funnelStages.map(stage => [stage.key, stageOpportunities(stage.key, publisher.id).filter(matchesKpi)])) as Record<FunnelStage, Opportunity[]>;
              if (!funnelStages.some(stage => stageRecords[stage.key].length)) return null;
              return <Fragment key={publisher.id}>
                <tr className="pp-publisher-row">
                  <th scope="row">{publisher.name}</th>
                  {funnelStages.map(stage => {
                    const records = stageRecords[stage.key];
                    return <td key={stage.key}>
                      <button type="button" className={`pp-table-count pp-table-count-${stage.key}`} aria-label={`${records.length} ${stage.label.toLowerCase()} opportunities for ${publisher.name}`} disabled={!records.length} onClick={() => openOpportunities(publisher.id, stage.key)}>
                        <strong>{records.length}</strong>{records.length ? <ChevronRight size={18} aria-hidden="true" /> : <span aria-hidden="true">—</span>}
                      </button>
                    </td>;
                  })}
                </tr>
              </Fragment>;
            })}</tbody>
          </table>
        </div>
        {(selectedPublisher || selectedMonth || activeKpi) && !publishers.some(publisher => (!selectedPublisher || publisher.id === selectedPublisher) && funnelStages.some(stage => stageOpportunities(stage.key, publisher.id).some(matchesKpi))) && <p className="pp-filter-empty">No publisher opportunities match these filters.</p>}
      </section>}
      <footer className="pp-footer"><span>Sample planning snapshot · {dateLabel(snapshotDate)}</span><span>Illustrative local concept · No live changes</span></footer>
    </main>
  </div>
  <dialog ref={opportunitiesDialog} className="pp-dialog pp-opportunities-dialog" onClose={() => setSelectedBucket(null)}>
    {selectedBucket && (() => {
      const publisher = publishers.find(item => item.id === selectedBucket.publisher);
      const stage = funnelStages.find(item => item.key === selectedBucket.stage);
      const records = stageOpportunities(selectedBucket.stage, selectedBucket.publisher).filter(matchesKpi);
      return <div className="pp-opportunities-modal">
        <div className="pp-opportunities-modal-heading">
          <div><p className="pp-eyebrow">{publisher?.name ?? "Publisher"}</p><h2>{stage?.label ?? "Opportunities"}</h2></div>
          <button className="pp-icon-button" type="button" aria-label="Close opportunities" onClick={() => opportunitiesDialog.current?.close()}><X size={19} /></button>
        </div>
        <p className="pp-opportunities-modal-count">{records.length} {records.length === 1 ? "hotel–topic opportunity" : "hotel–topic opportunities"}{selectedMonth ? ` · ${monthLabel(selectedMonth)}` : ""}</p>
        <ul className="pp-opportunity-pair-list">
          {records.map(opportunity => <li key={opportunity.id}><strong>{opportunity.hotel}</strong><span>{opportunity.topic}</span></li>)}
        </ul>
      </div>;
    })()}
  </dialog>
  </div>;
}
