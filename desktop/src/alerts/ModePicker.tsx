// The mode of now in the menu, above the workspace: a row with its name and the next brief, which opens the list of the
// modes and until when. Closed by Escape, a click outside or a change of page.
import { useEffect, useId, useRef, useState } from "react";
import { systemHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { Refused, show, useAlerts, type AlertsSource, type AlertsView } from "./source";
import { t } from "./strings";
import { endsOf, isoOf, modeLine, whenOf } from "./words";
import "./alerts.css";

/** Opens the menu's list from a page ("Change mode"). */
export const PICK_MODE = "alta:pick-mode";
type End = "none" | "tonight" | "tomorrow" | "date";

export function ModePicker({ lang, source }: { lang: Lang; source: AlertsSource }) {
  const { view } = useAlerts(source, lang, true);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = () => setOpen(false), pick = () => setOpen(true);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) close(); };
    addEventListener("hashchange", close); addEventListener(PICK_MODE, pick); addEventListener("keydown", key); addEventListener("mousedown", click);
    return () => { removeEventListener("hashchange", close); removeEventListener(PICK_MODE, pick); removeEventListener("keydown", key); removeEventListener("mousedown", click); };
  }, []);
  if (!view) return null;
  return (
    <div className="ws nm" ref={box} data-part="mode">
      {open && <Choices lang={lang} source={source} view={view} close={() => setOpen(false)} />}
      <button type="button" className="ws-button" aria-expanded={open} aria-controls="nm-pop" aria-label={t(lang, "pick", { mode: view.now.title })} onClick={() => setOpen(o => !o)} data-mode={view.now.mode}>
        <span className="ws-mark nm-mark" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16"><path d="M5 14V9a5 5 0 0 1 10 0v5 M3 14h14 M8.5 17h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg></span>
        <span className="ws-text"><span className="ws-label">{t(lang, "title")}</span><span className="ws-name">{view.now.title}</span>
          <span className="nm-next">{view.nextBrief ? t(lang, "briefAt", { when: whenOf(view.nextBrief, view, lang) }) : t(lang, "allAlerts")}</span></span>
      </button>
    </div>
  );
}

function Choices({ lang, source, view, close }: { lang: Lang; source: AlertsSource; view: AlertsView; close(): void }) {
  const [mode, setMode] = useState(view.now.mode), [end, setEnd] = useState<End>("none"), [date, setDate] = useState("");
  const [busy, setBusy] = useState(false), [refused, setRefused] = useState<string>();
  const name = useId(), ends = endsOf(view), until = end === "date" ? isoOf(date, view.tz) : end === "none" ? undefined : ends[end];
  const send = async (id: string | null) => {
    setBusy(true); setRefused(undefined);
    try { show(await source.choose(id, id === null ? undefined : until)); close(); } catch (e) { setRefused(e instanceof Refused ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <div className="nm-pop" id="nm-pop" role="dialog" aria-label={t(lang, "pickTitle")}>
      <p className="ws-pop-title">{t(lang, "pickTitle")}</p>
      {view.file.modes.map(m => (
        <label className="nm-opt" key={m.id} data-on={mode === m.id || undefined}>
          <input type="radio" name={name} value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} />
          <span><b>{m.title}</b><small>{modeLine(m, lang)}</small></span>
        </label>
      ))}
      <p className="ws-pop-title nm-until">{t(lang, "untilTitle")}</p>
      <div className="nm-chips">
        {(["none", ...(ends.tonight ? ["tonight" as const] : []), "tomorrow", "date"] as End[]).map(e => <button key={e} type="button" className="nm-chip" aria-pressed={end === e} onClick={() => setEnd(e)}>{t(lang, `until.${e}`)}</button>)}
      </div>
      {end === "date" && <input className="nm-field nm-date" type="datetime-local" aria-label={t(lang, "until.dateLabel")} value={date} onChange={e => setDate(e.target.value)} />}
      <div className="nm-pop-act">
        <button type="button" className="sys-primary" disabled={busy || source.demo || (end === "date" && !until)} onClick={() => void send(mode)}>{t(lang, "apply")}</button>
        {view.now.chosen && <button type="button" className="system-link" disabled={busy || source.demo} onClick={() => void send(null)}>{t(lang, "week.back")}</button>}
      </div>
      {source.demo && <p className="nm-note">{t(lang, "example")}</p>}
      {refused && <p className="nm-note" role="alert">{t(lang, "refused", { problems: refused })}</p>}
      <hr />
      <a className="ws-manage" href={systemHash({ view: "notifications" })}>{t(lang, "compose")}</a>
    </div>
  );
}
