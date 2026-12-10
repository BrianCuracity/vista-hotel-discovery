import { useEffect, useRef, useState } from "react";
import type { AdminArticle } from "./adminArticleProjection";
import type { Fulfillment, PlanningState } from "./planningModel";
import { inPortfolioStage, portfolioHotels, portfolioMatches, portfolioStages, portfolioStatuses, type PortfolioData, type PortfolioStage, type PortfolioStatus } from "./publisherPortfolioModel";
import PublisherMatchPreview from "./PublisherMatchPreview";
import "./publisher-portfolio.css";

export const portfolioMonthLabel = (month: string) => month ? new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`)) : "Month not recorded";

export default function PublisherPortfolio({ data, planning, articles, rows }: { data: PortfolioData; planning?: PlanningState; articles?: Fulfillment[]; rows?: AdminArticle[] }) {
  const params = new URLSearchParams(window.location.search);
  const [month, setMonth] = useState(params.get("portfolioMonth") ?? "");
  const [publisher, setPublisher] = useState(params.get("portfolioPublisher") ?? "");
  const [status, setStatus] = useState<PortfolioStatus | "">("");
  const [bucket, setBucket] = useState<{ publisher: string; stage: PortfolioStage } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const months = [...new Set(data.opportunities.map(o => o.month).filter(Boolean))].sort();
  const scoped = data.opportunities.filter(o => (!month || (month === "unknown" ? !o.month : o.month === month)));
  const belongs = (o: typeof scoped[number]) => !publisher || portfolioStages.some(s => inPortfolioStage(o, publisher, s.key));
  const counts = portfolioStatuses.map(value => ({
    value, count: portfolioHotels(scoped.filter(o => belongs(o) && portfolioMatches(o, value, data.today, publisher))).length,
  }));
  const filtered = scoped.filter(o => belongs(o) && portfolioMatches(o, status, data.today, publisher));
  const groups = data.publishers.filter(p => !publisher || p.id === publisher).map(p => ({
    ...p, stages: portfolioStages.map(s => ({
      ...s,
      records: portfolioHotels(filtered.filter(o => inPortfolioStage(o, p.id, s.key))),
      overdue: s.key === "assigned" ? portfolioHotels(filtered.filter(o => inPortfolioStage(o, p.id, s.key) && portfolioMatches(o, "Overdue", data.today, p.id))).length : 0,
    })),
  })).filter(p => p.stages.some(s => s.records.length));
  const selected = bucket ? portfolioHotels(filtered.filter(o => inPortfolioStage(o, bucket.publisher, bucket.stage))) : [];
  const overdueHotelIds = new Set(portfolioHotels(filtered.filter(o => (!bucket || inPortfolioStage(o, bucket.publisher, bucket.stage)) && portfolioMatches(o, "Overdue", data.today))).map(h => h.id));
  function otherInterestedPublishers(hotelId: string) {
    if (bucket?.stage !== "interested") return "";
    const ids = new Set(filtered.filter(o => (o.hotelId ? `id:${o.hotelId}` : `name:${o.hotel}`) === hotelId &&
      o.interested.includes(bucket.publisher)).flatMap(o => o.interested).filter(id => id !== bucket.publisher));
    return data.publishers.filter(p => ids.has(p.id)).map(p => p.name).join(", ");
  }
  useEffect(() => {
    if (bucket && !dialog.current?.open) dialog.current?.showModal();
  }, [bucket]);
  const reset = () => { setMonth(""); setPublisher(""); setStatus(""); };
  return <section className="pf-page" aria-label="Publisher detail">
    <header className="pf-heading pf-heading-row">
      <div><h2>Publisher detail</h2><p>Follow opportunities from initial publisher match to live article.</p></div>
      {planning && articles && rows && <a className="pf-jump-link" href="#v1-match-preview">Version 1 match preview ↓</a>}
    </header>
    <div className="pf-filters">
      <label>Delivery month<select aria-label="Delivery month" value={month} onChange={e => setMonth(e.target.value)}><option value="">All months</option>
        {months.map(m => <option key={m} value={m}>{portfolioMonthLabel(m)}</option>)}
        {data.opportunities.some(o => !o.month) && <option value="unknown">Month not recorded</option>}
      </select></label>
      <label>Publisher<select aria-label="Publisher" value={publisher} onChange={e => setPublisher(e.target.value)}><option value="">All publishers</option>
        {data.publishers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      {(month || publisher || status) && <button className="pf-clear" onClick={reset}>Clear filters</button>}
    </div>
    <div className="pf-summary" aria-label="Filter hotels by status">{counts.map(({ value, count }) =>
      <button key={value} className={`pf-stat pf-stage-${value === "Available" ? "visible" : value.toLowerCase()}${count ? "" : " pf-stat-zero"}`} aria-label={`${count} ${value}`} aria-pressed={status === value} onClick={() => setStatus(status === value ? "" : value)}>
        <strong aria-hidden="true">{count || "—"}</strong><span>{value}</span>
      </button>)}</div>
    <p className="pf-note">Select a count in the table to see its hotels and matching topics. Eligible means a recorded publisher match, not yet visible in the marketplace. Opportunities without a publisher match are not counted as Eligible. Overdue is included in Assigned.{data.hasSharedInterestExamples && " Includes fictional shared-interest examples."}</p>
    <section className="pf-table-section">
      <div className="pf-table-heading"><div><p>Publisher portfolio</p><h2>Activation funnel</h2></div>{status && <button className="pf-clear" onClick={() => setStatus("")}>Clear status filter</button>}</div>
      <div className="pf-table-wrap" role="region" aria-label="Publisher opportunities" tabIndex={0}>
        <table className="pf-table"><thead><tr><th scope="col">Publisher</th>{portfolioStages.map(s => <th className={`pf-stage-${s.key}`} scope="col" key={s.key}>{s.label}</th>)}</tr></thead>
          <tbody>{groups.map(p => <tr key={p.id}><th scope="row">{p.name}</th>{p.stages.map(s => <td className={`pf-stage-${s.key}`} key={s.key}>
            {s.records.length ? <button className={`pf-count pf-count-${s.key}${s.overdue ? " pf-count-has-overdue" : ""}`} aria-label={`${s.records.length} ${s.label.toLowerCase()} hotels for ${p.name}${s.overdue ? `, ${s.overdue} overdue` : ""}`} onClick={() => setBucket({ publisher: p.id, stage: s.key })}>
              <strong>{s.records.length}</strong><span aria-hidden="true">{s.records.length ? "›" : "—"}</span>
              {s.overdue > 0 && <small className="pf-overdue-inline">{s.overdue} overdue</small>}
            </button> : <span className="pf-zero"><span aria-hidden="true">—</span><span className="pf-zero-description">No {s.label.toLowerCase()} hotels for {p.name}</span></span>}
            </td>)}</tr>)}</tbody>
        </table>
      </div>
      {!groups.length && <p className="pf-empty" role="status">No publisher opportunities match these filters.</p>}
    </section>
    <p className="pf-note pf-footer">Counts represent unique hotels within the selected filters, not hotel–topic combinations or payable articles. Each hotel counts once per publisher and stage, even across multiple topics or months. A hotel can appear in more than one stage, so columns are not additive.</p>
    {planning && articles && rows && <PublisherMatchPreview planning={planning} articles={articles} rows={rows} />}
    <dialog ref={dialog} className="pf-dialog" aria-labelledby="pf-modal-title" onClose={() => setBucket(null)}>
      {bucket && <div className="pf-modal">
        <header><div><p>{data.publishers.find(p => p.id === bucket.publisher)?.name}</p><h2 id="pf-modal-title">{portfolioStages.find(s => s.key === bucket.stage)?.label}</h2></div><button className="pf-close" aria-label="Close opportunities" onClick={() => dialog.current?.close()}>×</button></header>
        <p className="pf-note">{selected.length} {selected.length === 1 ? "hotel" : "hotels"}{month ? ` · ${month === "unknown" ? "Month not recorded" : portfolioMonthLabel(month)}` : ""}</p>
        <ul>{selected.map(hotel => <li key={hotel.id}><strong>{hotel.name}</strong><span>{hotel.topics.join(" · ")}</span>{otherInterestedPublishers(hotel.id) && <span className="pf-shared-interest">Also interested in the same topic: {otherInterestedPublishers(hotel.id)}</span>}{overdueHotelIds.has(hotel.id) && <span className="pf-overdue-label">Overdue</span>}</li>)}</ul>
        {!selected.length && <p>No hotels remain in this selection.</p>}
      </div>}
    </dialog>
  </section>;
}
