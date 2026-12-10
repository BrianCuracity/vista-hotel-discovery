import { useMemo, useState } from "react";
import { publishingBrands } from "./curatedOpportunities";
import { usePlanning } from "./PlanningStore";
import {
  periodTotals, planningHotels, references, saveDefinition, savePeriod, suggestedSlots, tiers,
  type Definition, type Fulfillment, type Period, type Slot,
} from "./planningModel";
import "./mission-planning.css";
import AnnualActivationMatrix from "./AnnualActivationMatrix";
import { capacityTotals, saveScheduledSlot } from "./planningModel";
import { useAwardedActivations } from "./AwardedActivationsStore";
import TopicPlanningFields from "./TopicPlanningFields";
import { monthBounds, planningLabel, slotMonth } from "./planningModel";
import { cutoffFor } from "./planningOpportunities";
import { calendarPhase, claimDeadline, releaseDate } from "./marketplaceCalendar";
import { slotOffers } from "./planningModel";
import { configuredTopics } from "./hotelTopicPlanning";
import { useActivationWorkspace } from "./ActivationWorkspaceContext";
import CuracityPicklist from "./CuracityPicklist";
import type { HotelPacingSummary } from "./hotelPacingModel";

export { usePlanning };
export type PlanningSection = "activations" | "taxonomies" | "annual" | "upcoming";
type Props = { section: PlanningSection; navigate: (path: string) => void; articles: Fulfillment[]; pacing?: HotelPacingSummary };
type DefinitionDraft = Omit<Definition, "id" | "source"> & { id: string; source: string };
type PeriodDraft = { id: string; hotelId: string; start: string; end: string; tier: Period["tier"] | ""; bonuses: Period["bonuses"]; history: Period["history"] };
type SlotDraft = Slot;
const sections: { id: PlanningSection; label: string; index: string }[] = [
  { id: "activations", label: "Activations", index: "01" },
  { id: "taxonomies", label: "Vista AI Topics", index: "02" },
  { id: "annual", label: "Annual Article Plan", index: "03" },
  { id: "upcoming", label: "Upcoming Opportunities", index: "04" },
];
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const stamp = () => new Date().toISOString();
const makeId = (kind: string) => `${kind}-${crypto.randomUUID()}`;
const formatDate = (date?: string) => date ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)) : "Not set";
const blankDefinition = (kind: Definition["kind"]): DefinitionDraft => ({ id: "", kind, name: "", description: "", relatedIds: [], retired: false, source: "Staff definition" });
const blankSlot = (period: Period): SlotDraft => ({ id: makeId("slot"), periodId: period.id, hotelId: period.hotelId, topicId: "", offers: [], target: "", planningMonth: period.start.slice(0, 7), interestBy: claimDeadline(period.start.slice(0, 7)), recipients: [], status: "draft", allocation: "base" });

export default function MissionPlanningPages({ section, navigate, articles, pacing }: Props) {
  return <PlanningWorkspace section={section} navigate={navigate} articles={articles} pacing={pacing} />;
}

function PlanningWorkspace({ section, articles, navigate, pacing }: Props) {
  const planning = usePlanning();
  const workspace = useActivationWorkspace();
  const title = sections.find(item => item.id === section)?.label ?? "Activations";
  return <div className="mp-content">
        <header className="mp-header" hidden={!!workspace && section !== "taxonomies"}>
          <div><p className="mp-kicker">Curacity / Editorial operations</p><h1>{title}</h1>
            <p>{section === "taxonomies" ? "Maintain the shared language behind hotel discovery and editorial assignments." :
              section === "annual" ? "Review the year's activation schedule, balance capacity, and follow publication progress." :
                section === "upcoming" ? "Shape the next editorial opportunities before they are offered to publishers." :
                  "Assignments, deadlines, and published work across the publisher portfolio."}</p></div>
          <div className="mp-statusline">{planning.blocked ? "Planning storage unavailable" : `Planning revision ${planning.state.revision}`}</div>
        </header>
        {planning.error && <div className="mp-alert error" role="alert">{planning.error}
          <button className="mp-button secondary" type="button" onClick={planning.retry} style={{ marginLeft: 10 }}>Retry saved data</button></div>}
        {planning.blocked && <div className="mp-alert" role="status">Planning edits are disabled until browser storage can be read safely. Existing saved records have not been overwritten.</div>}
        {section === "taxonomies" && <Taxonomies planning={planning} />}
        {section === "annual" && <AnnualPlanning planning={planning} articles={articles} navigate={navigate} pacing={pacing} />}
        {section === "upcoming" && <Upcoming planning={planning} articles={articles} />}
  </div>;
}

