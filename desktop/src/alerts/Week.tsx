// The week of the alert modes: as bars, a day per line, each mode where it holds (`WeekBars`); and its form (…/week): the usual
// mode, hours of the week, whole dates.
import { useState, type FormEvent } from "react";
import { localAt, modeAt, type Alerts, type DateSlot, type WeekSlot } from "@alta/core/alerts/modes";
import type { Lang } from "../i18n/strings";
import type { FormProps } from "./NotificationsPage";
import { t } from "./strings";

const DAYS = [1, 2, 3, 4, 5, 6, 7], MONDAY = Date.UTC(2024, 0, 1), STEP = 15, DAY = 1440;
const dayName = (d: number, lang: Lang, weekday: "long" | "short") => new Intl.DateTimeFormat(lang, { weekday, timeZone: "UTC" }).format(MONDAY + (d - 1) * DAY * 60_000);

/** The modes of one day of the week, midnight to midnight: what the week and the usual mode say, without the dates. */
export function dayOf(file: Alerts, day: number): { mode: string; title: string; from: number; to: number }[] {
  const { mode, modes, week, schema } = file, out: ReturnType<typeof dayOf> = [];
  for (let m = 0; m < DAY; m += STEP) {
    const x = modeAt({ schema, mode, modes, week }, MONDAY + ((day - 1) * DAY + m) * 60_000, "UTC"), last = out.at(-1);
    if (last?.mode === x.id) last.to = m + STEP; else out.push({ mode: x.id, title: x.title, from: m, to: m + STEP });
  }
  return out;
}
export function WeekBars({ lang, file }: { lang: Lang; file: Alerts }) {
  const hours = [...new Set(DAYS.flatMap(d => dayOf(file, d).map(x => x.from)))].sort((a, b) => a - b);
  return (
    <div className="nm-week">
      {DAYS.map(d => [
        <span key={d}>{dayName(d, lang, "long")}</span>,
        <div className="nm-bar" key={`${d}b`}>{dayOf(file, d).map(x => <span key={x.from} title={x.title} data-deep={x.mode !== file.mode || undefined} style={{ width: `${((x.to - x.from) / DAY) * 100}%` }}>{x.title}</span>)}</div>,
      ])}
      <span /><div className="nm-hours" aria-hidden="true">{hours.map(h => <span key={h} style={{ left: `${(h / DAY) * 100}%` }}>{`${String(Math.floor(h / 60)).padStart(2, "0")}:${String(h % 60).padStart(2, "0")}`}</span>)}</div>
    </div>
  );
}

export function WeekForm({ lang, view, demo, save, back }: FormProps) {
  const [mode, setMode] = useState(view.file.mode), [week, setWeek] = useState<WeekSlot[]>(view.file.week ?? []), [dates, setDates] = useState<DateSlot[]>(view.file.dates ?? []);
  const [refused, setRefused] = useState<string>(), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { week: _w, dates: _d, ...rest } = view.file;
    setRefused(await save({ ...rest, mode, ...(week.length ? { week } : {}), ...(dates.length ? { dates } : {}) })); setBusy(false);
  };
  const other = view.file.modes.find(m => m.id !== mode)?.id ?? mode, today = localAt(Date.parse(view.at), view.tz).day;
  const pick = (value: string, on: (id: string) => void) => <label>{t(lang, "slot.mode")}<select className="nm-field" value={value} onChange={e => on(e.target.value)}>{view.file.modes.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}</select></label>;
  const put = (i: number, x: Partial<WeekSlot>) => setWeek(w => w.map((s, j) => (j === i ? { ...s, ...x } : s)));
  const putDate = (i: number, x: Partial<DateSlot>) => setDates(w => w.map((s, j) => (j === i ? { ...s, ...x } : s)));
  return (
    <form onSubmit={e => void submit(e)} data-part="week-form">
      <div className="system-head">
        <div><h1>{t(lang, "week")}</h1><p className="lead">{t(lang, "week.lead")}</p></div>
        <div className="sys-actions"><button type="button" className="sys-secondary" onClick={back}>{t(lang, "cancel")}</button><button type="submit" className="sys-primary" disabled={busy || demo}>{t(lang, "save")}</button></div>
      </div>
      {refused && <p className="notice" role="alert">{t(lang, "refused", { problems: refused })}</p>}
      <section className="system-section"><h2 className="system-sec">{t(lang, "usual")}</h2><p className="nm-note">{t(lang, "usual.lead")}</p><div className="nm-slot">{pick(mode, setMode)}</div></section>
      <section className="system-section">
        <h2 className="system-sec">{t(lang, "week")}</h2>
        {week.map((s, i) => (
          <div className="nm-slot" key={i} data-part="slot">
            <div className="nm-chips" role="group" aria-label={t(lang, "slot.days")}>{DAYS.map(d => <button key={d} type="button" className="nm-chip" aria-pressed={s.days.includes(d)} aria-label={dayName(d, lang, "long")} onClick={() => put(i, { days: s.days.includes(d) ? s.days.filter(x => x !== d) : [...s.days, d].sort() })}>{dayName(d, lang, "short")}</button>)}</div>
            <label>{t(lang, "slot.from")}<input className="nm-field" type="time" value={s.from} onChange={e => put(i, { from: e.target.value })} /></label>
            <label>{t(lang, "slot.to")}<input className="nm-field" type="time" value={s.to === "24:00" ? "00:00" : s.to} onChange={e => put(i, { to: e.target.value === "00:00" ? "24:00" : e.target.value })} /></label>
            {pick(s.mode, id => put(i, { mode: id }))}
            <button type="button" className="system-link" onClick={() => setWeek(w => w.filter((_, j) => j !== i))}>{t(lang, "remove")}</button>
          </div>
        ))}
        <button type="button" className="nm-chip" data-add="" onClick={() => setWeek(w => [...w, { days: [1, 2, 3, 4, 5], from: "08:00", to: "18:00", mode: other }])}>+ {t(lang, "slot.add")}</button>
      </section>
      <section className="system-section">
        <h2 className="system-sec">{t(lang, "dates")}</h2>
        {dates.map((s, i) => (
          <div className="nm-slot" key={i} data-part="date">
            <label>{t(lang, "slot.from")}<input className="nm-field" type="date" value={s.from} onChange={e => putDate(i, { from: e.target.value })} /></label>
            <label>{t(lang, "slot.to")}<input className="nm-field" type="date" value={s.to} min={s.from} onChange={e => putDate(i, { to: e.target.value })} /></label>
            {pick(s.mode, id => putDate(i, { mode: id }))}
            <button type="button" className="system-link" onClick={() => setDates(w => w.filter((_, j) => j !== i))}>{t(lang, "remove")}</button>
          </div>
        ))}
        <button type="button" className="nm-chip" data-add="" onClick={() => setDates(w => [...w, { from: today, to: today, mode: other }])}>+ {t(lang, "date.add")}</button>
      </section>
    </form>
  );
}
