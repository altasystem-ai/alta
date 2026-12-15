// The page of one instance of a space: its agents, values, flows and runs, the documents it wrote (by kind), the
// decisions that wait, its threads. Built only from what the protocol gives for any chart.
//
// Routes served: `#spaces/<space>/agents/<chart id>` (SpacesRoute { view: "instance" }).
// Props (props.ts InstanceProps): SpaceProps, and chart (the chart id of the address), instance (InstanceRow: chart,
//   version, sync, health, roles, lead, agents), undefined when the space has no such chart.
// Reads (each section on its own; a section not read says so):
//   the queue (source.decisions(space): the decisions whose `space` and `chart` are this instance's, each linked to its
//   address in the tab Decisions); the flows (GET /api/flows: those whose `space` and `chart` say so, linked to the
//   Flows page); the documents (GET …/documents?by=<chart>, grouped by kind, linked to their address in the tab
//   Knowledge); the threads (GET /api/threads?space=: those it opened or answered, linked into the tab Threads); its
//   values (GET /api/charts?space= and /api/charts/history?id=&space=). A value of an instance of a space and its
//   removal are changed where the Charts page changes them, at addresses that carry the space (chartsHash).
// Words: strings-instance.ts. It may use frame.tsx (Frame, Back) to look like the other pages of spaces.
import { useEffect, useState, type ReactNode } from "react";
import {
  chartDetailOf, documentsByKind, fullDate, instanceDecisions, instanceFlows, kindWord, sideOf, stateWord, statusWord, threadLine, threadsOfChart, whenWords,
  type ChartDetail, type Decision, type DocumentRow, type FlowSummary, type Thread,
} from "@altasystem/ui-core";
import { chartsHash, flowsHash, spacesHash } from "../chrome/pages";
import { textIn, type Lang } from "../i18n/strings";
import { Frame } from "./frame";
import type { InstanceProps } from "./props";
import { t } from "./strings-instance";
import { t as tt } from "./strings-threads";
import { refusedWords } from "./ThreadsTab";
import { InstanceTodos } from "./SpacePage";
import { threadsSourceOf } from "./threads-source";
import "./threads.css";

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
      <h2 className="threads-section">{title}</h2>
      {read === undefined ? <p aria-busy="true">{t(lang, "loading")}</p>
        : "error" in read ? <p className="spaces-refused" role="alert">{t(lang, "failed", { error: refusedWords(read.error, lang) })}</p>
        : children(read.ok)}
    </section>
  );
}

export function InstancePage({ lang, source, space, system, example, chart, instance }: InstanceProps) {
  const more = threadsSourceOf(source);
  const queue = useRead(() => source.decisions(space.id), [source, space.id]);
  const flows = useRead(() => more.flows(), [more]);
  const docs = useRead(() => source.documents(space.id, { by: chart, n: 20 }), [source, space.id, chart]);
  const threads = useRead(() => source.threads(space.id, { n: 200 }), [source, space.id]);
  const detail = useRead<ChartDetail | null>(async () => {
    const listed = (await more.charts(space.id)).find(c => c.id === chart);
    if (!listed) return null;
    return chartDetailOf(listed, system, await more.history(chart, space.id));
  }, [more, space.id, chart, system]);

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
          <InstanceTodos lang={lang} todos={instance.todos} />
        </div>
      </header>
      {example && <p className="notice" role="note">{t(lang, "example")}</p>}
      <div className="instance-grid">
        <div className="instance-col">
          <Section lang={lang} title={t(lang, "waits.title")} part="waits" read={queue}>
            {q => <Waits lang={lang} space={space.id} rows={instanceDecisions(q, space.id, chart)} />}
          </Section>
          <Section lang={lang} title={t(lang, "work.title")} part="work" read={flows}>
            {index => <Work lang={lang} rows={instanceFlows(index, space.id, chart)} />}
          </Section>
          <Section lang={lang} title={t(lang, "docs.title")} part="documents" read={docs}>
            {rows => <Documents lang={lang} space={space.id} chart={chart} rows={rows} />}
          </Section>
        </div>
        <div className="instance-col">
          <Section lang={lang} title={t(lang, "threads.title")} part="threads" read={threads}>
            {list => <Threads lang={lang} space={space} chart={chart} rows={threadsOfChart(list, chart)} />}
          </Section>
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
          {!example && instance && <p className="instance-small"><a data-remove={chart} href={chartsHash({ chart, act: "remove", space: space.id })}>{t(lang, "remove")}</a></p>}
        </div>
      </div>
    </Frame>
  );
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

function Documents({ lang, space, chart, rows }: { lang: Lang; space: string; chart: string; rows: DocumentRow[] }) {
  if (!rows.length) return <p>{t(lang, "docs.none")}</p>;
  return (
    <>
      {documentsByKind(rows).map(g => (
        <div key={g.kind} data-kind={g.kind}>
          <h3 className="instance-kind">{kindWord(g.kind, chart)}</h3>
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

function Threads({ lang, space, chart, rows }: { lang: Lang; space: InstanceProps["space"]; chart: string; rows: Thread[] }) {
  const all = <p><a className="link" href={spacesHash({ view: "space", space: space.id, tab: "threads" })}>{t(lang, "threads.all")}</a></p>;
  if (!rows.length) return <><p>{t(lang, "threads.none")}</p>{all}</>;
  return (
    <>
      <ul className="instance-rows">
        {rows.map(th => {
          const l = threadLine(th);
          const other = th.from.chart === chart ? th.to : th.from;
          return (
            <li key={th.id} data-thread={th.id}>
              <span className="instance-main">
                <a href={spacesHash({ view: "space", space: space.id, tab: "threads", thread: th.id })}>{th.subject}</a>
                <span className="instance-small">{t(lang, "threads.with", { name: textIn(sideOf(space.instances, other).name, lang) })} · {tt(lang, "turns", { n: l.turns, limit: l.limit })}</span>
              </span>
              <span className="threads-state" data-state={l.result ?? l.state}>{l.result ? tt(lang, `result.${l.result}` as const) : tt(lang, "group.waiting")}</span>
            </li>
          );
        })}
      </ul>
      {all}
    </>
  );
}