function Taxonomies({ planning }: { planning: ReturnType<typeof usePlanning> }) {
  const [area, setArea] = useState<"hotel" | "intent">("hotel");
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | Definition["kind"]>("all");
  const [draft, setDraft] = useState<DefinitionDraft | null>(null);
  const [expectedRevision, setExpectedRevision] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const defs = planning.state.definitions;
  const activeTopics = defs.filter(item => item.kind === "topic" && !item.retired);
  const visible = defs.filter(item => (area === "intent" ? item.kind === "intent" : item.kind !== "intent") && (kind === "all" || item.kind === kind)
    && (!search.trim() || `${item.name} ${item.description} ${item.source}`.toLowerCase().includes(search.trim().toLowerCase())));
  const open = (item?: Definition) => {
    setDraft(item ? { ...item, relatedIds: [...item.relatedIds] } : blankDefinition(area === "intent" ? "intent" : kind === "all" ? "category" : kind));
    setExpectedRevision(planning.state.revision);
    setFeedback("");
  };
  const setRelated = (topicId: string, checked: boolean) => setDraft(current => {
    if (!current) return current;
    const existing = planning.state.definitions.find(item => item.id === current.id);
    const seededMustKeep = !!existing && existing.source !== "Staff definition" && existing.relatedIds.includes(topicId);
    const relatedIds = checked ? [...new Set([...current.relatedIds, topicId])] : seededMustKeep ? current.relatedIds : current.relatedIds.filter(id => id !== topicId);
    return { ...current, relatedIds };
  });
  const save = async () => {
    if (!draft || expectedRevision === null) return;
    const value: Definition = { ...draft, id: draft.id || makeId(draft.kind) };
    const ok = await planning.commit(state => saveDefinition(state, value), expectedRevision);
    setFeedback(ok ? `${value.kind[0].toUpperCase()}${value.kind.slice(1)} saved.` : planning.error || "The taxonomy change was not saved.");
    if (ok) { setDraft(null); setExpectedRevision(null); }
  };
  const retire = async (item: Definition) => {
    if (item.kind === "topic") {
      const visibleSlots = planning.state.slots.filter(slot => slotOffers(slot).some(o => o.topicId === item.id) && slot.status === "visible").length;
      if (visibleSlots) { setFeedback(`Cannot retire this topic: ${visibleSlots} visible slot${visibleSlots === 1 ? "" : "s"} still use it. Edit or withdraw those slots first.`); return; }
    }
    if (!window.confirm(`${item.retired ? "Restore" : "Retire"} “${item.name}”? Existing references and history will be retained.`)) return;
    const revision = planning.state.revision;
    const ok = await planning.commit(state => saveDefinition(state, { ...item, retired: !item.retired }), revision);
    setFeedback(ok ? `${item.name} ${item.retired ? "restored" : "retired"}; references were retained.` : planning.error || "The status was not changed.");
  };

  return <>
    <nav className="mp-actions" aria-label="Taxonomy areas">
      <button className="mp-button secondary" aria-current={area === "hotel" ? "page" : undefined} onClick={() => { setArea("hotel"); setKind("all"); setDraft(null); setFeedback("Hotel taxonomy selected. Unsaved edits were cancelled."); }}>Hotel Topics</button>
      <button className="mp-button secondary" aria-current={area === "intent" ? "page" : undefined} onClick={() => { setArea("intent"); setKind("intent"); setDraft(null); setFeedback("Publisher intent groups selected. Unsaved edits were cancelled."); }}>Publisher Intent Groups</button>
    </nav>
    <section className="mp-panel">
      <div className="mp-panel-head"><div><p className="mp-kicker">Taxonomy registry</p><h2>Categories, topics &amp; intents</h2>
          <p>Relationships are explicit. Retiring a record preserves its identifier and references. Local CSV and discovery sources remain distinct even when labels match.</p></div>
        <button className="mp-button" type="button" onClick={() => open()} disabled={planning.blocked}>Add {kind === "all" ? "definition" : kind}</button></div>
      <div className="mp-filterbar">
        <label className="mp-field" style={{ flex: "1 1 220px" }}>Search definitions
          <input className="mp-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, description, source" /></label>
        {area === "hotel" && <label className="mp-field">Definition type<CuracityPicklist label="Definition type" value={kind} options={[{ value: "all", label: "Categories and topics" }, { value: "category", label: "Category" }, { value: "topic", label: "Topic" }]} onChange={value => setKind(value as typeof kind)} /></label>}
      </div>
      {feedback && <p className={`mp-alert${feedback.includes("Cannot") || feedback.includes("not saved") ? " error" : ""}`} role="status">{feedback}</p>}
      {draft && <div className="mp-panel" aria-label={draft.id ? "Edit taxonomy definition" : "Create taxonomy definition"}>
        <div className="mp-panel-head"><div><p className="mp-kicker">{draft.id ? "Edit record" : "New record"}</p><h2>{draft.id ? draft.name : "Definition details"}</h2></div></div>
        <div className="mp-field-grid">
          <label className="mp-field">Type<CuracityPicklist label="Type" value={draft.kind} disabled={!!draft.id} options={[{ value: "category", label: "Category" }, { value: "topic", label: "Topic" }, { value: "intent", label: "Intent" }]} onChange={value => setDraft({ ...draft, kind: value as Definition["kind"] })} /></label>
          <label className="mp-field">Name<input value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} maxLength={100} /></label>
          <label className="mp-field wide">Description<textarea value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} maxLength={600} /></label>
          <fieldset className="mp-field wide" style={{ border: 0, padding: 0, margin: 0 }}><legend className="mp-kicker">Map to hotel topics</legend>
            {activeTopics.length ? <div className="mp-checks">{activeTopics.map(topic => {
              const previous = planning.state.definitions.find(item => item.id === draft.id);
              const preserved = previous && previous.source !== "Staff definition"
                && planning.state.definitions.find(item => item.id === draft.id)?.relatedIds.includes(topic.id);
              return <label className="mp-check" key={topic.id}><input type="checkbox" checked={draft.relatedIds.includes(topic.id)} disabled={!!preserved}
                onChange={event => setRelated(topic.id, event.target.checked)} />{topic.name} <span className="mp-source">({topic.id}){preserved ? " · source relationship" : ""}</span></label>;
            })}</div> : <p className="mp-muted">No active topics are available to map. Add or restore a topic first.</p>}
          </fieldset>
        </div>
        <p className="mp-source">Source: {draft.source || "Staff created"}. Existing source labels and relationships are retained on save.</p>
        <div className="mp-actions"><button className="mp-button" type="button" onClick={save} disabled={planning.blocked || !draft.name.trim()}>Save definition</button>
          <button className="mp-button secondary" type="button" onClick={() => { setDraft(null); setExpectedRevision(null); setFeedback("Definition edit cancelled; no changes were saved."); }}>Cancel edit</button></div>
      </div>}
      {area === "intent" && !defs.some(item => item.kind === "intent") && <div className="mp-empty" style={{ marginBottom: 12 }}><strong>No publisher intent groups defined</strong><p>No official publisher-intent source is supplied. Staff-created groups and their explicit hotel-topic mappings are local definitions, not an official taxonomy or an equivalence to hotel categories.</p></div>}
      {visible.length ? <div className="mp-list">{visible.map(item => {
        const relationLabels = item.relatedIds.map(id => `${defs.find(entry => entry.id === id)?.name ?? id} (${id})`);
        const count = references(planning.state, item.id);
        const visibleSlotCount = item.kind === "topic" ? planning.state.slots.filter(slot => slotOffers(slot).some(o => o.topicId === item.id) && slot.status === "visible").length : 0;
        return <article className="mp-row" key={item.id}><div className="mp-row-main"><div className="mp-inline"><strong>{item.name}</strong><span className={`mp-badge${item.retired ? " retired" : ""}`}>{item.retired ? "Retired" : item.kind}</span></div>
          {item.description && <span>{item.description}</span>}
          {item.kind === "topic" && <span>Member of: {defs.filter(d => d.relatedIds.includes(item.id)).map(d => `${d.name} (${d.kind}${d.retired ? ", retired" : ""})`).join("; ") || "No categories or intent mappings"}</span>}
          <span>Record ID: {item.id} · {relationLabels.length ? `Mapped topics: ${relationLabels.join(", ")}` : "No mapped topics"} · {item.kind === "topic" ? `${count} references` : `${item.relatedIds.length} topic mappings`} · <span className="mp-source">Source: {item.source}</span>
            {visibleSlotCount > 0 ? ` · ${visibleSlotCount} visible slot${visibleSlotCount === 1 ? "" : "s"}; retirement is blocked until these slots are edited or withdrawn` : ""}</span>
        </div><div className="mp-row-actions"><button type="button" onClick={() => open(item)} disabled={planning.blocked}>Edit</button>
          <button type="button" onClick={() => retire(item)} disabled={planning.blocked || (!item.retired && item.kind === "topic" && visibleSlotCount > 0)}>{item.retired ? "Restore" : "Retire"}</button></div></article>;
      })}</div> : <div className="mp-empty"><strong>No matching definitions</strong><p>Change the search or type filter. Existing discovery taxonomy is retained even when retired.</p></div>}
    </section>
  </>;
}

