// The page of one instance of a space: its agents, values, flows and runs, the documents it wrote (by kind), the
// decisions that wait, its threads. Built only from what the protocol gives for any chart. When the chart declares
// tabs of its own (`views`, extensions["alta.os"], docs/standards/alta-os-extension-0.1.md, served checked by
// GET /api/charts), a tab bar shows the common tab first, then one tab per view; each section of a view is drawn
// generically from the same routes (spaces-views.ts of the UI library). Nothing here names a chart.
//
// Routes served: `#spaces/<space>/agents/<chart id>` and `…/<chart id>/<view id>` (SpacesRoute { view: "instance" }).
// Props (props.ts InstanceProps): SpaceProps, and chart (the chart id of the address), instance (InstanceRow: chart,
//   version, sync, health, roles, lead, agents), undefined when the space has no such chart.
// Reads (each section on its own; a section not read says so):
//   the queue (source.decisions(space): the decisions whose `space` and `chart` are this instance's, each linked to its
//   address in the tab Decisions); the flows (GET /api/flows: those whose `space` and `chart` say so, linked to the
//   Flows page); the documents (GET …/documents?by=<chart>, grouped by kind, linked to their address in the tab
//   Knowledge); the threads (GET /api/threads?space=: those it opened or answered; the section shows when there are some, or when the
//   space's threads are paused; POST /api/threads/<id>/stop and /api/threads/pause); its
//   values (GET /api/charts?space= and /api/charts/history?id=&space=). A value of an instance of a space and its
//   removal are changed where the Charts page changes them, at addresses that carry the space (chartsHash).
// Words: strings-instance.ts. It may use frame.tsx (Frame, Back) to look like the other pages of spaces.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AltaError, chartDetailOf, spaceClient, documentsByKind, fullDate, instanceDecisions, instanceFlows, instanceTabs, kindTitle, sectionDecisions, sectionDocuments, sectionFlows, sectionValues, sideOf, stateWord,
  statusWord, threadLine, threadsOfChart, viewOf, whenWords,
  type ChartDetail, type Decision, type Decisions, type DetailSetting, type DocumentRow, type KnowledgeTitles, type FlowsIndex, type FlowSummary, type ListedChart, type OsSection, type OsView, type SectionFlow, type InstanceSource, type ThreadsList,
} from "@altasystem/ui-core";
import { chartsHash, flowsHash, spacesHash } from "../chrome/pages";
import { Preferences } from "../charts/Preferences";
import { textIn, type Lang } from "../i18n/strings";
import { Frame } from "./frame";
import { takeToken } from "../journey/session";
import type { InstanceProps } from "./props";
import { t } from "./strings-instance";
import { InstanceTodos } from "./SpacePage";
import { instanceSourceOf } from "./instance-source";
import "./sections.css";

/** What the server said when it refused or failed, as written (its `error`, then its problems). */
function refusedWords(e: unknown, lang: Lang): string {
  const err = e instanceof AltaError ? e : undefined;
  return t(lang, "refused", { error: err ? [err.code, ...(err.problems ?? [])].join(" · ") : String(e) });
}

