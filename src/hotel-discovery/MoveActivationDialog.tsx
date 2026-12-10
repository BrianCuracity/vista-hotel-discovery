import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { monthBounds, planningHotels, planningLabel, validMonth, type Period, type Slot } from "./planningModel";
import { calendarPhase, claimDeadline } from "./marketplaceCalendar";
import "./MoveActivationDialog.css";

type Props = {
  slot: Slot;
  period: Period;
  blocked: boolean;
  onClose: () => void;
  onSave: (month: string, deadline?: string) => Promise<boolean>;
  error: string;
};

const monthLabel = (month: string) => validMonth(month)
  ? new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`))
  : "Month not set";

const realDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (Number(value.slice(0, 4)) < 1) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export default function MoveActivationDialog({ slot, period, blocked, onClose, onSave, error }: Props) {
  const shade = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(() => slot.planningMonth ?? slot.target.slice(0, 7));
  const [deadline, setDeadline] = useState(() => slot.claimDeadlineOverride ? slot.interestBy : claimDeadline(slot.planningMonth ?? slot.target.slice(0, 7)));
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState("");
  const originalMonth = slot.planningMonth ?? slot.target.slice(0, 7);
  const minMonth = period.start.slice(0, 7);
  const maxMonth = period.end.slice(0, 7);
  const validTarget = validMonth(month) && month >= minMonth && month <= maxMonth;
  const targetEnd = validTarget ? monthBounds(month).end : "";
  const deadlineValid = realDate(deadline) && !!targetEnd && deadline <= targetEnd;
  const defaultDeadline = validTarget ? claimDeadline(month) : "";
  const currentCutoff = slot.claimDeadlineOverride ? slot.interestBy : claimDeadline(originalMonth);
  const nextCutoff = slot.claimDeadlineOverride ? deadline : defaultDeadline;
  const hotelName = planningHotels.find(hotel => hotel.id === slot.hotelId)?.name ?? slot.hotelId;
  const allocationLabel = slot.allocation === "bonus" ? "Bonus article" : "Subscribed allocation";
  const displayedError = error || localError;

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialogNode = dialog.current;
    const overlayNode = shade.current;
    const drawer = dialogNode?.closest(".aam-panel");
    const inerted: { element: HTMLElement; inert: boolean; ariaHidden: string | null }[] = [];
    if (drawer && overlayNode) {
      let branch: HTMLElement = overlayNode;
      while (branch.parentElement && branch.parentElement !== drawer) {
        const parent = branch.parentElement;
        for (const sibling of Array.from(parent.children)) {
          if (sibling !== branch && sibling instanceof HTMLElement) {
            inerted.push({ element: sibling, inert: sibling.inert, ariaHidden: sibling.getAttribute("aria-hidden") });
            sibling.inert = true;
            sibling.setAttribute("aria-hidden", "true");
          }
        }
        branch = parent;
      }
      if (branch.parentElement === drawer) {
        for (const sibling of Array.from(drawer.children)) {
          if (sibling !== branch && sibling instanceof HTMLElement) {
            inerted.push({ element: sibling, inert: sibling.inert, ariaHidden: sibling.getAttribute("aria-hidden") });
            sibling.inert = true;
            sibling.setAttribute("aria-hidden", "true");
          }
        }
      }
    }

    const focusables = () => Array.from(dialogNode?.querySelectorAll<HTMLElement>(
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
    ) ?? []).filter(element => !element.hasAttribute("hidden"));
    const focusInitial = () => {
      const preferred = dialogNode?.querySelector<HTMLElement>("[data-move-month]");
      const first = preferred && !preferred.matches(":disabled") ? preferred : focusables()[0];
      (first ?? focusables()[0] ?? dialogNode)?.focus();
    };
    focusInitial();
    const keepFocusInside = (event: FocusEvent) => {
      if (dialogNode && event.target instanceof Node && !dialogNode.contains(event.target)) focusInitial();
    };
    document.addEventListener("focusin", keepFocusInside);

    return () => {
      document.removeEventListener("focusin", keepFocusInside);
      for (const item of inerted) {
        item.element.inert = item.inert;
        if (item.ariaHidden === null) item.element.removeAttribute("aria-hidden");
        else item.element.setAttribute("aria-hidden", item.ariaHidden);
      }
      document.body.style.overflow = overflow;
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!saving) onClose();
      return;
    }
    if (event.key !== "Tab") return;
    event.stopPropagation();
    const items = [...(dialog.current?.querySelectorAll<HTMLElement>(
      "button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
    ) ?? [])].filter(element => !element.hasAttribute("hidden"));
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      event.preventDefault();
      dialog.current?.focus();
    } else if (event.shiftKey && (document.activeElement === first || !dialog.current?.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };

  const changeMonth = (nextMonth: string) => {
    setMonth(nextMonth);
    setLocalError("");
    if (!slot.claimDeadlineOverride && validMonth(nextMonth)) setDeadline(claimDeadline(nextMonth));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError("");
    if (!validTarget) {
      setLocalError("Choose a different delivery month within this annual period.");
      return;
    }
    if (slot.claimDeadlineOverride && !deadlineValid) {
      setLocalError("Enter a valid staff interest deadline on or before the end of the selected month.");
      return;
    }
    if (month === originalMonth) {
      setLocalError("Choose a different delivery month before confirming the move.");
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave(month, slot.claimDeadlineOverride ? deadline : undefined);
      if (saved) onClose();
      else setLocalError("The activation could not be moved. Review the schedule and try again.");
    } catch (caught) {
      setLocalError(caught instanceof Error ? caught.message : "The activation could not be moved.");
    } finally {
      setSaving(false);
    }
  };

  const phaseLabel = (targetMonth: string, cutoff: string) => {
    if (!validMonth(targetMonth) || !realDate(cutoff)) return "Deadline needs review";
    return calendarPhase(targetMonth, cutoff);
  };
  const currentPhase = phaseLabel(originalMonth, currentCutoff);
  const nextPhase = validTarget ? phaseLabel(month, nextCutoff) : "Choose a month";

  return <div
    ref={shade}
    className="mad-shade"
    onMouseDown={event => { if (event.target === event.currentTarget && !saving) onClose(); }}
  >
    <div
      ref={dialog}
      className="mad-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mad-title"
      aria-describedby="mad-intro"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <form onSubmit={submit} noValidate>
        <header className="mad-header">
          <div>
            <p className="mad-eyebrow">Reservation adjustment</p>
            <h2 id="mad-title">Move activation</h2>
            <p id="mad-intro">Change the planned month only. The hotel’s allocation and publisher commitments stay as they are.</p>
          </div>
          <button type="button" className="mad-close" aria-label="Close move confirmation" disabled={saving} onClick={onClose}>×</button>
        </header>

        <section className="mad-record" aria-label="Activation details">
          <div className="mad-record-main">
            <span className="mad-eyebrow">Hotel</span>
            <strong>{hotelName}</strong>
          </div>
          <div className="mad-record-pair">
            <p><span>Existing delivery month</span><strong>{planningLabel(slot)}</strong></p>
            <p><span>Allocation</span><strong>{allocationLabel}</strong></p>
          </div>
        </section>

        <label className="mad-field" htmlFor="mad-month">
          Move to delivery month
          <input
            id="mad-month"
            data-move-month
            type="month"
            required
            min={minMonth}
            max={maxMonth}
            value={month}
            disabled={saving || blocked}
            aria-describedby="mad-period-help"
            onChange={event => changeMonth(event.target.value)}
          />
          <small id="mad-period-help">Choose a month from {monthLabel(minMonth)} through {monthLabel(maxMonth)}.</small>
        </label>

        {slot.claimDeadlineOverride ? <label className="mad-field" htmlFor="mad-deadline">
          Staff interest deadline
          <input
            id="mad-deadline"
            type="date"
            value={deadline}
            max={targetEnd || undefined}
            disabled={saving || blocked}
            aria-invalid={!deadlineValid}
            aria-describedby="mad-deadline-help"
            onChange={event => { setDeadline(event.target.value); setLocalError(""); }}
          />
          <small id="mad-deadline-help">
            Existing staff deadline retained by default. Enter a valid date on or before {validTarget ? monthLabel(month) + " month-end" : "the selected month-end"}.
          </small>
          {!deadlineValid && <span className="mad-field-warning">A valid replacement is required before this move can be saved.</span>}
        </label> : <div className="mad-default-deadline">
          <span className="mad-eyebrow">Default interest deadline</span>
          <strong>{validTarget ? new Intl.DateTimeFormat("en", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${defaultDeadline}T12:00:00Z`)) : "Choose a delivery month"}</strong>
          <p>Automatically set to 14 days before the target month ends.</p>
        </div>}

        <section className="mad-preview" aria-labelledby="mad-preview-title">
          <div className="mad-preview-heading">
            <div>
              <p className="mad-eyebrow">Schedule preview</p>
              <h3 id="mad-preview-title">What changes</h3>
            </div>
            <span className="mad-policy">Two-month marketplace lead-in</span>
          </div>
          <div className="mad-month-comparison">
            <div>
              <span className="mad-eyebrow">Current</span>
              <strong>{monthLabel(originalMonth)}</strong>
              {slot.status === "visible"
                ? <small>Visible opportunity · {currentPhase}</small>
                : slot.status === "draft"
                  ? <small>Draft · unpublished</small>
                  : <small>Withdrawn · remains withdrawn</small>}
            </div>
            <span className="mad-arrow" aria-hidden="true">→</span>
            <div>
              <span className="mad-eyebrow">Proposed</span>
              <strong>{validTarget ? monthLabel(month) : "Select a month"}</strong>
              {slot.status === "visible"
                ? <small>Visible opportunity · {nextPhase}</small>
                : slot.status === "draft"
                  ? <small>Draft stays unpublished</small>
                  : <small>Withdrawn · remains withdrawn</small>}
            </div>
          </div>
          <p className="mad-effect">
            {slot.status === "visible"
              ? nextPhase === "Future"
                ? "This move removes the offer from current publisher availability. It becomes available again two months before the new delivery month, provided its interest deadline has not passed."
                : nextPhase === "Closed"
                  ? "The resulting interest deadline has passed. This offer will not accept new publisher interest."
                  : nextPhase === "Open"
                    ? "This offer will be available now to its existing eligible publishers. The same reservation and topic-specific publisher choices are retained."
                    : "Choose a valid month and interest deadline to review publisher availability."
              : slot.status === "draft"
                ? "The schedule moves with its two-month marketplace lead-in, but this draft remains unpublished and unavailable to publishers."
                : "The schedule changes, but this withdrawn activation remains withdrawn and unavailable to publishers."}
          </p>
        </section>

        {displayedError && <p className="mad-error" role="alert">{displayedError}</p>}
        <footer className="mad-actions">
          <button type="submit" className="mad-primary" disabled={blocked || saving || !validTarget || month === originalMonth || (slot.claimDeadlineOverride && !deadlineValid)}>
            {saving ? "Saving move…" : "Confirm move"}
          </button>
          <button type="button" className="mad-secondary" disabled={saving} onClick={onClose}>Cancel</button>
        </footer>
      </form>
    </div>
  </div>;
}
