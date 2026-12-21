// Small parts the pages of sessions share: an agent's square, the mark of a state, a line glyph, and a button that
// opens a short list to pick from (closed by Escape, a click outside or a pick).
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const PATHS = {
  down: "M5 8l5 5 5-5",
  right: "M8 5l5 5-5 5",
  send: "M10 16V4 M5 9l5-5 5 5",
  stop: "M5 5h10v10H5z",
  folder: "M3 5h5l2 2h7v9H3z",
  branch: "M6 3v14 M14 3v5 M14 8c0 4-8 2-8 6",
  back: "M16 10H4 M9 5l-5 5 5 5",
  file: "M5 3h7l3 3v11H5z M12 3v3h3",
  panel: "M3 4h14v12H3z M12 4v12",
  plus: "M10 4v12 M4 10h12",
  close: "M5 5l10 10 M15 5L5 15",
  tiles: "M3 3h6v6H3z M11 3h6v6h-6z M3 11h6v6H3z M11 11h6v6h-6z",
};
export function Icon({ name, size = 14 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg className="session-icon" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}

/** An agent's square: the first letter of its name. */
export function Avatar({ name, size = 22 }: { name: string; size?: number }) {
  return <span className="session-avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.52) }}>{(name.trim()[0] ?? "·").toUpperCase()}</span>;
}

/** The mark of a state in a tight row: filled (waits for an answer), half (runs), hollow (neither). */
export function StateMark({ state, label }: { state?: "running" | "waiting"; label?: string }) {
  return <span className="session-mark" data-state={state ?? "idle"} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

export interface PickOption { id: string; label: ReactNode }
/** A button that opens a short list: one is picked, the list closes. `up`: the list opens above the button. */
export function Pick({ label, children, options, value, onPick, className, up, part }: {
  /** What a screen reader says of the button. */
  label: string; children: ReactNode; options: readonly PickOption[]; value?: string; onPick(id: string): void; className?: string; up?: boolean; part?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key);
    addEventListener("mousedown", click);
    return () => { removeEventListener("keydown", key); removeEventListener("mousedown", click); };
  }, [open]);
  return (
    <span className="session-pick-box" ref={box} data-part={part}>
      <button type="button" className={className ?? "session-pick"} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={label} onClick={() => setOpen(o => !o)}>
        {children}
      </button>
      {open && (
        <ul className="session-pick-list" id={id} role="listbox" aria-label={label} data-up={up ? "" : undefined}>
          {options.map(o => (
            <li key={o.id} role="option" aria-selected={o.id === value}>
              <button type="button" data-option={o.id} onClick={() => { setOpen(false); onPick(o.id); }}>{o.label}</button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
