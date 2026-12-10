import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import "./CalendarRangePicker.css";

type CalendarRangePickerProps = {
  startDate: string;
  endDate: string;
  minDate: string;
  onChange: (startDate: string, endDate: string) => void;
};

function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function fromIsoDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function shiftDate(value: string, days: number) {
  const date = fromIsoDate(value);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

function monthStart(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export default function CalendarRangePicker({ startDate, endDate, minDate, onChange }: CalendarRangePickerProps) {
  const initialDate = startDate || minDate;
  const [visibleMonth, setVisibleMonth] = useState(() => monthStart(fromIsoDate(initialDate)));
  const [focusedDate, setFocusedDate] = useState(initialDate);
  const [status, setStatus] = useState("Choose a start date.");
  const dateButtons = useRef(new Map<string, HTMLButtonElement>());
  const focusAfterRender = useRef(false);
  const today = useMemo(() => fromIsoDate(minDate), [minDate]);
  const gridDates = useMemo(() => {
    const first = monthStart(visibleMonth);
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      return date;
    });
  }, [visibleMonth]);

  useEffect(() => {
    if (focusAfterRender.current) {
      dateButtons.current.get(focusedDate)?.focus();
      focusAfterRender.current = false;
    }
  }, [focusedDate, visibleMonth]);

  function moveMonth(offset: number) {
    const next = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + offset, 1);
    setVisibleMonth(next);
    const first = toIsoDate(next);
    setFocusedDate(first < minDate ? minDate : first);
  }

  function focusDate(value: string) {
    const nextDate = fromIsoDate(value);
    setFocusedDate(value);
    if (nextDate.getMonth() !== visibleMonth.getMonth() || nextDate.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(monthStart(nextDate));
    }
    focusAfterRender.current = true;
  }

  function selectDate(value: string) {
    if (value < minDate) return;
    setFocusedDate(value);
    if (!startDate || endDate) {
      onChange(value, "");
      setStatus(`Start date ${value} selected. Choose an end date, or select the same date again to finish.`);
      return;
    }
    if (value < startDate) {
      onChange(value, "");
      setStatus(`That date is before the start. Range restarted at ${value}; choose an end date.`);
      return;
    }
    onChange(startDate, value);
    setStatus(value === startDate
      ? `One-day range selected: ${value}.`
      : `Range selected from ${startDate} through ${value}.`);
  }

  function handleDateKeyDown(event: KeyboardEvent<HTMLButtonElement>, value: string) {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const destination = shiftDate(value, offset);
    focusDate(destination < minDate ? minDate : destination);
  }

  function clearDates() {
    onChange("", "");
    setStatus("Dates cleared. Choose a start date.");
    const next = fromIsoDate(minDate);
    setFocusedDate(minDate);
    setVisibleMonth(monthStart(next));
  }

  const monthLabel = visibleMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const summary = startDate && endDate
    ? `${fromIsoDate(startDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} – ${fromIsoDate(endDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
    : startDate
      ? `${fromIsoDate(startDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} – Choose an end date`
      : "No dates selected";

  return <section className="crp" aria-label="Proposed publication date range">
    <div className="crp-summary">
      <div>
        <span className="crp-summary-label">Selected range</span>
        <strong>{summary}</strong>
      </div>
      <button className="crp-clear" type="button" onClick={clearDates} disabled={!startDate && !endDate}>Clear dates</button>
    </div>
    <div className="crp-calendar">
      <div className="crp-monthbar">
        <button className="crp-month-control" type="button" aria-label="Previous month"
          disabled={visibleMonth <= monthStart(today)}
          onClick={() => moveMonth(-1)}><span aria-hidden="true">‹</span></button>
        <h3 aria-live="polite" data-month={`${visibleMonth.getFullYear()}-${String(visibleMonth.getMonth() + 1).padStart(2, "0")}`}>{monthLabel}</h3>
        <button className="crp-month-control" type="button" aria-label="Next month"
          onClick={() => moveMonth(1)}><span aria-hidden="true">›</span></button>
      </div>
      <div className="crp-grid" aria-label={monthLabel}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day =>
          <span className="crp-weekday" key={day}>{day}</span>)}
        {gridDates.map(date => {
          const iso = toIsoDate(date);
          const inMonth = date.getMonth() === visibleMonth.getMonth();
          const disabled = iso < minDate;
          const inRange = !!startDate && !!endDate && iso >= startDate && iso <= endDate;
          const endpoint = iso === startDate || iso === endDate;
          const isFocused = iso === focusedDate && !disabled;
          const accessibleDate = date.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
          return <button key={iso} type="button"
            className={`crp-day${inMonth ? "" : " is-outside"}${inRange ? " is-in-range" : ""}${endpoint ? " is-endpoint" : ""}${toIsoDate(today) === iso ? " is-today" : ""}`}
            aria-label={`Select ${iso}, ${accessibleDate}`}
            aria-pressed={inRange || endpoint}
            aria-current={toIsoDate(today) === iso ? "date" : undefined}
            disabled={disabled}
            tabIndex={isFocused ? 0 : -1}
            ref={element => {
              if (element) dateButtons.current.set(iso, element);
              else dateButtons.current.delete(iso);
            }}
            onFocus={() => setFocusedDate(iso)}
            onKeyDown={event => handleDateKeyDown(event, iso)}
            onClick={() => selectDate(iso)}>{date.getDate()}</button>;
        })}
      </div>
      <p className="crp-instruction">Select a start date, then an end date. Select a date before the start to begin again.</p>
    </div>
    <p className="crp-sr-only" role="status" aria-live="polite" aria-atomic="true">{status}</p>
  </section>;
}
