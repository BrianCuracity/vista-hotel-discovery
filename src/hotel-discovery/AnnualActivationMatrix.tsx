import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { publishingBrands } from "./curatedOpportunities";
import { useAwardedActivations } from "./AwardedActivationsStore";
import { opportunityFor, type AwardedActivation } from "./awardedActivationModel";
import {
  attributeSlot, bonusGrantId, capacityTotals, periodTotals, planningHotels, removeBonusSlot, saveScheduledSlot, slotActive, slotProgress,
  slotMonth, planningLabel, slotInPeriod, slotOffers, moveScheduledSlot,
  addBonusSlot, type Fulfillment, type Period, type Slot,
} from "./planningModel";
import TopicPlanningFields from "./TopicPlanningFields";
import { usePlanning } from "./PlanningStore";
import { useMissionControl } from "./MissionControlStore";
import { configuredTopics } from "./hotelTopicPlanning";
import { activationManagementId } from "./missionControlModel";
import { claimDeadline, marketplaceToday } from "./marketplaceCalendar";
import { cutoffFor } from "./planningOpportunities";
import { deliveryMonths, shiftMonth } from "./calendarRange";
import BonusArticleDialog from "./BonusArticleDialog";
import MoveActivationDialog from "./MoveActivationDialog";
import "./annual-activation-matrix.css";
import { useActivationWorkspace } from "./ActivationWorkspaceContext";
import { publishingBrands as brands } from "./curatedOpportunities";
import CuracityPicklist from "./CuracityPicklist";
import PublisherAssignment from "./PublisherAssignment";
import type { HotelPacingSummary } from "./hotelPacingModel";

