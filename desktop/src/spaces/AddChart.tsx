// Adding a chart to a space: the charts that can go in it (its catalog, `GET /api/charts?space=`), then one chart's
// questions, its agreement and its install in that space.
//
// Routes served: `#spaces/<space>/add` and `#spaces/<space>/add/<chart id>` (SpacesRoute { view: "add", chart? }), and
// in a project (RFC 0029 §3) `#spaces/<space>/projects/<project>/add[/<chart id>]` (SpacesRoute { view: "add", project }).
// Props (props.ts AddChartProps): SpaceProps, and session (Session: the client and token, as ChartsPage uses them),
//   chart (the chart picked), undefined for the list; project (ProjectRow) when installing in a project: the catalog
//   of the project (its charts of scope `project`), and `project` next to `space` in every request of the install.
//
// The list says, for each chart of scope `space`, the role it brings (lead or member, the chart's `roles`), its
// summary, its agents, what it needs and why it cannot be added yet, all from the catalog's fields (`blocked`,
// `installed`, `removing`, `installable`, `off`): nothing is recomputed here. One chart is added by the Charts page's
// own drawer (ChartsPage.tsx `ChartAdd`) played for this space: the client names the space in every request
// (`spaceClient`), and the space's channel groups (the document's `spaces[].talk`) are offered beside what the chart
// makes; a group picked goes to the server once the need is bound (`POST /api/charts/answer { id, space, need, talk }`).
// Once done: the space's Team tab, read again. The example space shows the catalog and a chart, read only.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { addRows, spaceCatalogSource, spaceClient, spaceTalk, textOf, type AddRow, type SpaceCatalogSource, type SpaceChart, type TalkPick } from "@altasystem/ui-core";
import { spaceCatalogDemo } from "@altasystem/ui-core/testing";
import { spacesHash } from "../chrome/pages";
import type { Lang } from "../i18n/strings";
import { ChartAdd, type AddIn } from "../charts/ChartsPage";
import { chartsSource } from "../charts/source";
import { Frame } from "./frame";
import type { AddChartProps } from "./props";
import { refusalOf } from "./SpacesPage";
import { t } from "./strings-add";
import "./add.css";

const said = (x: unknown, lang: Lang) => textOf(x as never, lang);

/** Whether the server may install (`caps.install` of GET /api/game): without it the page shows, it adds nothing. */
function useInstallOn(p: AddChartProps): boolean | undefined {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    if (p.example || p.session.demo) { setOn(false); return; }
    let gone = false;
    p.session.client.game().then(g => { if (!gone) setOn((g as { caps?: { install?: boolean } })?.caps?.install !== false); }, () => { if (!gone) setOn(false); });
    return () => { gone = true; };
  }, [p.example, p.session]);
  return on;
}

/** The catalog of the space, read once. */
function useCatalog(source: SpaceCatalogSource, space: string, project?: string) {
  const [charts, setCharts] = useState<SpaceChart[]>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    setCharts(undefined); setError(undefined);
    source.catalog(space, project).then(c => { if (!gone) setCharts(c); }, e => { if (!gone) setError(e); });
    return () => { gone = true; };
  }, [source, space, project]);
  return { charts, error };
}

