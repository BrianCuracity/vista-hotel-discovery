import { useEffect, useMemo, useRef } from "react";
import MissionPlanningPages from "./MissionPlanningPages";
import { usePlanning } from "./PlanningStore";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { useMissionControl } from "./MissionControlStore";
import { activationView, marketplaceReservations, marketplaceTopicRows, type ActivationView } from "./activationWorkspaceModel";
import { ActivationWorkspaceContext } from "./ActivationWorkspaceContext";
import { managementHotels } from "./missionControlModel";
import { publishingBrands } from "./curatedOpportunities";
import { slotMonth, type Fulfillment } from "./planningModel";
import { cutoffFor } from "./planningOpportunities";
import type { AdminArticle } from "./adminArticleProjection";
import StaffArticleDetail, { dateLabel, propertyType } from "./StaffArticleDetail";
import CuracityPicklist from "./CuracityPicklist";
import EmailTemplateLibrary from "./EmailTemplateLibrary";
import MissionControlSidebar from "./MissionControlSidebar";
import ActivationOverview from "./ActivationOverview";
import { activationOverview } from "./activationOverviewModel";
import { hotelPacing } from "./hotelPacingModel";
import PublisherPortfolio from "./PublisherPortfolio";
import { publisherPortfolio } from "./publisherPortfolioModel";

