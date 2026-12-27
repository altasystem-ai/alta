// The workspace shown, at the foot of the left bar, above the language: a button with its name, which opens the
// list of the machine's workspaces (each with the decisions that wait in it) and a link to manage them (#spaces).
// Picking one opens it (`#spaces/<id>`), which makes it the one shown (workspace.ts). Closed by Escape, a click
// outside or a change of page; opened from a page by the event PICK_SPACE (Charts' "Change").
import { useEffect, useRef, useState } from "react";
import { tr, type Lang } from "../i18n/strings";
import { spacesHash } from "./pages";
import { PICK_SPACE, type SpaceItem } from "./workspace";

const mark = (title: string) => (title.trim()[0] ?? "·").toUpperCase();

export function WorkspacePicker({ lang, spaces, current, waiting }: {
  lang: Lang; spaces: readonly SpaceItem[]; current: SpaceItem;
  /** The decisions that wait in a workspace; undefined without a queue. */
  waiting?: (space: string) => number | undefined;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = () => setOpen(false);
    const pick = () => setOpen(true);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
    addEventListener("hashchange", close);
    addEventListener(PICK_SPACE, pick);
    addEventListener("keydown", key);
    addEventListener("mousedown", click);
    return () => {
      removeEventListener("hashchange", close); removeEventListener(PICK_SPACE, pick);
      removeEventListener("keydown", key); removeEventListener("mousedown", click);
    };
  }, []);
  const count = (id: string) => {
    const n = waiting?.(id) ?? 0;
    return n > 0 ? <span className="nav-count ws-count" aria-label={n === 1 ? tr(lang, "nav.waitingOne") : tr(lang, "nav.waiting", { n })}>{n}</span> : null;
  };
  return (
    <div className="ws" ref={box} data-part="workspace">
      {open && (
        <div className="ws-pop" id="ws-pop">
          <p className="ws-pop-title">{tr(lang, "space.label")}</p>
          <ul>
            {spaces.map(s => (
              <li key={s.id}>
                <a className="ws-option" href={spacesHash({ view: "space", space: s.id, tab: "team" })} aria-current={s.id === current.id ? "true" : undefined} data-space={s.id}>
                  <span className="ws-mark" aria-hidden="true">{mark(s.title)}</span>
                  <span className="ws-option-name">{s.title}</span>
                  {count(s.id)}
                </a>
              </li>
            ))}
          </ul>
          <hr />
          <a className="ws-manage" href={spacesHash({ view: "list" })}>{tr(lang, "space.manage")}</a>
        </div>
      )}
      <button type="button" className="ws-button" aria-expanded={open} aria-controls="ws-pop" aria-label={tr(lang, "space.pick", { space: current.title })}
        onClick={() => setOpen(o => !o)} data-space={current.id}>
        <span className="ws-mark" aria-hidden="true">{mark(current.title)}</span>
        <span className="ws-text"><span className="ws-label">{tr(lang, "space.label")}</span><span className="ws-name">{current.title}</span></span>
        <svg className="ws-chevron" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
          <path d="M6 8l4-4 4 4 M6 12l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
        </svg>
      </button>
    </div>
  );
}
