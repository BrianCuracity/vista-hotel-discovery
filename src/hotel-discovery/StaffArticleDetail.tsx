import { useState } from "react";
import type { AdminArticle } from "./adminArticleProjection";
import { useMissionControl } from "./MissionControlStore";
import { managementHotels } from "./missionControlModel";
import { hotels } from "./catalog";
import { curatedOpportunities } from "./curatedOpportunities";
import CuracityPicklist from "./CuracityPicklist";

export const dateLabel = (date?: string) => date ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)) : "Not recorded";
export const propertyType = (hotelId: string) => hotels.find(h => h.id === hotelId)?.facts.propertyType
  || curatedOpportunities.find(o => o.id.split(":")[0] === hotelId)?.type || "Not recorded";
export default function StaffArticleDetail({ row, blocked }: { row: AdminArticle; blocked: boolean }) {
  const management = useMissionControl();
  const [date, setDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [hotel, setHotel] = useState("");
  const [feedback, setFeedback] = useState("");
  const override = management.state.overrides[row.key];
  const result = (ok: boolean) => setFeedback(ok ? "Change saved. Original publication date preserved." : "Change not saved. Review the error and try again.");
  return <section className="aw-article-detail aam-delivery" aria-label={row.published ? "Published article details" : "Assigned article details"}>
    <h3>{row.topic || "Topic not recorded"}</h3>
    <dl className="aw-drawer-facts">
      <div><dt>Hotel</dt><dd>{row.hotel}</dd></div>
      <div><dt>Publisher</dt><dd>{row.publisher}</dd></div>
      <div><dt>Status</dt><dd>{row.published ? "Published" : "Assigned"}</dd></div>
      <div><dt>Hotel property type</dt><dd>{propertyType(row.hotelId)}</dd></div>
      <div className="delivery-date"><dt>Assigned publication date</dt><dd>{dateLabel(row.dueDate)}</dd>{override?.dueDate && <small>Extended by staff</small>}</div>
      <div><dt>Original actual publication date</dt><dd>{dateLabel(row.actualDate)}</dd></div>
      <div><dt>Last content update</dt><dd>{dateLabel(override?.lastContentUpdate)}</dd></div>
      <div><dt>Published URL</dt><dd>{row.url ? <a href={row.url} target="_blank" rel="noreferrer">{row.url}</a> : "Not recorded"}</dd></div>
    </dl>
    {feedback && <p role="status">{feedback}</p>}
    {management.error && <p role="alert">{management.error}</p>}
    <div className="aw-controls">
      {row.published && <><label>Last content update<input type="date" value={date} min={row.actualDate} max={new Date().toISOString().slice(0, 10)} disabled={blocked} onChange={e => setDate(e.target.value)} /></label>
        <button className="mp-button" disabled={blocked || !date} onClick={() => result(management.setContentUpdate(row.key, date, row.published, row.actualDate))}>Record content update</button></>}
      {!row.published && <><label>Extended deadline<input type="date" value={deadline} disabled={blocked || !row.dueDate} onChange={e => setDeadline(e.target.value)} /></label>
        <button className="mp-button secondary" disabled={blocked || !deadline || !row.dueDate} onClick={() => {
          if (window.confirm("Extend this requirement deadline? The original commitment and topic remain recorded.")) result(management.extendDeadline(row.key, row.dueDate, deadline, row.published));
        }}>Extend date</button></>}
      <label>Reassign to hotel<CuracityPicklist label="Reassign to hotel" value={hotel} placeholder="Choose a hotel" disabled={blocked} options={[{ value: "", label: "Choose a hotel" }, ...managementHotels.filter(h => h.id !== row.hotelId).map(h => ({ value: h.id, label: h.name }))]} onChange={setHotel} /></label>
      <button className="mp-button secondary" disabled={blocked || !hotel} onClick={() => {
        if (window.confirm("Reassign only the hotel? Topic, dates and history will be preserved.")) result(management.reassignHotel(row.key, row.hotelId, hotel));
      }}>Reassign hotel</button>
    </div>
    <p className="mp-source">Browser-local staff operations. Published work remains view-only for publishers except explicit URL correction in My Content. No content-update date is inferred.</p>
    {!!override?.history.length && <details><summary>Management history</summary><ol>{override.history.map((h, i) => <li key={i}>{h.kind}: {h.from || "Not recorded"} → {h.to} · {dateLabel(h.at.slice(0, 10))}</li>)}</ol></details>}
  </section>;
}