/** A section's read: undefined while reading, the server's refusal, or what it answered. */
type Read<T> = { ok: T } | { error: unknown } | undefined;
function useRead<T>(f: () => Promise<T>, deps: unknown[]): Read<T> {
  const [r, setR] = useState<Read<T>>();
  useEffect(() => {
    let gone = false;
    setR(undefined);
    f().then(ok => { if (!gone) setR({ ok }); }, error => { if (!gone) setR({ error }); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return r;
}

function Section<T>({ lang, title, part, read, children }: { lang: Lang; title: string; part: string; read: Read<T>; children(x: T): ReactNode }) {
  return (
    <section className="instance-section" data-part={part} aria-label={title}>
      <h2 className="spaces-section">{title}</h2>
      {read === undefined ? <p aria-busy="true">{t(lang, "loading")}</p>
        : "error" in read ? <p className="spaces-refused" role="alert">{t(lang, "failed", { error: refusedWords(read.error, lang) })}</p>
        : children(read.ok)}
    </section>
  );
}

export function InstancePage({ lang, source, space, system, example, chart, instance, tab, client: base }: InstanceProps) {
  const client = useMemo(() => base && spaceClient(base, space.id, { token: () => takeToken() }), [base, space.id]);
  const more = instanceSourceOf(source);
  const queue = useRead(() => source.decisions(space.id), [source, space.id]);
  const flows = useRead(() => more.flows(), [more]);
  const docs = useRead(() => source.documentPage(space.id, { by: chart, n: 20 }), [source, space.id, chart]);
  // Read again after a gesture, the rows shown meanwhile.
  const [moved, setMoved] = useState(0);
  // Agents that never spoke to each other have nothing to show: no empty section. A pause of the space is always told,
  // with what resumes it; a list not read says so.
  const [threads, setThreads] = useState<Read<ThreadsList>>();
  useEffect(() => { setThreads(undefined); }, [source, space.id]);
  useEffect(() => {
    let gone = false;
    source.threads(space.id, { n: 200 }).then(ok => { if (!gone) setThreads({ ok }); }, error => { if (!gone) setThreads({ error }); });
    return () => { gone = true; };
  }, [source, space.id, moved]);
  const spoke = threads !== undefined && ("error" in threads || threads.ok.counts.paused || threadsOfChart(threads.ok, chart).length > 0);
  // Read again when the instance changed, never each time the window reads the machine's document: the tabs stay.
  const release = useRead<{ listed: ListedChart; history: Awaited<ReturnType<InstanceSource["history"]>> } | null>(async () => {
    const listed = (await more.charts(space.id)).find(c => c.id === chart);
    return listed ? { listed, history: await more.history(chart, space.id) } : null;
  }, [more, space.id, chart, instance?.version, instance?.sync]);
  const detail = useMemo<Read<ChartDetail | null>>(() => (release && "ok" in release ? { ok: release.ok && chartDetailOf(release.ok.listed, system, release.ok.history) } : release), [release, system]);
  const listed = release && "ok" in release ? release.ok?.listed : undefined;

  const back = <p className="eyebrow"><a className="spaces-back" href={spacesHash({ view: "space", space: space.id, tab: "team" })}>{space.title}</a></p>;
  if (!instance) {
    return (
      <Frame id="space-instance">
        {back}
        <h1>{chart}</h1>
        <p className="notice" role="alert" data-part="missing">{t(lang, "missing", { space: space.id, chart })}</p>
      </Frame>
    );
  }
  const title = detail && "ok" in detail && detail.ok ? textIn(detail.ok.title, lang) : chart;
  const role = instance.lead ? t(lang, "role.lead") : t(lang, "role.member");
  const agents = instance.agents.map(a => textIn(a.title, lang)).join(", ") || chart;
  return (
    <Frame id="space-instance">
      {back}
      <header className="instance-head" data-chart={chart}>
        <div>
          <h1 data-part="title">{title}</h1>
          <p className="instance-line">
            <span data-part="role">{role}{instance.roles.filter(r => r !== "lead").length ? ` · ${t(lang, "role.roles", { roles: instance.roles.filter(r => r !== "lead").join(", ") })}` : ""}</span>
            <span data-part="agents">{t(lang, "agents", { agents })}</span>
            <span>{t(lang, "chart", { chart })} · {t(lang, "version", { version: instance.version })}</span>
            <span data-part="health"><span className="spaces-dot" data-health={instance.health} aria-hidden="true" />{statusWord("health", instance.health, lang)}</span>
          </p>
          <InstanceTodos lang={lang} todos={instance.todos} resume />
        </div>
      </header>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      <Tabs lang={lang} space={space.id} chart={chart} listed={listed} tab={tab}>
        {view => view
          ? <View lang={lang} space={space.id} chart={chart} view={view} named={listed?.viewFlows} example={example} source={source} queue={queue} flows={flows} detail={detail} />
          : overview()}
      </Tabs>
    </Frame>
  );

  function overview() {
    return (
      <div className="instance-grid">
        <div className="instance-col">
          <Section lang={lang} title={t(lang, "waits.title")} part="waits" read={queue}>
            {q => <Waits lang={lang} space={space.id} rows={instanceDecisions(q, space.id, chart)} />}
          </Section>
          <Section lang={lang} title={t(lang, "work.title")} part="work" read={flows}>
            {index => <Work lang={lang} rows={instanceFlows(index, space.id, chart)} />}
          </Section>
          <Section lang={lang} title={t(lang, "docs.title")} part="documents" read={docs}>
            {p => <Documents lang={lang} space={space.id} rows={p.rows} titles={p.titles} />}
          </Section>
        </div>
        <div className="instance-col">
          {!example && client && <Preferences client={client} chart={chart} lang={lang} />}
          {spoke && <Section lang={lang} title={t(lang, "threads.title")} part="threads" read={threads}>
            {list => <Threads lang={lang} space={space} chart={chart} list={list} more={more} example={example} changed={() => setMoved(n => n + 1)} />}
          </Section>}
          <Section lang={lang} title={t(lang, "settings.title")} part="settings" read={detail}>
            {d => !d || d.settings.length === 0 ? <p>{t(lang, "settings.none")}</p> : (
              <>
                <p className="instance-small">{t(lang, "settings.note")}</p>
                <dl className="spaces-rows">
                  {d.settings.map(s => <div key={s.id} data-setting={s.id}><dt>{textIn(s.label, lang)}</dt><dd>{textIn(s.value, lang)}{!example && s.valueId && <> <a data-change={s.valueId} href={chartsHash({ chart, act: "change", value: s.valueId, space: space.id })}>{t(lang, "settings.change")}</a></>}</dd></div>)}
                </dl>
              </>
            )}
          </Section>
          {!example && instance && listed?.update && listed.update !== "pinned" && <p className="instance-small"><a data-update={listed.update} href={chartsHash({ chart, act: "update", space: space.id })}>{t(lang, "update", { to: listed.version })}</a></p>}
          {!example && instance && <p className="instance-small"><a data-remove={chart} href={chartsHash({ chart, act: "remove", space: space.id })}>{t(lang, "remove")}</a></p>}
        </div>
      </div>
    );
  }
}

function Waits({ lang, space, rows }: { lang: Lang; space: string; rows: Decision[] }) {
  if (!rows.length) return <p>{t(lang, "waits.none")}</p>;
  return (
    <ul className="instance-rows">
      {rows.map(d => (
        <li key={d.id} data-decision={d.id}>
          <span className="instance-main">
            <a href={spacesHash({ view: "space", space, tab: "decisions", decision: d.id })}>{textIn(d.title, lang)}</a>
            {d.subject && <span className="instance-small">{d.subject}</span>}
          </span>
          <span className="instance-side" title={fullDate(d.since, lang)}>{whenWords(d.since, Date.now(), lang)}</span>
        </li>
      ))}
    </ul>
  );
}

function Work({ lang, rows }: { lang: Lang; rows: FlowSummary[] }) {
  if (!rows.length) return <p>{t(lang, "work.none")}</p>;
  const runs = (n: number) => (n === 0 ? t(lang, "work.runs.none") : n === 1 ? t(lang, "work.runs.one") : t(lang, "work.runs.many", { n }));
  return (
    <ul className="instance-rows">
      {rows.map(f => {
        const id = f.key ?? f.id;
        return (
          <li key={id} data-flow={id}>
            <span className="instance-main">
              <a href={flowsHash({ flow: id })}>{textIn(f.title, lang)}</a>
              {f.last
                ? <a className="instance-small" href={flowsHash({ flow: id, run: f.last.id })}>{t(lang, "work.last", { state: stateWord(f.last.state, lang, "run"), when: whenWords(f.last.startedAt, Date.now(), lang) })}</a>
                : null}
              {f.runs.asking > 0 && <span className="instance-small">{t(lang, "work.asking", { n: f.runs.asking })}</span>}
            </span>
            <span className="instance-side">{runs(f.runs.total)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Documents({ lang, space, rows, titles }: { lang: Lang; space: string; rows: DocumentRow[]; titles: KnowledgeTitles }) {
  if (!rows.length) return <p>{t(lang, "docs.none")}</p>;
  return (
    <>
      {documentsByKind(rows).map(g => (
        <div key={g.kind} data-kind={g.kind}>
          <h3 className="instance-kind">{kindTitle(g.kind, titles, lang)}</h3>
          <ul className="instance-rows">
            {g.rows.map(r => (
              <li key={r.id} data-document={r.id}>
                <span className="instance-main"><a href={spacesHash({ view: "space", space, tab: "knowledge", doc: r.id })}>{r.title}</a></span>
                <span className="instance-side" title={fullDate(r.at, lang)}>{whenWords(r.at, Date.now(), lang)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

/** The threads of an instance: each with its state, one that waits with Stop; the space's threads paused or resumed. */
function Threads({ lang, space, chart, list, more, example, changed }: {
  lang: Lang; space: InstanceProps["space"]; chart: string; list: ThreadsList; more: InstanceSource; example: boolean; changed(): void;
}) {
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<unknown>();
  const act = async (f: () => Promise<unknown>) => {
    setBusy(true); setRefused(undefined);
    try { await f(); changed(); } catch (e) { setRefused(e); } finally { setBusy(false); }
  };
  const rows = threadsOfChart(list, chart);
  const { paused } = list.counts;
  return (
    <>
      <div className="instance-threads-state">
        {paused && <span className="instance-small" data-part="threads-state">{t(lang, "threads.paused")}</span>}
        <button type="button" className="spaces-link" data-part={paused ? "resume" : "pause"} disabled={example || busy} onClick={() => void act(() => more.pause(space.id, !paused))}>{t(lang, paused ? "threads.resume" : "threads.pause")}</button>
      </div>
      {refused !== undefined && <p className="spaces-refused" role="alert" data-part="refused">{refusedWords(refused, lang)}</p>}
      {rows.length > 0 && (
        <ul className="instance-rows">
          {rows.map(th => {
            const l = threadLine(th);
            const other = th.from.chart === chart ? th.to : th.from;
            return (
              <li key={th.id} data-thread={th.id}>
                <span className="instance-main">
                  <span className="spaces-subject">{th.subject}</span>
                  <span className="instance-small">{t(lang, "threads.with", { name: textIn(sideOf(space.instances, other).name, lang) })} · {t(lang, "threads.turns", { n: l.turns, limit: l.limit })}</span>
                </span>
                {l.state === "waiting" && <button type="button" className="spaces-link" data-part="stop" aria-label={t(lang, "threads.stopOne", { subject: th.subject })} disabled={example || busy} onClick={() => void act(() => more.stop(th.id))}>{t(lang, "threads.stop")}</button>}
                <span className="spaces-state" data-state={l.result ?? l.state}>{l.result ? t(lang, `threads.result.${l.result}` as const) : t(lang, "threads.waiting")}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/**
 * The tab bar of the page, as the space's page draws its tabs: the common tab, then one per view the chart declares, in
 * order. Without views (or while the release is read), no bar: the common tab alone. An address naming a view the chart
 * does not declare shows the common tab.
 */
function Tabs({ lang, space, chart, listed, tab, children }: { lang: Lang; space: string; chart: string; listed?: ListedChart; tab?: string; children(view: OsView | undefined): ReactNode }) {
  const tabs = instanceTabs(listed);
  const view = viewOf(listed, tab);
  if (!tabs.length) return <>{children(undefined)}</>;
  return (
    <>
      <nav className="flows-tabs space-tabs instance-tabs" aria-label={t(lang, "tabs")}>
        {tabs.map(x => (
          <a key={x.id ?? ""} className="flows-tab" role="tab" aria-selected={(view?.id ?? undefined) === x.id} data-tab={x.id ?? "overview"}
            href={spacesHash({ view: "instance", space, chart, ...(x.id ? { tab: x.id } : {}) })}>
            {x.title ? textIn(x.title, lang) : t(lang, "tab.overview")}
          </a>
        ))}
      </nav>
      <div className="instance-body" role="tabpanel" data-tab={view?.id ?? "overview"}>{children(view)}</div>
    </>
  );
}

/** One view of the chart: its lead, then its sections in order, each drawn from what the routes answer. */
type Named = ListedChart["viewFlows"];
function View({ lang, space, chart, view, named, example, source, queue, flows, detail }: {
  lang: Lang; space: string; chart: string; view: OsView; named?: Named; example: boolean; source: InstanceProps["source"];
  queue: Read<Decisions | null>; flows: Read<FlowsIndex>; detail: Read<ChartDetail | null>;
}) {
  return (
    <div className="instance-view" data-view={view.id}>
      {view.lead && <p className="lead instance-lead">{textIn(view.lead, lang)}</p>}
      <div className="instance-view-sections">
        {view.sections.map((sec, i) => <ViewSection key={i} lang={lang} space={space} chart={chart} section={sec} named={named} example={example} source={source} queue={queue} flows={flows} detail={detail} />)}
      </div>
    </div>
  );
}

function ViewSection({ lang, space, chart, section, named, example, source, queue, flows, detail }: {
  named?: Named;
  lang: Lang; space: string; chart: string; section: OsSection; example: boolean; source: InstanceProps["source"];
  queue: Read<Decisions | null>; flows: Read<FlowsIndex>; detail: Read<ChartDetail | null>;
}) {
  const title = textIn(section.title, lang);
  if (section.kind === "documents") return <ViewDocuments lang={lang} space={space} chart={chart} title={title} kinds={section.kinds} source={source} />;
  if (section.kind === "flows") {
    return <Section lang={lang} title={title} part="view-flows" read={flows}>{index => <ViewFlows lang={lang} space={space} chart={chart} named={named} example={example} rows={sectionFlows(index, space, chart, section.flows)} />}</Section>;
  }
  if (section.kind === "decisions") {
    return <Section lang={lang} title={title} part="view-decisions" read={queue}>{q => { const rows = sectionDecisions(q, space, chart, section.flows); return rows.length ? <Waits lang={lang} space={space} rows={rows} /> : <p>{t(lang, "view.waits.none")}</p>; }}</Section>;
  }
  return <Section lang={lang} title={title} part="view-values" read={detail}>{d => <ViewValues lang={lang} space={space} chart={chart} example={example} rows={sectionValues(d?.settings, section.values)} />}</Section>;
}

/** A section `documents`: each kind read on its own (the route's filter `kind`, at most 20 rows each), then merged. */
function ViewDocuments({ lang, space, chart, title, kinds, source }: { lang: Lang; space: string; chart: string; title: string; kinds: string[]; source: InstanceProps["source"] }) {
  const key = kinds.join(",");
  const read = useRead(async () => {
    const pages = await Promise.all(kinds.map(k => source.documentPage(space, { by: chart, kind: `${chart}.${k}`, n: 20 })));
    return { rows: sectionDocuments(pages.flatMap(x => x.rows), chart, kinds), titles: pages[0]?.titles };
  }, [source, space, chart, key]);
  return (
    <Section lang={lang} title={title} part="view-documents" read={read}>
      {({ rows, titles }) => !rows.length || !titles ? <p>{t(lang, "view.docs.none")}</p> : (
        <ul className="instance-rows">
          {rows.map(r => (
            <li key={r.id} data-document={r.id} data-kind={r.kind}>
              <span className="instance-main">
                <a href={spacesHash({ view: "space", space, tab: "knowledge", doc: r.id })}>{r.title}</a>
                <span className="instance-small">{kindTitle(r.kind, titles, lang)}</span>
              </span>
              <span className="instance-side" title={fullDate(r.at, lang)}>{whenWords(r.at, Date.now(), lang)}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

/** The flows of a section. A flow the machine does not list is named by its chart (`viewFlows`): its title, and the value
 *  that turns it on, with the way to change it; else its id. */
function ViewFlows({ lang, space, chart, named, example, rows }: { lang: Lang; space: string; chart: string; named?: Named; example: boolean; rows: SectionFlow[] }) {
  const runs = (n: number) => (n === 0 ? t(lang, "view.flows.idle") : n === 1 ? t(lang, "work.runs.one") : t(lang, "work.runs.many", { n }));
  return (
    <ul className="instance-rows">
      {rows.map(({ id, key, flow: f }) => (
        <li key={id} data-flow={key} data-present={f ? "yes" : "no"}>
          <span className="instance-main">
            {f ? <a href={flowsHash({ flow: key })}>{textIn(f.title, lang)}</a> : <span>{named?.[id]?.title ? textIn(named[id].title!, lang) : id}</span>}
            {f?.last && <a className="instance-small" href={flowsHash({ flow: key, run: f.last.id })}>{t(lang, "work.last", { state: stateWord(f.last.state, lang, "run"), when: whenWords(f.last.startedAt, Date.now(), lang) })}</a>}
            {f && f.runs.asking > 0 && <span className="instance-small">{t(lang, "work.asking", { n: f.runs.asking })}</span>}
          </span>
          <span className="instance-side">{f ? runs(f.runs.total) : named?.[id]?.value
            ? <>{t(lang, "view.flows.off")}{!example && <> <a data-change={named[id].value} href={chartsHash({ chart, act: "change", value: named[id].value!, space })}>{t(lang, "view.flows.turnOn")}</a></>}</>
            : t(lang, "view.flows.missing")}</span>
        </li>
      ))}
    </ul>
  );
}

function ViewValues({ lang, space, chart, example, rows }: { lang: Lang; space: string; chart: string; example: boolean; rows: DetailSetting[] }) {
  if (!rows.length) return <p>{t(lang, "view.values.none")}</p>;
  return (
    <dl className="spaces-rows">
      {rows.map(s => (
        <div key={s.id} data-setting={s.id}>
          <dt>{textIn(s.label, lang)}</dt>
          <dd>{textIn(s.value, lang)}{!example && s.valueId && <> <a data-change={s.valueId} href={chartsHash({ chart, act: "change", value: s.valueId, space })}>{t(lang, "settings.change")}</a></>}</dd>
        </div>
      ))}
    </dl>
  );
}
