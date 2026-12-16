// System › Overview (#system): what waits for the owner, the four settings at a glance, and what runs. Everything is
// read as the machine's document says it (alta.system/1): its todos (each with the button that opens what is left to do,
// resume.ts, as the list of every object does), its `connections` (Channels, Sources, Accounts), its
// repair policy and its alert channel; the Mac app's version and its update state as GET /api/update says them. The
// counts of "What runs" are the document's rows counted, never a state worked out here.
import type { CatalogChart, ConnectionKind, SystemConnection, SystemDocument } from "@altasystem/ui-core";
import { SHOWN_DIRECTIONS, statusWord, systemReasonWords } from "@altasystem/ui-core";
import { connectionViewOf, systemHash, type ConnectionView } from "../chrome/pages";
import { resumeHash } from "./resume";
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import type { Update } from "../chrome/update";

const KINDS: { kind: ConnectionKind; view: ConnectionView; icon: string }[] = [
  { kind: "channel", view: "channels", icon: "M4 5h12v8H9l-3 3v-3H4z" },
  { kind: "source", view: "sources", icon: "M10 3v9 M6 8.5l4 4 4-4 M4 16h12" },
  { kind: "account", view: "accounts", icon: "M4 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M9 10.5l7-7 M13.5 6l2 2" },
];
const MACHINE_ICON = "M3 4h14v9H3z M7 17h6 M10 13v4";

function Icon({ d }: { d: string }) {
  return (
    <span className="system-icon" aria-hidden="true">
      <svg viewBox="0 0 20 20" width="18" height="18"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" /></svg>
    </span>
  );
}

/** A line of a card: a mark (full when it works, hollow otherwise), its words. */
function Line({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <li className="system-card-line"><span className="system-dot" data-ok={ok ? "" : undefined} aria-hidden="true" />{children}</li>;
}

/** The words of a connected row in a card: its title, what it is used for, its state when it does not work. */
function connectionWords(c: SystemConnection, lang: Lang): string {
  const uses = SHOWN_DIRECTIONS[c.kind].filter(d => c.directions.uses.includes(d)).map(d => tr(lang, `system.use.${d}` as Key));
  const bad = c.health && c.health !== "healthy" ? statusWord("health", c.health, lang) : "";
  return [textIn(c.title, lang), uses.join(", "), bad].filter(Boolean).join(" · ");
}

export function OverviewPage({ lang, doc, catalog, update }: { lang: Lang; doc: SystemDocument; catalog: CatalogChart[]; update: Update | null }) {
  const title = (chart: string) => textIn(catalog.find(c => c.id === chart)?.title ?? chart, lang);
  const releases = doc.releases;
  const objects = releases.flatMap(r => r.objects);
  const systemChart = releases.find(r => catalog.find(c => c.id === r.chart)?.kind === "system");
  const alertProvider = doc.alert.provider ? textIn(doc.connections.find(c => c.provider === doc.alert.provider)?.title ?? doc.alert.provider, lang) : "";
  return (
    <>
      <p className="eyebrow">{tr(lang, "system.crumb", { page: tr(lang, "nav.system.overview") })}</p>
      <h1>{tr(lang, "system.overview.title")}</h1>
      <p className="lead">{tr(lang, "system.overview.lead")}</p>

      <section className="system-section" aria-labelledby="system-todo">
        <h2 className="system-sec" id="system-todo">{tr(lang, "system.todo.heading", { n: doc.todo.length })}</h2>
        {doc.todo.length ? (
          <ul className="system-todo">
            {doc.todo.map(t => {
              const why = systemReasonWords(t.why, lang);
              const words = textIn(t.title, lang);
              return (
                <li key={`${t.space}/${t.chart}/${t.step}`} className="system-todo-row" data-chart={t.chart} data-step={t.step}>
                  <div className="system-todo-words">
                    <b>{words}</b>
                    <small>{[title(t.chart), why].filter(Boolean).join(" · ")}</small>
                  </div>
                  <a className="system-button" href={resumeHash(t, doc.connections)} aria-label={tr(lang, "system.todo.resumeLabel", { title: words })}>{tr(lang, "system.todo.resume")}</a>
                </li>
              );
            })}
          </ul>
        ) : <p className="system-quiet">{tr(lang, "system.todo.none")}</p>}
      </section>

      <section className="system-section" aria-labelledby="system-settings">
        <h2 className="system-sec" id="system-settings">{tr(lang, "system.settings")}</h2>
        <div className="system-cards">
          {KINDS.map(k => {
            const rows = doc.connections.filter(c => c.kind === k.kind);
            const on = rows.filter(c => c.status === "connected");
            const off = rows.length - on.length;
            const name = tr(lang, `nav.system.${k.view}` as Key);
            return (
              <a key={k.kind} className="system-card" href={systemHash({ view: connectionViewOf(k.kind) })} data-kind={k.kind}>
                <span className="system-card-head"><Icon d={k.icon} /><b>{name}</b></span>
                <ul>
                  {on.length ? on.slice(0, 4).map(c => <Line key={c.id} ok={c.health === "healthy"}>{connectionWords(c, lang)}</Line>)
                    : <li className="system-card-line system-quiet">{tr(lang, "system.card.none")}</li>}
                  {off > 0 && <li className="system-card-line system-quiet">{off === 1 ? tr(lang, "system.card.moreOne") : tr(lang, "system.card.more", { n: off })}</li>}
                </ul>
                <span className="system-card-go">{tr(lang, "system.card.open", { page: name })}</span>
              </a>
            );
          })}
          <a className="system-card" href={systemHash({ view: "machine" })} data-kind="machine">
            <span className="system-card-head"><Icon d={MACHINE_ICON} /><b>{tr(lang, "nav.system.machine")}</b></span>
            <ul>
              {update ? (
                <Line ok={update.state !== "error"}>
                  {[tr(lang, "system.version", { version: update.current }),
                    update.state === "available" && update.latest ? tr(lang, "system.version.available", { version: update.latest.version })
                      : update.state === "idle" && update.checkedAt ? tr(lang, "system.version.upToDate") : ""].filter(Boolean).join(" · ")}
                </Line>
              ) : systemChart && (
                <Line ok={systemChart.health === "healthy"}>{[tr(lang, "system.systemChart", { version: systemChart.version }), statusWord("health", systemChart.health, lang)].join(" · ")}</Line>
              )}
              <Line ok={doc.alert.status === "ready"}>{tr(lang, `system.alert.${doc.alert.status}` as Key, { provider: alertProvider })}</Line>
              <Line ok>{tr(lang, `system.repair.${doc.repair}` as Key)}</Line>
            </ul>
            <span className="system-card-go">{tr(lang, "system.card.open", { page: tr(lang, "nav.system.machine") })}</span>
          </a>
        </div>
      </section>

      <section className="system-section" aria-labelledby="system-runs">
        <h2 className="system-sec" id="system-runs">{tr(lang, "system.runs.heading")}</h2>
        <div className="system-runs">
          <Icon d={MACHINE_ICON} />
          <div className="system-todo-words">
            <b>{tr(lang, "system.runs.counts", { agents: objects.filter(o => o.kind === "agent").length, charts: releases.length, objects: objects.length })}</b>
            <small>{tr(lang, "system.runs.state", { works: objects.filter(o => o.health === "healthy").length, objects: objects.length, todo: doc.todo.length })}</small>
          </div>
          <a className="system-link" href={systemHash({ view: "objects" })}>{tr(lang, "system.runs.all")}</a>
        </div>
      </section>
    </>
  );
}