type Props = { planning: ReturnType<typeof usePlanning>; articles: Fulfillment[]; onSetup: (hotelId?: string) => void; pacing?: HotelPacingSummary };
type Draft = Omit<Slot, "allocation" | "bonusId"> & { allocation: "base" | "bonus" | ""; bonusId: string; bonusReason: string };
type Selected = { kind: "cell"; hotelId: string; month: number; year: number; periodId: string; slotId?: string } | null;
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateLabel = (value?: string) => value ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`)) : "Not set";
const newId = () => `slot-${crypto.randomUUID()}`;
const statusClass: Record<string, string> = { Unassigned: "#9a9cab", "Available to publishers": "#c68b2b", Interested: "#146d93", Assigned: "#4934bd", Published: "#087b52" };
const statusSymbol: Record<string, string> = { Interested: "●", Assigned: "◆", Published: "✓" };
const tierClass: Record<string, string> = { Select: "#7443d8", Premier: "#1677a8", Elite: "#087b60" };
const grantId = bonusGrantId;
const monthTarget = (period: Period, year: number, month: number) => {
  void period;
  return `${year}-${String(month + 1).padStart(2, "0")}`;
};

export default function AnnualActivationMatrix({ planning, articles, onSetup, pacing }: Props) {
  const awards = useAwardedActivations();
  const workspace = useActivationWorkspace();
  const currentDate = marketplaceToday();
  const [localRangeStart, localSetRangeStart] = useState(currentDate.slice(0, 7));
  const [localRangeEnd, localSetRangeEnd] = useState(shiftMonth(currentDate.slice(0, 7), 11));
  const [localHotelFilter, localSetHotelFilter] = useState("");
  const rangeStart = workspace?.params.get("planFrom") || localRangeStart;
  const rangeEnd = workspace?.params.get("planTo") || localRangeEnd;
  const hotelFilter = workspace?.hotel ?? localHotelFilter;
  const setRangeStart = (value: string) => workspace ? workspace.change({ planFrom: value, ...(value > rangeEnd || rangeEnd > shiftMonth(value, 239) ? { planTo: shiftMonth(value, 11) } : {}) }) : localSetRangeStart(value);
  const setRangeEnd = (value: string | ((old: string) => string)) => {
    const next = typeof value === "function" ? value(rangeEnd) : value;
    if (workspace) workspace.change({ planTo: next }); else localSetRangeEnd(next);
  };
  const setHotelFilter = (value: string) => workspace ? workspace.setHotel(value) : localSetHotelFilter(value);
  const setRange = (start: string, end: string) => {
    if (workspace) workspace.change({ planFrom: start, planTo: end });
    else { localSetRangeStart(start); localSetRangeEnd(end); }
  };
  const [continuousMonths, setContinuousMonths] = useState(true);
  const [bonusDialog, setBonusDialog] = useState<{ revision: number; awards: AwardedActivation[] } | null>(null);
  const [pageMessage, setPageMessage] = useState("");
  const year = Number(rangeStart.slice(0, 4));
  const visibleMonths = useMemo(() => deliveryMonths(rangeStart, rangeEnd), [rangeStart, rangeEnd]);
  const extending = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (scrollRef.current) scrollRef.current.scrollLeft = 0; }, [rangeStart, hotelFilter]);
  useEffect(() => { extending.current = false; }, [rangeEnd]);
  const extendFuture = () => {
    if (!extending.current && visibleMonths.length < 228) { extending.current = true; setRangeEnd(end => shiftMonth(end, 12)); }
  };
  const [selected, setSelected] = useState<Selected>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [expectedRevision, setExpectedRevision] = useState<number | null>(null);
  const [panelRevision, setPanelRevision] = useState<number | null>(null);
  const [expectedAwards, setExpectedAwards] = useState<AwardedActivation[]>([]);
  const [feedback, setFeedback] = useState("");
  const [moveDialog, setMoveDialog] = useState<{ slot: Slot; period: Period; revision: number; awards: AwardedActivation[] } | null>(null);
  const [moveNeedsDecision, setMoveNeedsDecision] = useState(false);
  const dragSnapshot = useRef<{ slot: Slot; revision: number; awards: AwardedActivation[] } | null>(null);
  const [draggingSlot, setDraggingSlot] = useState<Slot | null>(null);
  const [dropMonth, setDropMonth] = useState("");
  const quickMoveBusy = useRef(false);
  const suppressClickUntil = useRef(0);
  const draftBaseline = useRef("");
  const [focusOrigin, setFocusOrigin] = useState<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelTitleRef = useRef<HTMLHeadingElement>(null);
  const wasDraftOpen = useRef(false);
  const periods = planning.state.periods;
  const slotMatches = (slot: Slot) => {
    const committed = awards.allRecords.find(a => a.opportunitySnapshot?.plannedSlotId === slot.id);
    const publisherIds = committed ? [committed.brandId] : slotOffers(slot).flatMap(o => o.recipients);
    const haystack = `${planningHotels.find(h => h.id === slot.hotelId)?.name} ${slotOffers(slot).map(o => planning.state.definitions.find(d => d.id === o.topicId)?.name).join(" ")} ${publisherIds.map(id => brands.find(b => b.id === id)?.name).join(" ")}`.toLowerCase();
    return (!workspace?.publisher || publisherIds.includes(workspace.publisher)) && (!workspace?.search.trim() || haystack.includes(workspace.search.trim().toLowerCase()));
  };
  const hotels = planningHotels.filter(hotel => (!hotelFilter || hotel.id === hotelFilter)
    && ((!workspace?.publisher && !workspace?.search.trim()) || planning.state.slots.some(slot => slot.hotelId === hotel.id && slotMatches(slot))));
  const awardsBySlot = useMemo(() => {
    const map = new Map<string, AwardedActivation[]>();
    awards.allRecords.forEach(award => {
      const slotId = award.opportunitySnapshot?.plannedSlotId;
      if (slotId) map.set(slotId, [...(map.get(slotId) ?? []), award]);
    });
    return map;
  }, [awards.allRecords]);
  const periodsByHotel = (hotelId: string) => periods.filter(period => period.hotelId === hotelId
    && period.start.slice(0, 7) <= rangeEnd && period.end.slice(0, 7) >= rangeStart).sort((a, b) => a.start.localeCompare(b.start));
  const monthSlots = (hotelId: string, month: number, deliveryYear = year) => {
    const key = `${deliveryYear}-${String(month + 1).padStart(2, "0")}`;
    return planning.state.slots.filter(slot => slot.hotelId === hotelId && slotMonth(slot) === key
      && slotMatches(slot)
      && periods.some(period => period.id === slot.periodId && slotInPeriod(slot, period)))
      .sort((a, b) => slotMonth(a).localeCompare(slotMonth(b)));
  };
  const annualSlots = planning.state.slots.filter(slot => slotMonth(slot) >= rangeStart && slotMonth(slot) <= rangeEnd && (!hotelFilter || slot.hotelId === hotelFilter)
    && periods.some(period => period.id === slot.periodId && slotInPeriod(slot, period))
    && slotActive(slot, articles) && slotMatches(slot));
  const monthlyActive = visibleMonths.map(month => annualSlots.filter(slot => slotMonth(slot) === month.key).length);
  const peakTotal = Math.max(0, ...monthlyActive);
  const peakMonth = peakTotal ? visibleMonths[monthlyActive.indexOf(peakTotal)].label : "—";
  const bonusCount = annualSlots.filter(slot => slot.allocation === "bonus" || (!slot.allocation && !!slot.bonusId)).length;
  const blockEdits = planning.blocked || awards.blocked;
  const canQuickMove = (slot: Slot) => !blockEdits && !draft && !quickMoveBusy.current &&
    !!slot.allocation && slot.status !== "withdrawn" &&
    !awards.allRecords.some(a => a.opportunitySnapshot?.plannedSlotId === slot.id) &&
    !articles.some(a => a.slotId === slot.id);
  const canDrop = (slot: Slot, hotelId: string, month: string) => {
    const period = periods.find(p => p.id === slot.periodId);
    return canQuickMove(slot) && slot.hotelId === hotelId && month !== slotMonth(slot) &&
      !!period && month >= period.start.slice(0, 7) && month <= period.end.slice(0, 7);
  };
  async function quickMove(snapshot: { slot: Slot; revision: number; awards: AwardedActivation[] }, month: string) {
    if (!canDrop(snapshot.slot, snapshot.slot.hotelId, month)) {
      setPageMessage("Move an unassigned activation to another month within its existing subscription year. Save or cancel any open edits first.");
      return;
    }
    quickMoveBusy.current = true;
    setPageMessage("Moving activation…");
    try {
      // Preflight surfaces deadline-override errors without opening the editor.
      moveScheduledSlot(planning.state, snapshot.slot.id, month, articles);
      const ok = await planning.commit((state, currentArticles) => moveScheduledSlot(state, snapshot.slot.id, month, currentArticles),
        snapshot.revision, snapshot.awards);
      if (!ok) {
        setPageMessage("Activation was not moved. Review the planning notice and try again.");
        return;
      }
      setPageMessage(`Activation moved from ${slotMonth(snapshot.slot)} to ${month}.`);
      if (selected?.slotId === snapshot.slot.id) {
        setSelected(null);
        if (workspace) workspace.change({ reservation: "", activation: "" });
      }
      if (month < rangeStart || month > rangeEnd) setRange(month, shiftMonth(month, 11));
      requestAnimationFrame(() => {
        const marker = document.getElementById(`aam-slot-${snapshot.slot.id}`);
        marker?.scrollIntoView({ block: "nearest", inline: "nearest" });
        marker?.focus({ preventScroll: true });
      });
    } catch (error) {
      setPageMessage(error instanceof Error ? `${error.message} Use “Move to another month” if a deadline needs review.` : "Activation was not moved.");
    } finally {
      quickMoveBusy.current = false;
    }
  }
  const selectedSlot = selected?.slotId ? planning.state.slots.find(slot => slot.id === selected.slotId) : undefined;
  const selectedPeriod = selectedSlot ? periods.find(period => period.id === selectedSlot.periodId)
    : selected?.periodId ? periods.find(period => period.id === selected.periodId) : undefined;
  const selectedCapacityReview = selectedSlot && selectedPeriod
    ? capacityTotals(planning.state, selectedPeriod, articles).reviewRequired : false;
  const selectedAllocation = selectedSlot?.allocation ?? (selectedCapacityReview ? undefined : "base");
  const selectedAwards = selectedSlot ? awardsBySlot.get(selectedSlot.id) ?? [] : [];
  const awardSlotIds = new Set(awardsBySlot.keys());
  const slotHasAward = (slotId: string) => awardSlotIds.has(slotId) || articles.some(article => article.slotId === slotId);
  const panelOpen = selected !== null;
  const cellSlots = selected ? monthSlots(selected.hotelId, selected.month, selected.year) : [];
  const cellPeriods = selected ? periods.filter(period => period.hotelId === selected.hotelId).filter(period => {
    const monthKey = `${selected.year}-${String(selected.month + 1).padStart(2, "0")}`;
    return period.start.slice(0, 7) <= monthKey && period.end.slice(0, 7) >= monthKey;
  }) : [];
  const openCell = (hotelId: string, month: number, periodId = "", slotId?: string, element?: HTMLElement, deliveryYear = year) => {
    setMoveNeedsDecision(false);
    setFocusOrigin(element ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null));
    const firstSlot = planning.state.slots.find(slot => slot.hotelId === hotelId && slotMonth(slot) === `${deliveryYear}-${String(month + 1).padStart(2, "0")}`
      && periods.some(period => period.id === slot.periodId && slotInPeriod(slot, period)));
    const chosenSlot = slotId ? planning.state.slots.find(slot => slot.id === slotId) : firstSlot;
    setSelected({ kind: "cell", hotelId, month, year: deliveryYear, periodId: chosenSlot?.periodId ?? periodId, ...(chosenSlot ? { slotId: chosenSlot.id } : {}) });
    setDraft(null);
    setFeedback("");
    setExpectedRevision(null);
    setPanelRevision(planning.state.revision);
    setExpectedAwards([...awards.allRecords]);
    if (chosenSlot && !slotHasAward(chosenSlot.id) && chosenSlot.status !== "withdrawn") {
      openEditor(chosenSlot, periods.find(period => period.id === chosenSlot.periodId));
    }
    if (workspace && chosenSlot && workspace.slotId !== chosenSlot.id) workspace.openSlot(chosenSlot.id);
  };
  useEffect(() => {
    if (!workspace) return;
    if (!workspace.slotId) {
      setSelected(null); setDraft(null); setExpectedRevision(null);
      return;
    }
    const slot = planning.state.slots.find(s => s.id === workspace.slotId);
    if (slot && selected?.slotId !== slot.id) {
      const month = slotMonth(slot);
      openCell(slot.hotelId, Number(month.slice(5, 7)) - 1, slot.periodId, slot.id, undefined, Number(month.slice(0, 4)));
    }
  }, [workspace?.slotId, planning.state.slots]);
  const close = () => {
    setMoveDialog(null); setMoveNeedsDecision(false);
    workspace?.close();
    setSelected(null); setDraft(null); setExpectedRevision(null); setPanelRevision(null); setExpectedAwards([]); setFeedback("");
    requestAnimationFrame(() => {
      const currentMarker = selected?.slotId ? document.getElementById(`aam-slot-${selected.slotId}`) : null;
      if (currentMarker) {
        currentMarker.scrollIntoView({ block: "nearest", inline: "nearest" });
        currentMarker.focus({ preventScroll: true });
      } else if (focusOrigin?.isConnected && focusOrigin.getClientRects().length && !focusOrigin.closest("[hidden]")) focusOrigin.focus();
      else document.querySelector<HTMLElement>('.aw-tabs button[aria-current="page"]')?.focus();
    });
  };
  useEffect(() => {
    if (panelOpen) closeRef.current?.focus();
  }, [panelOpen, workspace?.view]);
  useEffect(() => {
    const hasDraft = draft !== null;
    if (hasDraft && !wasDraftOpen.current) requestAnimationFrame(() => panelRef.current?.querySelector<HTMLInputElement>('.tpc-head input[type="checkbox"]')?.focus());
    if (!hasDraft && wasDraftOpen.current && panelOpen) requestAnimationFrame(() => panelTitleRef.current?.focus());
    wasDraftOpen.current = hasDraft;
  }, [draft !== null, panelOpen]);
  useLayoutEffect(() => {
    if (!panelOpen || !panelRef.current) return;
    const previousOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const inerted: { element: HTMLElement; wasInert: boolean }[] = [];
    let branch: HTMLElement | null = panelRef.current.closest<HTMLElement>(".aam-shade");
    let parent = branch?.parentElement ?? null;
    while (branch && parent) {
      for (const child of [...parent.children]) {
        if (child instanceof HTMLElement && child !== branch && !inerted.some(entry => entry.element === child)) {
          inerted.push({ element: child, wasInert: child.inert });
          child.inert = true;
        }
      }
      branch = parent;
      parent = parent.parentElement;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
      inerted.forEach(({ element, wasInert }) => { element.inert = wasInert; });
    };
  }, [panelOpen]);
  const onPanelKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") { event.preventDefault(); close(); return; }
    if (event.key !== "Tab" || !panelRef.current) return;
    const items = [...panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]):not([role="option"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex="0"]')]
      .filter(item => item.getAttribute("aria-hidden") !== "true" && item.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (!items.includes(document.activeElement as HTMLElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
    else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const openEditor = (slot?: Slot, period = selectedPeriod, allocation: "base" | "bonus" = "base") => {
    if (blockEdits) return;
    if (!period) { setFeedback("Set up an annual ledger before scheduling an activation."); return; }
    const legacyReview = capacityTotals(planning.state, period, articles).reviewRequired;
    const nextDraft: Draft = slot ? {
      ...slot, target: "", planningMonth: slot.planningMonth || slotMonth(slot), recipients: [...slot.recipients], allocation: slot.allocation ?? (legacyReview ? "" : "base"),
      bonusId: slot.bonusId ?? "", bonusReason: "",
    } : {
      id: newId(), periodId: period.id, hotelId: period.hotelId, topicId: "", offers: [],
      target: "", planningMonth: monthTarget(period, selected?.year ?? year, selected?.month ?? 0), boundaryConfirmed: false,
      interestBy: claimDeadline(monthTarget(period, selected?.year ?? year, selected?.month ?? 0)), recipients: [], status: "draft", allocation, bonusId: allocation === "bonus" ? "__new__" : "", bonusReason: "",
    };
    draftBaseline.current = JSON.stringify(nextDraft);
    setDraft(nextDraft);
    setExpectedRevision(planning.state.revision);
    setPanelRevision(planning.state.revision);
    setExpectedAwards([...awards.allRecords]);
    setFeedback("");
  };
  const changeDraft = (key: keyof Draft, value: string) => setDraft(current => current ? { ...current, [key]: value } : current);
  const beginMove = () => {
    if (!selectedSlot || !selectedPeriod) return;
    if (draft && JSON.stringify(draft) !== draftBaseline.current) { setMoveNeedsDecision(true); return; }
    setMoveDialog({ slot: structuredClone(selectedSlot), period: selectedPeriod,
      revision: expectedRevision ?? panelRevision ?? planning.state.revision, awards: [...expectedAwards] });
  };
  useEffect(() => {
    if (moveNeedsDecision && !draft && selectedSlot && selectedPeriod) {
      setMoveNeedsDecision(false);
      if (selectedSlot.status === "withdrawn" || slotHasAward(selectedSlot.id)) {
        setFeedback("This activation is now cancelled, assigned or published. Refresh and review its current record before continuing.");
        return;
      }
      setMoveDialog({ slot: structuredClone(selectedSlot), period: selectedPeriod,
        revision: planning.state.revision, awards: [...awards.allRecords] });
    }
  }, [moveNeedsDecision, draft, selectedSlot, selectedPeriod, planning.state.revision, awards.allRecords]);
  const showSavedDraft = () => {
    if (!draft) return;
    const month = slotMonth(draft as Slot);
    if (workspace) workspace.change({ reservation: draft.id, activation: "", ...(month < rangeStart || month > rangeEnd ? { planFrom: month, planTo: shiftMonth(month, 11) } : {}) });
    else if (month < rangeStart || month > rangeEnd) setRange(month, shiftMonth(month, 11));
    setSelected({ kind: "cell", hotelId: draft.hotelId, periodId: draft.periodId, slotId: draft.id, month: Number(month.slice(5, 7)) - 1, year: Number(month.slice(0, 4)) });
    setDraft(null); setExpectedRevision(null); setPanelRevision(planning.state.revision + 1);
  };
  const persist = async (status: Slot["status"]) => {
    if (!draft || expectedRevision === null) return;
    if (!draft.allocation) { setFeedback("Review this legacy slot and explicitly select its base or bonus attribution before saving."); return; }
    const { allocation, bonusId, bonusReason, ...baseSlot } = draft;
    const candidate: Slot = { ...baseSlot, allocation, ...(allocation === "bonus" ? { bonusId } : { bonusId: undefined }), status };
    const valid = planning.state.definitions.find(item => item.id === candidate.topicId && item.kind === "topic" && !item.retired);
    if (status === "visible" && (!valid || !candidate.interestBy || !candidate.recipients.length)) {
      setFeedback("To match publishers, select an active topic, an interest deadline, and at least one recipient."); return;
    }
    const commitChange = allocation === "bonus" && !bonusId
      ? () => { throw new Error("Choose an identified bonus entitlement before assigning it."); }
      : (state: typeof planning.state) => {
        const previous = state.slots.find(item => item.id === candidate.id);
        const changedAllocation = !!previous && previous.allocation !== allocation;
        const attributed = changedAllocation
          ? attributeSlot(state, candidate.id, allocation, allocation === "bonus" ? bonusId : undefined, articles)
          : state;
        return saveScheduledSlot(attributed, candidate, articles);
      };
    const ok = await planning.commit(commitChange, expectedRevision, expectedAwards);
    setFeedback(ok ? status === "visible" ? "Publisher offers saved." : "Activation schedule saved." : planning.error || "The schedule was not saved.");
    if (ok) showSavedDraft();
  };
  const saveBonus = async () => {
    if (!draft || expectedRevision === null) return;
    if (!draft.bonusReason.trim()) { setFeedback("Add a reason for the bonus assignment."); return; }
    if (!window.confirm(`Grant and assign one bonus activation to ${hotels.find(hotel => hotel.id === draft.hotelId)?.name ?? draft.hotelId}?`)) return;
    const slot: Slot = {
      id: draft.id, periodId: draft.periodId, hotelId: draft.hotelId, topicId: draft.topicId,
      target: draft.target, planningMonth: draft.planningMonth, boundaryConfirmed: draft.boundaryConfirmed,
      interestBy: draft.interestBy, recipients: draft.recipients, offers: draft.offers, claimDeadlineOverride: draft.claimDeadlineOverride, status: draft.status,
      allocation: "bonus", notes: draft.notes,
    };
    const ok = await planning.commit(state => addBonusSlot(state, slot, draft.bonusReason.trim(), articles), expectedRevision, expectedAwards);
    setFeedback(ok ? "Bonus entitlement granted and assigned; history retained." : planning.error || "Bonus assignment was not saved.");
    if (ok) showSavedDraft();
  };
  const reviewAllocation = async (slot: Slot, allocation: "base" | "bonus", bonusId?: string) => {
    if (!window.confirm(`Attribute this legacy activation to ${allocation === "base" ? "base entitlement" : `bonus entitlement ${bonusId}`}? This explicit review is recorded in planning.`)) return;
    const ok = panelRevision !== null && await planning.commit(state => attributeSlot(state, slot.id, allocation, bonusId, articles), panelRevision, expectedAwards);
    setFeedback(ok ? "Legacy allocation reviewed and saved." : planning.error || "Allocation was not changed.");
    if (ok) {
      setPanelRevision(planning.state.revision + 1);
      requestAnimationFrame(() => panelTitleRef.current?.focus());
    }
  };
  const removeBonus = async (slot: Slot) => {
    if (!window.confirm("Remove this bonus assignment? Its slot and entitlement history will be retained as withdrawn.")) return;
    const ok = panelRevision !== null && await planning.commit(state => removeBonusSlot(state, slot.id, articles, "Bonus assignment removed from annual matrix."), panelRevision, expectedAwards);
    setFeedback(ok ? "Bonus assignment withdrawn; history retained." : planning.error || "Bonus assignment was not removed.");
    if (ok) {
      setPanelRevision(planning.state.revision + 1);
      requestAnimationFrame(() => panelTitleRef.current?.focus());
    }
  };

  return <section className="aam" aria-label="Annual activation matrix">
    {(!workspace || workspace.view === "plan") && <div>
    <div className="aam-topline">
      <div><div><p className="mp-kicker">Annual publication schedule</p><h2>Hotel × month</h2></div></div>
      <button type="button" className="aam-action" disabled={blockEdits} onClick={() => setBonusDialog({ revision: planning.state.revision, awards: [...awards.allRecords] })}>Add bonus article</button>
    </div>
    <div className="aam-calendar-filters" aria-label="Calendar filters">
      <label className="aam-field">Hotel<CuracityPicklist label="Hotel" value={hotelFilter} options={[{ value: "", label: "All hotels" }, ...planningHotels.map(hotel => ({ value: hotel.id, label: hotel.name }))]} onChange={setHotelFilter} /></label>
      <label className="aam-field">From month<input type="month" value={rangeStart} onChange={e => {
        if (!e.target.value) return; setRangeStart(e.target.value);
      }} /></label>
      <label className="aam-field">Through month<input type="month" min={rangeStart} max={shiftMonth(rangeStart, 239)} value={rangeEnd} onChange={e => {
        if (e.target.value >= rangeStart && e.target.value <= shiftMonth(rangeStart, 239)) { setRangeEnd(e.target.value); setContinuousMonths(false); }
      }} /></label>
      <button type="button" className="aam-action secondary" onClick={() => { setRange(currentDate.slice(0, 7), shiftMonth(currentDate.slice(0, 7), 11)); setContinuousMonths(true); if (scrollRef.current) scrollRef.current.scrollLeft = 0; }}>This month</button>
      <button type="button" className="aam-action secondary" onClick={() => { setRange(`${year}-01`, `${year}-12`); setContinuousMonths(false); if (scrollRef.current) scrollRef.current.scrollLeft = 0; }}>Full year</button>
    </div>
    {pageMessage && <p className="aam-drag-message" role="status">{pageMessage}</p>}
    <p className="aam-drag-help" id="aam-drag-help">Drag an activation to another month in the same hotel row. Or focus it and press Alt + Left/Right Arrow. Assigned and published dates stay fixed; on touch screens, use Move to another month.</p>
    {planning.error && !selected && !workspace && <p role="alert">{planning.error}</p>}
    {awards.error && <div className="mp-alert error" role="alert">{awards.error}</div>}
    {planning.blocked && <div className="mp-alert" role="status">Planning storage is unavailable. Saved records are preserved; matrix changes are disabled.</div>}
    {awards.blocked && <div className="mp-alert" role="status">Award records could not be read safely. Editing is disabled until award storage is available.</div>}
    <div className="aam-legend" aria-label="Activation status legend">
      {Object.keys(statusClass).map(status => <span key={status}><i className="aam-dot" aria-hidden="true" style={{ "--status-color": statusClass[status] } as CSSProperties}>{statusSymbol[status]}</i>{status}</span>)}
      <span><i className="aam-bonus-key" />Bonus entitlement</span>
      <span className="aam-legend-note">Markers show individual activations · click a month for details</span>
    </div>
    <div className="aam-scroll" ref={scrollRef} role="region" aria-label={`Hotel activations ${rangeStart} through ${rangeEnd}`} tabIndex={0}
      onScroll={event => { const el = event.currentTarget; if (continuousMonths && el.scrollLeft > 0 && el.scrollWidth - el.clientWidth - el.scrollLeft < 100) extendFuture(); }}>
      <table className="aam-grid" style={{ minWidth: 280 + (pacing ? 156 : 0) + visibleMonths.length * 95 }}>
        <thead><tr><th scope="col">Hotel</th>{pacing && <th scope="col" className="aam-pacing-column">Vista pacing</th>}{visibleMonths.map(column => <th scope="col" aria-label={column.label} key={column.key}
          className={column.key === currentDate.slice(0, 7) ? "aam-current-month" : undefined} aria-current={column.key === currentDate.slice(0, 7) ? "date" : undefined}>
          {column.label}{column.key === currentDate.slice(0, 7) && <small className="aam-this-month">This month</small>}
        </th>)}</tr></thead>
        <tbody>{hotels.map(hotel => {
          const hotelPace = pacing?.hotels.find(row => row.hotelId === hotel.id);
          const paceLabel = hotelPace ? ({
            "on-pace": "On pace", behind: "Behind pace", watch: "Watch",
            "fully-scheduled": "Fully scheduled", review: "Needs review",
          } as const)[hotelPace.status] : "Needs review";
          const paceDetail = hotelPace && hotelPace.status !== "review"
            ? `Vista pacing as of ${pacing?.today}: ${hotelPace.committed} assigned or published / ${hotelPace.target} contracted; ${hotelPace.expected} expected by today. Active subscription year ${hotelPace.start} to ${hotelPace.end}, across all publishers.`
            : hotelPace?.reason ?? "Active contract information needs review.";
          const hotelPeriods = periodsByHotel(hotel.id);
          const periodSummaries = hotelPeriods.map(period => {
            const capacity = capacityTotals(planning.state, period, articles);
            const totals = periodTotals(planning.state, period, articles);
            const reviewCount = capacity.reviewRequired ? capacity.unattributed : 0;
            return { period, capacity, totals, reviewCount };
          });
          return <tr key={hotel.id}>
            <th scope="row" className="aam-hotel">
              <div className="aam-hotel-main"><div><span className="aam-hotel-name">{hotel.name}</span></div>
                {!hotelPeriods.length && <button className="aam-setup" type="button" onClick={() => onSetup(hotel.id)} disabled={blockEdits}>Set up</button>}</div>
              {periodSummaries.map(({ period, capacity, totals, reviewCount }) => {
                const remaining = Math.max(0, totals.base + totals.bonus - totals.completed);
                const ledgerDetails = `${period.tier} · ${dateLabel(period.start)}–${dateLabel(period.end)} · ${totals.base} base + ${totals.bonus} bonus · ${remaining} still to publish · ${capacity.baseRemaining} base slots and ${capacity.bonusRemaining} bonus slots available`;
                return <div className="aam-hotel-period" key={period.id} title={ledgerDetails}>
                  <span className="aam-tier-badge" style={{ "--tier-color": tierClass[period.tier] ?? "#667085" } as CSSProperties}>{period.tier}</span>
                  <span className="aam-remaining">{remaining} to publish{totals.bonus > 0 ? ` · ${totals.bonus} bonus` : ""}</span>
                  <span className="aam-period-date">{dateLabel(period.start)}</span>
                  {reviewCount > 0 && <span className="aam-review-mark">Review {reviewCount}</span>}
                </div>;
              })}
              {!hotelPeriods.length && <span className="aam-period-line">No annual period configured in this range.</span>}
            </th>
            {pacing && <td className="aam-pacing-column">
              <span className={`aam-pace aam-pace-${hotelPace?.status ?? "review"}`} title={paceDetail}>
                <i aria-hidden="true" />{paceLabel}
              </span>
            </td>}
            {visibleMonths.map(column => {
              const monthIndex = column.index;
              const month = months[monthIndex];
              const slots = monthSlots(hotel.id, monthIndex, column.year);
              const applicablePeriods = hotelPeriods.filter(period => {
                const key = column.key;
                return period.start.slice(0, 7) <= key && period.end.slice(0, 7) >= key;
              });
              const selectedCell = selected?.hotelId === hotel.id && selected.month === monthIndex && selected.year === column.year;
              const panelPeriod = applicablePeriods.length === 1 ? applicablePeriods[0].id : "";
              const activateCell = (slotId?: string, periodId = panelPeriod, element?: HTMLElement) => openCell(hotel.id, monthIndex, periodId, slotId, element, column.year);
              return <td key={column.key} className={`${column.key === currentDate.slice(0, 7) ? "aam-current-month " : ""}${selectedCell ? "aam-cell-selected" : ""}${hotelPeriods.length > 0 && !applicablePeriods.length ? " aam-cell-outside-period" : ""}`.trim() || undefined}
                data-drop-month={column.key} data-drop-hotel={hotel.id}
                data-drop-state={draggingSlot && canDrop(draggingSlot, hotel.id, column.key) ? dropMonth === column.key ? "over" : "allowed" : undefined}
                onDragOver={event => {
                  const snapshot = dragSnapshot.current;
                  if (!snapshot || !canDrop(snapshot.slot, hotel.id, column.key)) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDropMonth(column.key);
                  const scroller = scrollRef.current;
                  if (scroller) {
                    const bounds = scroller.getBoundingClientRect();
                    if (event.clientX > bounds.right - 50) scroller.scrollLeft += 22;
                    else if (event.clientX < bounds.left + 50) scroller.scrollLeft -= 22;
                  }
                }}
                onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropMonth(""); }}
                onDrop={event => {
                  const snapshot = dragSnapshot.current;
                  if (!snapshot || !canDrop(snapshot.slot, hotel.id, column.key)) return;
                  event.preventDefault(); event.stopPropagation();
                  dragSnapshot.current = null; setDraggingSlot(null); setDropMonth("");
                  suppressClickUntil.current = Date.now() + 400;
                  void quickMove(snapshot, column.key);
                }}
                tabIndex={0} aria-label={`${hotel.name}, ${month} ${column.year}, ${slots.length} activation${slots.length === 1 ? "" : "s"}`}
                aria-haspopup="dialog" onClick={event => { event.currentTarget.focus(); activateCell(undefined, panelPeriod, event.currentTarget); }}
                onKeyDown={event => {
                  if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                    event.preventDefault(); activateCell(undefined, panelPeriod, event.currentTarget);
                  }
                }}>
                <div className="aam-cell">
                  {slots.map(slot => {
                    const progress = slotProgress(slot, articles);
                    const committed = awardsBySlot.get(slot.id)?.[0];
                    const topic = (committed ? opportunityFor(committed)?.topic : slotOffers(slot).map(o => planning.state.definitions.find(d => d.id === o.topicId)?.name).filter(Boolean).join(" / ")) || "Topic unassigned";
                    const bonus = slot.allocation === "bonus" || (!slot.allocation && slot.bonusId);
                    const slotAwards = awardsBySlot.get(slot.id) ?? [];
               const label = `${planningLabel(slot)} · ${topic} · ${progress}${bonus ? " · Bonus entitlement" : ""}${slot.status === "withdrawn" ? " · withdrawn" : ""}`;
                    return <button key={slot.id} className={`aam-slot-chip${bonus ? " bonus" : ""}${draggingSlot?.id === slot.id ? " aam-slot-dragging" : ""}`} style={{ "--slot-color": statusClass[progress] } as CSSProperties}
                      type="button" id={`aam-slot-${slot.id}`} aria-label={label} title={label} aria-pressed={selected?.slotId === slot.id}
                      draggable={canQuickMove(slot)} aria-describedby="aam-drag-help"
                      onDragStart={event => {
                        if (!canQuickMove(slot)) { event.preventDefault(); return; }
                        event.stopPropagation();
                        dragSnapshot.current = { slot: structuredClone(slot), revision: planning.state.revision, awards: [...awards.allRecords] };
                        event.dataTransfer.setData("text/plain", slot.id);
                        event.dataTransfer.effectAllowed = "move";
                        setDraggingSlot(slot); setPageMessage("");
                      }}
                      onDragEnd={() => { dragSnapshot.current = null; setDraggingSlot(null); setDropMonth(""); suppressClickUntil.current = Date.now() + 400; }}
                      onKeyDown={event => {
                        if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
                        event.preventDefault(); event.stopPropagation();
                        void quickMove({ slot: structuredClone(slot), revision: planning.state.revision, awards: [...awards.allRecords] },
                          shiftMonth(slotMonth(slot), event.key === "ArrowRight" ? 1 : -1));
                      }}
                      onClick={event => { event.stopPropagation(); if (Date.now() < suppressClickUntil.current) return; activateCell(slot.id, slot.periodId, event.currentTarget); }}>
                      <i className="aam-slot-marker" aria-hidden="true">{statusSymbol[progress]}</i>
                      {slotAwards.length > 1 && <span className="aam-slot-count" aria-label={`${slotAwards.length} linked activation records`} title={`${slotAwards.length} linked activation records`}>{slotAwards.length}</span>}
                    </button>;
                  })}
                  {slots.length > 1 && <span className="aam-cell-multiple" aria-label={`${slots.length} activations in this month`} title={`${slots.length} activations`}>{slots.length}</span>}
                </div>
              </td>;
            })}
          </tr>;
        })}</tbody>
        <tfoot><tr><th scope="row" className="aam-hotel"><span className="aam-footer-label">Monthly total</span></th>
          {pacing && <td className="aam-pacing-column" />}
          {visibleMonths.map((column, index) => <td key={column.key} className={column.key === currentDate.slice(0, 7) ? "aam-current-month" : undefined}><span className="aam-footer-total" aria-label={`${monthlyActive[index]} active activations`}>{monthlyActive[index]}</span></td>)}
        </tr></tfoot>
      </table>
    </div>
    <div className="aam-future-controls"><p>{continuousMonths ? "Scroll right to continue into future months." : "Showing your selected month range."}</p>
      <button type="button" className="aam-action secondary aam-load-future" disabled={visibleMonths.length >= 228} onClick={() => { setContinuousMonths(true); extendFuture(); }}>Load 12 more months →</button>
    </div>
    <div className="aam-summary" aria-label="Filtered activation summary">
      <div className="aam-stat"><strong>{hotels.length}</strong><span>Hotels</span></div>
      <div className="aam-stat"><strong>{annualSlots.length}</strong><span>Activations in range</span></div>
      <div className="aam-stat"><strong>{annualSlots.filter(slot => slotProgress(slot, articles) === "Published").length}</strong><span>Published</span></div>
      <div className="aam-stat"><strong>{bonusCount}</strong><span>Bonus</span></div>
      <div className="aam-stat"><strong>{peakMonth}</strong><span>Peak month ({peakTotal})</span></div>
      <div className="aam-stat"><strong>{(annualSlots.length / Math.max(1, visibleMonths.length)).toFixed(1)}</strong><span>Avg / month</span></div>
    </div>
    {!hotels.length && <div className="aw-empty"><h3>No matching reservations</h3><p>Change or reset the hotel, publisher or search filters.</p></div>}
    </div>}
    {bonusDialog && <BonusArticleDialog periods={periods} initialHotel={hotelFilter} initialMonth={rangeStart} blocked={blockEdits} onClose={() => setBonusDialog(null)}
      onSave={async value => {
        const slot: Slot = { id: newId(), hotelId: value.hotelId, periodId: value.periodId, planningMonth: value.month,
          target: "", interestBy: claimDeadline(value.month), topicId: "", recipients: [], offers: [], status: "draft",
          allocation: "bonus" };
        const ok = await planning.commit(state => addBonusSlot(state, slot, value.reason, articles), bonusDialog.revision, bonusDialog.awards);
        if (ok) {
          if (workspace) workspace.change({ hotel: value.hotelId, ...(value.month < rangeStart || value.month > rangeEnd ? { planFrom: value.month, planTo: shiftMonth(value.month, 11) } : {}) });
          else {
            setHotelFilter(value.hotelId);
            if (value.month < rangeStart || value.month > rangeEnd) setRange(value.month, shiftMonth(value.month, 11));
          }
          setPageMessage(`Bonus article added for ${planningHotels.find(h => h.id === value.hotelId)?.name} · ${value.month}. Select its month to choose topics and publishers.`);
        }
        return ok;
      }} />}
    {selected && <div className="aam-shade" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <aside className="aam-panel" ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="aam-panel-title" onKeyDown={onPanelKeyDown}>
        <header className="aam-panel-head"><div><p className="mp-kicker">Article planning</p>
          <h2 id="aam-panel-title" ref={panelTitleRef} tabIndex={-1}>{planningHotels.find(item => item.id === selected.hotelId)?.name ?? selected.hotelId}</h2>
          <p className="aam-delivery-month">Delivery month · {months[selected.month]} {selected.year}</p></div>
          <button className="aam-close" ref={closeRef} type="button" aria-label="Close schedule panel" onClick={close}>×</button></header>
        <nav className="aam-lifecycle" aria-label="Article status">
          {Object.keys(statusClass).map(status => <span key={status} aria-current={(selectedSlot ? slotProgress(selectedSlot, articles) : "Unassigned") === status ? "step" : undefined}
            style={{ "--stage-color": statusClass[status] } as CSSProperties}>{status}</span>)}
        </nav>
        <div className="aam-panel-body">
          {selectedSlot && !selectedAwards.length && <PublisherAssignment key={selectedSlot.id} slot={selectedSlot} />}
          {selectedSlot && selectedPeriod && selectedSlot.allocation && !slotHasAward(selectedSlot.id) && selectedSlot.status !== "withdrawn" &&
            <button type="button" className="aam-action secondary" disabled={blockEdits} onClick={beginMove}>Move to another month</button>}
          {moveNeedsDecision && <div className="aam-review" role="status">
            <p>You have unsaved article-plan edits. Save article plan to keep them, or Cancel edits to discard them, before continuing to move this activation.</p>
            <div className="aam-form-actions">
              <button type="button" className="aam-action" disabled={blockEdits} onClick={() => draft && persist(draft.status)}>Save edits and continue</button>
              <button type="button" className="aam-action secondary" onClick={() => { setDraft(null); setExpectedRevision(null); }}>Discard edits and continue</button>
              <button type="button" className="aam-action secondary" onClick={() => setMoveNeedsDecision(false)}>Keep editing without moving</button>
            </div>
          </div>}
          {workspace && selectedSlot && <nav className="aw-crosslinks" aria-label="Related activation views">
            {selectedAwards.some(a => a.status === "published") ? <button className="mp-button secondary" onClick={() => workspace.link("ledger", selectedSlot.id, `award:${selectedAwards[0].id}`)}>View Past Activations</button> :
              slotProgress(selectedSlot, articles) === "Available to publishers" && <button className="mp-button secondary" onClick={() => workspace.link("marketplace", selectedSlot.id, selectedAwards[0] ? `award:${selectedAwards[0].id}` : "")}>View in Marketplace</button>}
            {workspace.view !== "plan" && <button className="mp-button secondary" onClick={() => workspace.link("plan", selectedSlot.id)}>View in Plan</button>}
            {workspace.view !== "plan" && <button className="mp-button secondary" onClick={() => workspace.change({ reservation: "", activation: "" })}>Close and view table</button>}
          </nav>}
          {(planning.error || awards.error) && <div className="mp-alert error" role="alert">{planning.error || awards.error}
            {planning.error && <button className="mp-button secondary" type="button" onClick={planning.retry}>Retry saved data</button>}</div>}
          {cellSlots.length > 1 && <nav className="aam-month-list" aria-label="Articles planned this month">
            <p className="aam-section-label">Articles this month</p>
            {cellSlots.map((slot, index) => <button key={slot.id} type="button"
              className={`aam-month-item${selectedSlot?.id === slot.id ? " active" : ""}${slot.allocation === "bonus" ? " bonus" : ""}`}
              aria-current={selectedSlot?.id === slot.id ? "true" : undefined}
              onClick={() => {
                setSelected({ ...selected, slotId: slot.id, periodId: slot.periodId }); setDraft(null); workspace?.openSlot(slot.id);
                if (!slotHasAward(slot.id) && slot.status !== "withdrawn") openEditor(slot, periods.find(period => period.id === slot.periodId));
              }}>
              <span className="aam-month-item-index">{String(index + 1).padStart(2, "0")}</span>
              <span className="aam-month-item-topic">{awardsBySlot.get(slot.id)?.[0] ? opportunityFor(awardsBySlot.get(slot.id)![0])?.topic : slotOffers(slot).map(o => planning.state.definitions.find(item => item.id === o.topicId)?.name).filter(Boolean).join(" / ") || "Topic to review"}</span>
              <span className="aam-month-item-status" style={{ "--slot-color": statusClass[slotProgress(slot, articles)] } as CSSProperties}>{slotProgress(slot, articles)}</span>
              {slot.status === "withdrawn" && <span>Cancelled</span>}
            </button>)}
          </nav>}
          {selectedSlot && !draft && !!selectedAwards.length && !workspace && selectedAwards.map(award => <AwardDetails key={award.id} award={award} />)}
          {selectedSlot && !draft && selectedAwards.map(award => workspace?.renderAward(award))}
          {selectedSlot && !draft && !!selectedAwards.length && !selectedSlot.allocation && selectedCapacityReview && <details className="aam-review">
            <summary>Review historical entitlement</summary>
            <p>This article’s base or bonus attribution was not recorded. Reviewing it does not change the award.</p>
            <div className="aam-form-actions">
              <button className="aam-action secondary" type="button" disabled={blockEdits} onClick={() => reviewAllocation(selectedSlot, "base")}>Attribute to base</button>
              <label className="aam-field">Bonus grant<CuracityPicklist label="Bonus grant" value="" placeholder="Choose grant" disabled={blockEdits} options={[{ value: "", label: "Choose grant" }, ...(selectedPeriod?.bonuses.map((bonus, index) => ({ value: grantId(selectedPeriod, index), label: `Bonus · ${bonus.amount} · ${bonus.reason}${bonus.retired ? " · retired" : ""}`, disabled: bonus.retired && selectedSlot.status !== "withdrawn" })) ?? [])]} onChange={value => value && reviewAllocation(selectedSlot, "bonus", value)} /></label>
            </div>
          </details>}
          {selectedSlot && !draft && !selectedAwards.length && <section className={`aam-selected-article${selectedAllocation === "bonus" ? " bonus" : ""}`}
            style={{ "--slot-color": statusClass[slotProgress(selectedSlot, articles)] } as CSSProperties}>
            <div className="aam-selected-article-top">
              <div><p className="aam-section-label">Planned article</p>
                <h3>{planning.state.definitions.find(item => item.id === selectedSlot.topicId)?.name ?? "Topic needs review"}</h3></div>
              <span className="aam-status-pill">{slotProgress(selectedSlot, articles)}</span>
            </div>
            <p className="aam-article-month">{planningLabel(selectedSlot)}{selectedAllocation === "bonus" ? " · Bonus article" : ""}</p>
            {selectedSlot.status === "withdrawn" && <p className="aam-muted">Cancelled plan · history retained</p>}
            {selectedSlot.topicId && !configuredTopics(selectedSlot.hotelId).some(topic => topic.topicId === selectedSlot.topicId) &&
              <p className="aam-review" role="note">This saved topic is no longer configured for this hotel. It is preserved for review; choose a configured topic before offering it again.</p>}
            <div className="aam-article-meta">
              <p><span>Interest deadline</span><strong>{dateLabel(cutoffFor(selectedSlot))}</strong></p>
              <p><span>Article allocation</span><strong>{selectedAllocation === "bonus" ? "Bonus article" : selectedAllocation === "base" ? "Subscribed allocation" : "Not recorded"}</strong></p>
              <p><span>Publisher offer</span><strong>{selectedSlot.recipients.length ? selectedSlot.recipients.map(id => publishingBrands.find(brand => brand.id === id)?.name ?? id).join(", ") : "No publishers selected"}</strong></p>
              {selectedSlot.notes && <p><span>Editorial note</span><strong>{selectedSlot.notes}</strong></p>}
            </div>
            {!!selectedSlot.history?.length && <details className="aam-plan-history"><summary>Planning history</summary><ol>
              {selectedSlot.history.map((entry, index) => <li key={`${entry.at}-${index}`}><time>{dateLabel(entry.at)}</time>{entry.text}</li>)}
            </ol></details>}
            {!selectedSlot.allocation && !selectedCapacityReview && <p className="aam-muted">Base entitlement is the default for this period. Saved attribution history is unchanged.</p>}
            {!selectedSlot.allocation && selectedCapacityReview && <div className="aam-review" role="note">Review this legacy article’s entitlement before scheduling more capacity.
              <div className="aam-form-actions" style={{ marginTop: 9 }}>
                <button className="aam-action secondary" type="button" disabled={blockEdits} onClick={() => reviewAllocation(selectedSlot, "base")}>Attribute to base</button>
                <label className="aam-field">Bonus grant<CuracityPicklist label="Bonus grant" value="" placeholder="Choose grant" disabled={blockEdits} options={[{ value: "", label: "Choose grant" }, ...(selectedPeriod?.bonuses.map((bonus, index) => ({ value: grantId(selectedPeriod, index), label: `Bonus · ${bonus.amount} · ${bonus.reason}${bonus.retired ? " · retired" : ""}`, disabled: bonus.retired && selectedSlot.status !== "withdrawn" })) ?? [])]} onChange={value => value && reviewAllocation(selectedSlot, "bonus", value)} /></label>
              </div>
            </div>}
            {selectedAwards.map(award => <AwardDetails key={award.id} award={award} />)}
            {slotHasAward(selectedSlot.id) && <p className="aam-muted">Awarded work can’t be cancelled or edited here. Use the activation record to manage its publication deadline.</p>}
          </section>}

          {selectedPeriod && !selectedSlot && <p className="aam-period-context"><strong>{selectedPeriod.tier} annual capacity</strong> selected for this planning month.</p>}
          {!selectedSlot && cellPeriods.length > 1 && <label className="aam-field">Annual period for new activation<CuracityPicklist label="Annual period for new activation" value={selected.periodId} placeholder="Choose annual capacity" options={[{ value: "", label: "Choose annual capacity" }, ...cellPeriods.map(period => ({ value: period.id, label: `${period.tier} · ${period.start.slice(0, 4)}–${period.end.slice(0, 4)}` }))]} onChange={value => setSelected({ ...selected, periodId: value })} /></label>}
          {!selectedSlot && cellPeriods.length === 0 && <div className="aam-detail-block"><h3>Annual setup needed</h3><p>This hotel has no annual period covering this month. Set up a period before scheduling an activation.</p>
            <button className="aam-action" type="button" disabled={blockEdits} onClick={() => { close(); onSetup(selected.hotelId); }}>Set up annual period</button>
          </div>}

          {draft && <div className="aam-plan-editor">
            <div className="aam-editor-heading"><p className="aam-section-label">{planning.state.slots.some(slot => slot.id === draft.id) ? "Edit article plan" : "New article plan"}</p>
              <h3>{planning.state.definitions.find(topic => topic.id === draft.topicId)?.name ?? "Start with a topic"}</h3>
              <p>Choose a hotel topic first. This article is planned for a month; a due date is set only when a publisher commits.</p></div>
            <div className="aam-form">
              <TopicPlanningFields key={draft.id} draft={draft as Slot} onChange={slot => setDraft(current => current ? { ...current, ...slot } : current)} definitions={planning.state.definitions} disabled={blockEdits} />
              <label className="aam-field">Planning month<input type="month" disabled={blockEdits} value={draft.planningMonth ?? slotMonth(draft as Slot)} min={selectedPeriod?.start.slice(0, 7)} max={selectedPeriod?.end.slice(0, 7)} onChange={event => setDraft({ ...draft, planningMonth: event.target.value, target: "", boundaryConfirmed: false,
                interestBy: event.target.value && !draft.claimDeadlineOverride ? claimDeadline(event.target.value) : draft.interestBy })} /></label>
              <label className="aam-field">Interest deadline<input type="date" disabled={blockEdits} value={draft.interestBy} onChange={event => setDraft({ ...draft, interestBy: event.target.value, claimDeadlineOverride: true })} /></label>
              <label className="aam-field full">Staff notes<textarea disabled={blockEdits} value={draft.notes ?? ""} maxLength={2000} onChange={event => setDraft({ ...draft, notes: event.target.value })} placeholder="Internal context for the editorial team" /></label>
              <div className="aam-field"><span>Article allocation</span><strong>{draft.allocation === "bonus" ? "Bonus article" : draft.allocation === "base" ? "Subscribed allocation" : "Not recorded"}</strong></div>
              {draft.allocation === "bonus" && draft.bonusId !== "__new__" && <div className="aam-field"><span>Bonus reason</span><strong>{selectedPeriod?.bonuses.find((_, index) => grantId(selectedPeriod, index) === draft.bonusId)?.reason ?? "Not recorded"}</strong></div>}
              {draft.allocation === "bonus" && draft.bonusId === "__new__" && <label className="aam-field full">Reason for new bonus grant<input disabled={blockEdits} value={draft.bonusReason} maxLength={240} onChange={event => changeDraft("bonusReason", event.target.value)} placeholder="Reason required for new bonus" /></label>}
            </div>
            {feedback && <p className="aam-feedback" role="status">{feedback}</p>}
            <div className="aam-form-actions" style={{ marginTop: 12 }}>
              <button type="button" className="aam-action" disabled={blockEdits || !draft.planningMonth || !/^\d{4}-(0[1-9]|1[0-2])$/.test(draft.planningMonth) || !draft.allocation || (draft.allocation === "bonus" && !draft.bonusId) || (draft.bonusId === "__new__" && !draft.bonusReason.trim()) ||
                (!planning.state.slots.some(slot => slot.id === draft.id) && draft.bonusId !== "__new__" && !!selectedPeriod && capacityTotals(planning.state, selectedPeriod, articles).reviewRequired)} onClick={() => draft.bonusId === "__new__" ? saveBonus() : persist(draft.status === "visible" ? "visible" : "draft")}>
                {draft.bonusId === "__new__" ? "Grant & save bonus article" : "Save article plan"}</button>
              {draft.status !== "visible" && <button type="button" className="aam-action secondary" disabled={blockEdits || !draft.allocation || (draft.allocation === "bonus" && (!draft.bonusId || draft.bonusId === "__new__")) ||
                (!planning.state.slots.some(slot => slot.id === draft.id) && !!selectedPeriod && capacityTotals(planning.state, selectedPeriod, articles).reviewRequired) ||
                !draft.planningMonth || !/^\d{4}-(0[1-9]|1[0-2])$/.test(draft.planningMonth) || !draft.topicId || !draft.interestBy || draft.recipients.length === 0 || !configuredTopics(draft.hotelId).some(topic => topic.topicId === draft.topicId)} onClick={() => persist("visible")}>Offer to publishers</button>}
              <button type="button" className="aam-action secondary" onClick={() => { setDraft(null); setExpectedRevision(null); setFeedback("Draft changes cancelled."); }}>{moveNeedsDecision ? "Cancel edits and continue" : "Cancel"}</button>
            </div>
          </div>}
          {feedback && !draft && <p className="aam-feedback" role="status">{feedback}</p>}
          {!draft && selectedSlot && !slotHasAward(selectedSlot.id) && selectedSlot.status !== "withdrawn" && <div className="aam-form-actions">
            <button type="button" className="aam-action" disabled={blockEdits} onClick={() => openEditor(selectedSlot)}>Edit article plan</button>
            <details className="aam-secondary-actions"><summary>More actions</summary>
            {selectedSlot.allocation === "bonus" && <button type="button" className="aam-action danger" disabled={blockEdits} onClick={() => removeBonus(selectedSlot)}>Cancel planned article</button>}
            {selectedSlot.allocation !== "bonus" && <button type="button" className="aam-action secondary danger" disabled={blockEdits} onClick={async () => {
              if (!window.confirm("Cancel this planned article? Its planning and offer history will remain.")) return;
              const ok = panelRevision !== null && await planning.commit(state => saveScheduledSlot(state, { ...selectedSlot, status: "withdrawn" }, articles), panelRevision, expectedAwards);
              setFeedback(ok ? "Schedule withdrawn; history retained." : planning.error || "Schedule was not withdrawn.");
              if (ok) {
                setPanelRevision(planning.state.revision + 1);
                requestAnimationFrame(() => panelTitleRef.current?.focus());
              }
            }}>Cancel planned article</button>}
            </details>
          </div>}
          {!draft && selectedPeriod && <div className="aam-form-actions">
            <button type="button" className={`aam-action${selectedSlot || cellSlots.length ? " secondary" : ""}`} disabled={blockEdits || capacityTotals(planning.state, selectedPeriod, articles).reviewRequired || capacityTotals(planning.state, selectedPeriod, articles).baseRemaining <= 0}
              onClick={() => openEditor(undefined, selectedPeriod, "base")}>{selectedSlot || cellSlots.length ? "Schedule another article" : "Plan an article"}</button>
          </div>}
          {selectedSlot && slotHasAward(selectedSlot.id) && <p className="aam-feedback">Assigned or published activations are view-only in the annual matrix. Update assignment or publication details in the activation record.</p>}
        </div>
        {moveDialog && <MoveActivationDialog slot={moveDialog.slot} period={moveDialog.period} blocked={blockEdits}
          error={planning.error || awards.error} onClose={() => setMoveDialog(null)}
          onSave={async (month, deadline) => {
            const ok = await planning.commit((state, currentArticles) => moveScheduledSlot(state, moveDialog.slot.id, month, currentArticles, deadline), moveDialog.revision, moveDialog.awards);
            if (ok) {
              const slot = moveDialog.slot;
              if (workspace) workspace.change({ reservation: slot.id, activation: "", ...(month < rangeStart || month > rangeEnd ? { planFrom: month, planTo: shiftMonth(month, 11) } : {}) });
              else if (month < rangeStart || month > rangeEnd) setRange(month, shiftMonth(month, 11));
              setSelected({ kind: "cell", hotelId: slot.hotelId, periodId: slot.periodId, slotId: slot.id, month: Number(month.slice(5, 7)) - 1, year: Number(month.slice(0, 4)) });
              setDraft(null); setExpectedRevision(null); setPanelRevision(planning.state.revision + 1);
              setExpectedAwards([...awards.allRecords]); setFeedback(`Activation moved from ${slotMonth(slot)} to ${month}.`);
              requestAnimationFrame(() => document.getElementById(`aam-slot-${slot.id}`)?.scrollIntoView({ block: "nearest", inline: "nearest" }));
            }
            return ok;
          }} />}
      </aside>
    </div>}
  </section>;
}

function AwardDetails({ award }: { award: AwardedActivation }) {
  const management = useMissionControl();
  const deadlineOverride = management.state.overrides[activationManagementId("award", award.id)]?.dueDate;
  const opportunity = opportunityFor(award);
  const published = award.status === "published";
  return <section className="aam-delivery" aria-label={published ? "Published article details" : "Assigned article details"}>
    <p className="aam-section-label">{published ? "Published article" : "Assigned activation"}</p>
    <h3>{opportunity?.topic ?? "Topic unavailable"}</h3>
    <dl>
      <div><dt>Publisher</dt><dd>{publishingBrands.find(brand => brand.id === award.brandId)?.name ?? award.brandId}</dd></div>
      {!published ? <div className="delivery-date"><dt>Committed delivery date</dt><dd>{dateLabel(deadlineOverride ?? award.publicationEnd)}</dd>{deadlineOverride && <small>Extended by staff</small>}</div> : <>
        <div><dt>Launch date</dt><dd>{award.publication?.launchDate ? dateLabel(award.publication.launchDate) : "Not recorded"}</dd></div>
        <div><dt>Published article URL</dt><dd>{award.publication?.url ? <a className="aam-link" href={award.publication.url} target="_blank" rel="noreferrer">{award.publication.url}</a> : "Not recorded"}</dd></div>
      </>}
    </dl>
  </section>;
}