export function AddChart(p: AddChartProps) {
  const { lang, space, session, example, chart, project } = p;
  const source = useMemo<SpaceCatalogSource>(() => (example || session.demo ? spaceCatalogDemo() : spaceCatalogSource({ token: session.token })), [example, session]);
  const { charts, error } = useCatalog(source, space.id, project?.id);
  const rows = useMemo(() => (charts ? addRows(charts, space.id, project?.id) : undefined), [charts, space.id, project?.id]);
  const team = project ? spacesHash({ view: "project", space: space.id, project: project.id }) : spacesHash({ view: "space", space: space.id, tab: "team" });
  const list = spacesHash({ view: "add", space: space.id, ...(project ? { project: project.id } : {}) });
  const title = project ? t(lang, "project.title", { project: project.title }) : t(lang, "title", { space: space.title });
  const on = useInstallOn(p);
  // Shown only: the example space, or a server started without the right to install.
  const shown = example || on === false;
  const why = example ? t(lang, "demo") : on === false ? t(lang, "off") : undefined;
  if (chart && rows && on !== undefined) {
    const row = rows.find(r => r.id === chart);
    if (row && !row.not && !shown) return <AddOne {...p} chart={chart} row={row} catalog={source} />;
    return (
      <Frame id="space-add" wide={false}>
        <p className="eyebrow"><a className="spaces-back" href={list}>{title}</a></p>
        {why && <p className="notice" role="note" data-part="shown">{why}</p>}
        {row ? <ChartCard lang={lang} row={row} space={space.id} project={project?.id} full /> : <p className="notice" role="alert">{t(lang, project ? "project.missing" : "missing", { chart })}</p>}
        <p className="space-add-back"><a className="link" href={team}>{t(lang, project ? "project.back" : "back")}</a></p>
      </Frame>
    );
  }
  return (
    <Frame id="space-add">
      <p className="eyebrow"><a className="spaces-back" href={team}>{project ? project.title : space.title}</a></p>
      <h1>{title}</h1>
      <p className="lead">{t(lang, project ? "project.lead" : "lead")}</p>
      {why && <p className="notice" role="note" data-part="shown">{why}</p>}
      {!project && !space.instances.some(i => i.lead) && !space.mainLead && <p className="spaces-missing" data-part="lead-first">{t(lang, "leadFirst")}</p>}
      {error !== undefined ? <p className="notice" role="alert">{t(lang, "failed", { error: refusalOf(error, lang) })}</p>
        : !rows || on === undefined ? <p className="lead" aria-busy="true">{t(lang, "loading")}</p>
        : !rows.length ? <p className="notice" role="note">{t(lang, project ? "project.none" : "none")}</p>
        : <ul className="space-add-list">{rows.map(r => <li key={r.id} data-chart={r.id} data-addable={!r.not || undefined}><ChartCard lang={lang} row={r} space={space.id} project={project?.id} example={shown} /></li>)}</ul>}
    </Frame>
  );
}

/** A need's kind in words (alta-chart-extensions-0.2 §4a, NEED_KINDS); a kind this page does not know, as written. */
const KINDS = ["mind", "channel", "browser", "embeddings", "rerank", "database", "speech", "transcription"] as const;
const kindWord = (k: string, lang: Lang) => ((KINDS as readonly string[]).includes(k) ? t(lang, `kind.${k}` as `kind.${(typeof KINDS)[number]}`) : k);

/** Why a chart cannot be added now, in the catalog's words. */
function notWords(row: AddRow, lang: Lang, project?: string): string | undefined {
  const n = row.not;
  if (!n) return undefined;
  if (n.why === "installed") return t(lang, project ? "project.installed" : "not.installed", { version: n.version });
  if (n.why === "removing") return t(lang, "not.removing");
  if (n.why === "blocked") {
    if (n.reason === "RoleMissing") return t(lang, "not.RoleMissing", { roles: (n.roles ?? []).join(", ") });
    if (n.reason === "RoleTaken") return t(lang, "not.RoleTaken", { roles: (n.roles ?? []).join(", ") });
    if (n.reason === "ConnectionMissing") return t(lang, "not.ConnectionMissing", { servers: (n.servers ?? []).join(", ") });
    return t(lang, "not.blocked", { detail: n.detail ?? n.reason });
  }
  return n.text ? said(n.text, lang) : n.detail ?? t(lang, "not.off");
}

/** One chart of the catalog of the space: its role, its words, its agents, what it needs, why not yet, its link. */
function ChartCard({ lang, row, space, project, example, full }: { lang: Lang; row: AddRow; space: string; project?: string; example?: boolean; full?: boolean }) {
  const not = notWords(row, lang, project);
  const href = spacesHash({ view: "add", space, chart: row.id, ...(project ? { project } : {}) });
  const Title = full ? "h1" : "h2";
  return (
    <article className="space-add-card" data-role={row.role}>
      <header className="space-add-head">
        <Title className="space-add-title">{said(row.title, lang)}</Title>
        {/* A chart made for a project holds no role in the space (RFC 0029 §3). */}
        {!project && (
          <span className="space-member-role" data-lead={row.role === "lead" || undefined} data-part="role">
            {t(lang, row.onMain ? "role.main" : row.role === "lead" ? "role.lead" : "role.member")}
            {row.roles.some(r => r !== "lead") ? ` · ${t(lang, "role.words", { roles: row.roles.filter(r => r !== "lead").join(", ") })}` : ""}
          </span>
        )}
      </header>
      {row.summary && <p className="space-add-summary">{said(row.summary, lang)}</p>}
      {row.onMain && <p className="space-add-summary" data-part="main-note">{t(lang, "main.note")}</p>}
      <dl className="spaces-rows">
        {row.agents.length > 0 && <div><dt>{t(lang, "agents")}</dt><dd>{row.agents.map(a => said(a.name, lang)).join(", ")}</dd></div>}
        {row.needs.length > 0 && <div data-part="needs"><dt>{t(lang, "needs")}</dt><dd>{row.needs.map(n => `${kindWord(n.kind, lang)}${n.label ? ` · ${said(n.label, lang)}` : ""}`).join(lang === "fr" ? " ; " : "; ")}</dd></div>}
        {full && row.services.length > 0 && <div><dt>{t(lang, "services")}</dt><dd>{row.services.map(s => s.name).join(", ")}</dd></div>}
        {row.comesWith.length > 0 && <div><dt>{t(lang, "comesWith")}</dt><dd>{row.comesWith.join(", ")}</dd></div>}
      </dl>
      {not && <p className="spaces-missing" data-part="not" data-why={row.not?.why === "blocked" ? row.not.reason : row.not?.why}>{not}</p>}
      {!full && (
        <p className="space-add-acts">
          {!row.not && !example
            ? <a className="spaces-button spaces-primary space-add-open" href={href}>{t(lang, project ? "project.open" : "open")}</a>
            : <a className="spaces-link" href={href}>{t(lang, "see")}</a>}
          <span className="spaces-muted">{row.id} · {row.version}</span>
        </p>
      )}
    </article>
  );
}

