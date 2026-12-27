// The Flows screen: the flows on this Mac (each a sequence of steps done by an agent, a script or a person), their
// runs, a flow drawn as a graph, a run on the same graph coloured by its state, and the engine's own page of a run.
// The UI library gives the pieces (docs/ui/COMPONENTS.md §20 of Alta OS): <alta-flow-list>, <alta-flow-header>,
// <alta-run-list>, <alta-run-header>, <alta-flow-step> (the panel on the right), <alta-flow-start> (here in a dialog);
// the page composes them, draws the graph with React Flow from the library's layout (./FlowCanvas.tsx) and follows the
// address (chrome/pages.ts: #flows, #flows/<flow>[/graph], #flows/<flow>/runs/<run>[/engine | /step/<key>]).
//
// It reads Alta OS's server (GET /api/flows…, `flowsSource`); a server without the routes (404) and the demo show the
// library's example flows instead, and the page says so. A machine with no flow gets what a flow is and how to add one
// (./FlowsEmpty.tsx) instead of the list.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flowGraph, flowKeyOf, flowsLiveOrDemo, flowsSource, t, textIn, type FlowDetail, type FlowsIndex, type FlowsSource, type RunDetail } from "@altasystem/ui-core";
import { stepDecisionId } from "@alta/core/decisions/queue";
import { flowsDemo } from "@altasystem/ui-core/testing";
import type { Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";
import { decisionsHash, flowsHash, spacesHash, type FlowsRoute } from "../chrome/pages";
import { AltaElement } from "./AltaElement";
import { FlowCanvas } from "./FlowCanvas";
import { FlowsEmpty } from "./FlowsEmpty";

type Go = (r: Partial<FlowsRoute>) => void;
type Refreshable = HTMLElement & { refresh(): Promise<void>; detail?: RunDetail };
const go: Go = r => { location.hash = flowsHash(r); };

/** The source of the page: the server (or the demo while it has no flows routes), the demo in the demo. */
export function flowsSourceOf(session: Session, said: (mode: "live" | "demo") => void): FlowsSource {
  return session.demo ? flowsDemo() : flowsLiveOrDemo(flowsSource({ token: session.token }), flowsDemo(), said);
}

export function FlowsPage({ session, lang, route, space, spaces }: { session: Session; lang: Lang; route: FlowsRoute; /** The workspace shown. */ space: string; spaces?: Record<string, string> }) {
  const [example, setExample] = useState(session.demo);
  const source = useMemo(() => flowsSourceOf(session, m => setExample(m === "demo")), [session]);
  const [index, setIndex] = useState<FlowsIndex>();
  const [seen, setSeen] = useState(0);
  // Read again after an action (a run started, an answer given): the lists and headers are drawn again.
  const changed = useCallback(() => setSeen(n => n + 1), []);
  useEffect(() => { source.index().then(setIndex, () => {}); }, [source, seen]);
  const [starting, setStarting] = useState<string>();

  const notice = (example || index?.demo) && <p className="notice flows-notice" role="note">{tr(lang, "flows.demo")}</p>;
  const startFlow = useCallback((flow?: string) => { if (flow) setStarting(flow); }, []);
  // No flow on the machine (the real list, not the example): what a flow is and how to add one, instead of the list.
  const empty = !!index && !index.demo && !example && index.flows.length === 0;

  let view;
  if (!route.flow) {
    view = (
      <div className="page page-wide flows-list">
        <h1>{tr(lang, "flows.title")}</h1>
        <p className="lead">{tr(lang, "flows.lead")}</p>
        {notice}
        {empty ? <FlowsEmpty lang={lang} /> : <AltaElement key={seen} tag="alta-flow-list" className="flows-block" attrs={{ noheading: true }} props={{ source, spaces }} on={{
          "alta-flow-open": (d: { flow: string }) => go({ flow: d.flow }),
          "alta-run-open": (d: { run: string; flow: string; key?: string }) => go({ flow: d.flow, run: d.run, key: d.key }),
          "alta-flow-start": (d: { flow: string }) => startFlow(d.flow),
        }} />}
      </div>
    );
  } else if (!route.run) {
    view = <FlowView key={`${route.flow}/${seen}`} source={source} lang={lang} flow={route.flow} tab={route.tab === "graph" ? "graph" : "runs"} index={index} notice={notice} start={startFlow} />;
  } else {
    view = <RunView key={route.run} source={source} lang={lang} space={space} run={route.run} tab={route.tab} openKey={route.key} index={index} notice={notice} changed={changed} />;
  }

  return (
    <main className="main flows" id="flows" data-view={!route.flow ? "list" : route.run ? "run" : "flow"}>
      {view}
      <StartDialog source={source} lang={lang} flow={starting} close={() => setStarting(undefined)} started={(flow, run) => { setStarting(undefined); changed(); go({ flow, run }); }} />
    </main>
  );
}

/** The tabs under a header: buttons with role="tab"; the arrows move between them. */
function Tabs<T extends string>({ label, tabs, on, pick }: { label: string; tabs: { id: T; words: string; count?: number }[]; on: T; pick(id: T): void }) {
  const keys = (e: React.KeyboardEvent, i: number) => {
    const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
    if (j < 0 || j >= tabs.length) return;
    e.preventDefault();
    pick(tabs[j].id);
    (e.currentTarget.parentElement?.children[j] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className="flows-tabs" role="tablist" aria-label={label}>
      {tabs.map((x, i) => (
        <button key={x.id} type="button" role="tab" className="flows-tab" id={`tab-${x.id}`} aria-controls={`panel-${x.id}`}
          aria-selected={x.id === on} tabIndex={x.id === on ? 0 : -1} onClick={() => pick(x.id)} onKeyDown={e => keys(e, i)}>
          {x.words}{x.count !== undefined && <span className="flows-tab-n"> {x.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** One flow: its header, its runs or its graph, the step open on the right. */
function FlowView({ source, lang, flow, tab, index, notice, start }: {
  source: FlowsSource; lang: Lang; flow: string; tab: "runs" | "graph"; index?: FlowsIndex; notice: React.ReactNode; start(flow?: string): void;
}) {
  // The engines with a page of their own (Inngest): every run there, a quiet link under the list (the browser opens it).
  const dashboards = (index?.engines ?? []).filter(e => e.available && e.dashboard);
  const [detail, setDetail] = useState<FlowDetail>();
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState<string>();
  useEffect(() => { source.flow(flow).then(d => { setDetail(d); setFailed(false); }, () => setFailed(true)); }, [source, flow]);
  const graph = useMemo(() => (detail ? flowGraph(detail.flow) : undefined), [detail]);
  const open = useCallback((id: string) => setStep(s => (s === id ? undefined : id)), []);
  const panel = tab === "graph" && !!step && !!detail;
  return (
    <div className="flow-view" data-panel={panel ? "open" : undefined}>
      <div className="flow-col">
        <div className="flow-head">
          <AltaElement tag="alta-flow-header" attrs={{ flow }} props={{ source }} on={{
            "alta-flows-home": () => go({}),
            "alta-flow-start": (d: { flow: string }) => start(d.flow),
          }} />
          {notice}
          {/* A flow that could not be read has nothing under its header, which says why. */}
          {!failed && <Tabs label={tr(lang, "flows.tabs.flow")} on={tab} pick={id => go({ flow, tab: id })} tabs={[
            { id: "runs", words: tr(lang, "flows.tab.runs"), count: detail?.summary.runs.total },
            { id: "graph", words: tr(lang, "flows.tab.graph") },
          ]} />}
        </div>
        {failed ? null : tab === "runs" ? (
          <div className="flow-body flow-runs" role="tabpanel" id="panel-runs" aria-labelledby="tab-runs">
            <AltaElement tag="alta-run-list" attrs={{ flow }} props={{ source }} on={{
              "alta-run-open": (d: { run: string; flow: string }) => go({ flow: d.flow, run: d.run }),
            }} />
            {dashboards.length > 0 && (
              <p className="flow-engines">
                {dashboards.map(e => {
                  const name = textIn(e.title, lang);
                  return (
                    <a key={e.id} className="flow-engine-link" href={e.dashboard} target="_blank" rel="noopener noreferrer" title={tr(lang, "flows.engine.allHint", { engine: name })}>
                      {tr(lang, "flows.engine.all", { engine: name })}<span aria-hidden="true"> ↗</span>
                    </a>
                  );
                })}
              </p>
            )}
          </div>
        ) : (
          <div className="flow-body flow-graph" role="tabpanel" id="panel-graph" aria-labelledby="tab-graph">
            <p className="flow-hint">{tr(lang, "flows.graph.hint")}</p>
            {graph && detail && <FlowCanvas key={flow} graph={graph} flow={detail.flow} lang={lang} selected={step} open={open} label={tr(lang, "flows.graph.label", { flow: textIn(detail.flow.title, lang) })} />}
          </div>
        )}
      </div>
      {panel && (
        <AltaElement tag="alta-flow-step" className="flow-panel" attrs={{ flow, step }} props={{ source, detail }} on={{
          "alta-flow-step-close": () => setStep(undefined),
        }} />
      )}
    </div>
  );
}

/** One run: its header, the graph coloured by its state (the step open on the right), or the engine's own page. */
function RunView({ source, lang, space, run, tab, openKey, index, notice, changed }: {
  source: FlowsSource; lang: Lang; space: string; run: string; tab: FlowsRoute["tab"]; openKey?: string; index?: FlowsIndex; notice: React.ReactNode; changed(): void;
}) {
  const header = useRef<Refreshable>(null);
  const [detail, setDetail] = useState<RunDetail>();
  const [pick, setPick] = useState<{ step: string; item?: string } | undefined>();
  // A row of "Waiting for an answer" opens its instance (`step@item`), once the run is read.
  const [keyAsked, setKeyAsked] = useState(openKey);
  useEffect(() => { if (openKey) setKeyAsked(openKey); }, [openKey]);
  useEffect(() => {
    if (!detail || !keyAsked) return;
    const r = detail.run.steps[keyAsked];
    if (r) setPick({ step: r.step, ...(r.item !== undefined ? { item: r.item } : {}) });
    setKeyAsked(undefined);
  }, [detail, keyAsked]);
  const graph = useMemo(() => (detail ? flowGraph(detail.flow, detail.run) : undefined), [detail]);
  const open = useCallback((id: string) => setPick(p => (p?.step === id ? undefined : { step: id })), []);
  const engine = detail?.run.engine ? index?.engines.find(e => e.id === detail.run.engine) : undefined;
  const engineName = engine ? textIn(engine.title, lang) : detail?.run.engine ? detail.run.engine[0].toUpperCase() + detail.run.engine.slice(1) : "";
  const showing = tab === "engine" && detail?.dashboard ? "engine" : "graph";
  const flowId = detail && flowKeyOf(detail.flow.id, detail.summary.space);
  const panel = showing === "graph" && !!pick && !!detail;
  return (
    <div className="flow-view" data-panel={panel ? "open" : undefined}>
      <div className="flow-col">
        <div className="flow-head">
          <AltaElement tag="alta-run-header" elRef={header} attrs={{ run }} props={{ source }} on={{
            "alta-run-update": () => { const d = header.current?.detail; if (d) setDetail(d); },
            "alta-flow-open": (d: { flow: string }) => go({ flow: d.flow }),
            "alta-flows-home": () => go({}),
          }} />
          {notice}
          {/* What a run done leaves on the machine: its skills, each read and given to an agent on its own page. */}
          {!!detail?.run.skills?.length && (
            <p className="flow-skills" data-part="skills">
              {tr(lang, "flows.skills")}
              {detail.run.skills.map(k => <a key={k.name} href={spacesHash({ view: "space", space: detail.summary.space ?? space, tab: "skills", skill: k.skill })}>{k.skill}</a>)}
            </p>
          )}
          {detail && (
            <Tabs label={tr(lang, "flows.tabs.run")} on={showing} pick={id => flowId && go({ flow: flowId, run, tab: id })} tabs={[
              { id: "graph" as const, words: tr(lang, "flows.tab.graph") },
              ...(detail.dashboard ? [{ id: "engine" as const, words: tr(lang, "flows.tab.engine", { engine: engineName }) }] : []),
            ]} />
          )}
        </div>
        {!detail ? null : showing === "engine" && detail.dashboard ? (
          <div className="flow-body flow-engine" role="tabpanel" id="panel-engine" aria-labelledby="tab-engine">
            <p className="flow-hint">{tr(lang, "flows.engine.line", { engine: engineName })}</p>
            <iframe className="flow-iframe" src={detail.dashboard} title={tr(lang, "flows.tab.engine", { engine: engineName })} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="no-referrer" />
          </div>
        ) : (
          <div className="flow-body flow-graph" role="tabpanel" id="panel-graph" aria-labelledby="tab-graph">
            <p className="flow-hint">{tr(lang, "flows.graph.hintRun")}</p>
            {graph && <FlowCanvas key={run} graph={graph} flow={detail.flow} lang={lang} withRun selected={pick?.step} open={open} label={tr(lang, "flows.graph.labelRun", { run: detail.run.title ?? detail.run.id })} />}
          </div>
        )}
      </div>
      {panel && (
        <AltaElement tag="alta-flow-step" className="flow-panel" attrs={{ run, step: pick.step, item: pick.item }} props={{ source, runDetail: detail }} on={{
          "alta-flow-step-close": () => setPick(undefined),
          "alta-flow-step-item": (d: { item: string }) => setPick(p => (p ? { ...p, item: d.item } : p)),
          // A pick is made in the decisions, with its items.
          "alta-flow-pick": (d: { run: string; key: string }) => { location.hash = decisionsHash({ decision: stepDecisionId(d.run, d.key) }); },
          "alta-flow-answer": () => { void header.current?.refresh(); changed(); },
        }} />
      )}
    </div>
  );
}

/** Starting a run: <alta-flow-start> in a modal dialog; a run started opens. Escape or "Cancel" closes it. */
export function StartDialog({ source, lang, flow, close, started }: {
  source: FlowsSource; lang: Lang; flow?: string; close(): void; started(flow: string, run: string): void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (flow && !d.open) d.showModal();
    if (!flow && d.open) d.close();
  }, [flow]);
  return (
    <dialog ref={ref} className="flows-dialog" aria-label={t("flows.startRun", undefined, lang)} onClose={close}>
      <button type="button" className="flows-dialog-close" aria-label={tr(lang, "flows.close")} onClick={close}>×</button>
      {flow && (
        <AltaElement key={flow} tag="alta-flow-start" attrs={{ flow }} props={{ source }} on={{
          "alta-run-open": (d: { run: string; flow: string }) => started(d.flow, d.run),
          "alta-flow-start-cancel": close,
        }} />
      )}
    </dialog>
  );
}
