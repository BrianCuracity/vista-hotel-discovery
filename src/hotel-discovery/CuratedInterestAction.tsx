import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCuratedInterest, type ProposedRange } from "./CuratedInterest";
import CalendarRangePicker from "./CalendarRangePicker";
import MarketplaceClaimAction from "./MarketplaceClaimAction";

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

type Props = { brandId: string; opportunityId: string; hotel: string; topic: string; disabled?: boolean; options?: { id: string; topic: string; planningMonth?: string }[]; topicPicker?: ReactNode; initiallyEditing?: boolean };
export default function CuratedInterestAction(props: Props) {
  const [selectedId, setSelectedId] = useState(props.opportunityId);
  const [pickerOpened, setPickerOpened] = useState(false);
  const selected = props.options?.find(item => item.id === selectedId) ?? props.options?.[0];
  const opportunityId = selected?.id ?? props.opportunityId;
  const topic = selected?.topic ?? props.topic;
  const topicPicker = props.options && props.options.length > 1 ? <label className="mp-field">Hotel topic
    <select aria-label={`Choose a topic at ${props.hotel}`} value={opportunityId} onChange={event => { setPickerOpened(true); setSelectedId(event.target.value); }}>
      {props.options.map(item => <option key={item.id} value={item.id}>{item.topic}{item.planningMonth ? ` · ${new Date(`${item.planningMonth}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}` : ""}</option>)}
    </select>
  </label> : undefined;
  const actionProps = { ...props, opportunityId, topic, topicPicker, initiallyEditing: pickerOpened };
  return opportunityId.split(":").length > 2 ? <MarketplaceClaimAction {...actionProps} /> : <LegacyInterestAction {...actionProps} />;
}
function LegacyInterestAction({ brandId, opportunityId, hotel, topic, disabled = false, topicPicker, initiallyEditing = false }: Props) {
  const { selected, proposals, error, saveInterest, removeInterest } = useCuratedInterest(brandId);
  const isInterested = selected.includes(opportunityId);
  const savedRange = proposals[brandId]?.[opportunityId];
  const [editing, setEditing] = useState(initiallyEditing);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [validation, setValidation] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const today = localToday();
  useEffect(() => {
    setStartDate(savedRange?.startDate ?? "");
    setEndDate(savedRange?.endDate ?? "");
    setValidation("");
  }, [opportunityId]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!editing || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [editing]);

  function openEditor() {
    triggerRef.current = document.activeElement instanceof HTMLButtonElement ? document.activeElement : null;
    setStartDate(savedRange?.startDate ?? "");
    setEndDate(savedRange?.endDate ?? "");
    setValidation("");
    setEditing(true);
  }

  function closeEditor() {
    setValidation("");
    setEditing(false);
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    )).filter(element => element.getAttribute("aria-hidden") !== "true");
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function dismissFromBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeEditor();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidation("");
    if (!!startDate !== !!endDate) {
      setValidation("Choose both a start date and an end date, or leave both blank.");
      return;
    }
    let range: ProposedRange | undefined;
    if (startDate && endDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) ||
          Number.isNaN(Date.parse(`${startDate}T00:00:00Z`)) || new Date(`${startDate}T00:00:00Z`).toISOString().slice(0, 10) !== startDate ||
          Number.isNaN(Date.parse(`${endDate}T00:00:00Z`)) || new Date(`${endDate}T00:00:00Z`).toISOString().slice(0, 10) !== endDate) {
        setValidation("Enter real calendar dates.");
        return;
      }
      if (startDate < today || endDate < today) {
        setValidation("Proposed dates must be today or later.");
        return;
      }
      if (endDate < startDate) {
        setValidation("The end date must be the same as or later than the start date.");
        return;
      }
      range = { startDate, endDate };
    }
    if (saveInterest(brandId, opportunityId, hotel, range)) setEditing(false);
  }

  function remove() {
    if (removeInterest(brandId, opportunityId, hotel)) setEditing(false);
  }

  return <>
    <div className="co-interest-action">
    {isInterested && savedRange && <p className="co-proposal-display" aria-label="Proposed publication time range">
      <span>Your proposed timing</span><strong>{formatDate(savedRange.startDate)} – {formatDate(savedRange.endDate)}</strong>
    </p>}
    <div className="co-interest-controls">
      <button className={`co-claim${isInterested ? " is-active" : ""}`} type="button" disabled={disabled || !!error}
        aria-pressed={isInterested} aria-label={isInterested ? `Edit interest in ${topic} at ${hotel}` : `Express interest in ${topic} at ${hotel}`}
        onClick={openEditor} ref={triggerRef}>{isInterested ? "Edit interest" : "Express interest"} <span aria-hidden="true">{isInterested ? "↗" : "→"}</span></button>
      {isInterested && <button className="co-interest-remove" type="button" disabled={disabled || !!error}
        aria-label={`Remove interest in ${topic} at ${hotel}`} onClick={remove}>Remove interest</button>}
    </div>
    </div>
    {editing && createPortal(
      <dialog
        ref={dialogRef}
        className="co-interest-dialog"
        aria-labelledby="co-interest-dialog-title"
        onCancel={event => { event.preventDefault(); closeEditor(); }}
        onClick={dismissFromBackdrop}
        onKeyDown={handleDialogKeyDown}
      >
        <div className="co-interest-dialog__frame">
          <header className="co-interest-dialog__header">
            <div>
              <p className="co-interest-dialog__eyebrow">Curacity · interest</p>
              <h2 id="co-interest-dialog-title">Share a preferred publication window<span className="co-interest-dialog__sr-only"> for {hotel} — {topic}</span></h2>
              <p className="co-interest-dialog__context">{hotel}<span aria-hidden="true"> · </span>{topic}</p>
            </div>
            <button ref={closeButtonRef} className="co-interest-dialog__close" type="button" aria-label="Close without saving" onClick={closeEditor}>×</button>
          </header>
          <form className="co-interest-editor co-interest-dialog__form" noValidate onSubmit={submit} aria-label={`Propose publication time for ${hotel} — ${topic}`}>
            <div className="co-interest-dialog__body">
              {topicPicker}
              <p className="co-editor-heading">Proposed timing <span>Optional</span></p>
              <p className="co-editor-note">A preference only. It does not change the opportunity deadline or assign the story.</p>
              <CalendarRangePicker startDate={startDate} endDate={endDate} minDate={today}
                onChange={(start, end) => { setStartDate(start); setEndDate(end); setValidation(""); }} />
              {validation && <p className="co-date-error" role="alert">{validation}</p>}
            </div>
            <footer className="co-editor-actions co-interest-dialog__actions">
              <button className="co-claim" type="submit" disabled={disabled || !!error}>{isInterested ? "Save changes" : "Save interest"}</button>
              <button className="co-editor-cancel" type="button" onClick={closeEditor}>Cancel</button>
              {isInterested && <button className="co-interest-remove" type="button" disabled={disabled || !!error} onClick={remove}>Remove interest</button>}
            </footer>
          </form>
        </div>
      </dialog>,
      document.body,
    )}
  </>;
}