/** One chart added to the space: the Charts page's drawer, played for this space. */
function AddOne({ lang, space, session, system, go, refresh, chart, row, catalog, project }: AddChartProps & { chart: string; row: AddRow; catalog: SpaceCatalogSource }) {
  const systemSource = useMemo(() => chartsSource(session), [session]);
  const groups = useMemo(() => spaceTalk(system, space.id), [system, space.id]);
  const channels = row.needs.filter(n => n.kind === "channel");
  const offer = groups.length > 0 && channels.length > 0;
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [heard, setHeard] = useState<Record<string, string>>({});
  const picksRef = useRef<TalkPick[]>([]);
  picksRef.current = Object.entries(picks).flatMap(([need, talk]) => {
    const g = groups.find(x => x.id === talk);
    return g ? [{ chart, need, talk, provider: g.provider }] : [];
  });
  const made = useMemo(() => (offer ? document.createElement("div") : undefined), [offer]);
  const into = useMemo<AddIn>(() => ({
    space: space.id, title: project ? project.title : space.title, close: spacesHash({ view: "add", space: space.id, ...(project ? { project: project.id } : {}) }),
    charts: () => catalog.catalog(space.id, project?.id),
    client: spaceClient(session.client, space.id, {
      token: () => session.token ?? "",
      ...(project ? { project: project.id } : {}),
      talk: () => picksRef.current,
      said: (pk, e) => setHeard(h => ({ ...h, [pk.need]: e ? t(lang, "talk.refused", { error: refusalOf(e, lang) }) : t(lang, "talk.sent", { group: groups.find(g => g.id === pk.talk)?.title ?? pk.talk }) })),
    }),
    added: refresh,
    done: () => { refresh(); go(project ? spacesHash({ view: "project", space: space.id, project: project.id }) : spacesHash({ view: "space", space: space.id, tab: "team" })); },
    ...(made ? { made } : {}),
    // The drawer is made once for this chart and space: the words of a refusal follow the language it was opened in.
  }), [space.id, space.title, session, catalog, made, project]);
  return (
    <>
      <ChartAdd session={session} lang={lang} source={systemSource} example={false} chart={chart} into={into} />
      {made && createPortal(
        <section className="space-add-talk" aria-label={t(lang, "talk.title")} data-part="talk">
          <p className="spaces-label">{t(lang, "talk.title")}</p>
          <p className="spaces-hint">{t(lang, "talk.lead")}</p>
          {channels.map(n => (
            <fieldset key={n.need} className="spaces-field spaces-choice" data-need={n.need}>
              <legend className="spaces-hint">{kindWord(n.kind, lang)}{n.label ? ` · ${said(n.label, lang)}` : ""}</legend>
              <label><input type="radio" name={`talk-${n.need}`} checked={!picks[n.need]} onChange={() => setPicks(x => { const { [n.need]: _, ...rest } = x; return rest; })} /> {t(lang, "talk.auto")}</label>
              {groups.map(g => (
                <label key={g.id}><input type="radio" name={`talk-${n.need}`} value={g.id} checked={picks[n.need] === g.id} onChange={() => setPicks(x => ({ ...x, [n.need]: g.id }))} /> {g.title} <span className="spaces-muted">· {g.provider}</span></label>
              ))}
              {heard[n.need] && <p className="spaces-hint" role="status">{heard[n.need]}</p>}
            </fieldset>
          ))}
        </section>, made)}
    </>
  );
}