type Props = { rows: AdminArticle[]; articles: Fulfillment[]; navigate: (path: string) => void; error: string; blocked: boolean };
export default function ActivationsWorkspace({ rows, articles, navigate, error, blocked }: Props) {
  const planning = usePlanning();
  const awards = useAwardedActivations();
  const management = useMissionControl();
  const params = new URLSearchParams(window.location.search);
  const taxonomy = params.get("section") === "taxonomies";
  const emails = params.get("section") === "emails";
  const view = activationView(params);
  const portfolio = view === "publishers";
  const hotel = params.get("hotel") ?? "";
  const publisher = params.get("publisher") ?? "";
  const search = params.get("q") ?? "";
  const slotId = params.get("reservation") ?? "";
  const articleId = params.get("activation") ?? "";
  const change = (values: Record<string, string>) => {
    const next = new URLSearchParams(window.location.search);
    // Canonicalize legacy links before removing a selected record: closing a
    // bookmarked ledger article must not silently return to the default Plan.
    next.set("view", view);
    if (!taxonomy) next.set("section", "activations");
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, value) : next.delete(key));
    navigate(`/mission-control?${next}`);
  };
  const link = (target: ActivationView, reservation = slotId, article = articleId) =>
    change({ section: "activations", view: target, reservation, activation: article });
  const openArticle = (row: AdminArticle) => change({ reservation: row.slotId ?? "", activation: row.key });
  const close = () => change({ reservation: "", activation: "" });
  const reset = () => change({ hotel: "", publisher: "", q: "", [`${view}Status`]: "", [`${view}From`]: "", [`${view}To`]: "" });
  const reservations = useMemo(() => marketplaceReservations(planning.state, awards.allRecords), [planning.state, awards.allRecords]);
  const marketRows = useMemo(() => marketplaceTopicRows(reservations), [reservations]);
  const matches = (h: string, p: string[], text: string) => (!hotel || hotel === h) && (!publisher || p.includes(publisher)) && (!search.trim() || text.toLowerCase().includes(search.trim().toLowerCase()));
  const rangeFrom = params.get(`${view}From`) ?? "";
  const rangeTo = params.get(`${view}To`) ?? "";
  const requestedStatus = params.get(`${view}Status`) ?? "";
  const status = view === "ledger" && requestedStatus !== "Published" ? "" : requestedStatus;
  const filteredMarket = marketRows.filter(r => {
    const row = rows.find(a => a.slotId === r.slot.id);
    const hotelName = managementHotels.find(h => h.id === r.slot.hotelId)?.name ?? r.slot.hotelId;
    const topic = r.award ? row?.topic : planning.state.definitions.find(d => d.id === r.topicId)?.name ?? r.topicId;
    return matches(row?.hotelId ?? r.slot.hotelId, r.recipients, `${hotelName} ${topic} ${r.recipients.map(id => publishingBrands.find(b => b.id === id)?.name ?? id).join(" ")}`)
      && (!status || r.status === status) && (!rangeFrom || slotMonth(r.slot) >= rangeFrom) && (!rangeTo || slotMonth(r.slot) <= rangeTo);
  });
  const filteredLedger = rows.filter(r => r.published && matches(r.hotelId, [r.publisherId], `${r.hotel} ${r.topic} ${r.publisher} ${r.url ?? ""}`)
    && (!status || (r.published ? "Published" : "Assigned") === status)
    && (!rangeFrom || !!r.actualDate && r.actualDate >= rangeFrom)
    && (!rangeTo || !!r.actualDate && r.actualDate <= rangeTo));
  const unlinkedClaims = rows.filter(r => !r.published && (!r.slotId || !planning.state.slots.some(s => s.id === r.slotId)));
  const filteredUnlinkedClaims = unlinkedClaims.filter(r => matches(r.hotelId, [r.publisherId], `${r.hotel} ${r.topic} ${r.publisher}`)
    && (!status || status === "Assigned") && (!rangeFrom || !!r.dueDate && r.dueDate.slice(0, 7) >= rangeFrom)
    && (!rangeTo || !!r.dueDate && r.dueDate.slice(0, 7) <= rangeTo));
  const overview = activationOverview(planning.state, articles, rows, new Date(), { hotel, publisher, search });
  const selected = rows.find(r => r.key === articleId);
  const unlinked = selected && (!selected.slotId || !planning.state.slots.some(s => s.id === selected.slotId));
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (unlinked && !dialog.current?.open) dialog.current?.showModal();
  }, [unlinked, articleId]);
  const context = {
    view, hotel, publisher, search, slotId: slotId || selected?.slotId || "",
    setHotel: (id: string) => change({ hotel: id }), openSlot: (id: string) => change({ reservation: id, activation: "" }),
    close, params, change, link,
    renderAward: (award: typeof awards.allRecords[number]) => {
      const row = rows.find(r => r.key === `award:${award.id}`);
      return row ? <StaffArticleDetail key={row.key} row={row} blocked={blocked} /> : null;
    },
  };
  return <ActivationWorkspaceContext.Provider value={context}>
    <main className="mp-shell"><div className="mp-frame mc-frame">
      <MissionControlSidebar taxonomy={taxonomy} emails={emails} onActivations={() => link(view, "", "")} onTopics={() => change({ section: "taxonomies", reservation: "", activation: "" })} />
      <div className="mp-content">
        {error && <div className="mp-alert error" role="alert">{error}<button onClick={management.retry}>Reload management data</button></div>}
        {emails ? <EmailTemplateLibrary navigate={navigate} /> : taxonomy ? <MissionPlanningPages section="taxonomies" navigate={navigate} articles={articles} /> : <>
          <header className="mp-header"><div><p className="mp-kicker">Curacity / Editorial operations</p><h1>Activations</h1><p>One reservation, from annual plan to published article.</p></div><span className="mp-source">Browser-local operations view</span></header>
          <nav className="aw-tabs" aria-label="Activation views">{([["overview", "Overview"], ["plan", "Plan"], ["marketplace", "Marketplace"], ["ledger", "Past Activations"], ["publishers", "Publisher detail"]] as const).map(([id, name]) => <button key={id} aria-current={view === id ? "page" : undefined} onClick={() => id === "overview" || id === "publishers" ? link(id, "", "") : link(id)}>{name}</button>)}</nav>
          {portfolio && (blocked || planning.blocked ? <p role="alert" className="mp-alert">Publisher detail is unavailable until saved planning and activation records can be read safely.</p> : <PublisherPortfolio data={publisherPortfolio(planning.state, awards.allRecords, rows, articles)} planning={planning.state} articles={articles} rows={rows} />)}
          {!portfolio && <div className="aw-controls">
            {view !== "plan" && <label>Hotel<CuracityPicklist label="Hotel" value={hotel} options={[{ value: "", label: "All hotels" }, ...managementHotels.map(h => ({ value: h.id, label: h.name }))]} onChange={value => change({ hotel: value })} /></label>}
            <label>Publisher<CuracityPicklist label="Publisher" value={publisher} options={[{ value: "", label: "All publishers" }, ...[...new Map([...publishingBrands.map(b => [b.id, b.name] as const), ...rows.map(r => [r.publisherId, r.publisher] as const)]).entries()].map(([id, name]) => ({ value: id, label: name }))]} onChange={value => change({ publisher: value })} /></label>
            <label>Search<input type="search" value={search} placeholder="Hotel, topic, publisher or URL" onChange={e => change({ q: e.target.value })} /></label>
            <button className="mp-button secondary" onClick={reset}>Reset filters</button>
          </div>}
          {view === "overview" && !(blocked || planning.blocked) && <ActivationOverview summary={overview}
            pacing={hotelPacing(planning.state, articles, rows, new Date(), { hotel, publisher, search })}
            onOpenPlan={() => change({ view: "plan", reservation: "", activation: "" })}
            onPlan={month => change({ view: "plan", planFrom: month, planTo: month, reservation: "", activation: "" })}
            onMarketplace={(month, targetStatus) => change({ view: "marketplace", marketplaceFrom: month, marketplaceTo: month, marketplaceStatus: targetStatus, reservation: "", activation: "" })}
            onPast={() => change({ view: "ledger", ledgerFrom: overview.recent.start, ledgerTo: overview.recent.end, ledgerStatus: "", reservation: "", activation: "" })}
            onOpenArticle={row => change({ view: "ledger", ledgerFrom: overview.recent.start, ledgerTo: overview.recent.end, ledgerStatus: "", reservation: row.slotId ?? "", activation: row.key })}
          />}
          {view === "overview" && planning.blocked && !blocked && <p role="alert" className="mp-alert">The overview is unavailable until saved planning data can be read safely.</p>}
          {blocked ? <p role="alert" className="mp-alert">Saved activation records cannot be read safely. Planning and staff edits are disabled until browser storage is restored.</p> :
            <MissionPlanningPages section="annual" navigate={navigate} articles={articles}
              pacing={hotelPacing(planning.state, articles, rows)} />}
          {(view === "marketplace" || view === "ledger") && <>
            <div className="aw-controls">
              <label>Status<CuracityPicklist label="Status" value={status} options={[{ value: "", label: "All statuses" }, ...(view === "marketplace" ? ["Available to publishers", "Interested", "Assigned"] : ["Published"]).map(s => ({ value: s, label: s }))]} onChange={value => change({ [`${view}Status`]: value })} /></label>
              <label>{view === "marketplace" ? "Delivery from month" : "Actual publication from"}<input type={view === "marketplace" ? "month" : "date"} value={rangeFrom} max={rangeTo || undefined} onChange={e => change({ [`${view}From`]: e.target.value })} /></label>
              <label>{view === "marketplace" ? "Delivery through month" : "Actual publication through"}<input type={view === "marketplace" ? "month" : "date"} min={rangeFrom || undefined} value={rangeTo} onChange={e => change({ [`${view}To`]: e.target.value })} /></label>
              <p className="mp-source">{view === "ledger" && !rangeFrom && !rangeTo ? "Full article history · unknown publication dates included." : view === "ledger" ? "Actual publication dates only; undated records excluded by date filters." : "One row per hotel, topic and delivery month."}</p>
            </div>
            {view === "marketplace" ? <>
              <div className="aw-summary" aria-label="Marketplace counts">{["Available to publishers", "Interested", "Assigned"].map(s => <button key={s} aria-pressed={status === s} onClick={() => change({ marketplaceStatus: status === s ? "" : s })}>{s}: {marketRows.filter(r => r.status === s).length + (s === "Assigned" ? unlinkedClaims.length : 0)}</button>)}</div>
              <p role="status">{filteredMarket.length + filteredUnlinkedClaims.length} hotel-topic records shown</p>
              {filteredMarket.length + filteredUnlinkedClaims.length ? <div className="aw-table-wrap" tabIndex={0} role="region" aria-label="Marketplace reservations"><table className="aw-table aw-marketplace-table"><thead><tr>{["Hotel", "Topic", "Delivery month", "Status", "Publishers", "Interest deadline", "Assigned publication date"].map(t => <th scope="col" key={t}>{t}</th>)}<th scope="col" className="aw-edit-cell"><span className="aw-visually-hidden">Edit</span></th></tr></thead><tbody>
                {filteredMarket.map(r => {
                  const row = rows.find(a => a.slotId === r.slot.id);
                  return <tr key={r.key} data-selected={slotId === r.slot.id}><td><button className="aw-hotel-link" onClick={() => change({ reservation: r.slot.id, activation: row?.key ?? "" })}>{row?.hotel ?? managementHotels.find(h => h.id === r.slot.hotelId)?.name ?? r.slot.hotelId}</button>{r.slot.allocation === "bonus" && <small>Bonus article</small>}</td>
                    <td>{r.award ? row?.topic ?? r.award.opportunitySnapshot?.topic : planning.state.definitions.find(d => d.id === r.topicId)?.name ?? r.topicId}</td>
                    <td>{slotMonth(r.slot)}</td><td><span className={`aw-status-chip ${r.status === "Assigned" ? "is-claimed" : r.status === "Interested" ? "is-interested" : "is-available"}`}>{r.status}</span></td>
                    <td>{r.recipients.map(id => publishingBrands.find(b => b.id === id)?.name ?? id).join(", ")}{!r.award && !!r.slot.interests?.filter(i => i.topicId === r.topicId && r.recipients.includes(i.brandId)).length && <small>{r.slot.interests.filter(i => i.topicId === r.topicId && r.recipients.includes(i.brandId)).length} interested · review in drawer</small>}</td><td>{dateLabel(cutoffFor(r.slot))}</td>
                    <td>{r.award ? committedDateLabel(row?.dueDate, r.award.publicationStart, r.award.publicationEnd) : "Not yet assigned"}</td>
                    <td className="aw-edit-cell"><EditActivationButton hotel={row?.hotel ?? managementHotels.find(h => h.id === r.slot.hotelId)?.name ?? r.slot.hotelId} topic={r.award ? row?.topic ?? r.award.opportunitySnapshot?.topic : planning.state.definitions.find(d => d.id === r.topicId)?.name ?? r.topicId} onClick={() => change({ reservation: r.slot.id, activation: row?.key ?? "" })} /></td></tr>;
                })}
                {filteredUnlinkedClaims.map(r => <tr key={r.key} data-selected={articleId === r.key}><td><button className="aw-hotel-link" onClick={() => openArticle(r)}>{r.hotel}</button><small>Existing article · no linked plan reservation</small></td><td>{r.topic || "Not recorded"}</td><td>{r.dueDate?.slice(0, 7) || "Not recorded"}</td><td><span className="aw-status-chip is-claimed">Assigned</span></td><td>{r.publisher}</td><td>Not recorded</td><td>{committedDateLabel(r.dueDate, r.original?.publicationStart, r.original?.publicationEnd)}</td><td className="aw-edit-cell"><EditActivationButton hotel={r.hotel} topic={r.topic} onClick={() => openArticle(r)} /></td></tr>)}
              </tbody></table></div> : <Empty reset={reset} />}
            </> : <>
              <p role="status">{filteredLedger.length} articles shown</p>
              {filteredLedger.length ? <div className="aw-table-wrap" tabIndex={0} role="region" aria-label="Past Activations"><table className="aw-table aw-past-table"><thead><tr>{["Hotel", "Topics", "Publisher", "Status", "Hotel property type", "Committed publication date", "Original actual publication date", "Last content update", "Published URL"].map(t => <th scope="col" key={t}>{t}</th>)}<th scope="col" className="aw-edit-cell"><span className="aw-visually-hidden">Edit</span></th></tr></thead><tbody>
                {filteredLedger.map(r => <tr key={r.key} data-selected={articleId === r.key}><td><button className="aw-hotel-link" onClick={() => openArticle(r)}>{r.hotel}</button>{r.slotId && planning.state.slots.find(s => s.id === r.slotId)?.allocation === "bonus" && <small>Bonus article</small>}</td><td>{r.topic || "Not recorded"}</td><td>{r.publisher}</td><td><span className="aw-status-chip is-published">Published</span></td><td>{propertyType(r.hotelId)}</td><td>{dateLabel(r.dueDate)}</td><td>{dateLabel(r.actualDate)}</td><td>{dateLabel(management.state.overrides[r.key]?.lastContentUpdate)}</td><td className="aw-url-cell">{r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.url}</a> : "Not recorded"}</td><td className="aw-edit-cell"><EditActivationButton hotel={r.hotel} topic={r.topic} onClick={() => openArticle(r)} /></td></tr>)}
              </tbody></table></div> : <Empty reset={reset} />}
            </>}
          </>}
          {unlinked && <dialog ref={dialog} className="aam-panel" aria-label={`${selected.hotel} article record`} onCancel={e => { e.preventDefault(); close(); }} onClose={close}><button className="aam-close" onClick={close} aria-label="Close article record">×</button><h2>{selected.hotel}</h2>
            <nav className="aw-crosslinks" aria-label="Related activation views"><button className="mp-button secondary" onClick={() => link(view === "marketplace" || selected.published ? "ledger" : "marketplace", "", selected.key)}>{view === "marketplace" || selected.published ? "View Past Activations" : "View in Marketplace"}</button><p className="mp-source">Existing article without a linked hotel/month reservation. No new reservation has been inferred.</p></nav>
            <StaffArticleDetail key={selected.key} row={selected} blocked={blocked} /></dialog>}
        </>}
      </div>
    </div></main>
  </ActivationWorkspaceContext.Provider>;
}
function committedDateLabel(dueDate?: string, start?: string, end?: string) {
  // A staff deadline override supersedes the original commitment window.
  if (dueDate && dueDate !== end) return dateLabel(dueDate);
  if (start && end && start !== end) return `${dateLabel(start)} – ${dateLabel(end)}`;
  return dateLabel(dueDate || end || start);
}
function EditActivationButton({ hotel, topic, onClick }: { hotel: string; topic?: string; onClick: () => void }) {
  const label = `Edit ${hotel}${topic ? ` · ${topic}` : ""}`;
  return <button type="button" className="aw-edit-button" aria-label={label} title={label} onClick={onClick}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m16 4 4 4M4 20l4-1 12-12a2.83 2.83 0 0 0-4-4L4 15l-1 6 5-2" /></svg>
  </button>;
}
function Empty({ reset }: { reset: () => void }) {
  return <div className="aw-empty"><h2>No matching articles</h2><p>Change the search, date range or filters to see more records.</p><button className="mp-button secondary" onClick={reset}>Clear all filters</button></div>;
}