function AnnualPlanning({ planning, articles, navigate, pacing }: { planning: ReturnType<typeof usePlanning>; articles: Fulfillment[]; navigate: (path: string) => void; pacing?: HotelPacingSummary }) {
  const awards = useAwardedActivations();
  const workspace = useActivationWorkspace();
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<PeriodDraft | null>(null);
  const [expectedRevision, setExpectedRevision] = useState<number | null>(null);
  const [bonus, setBonus] = useState({ amount: "", reason: "" });
  const [bonusRevision, setBonusRevision] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const periods = planning.state.periods;
  const selected = periods.find(period => period.id === selectedId) ?? periods[0];
  const totals = useMemo(() => selected ? periodTotals(planning.state, selected, articles) : null, [planning.state, selected, articles]);
  const selectedCapacity = selected ? capacityTotals(planning.state, selected, articles) : null;
  const available = selectedCapacity ? selectedCapacity.baseRemaining + selectedCapacity.bonusRemaining : 0;
  const byHotel = (hotelId: string) => periods.filter(period => period.hotelId === hotelId).sort((a, b) => b.start.localeCompare(a.start));
  const defaultPeriod = (): PeriodDraft => {
    const year = new Date().getFullYear();
    return { id: makeId("period"), hotelId: "", start: `${year}-01-01`, end: `${year}-12-31`, tier: "", bonuses: [], history: [] };
  };
  const openNew = (hotelId?: string) => {
    setDraft({ ...defaultPeriod(), hotelId: hotelId ?? "" }); setExpectedRevision(planning.state.revision); setFeedback("");
  };
  const createPeriod = async () => {
    if (!draft || expectedRevision === null || !draft.tier) return;
    const initial: Period = { ...draft, tier: draft.tier, history: [{ at: stamp(), text: `Annual ledger established at ${draft.tier} tier. Demo calendar defaults; confirm contractual dates separately.` }] };
    const ok = await planning.commit(state => savePeriod(state, initial), expectedRevision);
    setFeedback(ok ? "Annual ledger created. Calendar defaults are demonstrative, not contractual." : planning.error || "Annual ledger was not created.");
    if (ok) { setSelectedId(initial.id); setDraft(null); }
  };
  const changeTier = async (tier: Period["tier"]) => {
    if (!selected || tier === selected.tier) return;
    const capacity = capacityTotals(planning.state, { ...selected, tier }, articles);
    const over = Math.min(periodTotals(planning.state, { ...selected, tier }, articles).remaining, capacity.baseRemaining, capacity.bonusRemaining);
    if (!window.confirm(`Change ${selected.tier} to ${tier} for ${selected.start}–${selected.end}? ${over < 0 ? `Overcommit warning: this leaves ${-over} activations beyond capacity. Existing awards and schedules will be retained. ` : ""}The tier change will be recorded in period history.`)) return;
    const revision = planning.state.revision;
    const next = { ...selected, tier, history: [...selected.history, { at: stamp(), text: `Tier changed from ${selected.tier} to ${tier}.` }] };
    const ok = await planning.commit(state => savePeriod(state, next), revision, awards.allRecords);
    setFeedback(ok ? `Tier updated to ${tier}; history retained.` : planning.error || "Tier was not changed.");
  };
  const addBonus = async () => {
    if (!selected) return;
    const amount = Number(bonus.amount);
    if (!Number.isSafeInteger(amount) || amount < 0 || !bonus.reason.trim()) { setFeedback("Enter a nonnegative whole-number bonus and a reason."); return; }
    if (!window.confirm(`Add ${amount} bonus assignment${amount === 1 ? "" : "s"} to ${selected.hotelId}?`)) return;
    const revision = bonusRevision ?? planning.state.revision;
    const next = { ...selected, bonuses: [...selected.bonuses, { id: makeId("bonus"), amount, reason: bonus.reason.trim(), at: stamp() }],
      history: [...selected.history, { at: stamp(), text: `Bonus added: ${amount} assignment${amount === 1 ? "" : "s"} — ${bonus.reason.trim()}.` }] };
    const ok = await planning.commit(state => savePeriod(state, next), revision);
    setFeedback(ok ? "Bonus recorded with reason and history." : planning.error || "Bonus was not recorded.");
    if (ok) { setBonus({ amount: "", reason: "" }); setBonusRevision(null); }
  };

  return <section className="mp-panel mp-annual-panel">
    {feedback && <p className={`mp-alert${feedback.includes("not") || feedback.includes("Enter") ? " error" : ""}`} role="status">{feedback}</p>}
    {draft && <div className="mp-panel"><div className="mp-panel-head"><div><p className="mp-kicker">New ledger</p><h2>Set hotel and annual boundary</h2><p>Suggested calendar dates are demo defaults, not contractual publication dates.</p></div></div>
      <div className="mp-field-grid">
        <label className="mp-field wide">Hotel<CuracityPicklist label="Hotel" value={draft.hotelId} placeholder="Choose a hotel" options={[{ value: "", label: "Choose a hotel" }, ...planningHotels.map(h => ({ value: h.id, label: `${h.name} · ${h.city}` }))]} onChange={value => setDraft({ ...draft, hotelId: value })} /></label>
        <label className="mp-field">Annual start<input type="date" value={draft.start} onChange={event => {
          const start = event.target.value;
          if (!start) { setDraft({ ...draft, start }); return; }
          const date = new Date(`${start}T12:00:00Z`); date.setUTCFullYear(date.getUTCFullYear() + 1); date.setUTCDate(date.getUTCDate() - 1);
          setDraft({ ...draft, start, end: date.toISOString().slice(0, 10) });
        }} /></label>
        <label className="mp-field">Annual end<input type="date" value={draft.end} onChange={event => setDraft({ ...draft, end: event.target.value })} /></label>
        <label className="mp-field">Publication tier<CuracityPicklist label="Publication tier" value={draft.tier} placeholder="Choose a tier" options={[{ value: "", label: "Choose a tier" }, ...Object.keys(tiers).map(t => ({ value: t, label: t }))]} onChange={value => setDraft({ ...draft, tier: value as PeriodDraft["tier"] })} /></label>
      </div>
      <div className="mp-actions"><button className="mp-button" type="button" onClick={createPeriod} disabled={planning.blocked || !draft.hotelId || !draft.tier || !draft.start || !draft.end}>Create annual ledger</button>
        <button className="mp-button secondary" type="button" onClick={() => { setDraft(null); setExpectedRevision(null); setFeedback("Ledger setup cancelled; no changes were saved."); }}>Cancel setup</button></div>
    </div>}
    <AnnualActivationMatrix planning={planning} articles={articles} pacing={pacing} onSetup={openNew} />
    <details className="mp-history" hidden={!!workspace && workspace.view !== "plan"}><summary>Manage annual ledgers, entitlement and history</summary>
    <p className="mp-muted">Hotels arrive with their subscription tier and annual start date. Demo subscriptions and recommendations are samples, not actual commitments. Existing saved periods are retained. Automatic reservation backfilling pauses for hotels with undated or unresolved multi-hotel history; review that work before scheduling more capacity.</p>
    <button className="mp-button secondary" type="button" onClick={() => openNew()} disabled={planning.blocked}>Set up annual ledger</button>
    {periods.length > 0 && <div className="mp-filterbar"><label className="mp-field" style={{ flex: "1 1 260px" }}>Hotel · annual period<CuracityPicklist label="Hotel · annual period" value={selected?.id ?? ""} options={periods.map(period => ({ value: period.id, label: `${planningHotels.find(h => h.id === period.hotelId)?.name ?? period.hotelId} · ${formatDate(period.start)} – ${formatDate(period.end)}` }))} onChange={value => { setSelectedId(value); setBonus({ amount: "", reason: "" }); setBonusRevision(null); }} /></label></div>}
    {selected && totals ? <>
      <div className="mp-panel" style={{ marginTop: 0 }}><div className="mp-panel-head"><div><p className="mp-kicker">Selected annual ledger</p><h2>{planningHotels.find(h => h.id === selected.hotelId)?.name ?? selected.hotelId}</h2>
        <p>{formatDate(selected.start)} – {formatDate(selected.end)} · Annual boundary locked after creation.</p></div><span className="mp-badge">{selected.tier} tier</span></div>
        <div className="mp-totals">
          {[["Base allotment", totals.base], ["Bonus allotment", totals.bonus], ["Completed", totals.completed], ["Assigned articles", totals.committed], ["Scheduled articles", totals.scheduled], ["Remaining", available]].map(([label, value]) =>
            <div className={`mp-total${label === "Remaining" && Number(value) < 0 ? " negative" : ""}`} key={label as string}><span>{label}</span><strong>{value}</strong></div>)}
        </div>
        {totals.remaining < 0 && <p className="mp-alert">Overcommit warning: completed articles, committed articles, and scheduled slots exceed the {selected.tier} tier plus bonuses by {Math.abs(totals.remaining)}.</p>}
        <p className="mp-muted">Each distinct article URL counts once. Fulfillment uses the actual launch date when recorded, never the URL submission timestamp. Undated publications and unresolved multi-hotel legacy records are excluded from dated fulfillment totals; linked reservations remain reserved.</p>
        {totals.remaining > available && <p className="mp-muted">{totals.remaining - available} linked award reservation(s) remain against this ledger outside its fulfillment totals. Correcting an award's hotel or date does not free its originating slot.</p>}
        <div className="mp-field-grid" style={{ marginTop: 17 }}>
          <label className="mp-field">Change tier<CuracityPicklist label="Change tier" value={selected.tier} disabled={planning.blocked} options={Object.keys(tiers).map(t => ({ value: t, label: t }))} onChange={value => changeTier(value as Period["tier"])} /></label>
          <div className="mp-field">Add bonus assignments<div className="mp-inline">
            <label className="mp-inline-label">Count<input type="number" min="0" step="1" value={bonus.amount} disabled={planning.blocked} onChange={event => { setBonusRevision(bonusRevision ?? planning.state.revision); setBonus({ ...bonus, amount: event.target.value }); }} /></label>
            <label className="mp-inline-label" style={{ flex: "1 1 200px" }}>Reason<input value={bonus.reason} disabled={planning.blocked} onChange={event => { setBonusRevision(bonusRevision ?? planning.state.revision); setBonus({ ...bonus, reason: event.target.value }); }} /></label>
            <button className="mp-button" type="button" onClick={addBonus} disabled={planning.blocked || bonus.amount === "" || !bonus.reason.trim()}>Record bonus</button>
            <button className="mp-button secondary" type="button" onClick={() => { setBonus({ amount: "", reason: "" }); setBonusRevision(null); setFeedback("Bonus edit cancelled; no changes were saved."); }}>Cancel bonus</button>
          </div></div>
        </div>
        <History title="Period history" items={selected.history.map(entry => ({ at: entry.at, text: entry.text }))} />
        {selected.bonuses.length > 0 && <div className="mp-history"><h3>Bonus additions</h3><ol>{selected.bonuses.map((item, index) => <li key={`${item.at}-${index}`}>{item.amount} assignments — {item.reason} <span>({formatDate(item.at.slice(0, 10))})</span></li>)}</ol></div>}
        <div className="mp-history"><h3>New article publication schedule</h3>
          <p className="mp-muted">Plan targets do not change awarded requirement deadlines. Linked awards consume the slot only once. These slots are for new articles, not article refreshes.</p>
          <div className="mp-actions">
            <button className="mp-button" disabled={planning.blocked || awards.blocked || available <= 0 || selectedCapacity?.reviewRequired} onClick={async () => {
              const count = Math.max(0, available);
              const ok = await planning.commit(state => suggestedSlots(state, selected.id, count, articles), planning.state.revision, awards.allRecords);
              setFeedback(ok ? `${count} suggested draft slots added across the annual period.` : "Suggestions were not saved; review the error above.");
            }}>Suggest remaining slots</button>
            <button className="mp-button secondary" onClick={() => workspace ? workspace.link("plan", "", "") : navigate("/mission-control?section=annual")}>Edit planning months and topics</button>
          </div>
          {planning.state.slots.filter(s => s.periodId === selected.id).map(slot => <p key={slot.id}>{planningLabel(slot)} · {planning.state.definitions.find(d => d.id === slot.topicId)?.name ?? "Topic not assigned"} · {slot.status}{articles.some(a => a.slotId === slot.id) ? " · linked activation (requirement date unchanged)" : ""}</p>)}
        </div>
      </div>
    </> : !draft && <div className="mp-empty"><strong>No annual ledger is set up</strong><p>Select a hotel and confirm its annual boundary and tier to begin. No completed counts are created by setup.</p></div>}
    {periods.length > 0 && <div className="mp-history"><h3>Annual ledgers by hotel</h3><div className="mp-list">{planningHotels.map(hotel => {
      const entries = byHotel(hotel.id);
      return entries.length > 0 && <div className="mp-row" key={hotel.id}><div className="mp-row-main"><strong>{hotel.name}</strong><span>{entries.map(item => `${formatDate(item.start)}–${formatDate(item.end)} · ${item.tier}`).join(" / ")}</span></div><span className="mp-badge">{entries.length} period{entries.length === 1 ? "" : "s"}</span></div>;
    })}</div></div>}
    <details className="mp-history"><summary>Hotels awaiting annual setup ({planningHotels.filter(h => !periods.some(p => p.hotelId === h.id)).length})</summary>
      <p>No tier or contractual annual boundary is assumed for these hotels.</p>
      {planningHotels.filter(h => !periods.some(p => p.hotelId === h.id)).map(h => <p key={h.id}>{h.name} · Tier and period not configured</p>)}
    </details></details>
  </section>;
}

function History({ title, items }: { title: string; items: { at: string; text: string }[] }) {
  return <div className="mp-history"><h3>{title}</h3>{items.length ? <ol>{items.map((item, index) => <li key={`${item.at}-${index}`}>{item.text} <time dateTime={item.at}>{new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.at))}</time></li>)}</ol> : <p className="mp-muted">No changes recorded.</p>}</div>;
}

