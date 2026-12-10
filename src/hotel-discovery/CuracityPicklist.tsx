import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import "./curacity-picklist.css";

export type PicklistOption = { value: string; label: string; disabled?: boolean };
type Props = {
  value: string;
  options: PicklistOption[];
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
};
type MenuPosition = { top: number; left: number; width: number; maxHeight: number };

/** Curacity's compact, labelled button/listbox control; values remain queryable via data-value. */
export default function CuracityPicklist({
  value, options, onChange, label, placeholder = "Choose an option", disabled = false,
  required = false, className = "",
}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const typeahead = useRef("");
  const typeaheadTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const selectedIndex = options.findIndex(option => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const enabled = options.map((option, index) => option.disabled ? -1 : index).filter(index => index >= 0);
  const measureMenu = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return null;
    const naturalHeight = Math.min(280, Math.max(48, options.length * 44 + 10));
    const below = Math.max(0, window.innerHeight - rect.bottom - 12);
    const above = Math.max(0, rect.top - 12);
    const opensAbove = below < naturalHeight && above > below;
    const available = opensAbove ? above : below;
    const maxHeight = Math.max(48, Math.min(naturalHeight, available));
    const top = opensAbove ? Math.max(8, rect.top - maxHeight - 5) : rect.bottom + 5;
    const width = Math.min(rect.width, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    return { top, left, width, maxHeight };
  };
  const close = (restoreFocus = false) => {
    setOpen(false);
    setActive(-1);
    setMenuPosition(null);
    typeahead.current = "";
    window.clearTimeout(typeaheadTimer.current);
    typeaheadTimer.current = undefined;
    if (restoreFocus) requestAnimationFrame(() => trigger.current?.focus());
  };
  const show = (initialActive: number) => {
    setMenuPosition(measureMenu());
    setOpen(true);
    setActive(initialActive);
  };
  useEffect(() => {
    return () => {
      window.clearTimeout(typeaheadTimer.current);
      typeahead.current = "";
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    };
    const reposition = () => setMenuPosition(measureMenu());
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (!open || active < 0) return;
    const option = document.getElementById(`${id}-option-${active}`);
    option?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, id]);
  const choose = (option: PicklistOption) => {
    if (option.disabled || disabled) return;
    onChange(option.value);
    close(true);
  };
  const move = (direction: 1 | -1) => {
    if (!enabled.length) return;
    const current = enabled.indexOf(active);
    const base = current < 0 ? (selectedIndex >= 0 ? enabled.indexOf(selectedIndex) : direction > 0 ? -1 : 0) : current;
    setActive(enabled[(base + direction + enabled.length) % enabled.length]);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Tab") { if (open) close(); return; }
    if (event.key === "Escape") { if (open) { event.preventDefault(); event.stopPropagation(); close(true); } return; }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show(selectedIndex >= 0 && !options[selectedIndex]?.disabled ? selectedIndex : enabled[0] ?? -1);
      } else move(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      show(event.key === "Home" ? enabled[0] ?? -1 : enabled[enabled.length - 1] ?? -1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open && active >= 0) choose(options[active]);
      else if (!open) {
        show(selectedIndex >= 0 && !options[selectedIndex]?.disabled ? selectedIndex : enabled[0] ?? -1);
      }
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const character = event.key.toLocaleLowerCase();
      typeahead.current = typeahead.current && [...typeahead.current].every(item => item === character)
        ? character : typeahead.current + character;
      window.clearTimeout(typeaheadTimer.current);
      typeaheadTimer.current = window.setTimeout(() => { typeahead.current = ""; }, 650);
      const start = open ? Math.max(0, enabled.indexOf(active) + 1) : 0;
      const ordered = [...enabled.slice(start), ...enabled.slice(0, start)];
      const match = ordered.find(index => options[index].label.toLocaleLowerCase().startsWith(typeahead.current));
      if (match !== undefined) {
        event.preventDefault();
        setOpen(true);
        setMenuPosition(measureMenu());
        setActive(match);
      }
    }
  };

  return <div ref={root} className={`curacity-picklist ${className}`.trim()}>
    <button
      ref={trigger}
      id={`${id}-trigger`}
      type="button"
      className="curacity-picklist-trigger"
      role="combobox"
      aria-label={label}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? `${id}-listbox` : undefined}
      aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
      aria-required={required || undefined}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      data-value={value}
      onClick={() => {
        if (open) close();
        else show(selectedIndex >= 0 && !options[selectedIndex]?.disabled ? selectedIndex : enabled[0] ?? -1);
      }}
      onKeyDown={onKeyDown}
    >
      <span className={!selected ? "is-placeholder" : undefined}>{selected?.label ?? placeholder}</span>
      <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
    </button>
    {open && <div className="curacity-picklist-popover" id={`${id}-listbox`} role="listbox" aria-label={label}
      style={menuPosition ? { top: menuPosition.top, left: menuPosition.left, width: menuPosition.width, maxHeight: menuPosition.maxHeight } : undefined}>
      {options.map((option, index) => <button
        key={`${option.value}-${index}`}
        id={`${id}-option-${index}`}
        type="button"
        tabIndex={-1}
        role="option"
        aria-selected={option.value === value}
        aria-disabled={option.disabled || undefined}
        disabled={option.disabled}
        data-value={option.value}
        className={`curacity-picklist-option${active === index ? " is-active" : ""}`}
        onMouseDown={event => event.preventDefault()}
        onPointerMove={() => !option.disabled && setActive(index)}
        onClick={event => { event.preventDefault(); event.stopPropagation(); choose(option); }}
      >{option.label}{option.value === value && <span aria-hidden="true" className="curacity-picklist-check">✓</span>}</button>)}
      {!options.length && <span className="curacity-picklist-empty">No options available</span>}
    </div>}
  </div>;
}
