// The parts the pages of automations share: the switch that turns one on or off, the mark of a run's status, the
// rows of a list (the page of automations and a project's tab show the same rows), the columns of a week.
import { useState } from "react";
import {
  automationFailed, minutesIn, weekCells,
  type AutomationRow, type AutomationsSource, type RunRow, type Week,
} from "@altasystem/ui-core";
import { automationsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { Avatar } from "../sessions/parts";
import { automationsChanged } from "./source";
import { clockIn, dayWords, momentWords, t, tookWords, whenWords } from "./strings";

/** The switch of an automation: on or paused. `onRefused`: what the server answered when it did not turn. */
export function Switch({ row, lang, source, onRefused }: { row: AutomationRow; lang: Lang; source: AutomationsSource; onRefused(e: unknown): void }) {
  const [busy, setBusy] = useState(false);
  const on = row.state === "on";
  const turn = () => {
    setBusy(true);
    source.turn(row.id, on ? "off" : "on").then(() => automationsChanged(), onRefused).finally(() => setBusy(false));
  };
  return (
    <button type="button" className="automation-switch" role="switch" aria-checked={on} disabled={busy} data-part="switch"
      aria-label={t(lang, on ? "turn.off" : "turn.on", { title: row.title })} title={t(lang, on ? "state.on" : row.state === "off" ? "state.off" : "state.unknown")} onClick={turn}>
      <span aria-hidden="true" />
    </button>
  );
}

/** The mark and the word of a run's status. */
export function Status({ status, lang }: { status: RunRow["status"]; lang: Lang }) {
  return <span className="automation-status" data-status={status}><span className="automation-dot" aria-hidden="true" />{t(lang, `status.${status}` as const)}</span>;
}

/** The last run of a row, in a few words. */
export function Last({ row, lang, now, zone }: { row: AutomationRow; lang: Lang; now: number; zone: string }) {
  if (row.running) return <span className="automation-status" data-status="running"><span className="automation-dot" aria-hidden="true" />{t(lang, "running")}</span>;
  if (!row.lastRun) return <span className="spaces-muted">{t(lang, "never")}</span>;
  return (
    <span className="automation-last" data-status={row.lastRun.status}>
      <span className="automation-dot" aria-hidden="true" />
      <span>{row.lastRun.status === "ok" ? "" : `${t(lang, `status.${row.lastRun.status}` as const)} · `}{momentWords(row.lastRun.at, now, lang, zone)}</span>
    </span>
  );
}

/** The rows of a list, as a table: one automation per line, its switch at the end. */
export function Rows({ rows, lang, now, zone, source, onRefused, project = true }: {
  rows: readonly AutomationRow[]; lang: Lang; now: number; zone: string; source: AutomationsSource; onRefused(e: unknown): void;
  /** Whether the column Project is shown (not in a project's own tab). */
  project?: boolean;
}) {
  return (
    <div className="automations-table" role="table" data-project={project ? "yes" : "no"}>
      <div className="automations-head" role="row">
        <span role="columnheader">{t(lang, "col.title")}</span>
        <span role="columnheader">{t(lang, "col.when")}</span>
        <span role="columnheader">{t(lang, "col.agent")}</span>
        {project && <span role="columnheader">{t(lang, "col.project")}</span>}
        <span role="columnheader">{t(lang, "col.next")}</span>
        <span role="columnheader">{t(lang, "col.last")}</span>
        <span role="columnheader" className="automations-col-state">{t(lang, "col.state")}</span>
      </div>
      {rows.map(r => (
        <div key={r.id} className="automations-row" role="row" data-automation={r.id} data-state={r.state} data-look={automationFailed(r) ? "yes" : undefined}>
          <span role="cell" className="automations-title">
            <a href={automationsHash({ view: "one", id: r.id })}>{r.title}</a>
            {!r.mine && <span className="automation-tag" title={r.chart ? t(lang, "chart.note", { chart: r.chart }) : t(lang, "system.note")}>{r.chart ? t(lang, "chart", { chart: r.chart }) : t(lang, "system")}</span>}
            {r.paused && <span className="automation-tag" data-part="paused" title={t(lang, `paused.${r.paused}` as const)}>{t(lang, `paused.${r.paused}.tag` as const)}</span>}
          </span>
          <span role="cell">{whenWords(r.when, lang, zone)}</span>
          <span role="cell" className="automations-agent"><Avatar name={textIn(r.agent.title, lang)} size={18} /><span>{textIn(r.agent.title, lang)}</span></span>
          {project && <span role="cell">{r.project ? <a className="link" href={spacesHash({ view: "project", space: r.space, project: r.project.id, tab: "automations" })}>{r.project.title}</a> : <span className="spaces-muted">·</span>}</span>}
          <span role="cell">{r.state === "on" && r.next ? momentWords(r.next, now, lang, zone) : <span className="spaces-muted">{r.state === "on" ? t(lang, "no.next") : t(lang, "state.off")}</span>}</span>
          <span role="cell"><Last row={r} lang={lang} now={now} zone={zone} /></span>
          <span role="cell" className="automations-col-state"><Switch row={r} lang={lang} source={source} onRefused={onRefused} /></span>
        </div>
      ))}
    </div>
  );
}

/**
 * The seven days of a week, each with what runs in it, in the order of the time: past times dimmed, the last run of
 * an automation marked when it failed, today's column with the line of now. `compact`: only the title and the time.
 */
export function WeekGrid({ rows, times, week, zone, lang, now, compact }: {
  rows: readonly AutomationRow[]; times: Readonly<Record<string, string[]>> | undefined; week: Week; zone: string; lang: Lang; now: number; compact?: boolean;
}) {
  const cells = weekCells(rows, times, week, zone);
  const nowLine = <li className="week-now" data-part="now" key="now"><span>{t(lang, "week.now", { time: clockIn(now, lang, zone) })}</span></li>;
  return (
    <ol className="week-grid" data-part="week" data-compact={compact ? "yes" : undefined}>
      {week.days.map(day => {
        const list = cells[day] ?? [];
        const today = day === week.today;
        // The line of now goes before the first time still to come.
        const at = today ? list.findIndex(c => +new Date(c.at) >= now) : -1;
        const items = list.map(c => {
          const past = +new Date(c.count > 1 ? c.last : c.at) < now;
          const failed = past && c.row.lastRun?.status === "failed" && Math.abs(+new Date(c.row.lastRun.at) - +new Date(c.last)) < 10 * 60_000;
          return (
            <li key={`${c.row.id}/${c.at}`} className="week-cell" data-automation={c.row.id} data-past={past ? "yes" : undefined} data-failed={failed ? "yes" : undefined} data-fold={c.count > 1 ? "yes" : undefined}>
              <a href={automationsHash({ view: "one", id: c.row.id })}>
                <span className="week-time">{c.count > 1 ? t(lang, "week.times", { n: c.count, from: clockIn(c.at, lang, zone), to: clockIn(c.last, lang, zone) }) : clockIn(c.at, lang, zone)}</span>
                <span className="week-title">{c.row.title}</span>
                {!compact && <span className="week-agent">{textIn(c.row.agent.title, lang)}{c.row.project ? ` · ${c.row.project.title}` : ""}</span>}
                {failed && <span className="week-failed">{t(lang, "week.failed")}</span>}
              </a>
            </li>
          );
        });
        if (today) items.splice(at < 0 ? items.length : at, 0, nowLine);
        return (
          <li key={day} className="week-day" data-day={day} data-today={today ? "yes" : undefined} aria-current={today ? "date" : undefined}>
            <h3 className="week-day-head"><span>{dayWords(day, lang, { weekday: compact ? "short" : "long" })}</span><span className="week-day-num">{Number(day.slice(8))}</span></h3>
            <ol className="week-cells">
              {items.length ? items : <li className="week-none">{t(lang, "week.none")}</li>}
            </ol>
          </li>
        );
      })}
    </ol>
  );
}

/** The runs of an automation, the newest first. `session`: the address of the session of a run. */
export function Runs({ runs, lang, now, zone, sessionHref }: { runs: readonly RunRow[]; lang: Lang; now: number; zone: string; sessionHref?(id: string): string }) {
  if (!runs.length) return <p className="spaces-muted" data-part="no-runs">{t(lang, "one.history.none")}</p>;
  return (
    <ol className="automation-runs" data-part="runs">
      {runs.map((r, i) => (
        <li key={`${r.at}/${i}`} data-status={r.status}>
          <span className="automation-run-line">
            <Status status={r.status} lang={lang} />
            <span className="automation-run-when">{momentWords(r.at, now, lang, zone)}{r.ms !== undefined ? ` · ${tookWords(r.ms, lang)}` : ""}</span>
          </span>
          {r.summary && <span className="automation-run-summary">{r.summary}</span>}
          {r.session && sessionHref && <a className="spaces-link" href={sessionHref(r.session)}>{t(lang, "one.session")}</a>}
        </li>
      ))}
    </ol>
  );
}

/** The minutes of the day of now in a zone (for a test of the line of now). */
export const nowMinutes = (now: number, zone: string) => minutesIn(now, zone);