function Upcoming({ planning, articles }: { planning: ReturnType<typeof usePlanning>; articles: Fulfillment[] }) {
  const awards = useAwardedActivations();
  const [horizon, setHorizon] = useState("60");
  const [customDays, setCustomDays] = useState("45");
  const [showOverdue, setShowOverdue] = useState(true);
  const [showDrafts, setShowDrafts] = useState(true);
  const [hotelId, setHotelId] = useState("all");
  const [periodId, setPeriodId] = useState("all");
  const [draft, setDraft] = useState<SlotDraft | null>(null);
  const [expectedRevision, setExpectedRevision] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const slots = planning.state.slots;
  const hasAward = (slot: Slot) => articles.some(a => a.slotId === slot.id) || awards.allRecords.some(a => a.opportunitySnapshot?.plannedSlotId === slot.id);
  const draftPeriod = planning.state.periods.find(p => p.id === draft?.periodId);
  const boundaryReview = !!(draft?.planningMonth && draftPeriod &&
    (monthBounds(draft.planningMonth).start < draftPeriod.start || monthBounds(draft.planningMonth).end > draftPeriod.end));
  const days = horizon === "custom" ? Math.max(1, Math.min(730, Number(customDays) || 1)) : Number(horizon);
  const todayDate = today();
  const until = new Date(`${todayDate}T12:00:00Z`); until.setUTCDate(until.getUTCDate() + days);
  const horizonEnd = until.toISOString().slice(0, 10);
  const filtered = slots.filter(slot => {
    const period = planning.state.periods.find(item => item.id === slot.periodId);
    return (!period || slotMonth(slot) <= horizonEnd.slice(0, 7))
      && (showOverdue || slotMonth(slot) >= todayDate.slice(0, 7)) && (showDrafts || slot.status !== "draft")
      && (hotelId === "all" || slot.hotelId === hotelId) && (periodId === "all" || slot.periodId === periodId);
  }).sort((a, b) => slotMonth(a).localeCompare(slotMonth(b)));
  const openSlot = (slot?: Slot) => {
    if (slot && hasAward(slot)) { setFeedback("Awarded articles are view-only here. Manage their deadlines in Past Activations."); return; }
    const period = slot ? planning.state.periods.find(item => item.id === slot.periodId) : planning.state.periods.find(item => item.hotelId === hotelId && (periodId === "all" || item.id === periodId)) ?? planning.state.periods[0];
    if (!period) { setFeedback("Set up an annual ledger before creating editorial slots."); return; }
    setDraft(slot ? { ...slot, recipients: [...slot.recipients] } : blankSlot(period));
    setExpectedRevision(planning.state.revision);
    setFeedback("");
  };
  const persistSlot = async (status: Slot["status"]) => {
    if (!draft || expectedRevision === null) return;
    const candidate = { ...draft, status };
    if (status === "visible" && (!configuredTopics(candidate.hotelId).some(t => t.topicId === candidate.topicId) || !candidate.interestBy || candidate.recipients.length === 0)) {
      setFeedback("To offer this article, choose a configured property topic, planning month, interest deadline, and at least one publisher brand."); return;
    }
    const ok = await planning.commit(state => saveScheduledSlot(state, candidate, articles), expectedRevision, awards.allRecords);
    setFeedback(ok ? status === "visible" ? "Slot published to the publisher opportunity view." : "Slot saved as a draft." : planning.error || "Slot was not saved.");
    if (ok) { setDraft(null); setExpectedRevision(null); }
  };
  const withdraw = async (slot: Slot) => {
    if (hasAward(slot)) { setFeedback("Awarded articles cannot be cancelled here."); return; }
    if (!window.confirm(`Cancel the planned article for ${planningLabel(slot)}? Its planning and offer history will remain.`)) return;
    const revision = planning.state.revision;
    const ok = await planning.commit(state => saveScheduledSlot(state, { ...slot, status: "withdrawn" }, articles), revision, awards.allRecords);
    setFeedback(ok ? "Slot withdrawn. Its planning record was retained." : planning.error || "Slot was not withdrawn.");
  };
  const generate = async (period: Period) => {
    const totals = periodTotals(planning.state, period, articles);
    const capacity = capacityTotals(planning.state, period, articles);
    const count = Math.max(0, Math.min(totals.remaining, capacity.baseRemaining + capacity.bonusRemaining));
    if (!count) { setFeedback("No remaining count is available for suggested slots. Review the annual ledger totals."); return; }
    if (!window.confirm(`Add ${count} suggested draft slot${count === 1 ? "" : "s"} across ${formatDate(period.start)}–${formatDate(period.end)}? Existing slots are not regenerated.`)) return;
    const revision = planning.state.revision;
    const ok = await planning.commit(state => suggestedSlots(state, period.id, count, articles), revision, awards.allRecords);
    setFeedback(ok ? `${count} suggested drafts added. No publication or award was created.` : planning.error || "Suggestions were not added.");
  };
  const duplicates = draft ? new Set(draft.recipients).size !== draft.recipients.length : false;

  return <section className="mp-panel">
    <div className="mp-panel-head"><div><p className="mp-kicker">Editorial opportunity calendar</p><h2>Upcoming slots</h2><p>Drafts are internal until you explicitly publish. Withdrawn records remain in history.</p></div>
      <button className="mp-button" type="button" onClick={() => openSlot()} disabled={planning.blocked || !planning.state.periods.length}>Create slot</button></div>
    {feedback && <p className="mp-alert" role="status">{feedback}</p>}
    {awards.error && <p className="mp-alert error" role="alert">{awards.error}</p>}
    {!planning.state.periods.length && <div className="mp-empty"><strong>Annual setup is required</strong><p>Create a hotel annual ledger before creating a slot or generating calendar suggestions. This screen does not create awards or completed counts.</p></div>}
    {planning.state.periods.length > 0 && <div className="mp-panel" style={{ marginTop: 0 }}>
      <div className="mp-panel-head"><div><p className="mp-kicker">Calendar controls</p><h2>View window</h2></div>
        <label className="mp-inline-label">Add suggested draft slots<CuracityPicklist label="Add suggested draft slots" value={periodId === "all" ? planning.state.periods[0]?.id ?? "" : periodId} options={planning.state.periods.map(period => ({ value: period.id, label: `${planningHotels.find(h => h.id === period.hotelId)?.name ?? period.hotelId} · ${period.start.slice(0, 4)}` }))} onChange={setPeriodId} /></label>
      </div>
      <div className="mp-filterbar">
        <label className="mp-field">Horizon<CuracityPicklist label="Horizon" value={horizon} options={[{ value: "30", label: "Next 30 days" }, { value: "60", label: "Next 60 days" }, { value: "90", label: "Next 90 days" }, { value: "180", label: "Next 180 days" }, { value: "custom", label: "Custom" }]} onChange={setHorizon} /></label>
        {horizon === "custom" && <label className="mp-field">Days (1–730)<input type="number" min="1" max="730" value={customDays} onChange={event => setCustomDays(event.target.value)} /></label>}
        <label className="mp-field">Hotel<CuracityPicklist label="Hotel" value={hotelId} options={[{ value: "all", label: "All hotels" }, ...planningHotels.map(h => ({ value: h.id, label: h.name }))]} onChange={setHotelId} /></label>
        <label className="mp-field">Annual ledger<CuracityPicklist label="Annual ledger" value={periodId} options={[{ value: "all", label: "All annual ledgers" }, ...planning.state.periods.map(period => ({ value: period.id, label: `${planningHotels.find(h => h.id === period.hotelId)?.name ?? period.hotelId} · ${period.start.slice(0, 4)}` }))]} onChange={setPeriodId} /></label>
        <label className="mp-check"><input type="checkbox" checked={showOverdue} onChange={event => setShowOverdue(event.target.checked)} />Show overdue</label>
        <label className="mp-check"><input type="checkbox" checked={showDrafts} onChange={event => setShowDrafts(event.target.checked)} />Show drafts</label>
      </div>
      <div className="mp-actions" style={{ marginTop: 0, marginBottom: 14 }}>
        <button className="mp-button secondary" type="button" disabled={planning.blocked || !planning.state.periods.some(period => period.id === (periodId === "all" ? planning.state.periods[0]?.id : periodId))}
          onClick={() => { const period = planning.state.periods.find(item => item.id === (periodId === "all" ? planning.state.periods[0]?.id : periodId)); if (period) generate(period); }}>Add suggested drafts</button>
        <span className="mp-muted">Suggestions use remaining annual capacity and never replace or regenerate existing slots.</span>
      </div>
    </div>}
    {draft && <div className="mp-panel" aria-label="Slot editor">
      <div className="mp-panel-head"><div><p className="mp-kicker">{draft.status === "visible" ? "Edit published slot" : "Slot editor"}</p><h2>{slots.some(slot => slot.id === draft.id) ? "Review slot" : "New draft slot"}</h2></div><span className="mp-badge">{planningHotels.find(h => h.id === draft.hotelId)?.name ?? draft.hotelId}</span></div>
      <div className="mp-field-grid">
        <label className="mp-field">Planning month<input type="month" min={draftPeriod?.start.slice(0, 7)} max={draftPeriod?.end.slice(0, 7)}
          value={slotMonth(draft)} onChange={event => setDraft({ ...draft, target: "", planningMonth: event.target.value, boundaryConfirmed: false,
            interestBy: event.target.value && !draft.claimDeadlineOverride ? claimDeadline(event.target.value) : draft.interestBy })} /></label>
        <label className="mp-field">Claim deadline<input type="date" max={draft.planningMonth ? monthBounds(draft.planningMonth).end : undefined} value={draft.interestBy} onChange={event => setDraft({ ...draft, interestBy: event.target.value, claimDeadlineOverride: true })} /></label>
        {boundaryReview && <label className="mp-check"><input type="checkbox" checked={!!draft.boundaryConfirmed} onChange={e => setDraft({ ...draft, boundaryConfirmed: e.target.checked })} />This month crosses an annual boundary. Reserve capacity against {formatDate(draftPeriod?.start)}–{formatDate(draftPeriod?.end)}; no publication day is assumed.</label>}
        <div className="mp-field wide"><TopicPlanningFields draft={draft} onChange={setDraft} definitions={planning.state.definitions} /></div>
      </div>
      {duplicates && <p className="mp-alert error">Duplicate publisher brands are not allowed.</p>}
      <div className="mp-actions">
        <button className="mp-button secondary" type="button" onClick={() => persistSlot("draft")} disabled={planning.blocked || duplicates}>Save as draft</button>
        <button className="mp-button" type="button" onClick={() => persistSlot("visible")} disabled={planning.blocked || awards.blocked || duplicates || !draft.topicId || !slotMonth(draft) || !draft.interestBy || !draft.recipients.length}>Offer to publishers</button>
        <button className="mp-button secondary" type="button" onClick={() => { setDraft(null); setExpectedRevision(null); setFeedback("Slot edit cancelled; no changes were saved."); }}>Cancel edit</button>
      </div>
      <p className="mp-source">Saving a draft does not send an offer. Publishing changes the opportunity visibility only; it does not create an award or write an award deadline.</p>
    </div>}
    {filtered.length ? <div className="mp-list">{filtered.map(slot => {
      const period = planning.state.periods.find(item => item.id === slot.periodId);
      return <article className="mp-row mp-slot-row" key={slot.id}><div className="mp-row-main"><div className="mp-inline"><strong>{slot.topicId ? planning.state.definitions.find(item => item.id === slot.topicId)?.name ?? "Unknown topic" : "Topic not assigned"}</strong>
        <span className={`mp-badge ${slot.status === "withdrawn" ? "withdrawn" : ""}`}>{hasAward(slot) ? (articles.some(a => a.slotId === slot.id && a.published) ? "Published" : "Assigned") : slot.status === "visible" ? (slot.interests?.length ? "Interested" : calendarPhase(slotMonth(slot), cutoffFor(slot)) === "Open" ? "Available to publishers" : calendarPhase(slotMonth(slot), cutoffFor(slot)) === "Future" ? "Not yet available" : "Interest window closed") : slot.status === "withdrawn" ? "Withdrawn" : "Unassigned"}</span></div>
        <div className="mp-slot-detail"><span>{planningHotels.find(h => h.id === slot.hotelId)?.name ?? slot.hotelId}</span><span>Planning month: {planningLabel(slot)}</span><span>Release {releaseDate(slotMonth(slot))} · Claim by {formatDate(cutoffFor(slot))} · America/New_York</span>
          {slotOffers(slot).map(offer => <span key={offer.topicId}>{planning.state.definitions.find(d => d.id === offer.topicId)?.name}: {offer.recipients.map(id => publishingBrands.find(brand => brand.id === id)?.name ?? id).join(", ") || "No publishing brands selected"}</span>)}<span>Annual {period?.start.slice(0, 4) ?? "setup missing"}</span></div>
      </div><div className="mp-row-actions"><button type="button" onClick={() => openSlot(slot)} disabled={planning.blocked || awards.blocked || hasAward(slot)}>Edit article plan</button>
        {slot.status !== "withdrawn" && !hasAward(slot) && <details><summary>More actions</summary><button type="button" onClick={() => withdraw(slot)} disabled={planning.blocked || awards.blocked}>Cancel planned article</button></details>}
      </div>
      </article>;
    })}</div> : planning.state.periods.length > 0 && <div className="mp-empty"><strong>No upcoming slots in this view</strong><p>Try a wider horizon, include overdue or draft slots, or create a new slot for an annual ledger.</p></div>}
  </section>;
}
