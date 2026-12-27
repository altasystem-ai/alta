// The memory of the workspace shown (`#memory`), as the chart that keeps it wrote it (alta-memory-0.2): the graph, the
// timeline and the list of its pages, each with a page open beside it; the questions that wait; the sources; the
// owner's voice. Before the first page, how to fill it and how far the reading is. Everything comes from the
// server's routes: this page computes no state, and starts only flows the chart names for it.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AltaError, flowKeyOf, saidIn, sectionDecisions, textIn, type FlowsIndex, type MemoryKind, type MemoryView, type SpacesSource, type SystemSpace } from "@altasystem/ui-core";
import { chartsHash, memoryHash, spacesHash, type MemoryRoute, type MemoryTab } from "../chrome/pages";
import { StartDialog, flowsSourceOf } from "../flows/FlowsPage";
import type { Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import { useWaiting } from "../spaces/source";
import type { SystemDoc } from "../system/source";
import { Fiche } from "./Fiche";
import { GraphStage, SourcesSky } from "./GraphStage";
import { KINDS, colorOf, searched } from "./kinds";
import { PagesList } from "./PagesList";
import { Questions } from "./Questions";
import { MEMORY_POLL_MS, memorySourceOf } from "./source";
import { ImportLine, Reading, Sources } from "./Sources";
import { count, t, tn } from "./strings";
import { MemoryTabs, memoryTabs } from "./tabs";
import { Timeline } from "./Timeline";
import { Voice, type OwnerVoice } from "./Voice";
import "./memory.css";

/** The width of the page open beside the graph, with its margin (memory.css `.memory-fiche`). */
const FICHE = 384;
/** The stopped import the owner put aside over the graph (localStorage): it stays in Sources. */
const HIDDEN_RUN = "alta-os.memory.hidden-run";
const ASKED_POLL_MS = 4000;
/** While a flow of the memory runs, how far it is follows closely. */
const BUSY_POLL_MS = 5000;
/** A sentence added to a page, a line settled: the run takes seconds, and is looked at this often, this many times. */
const NOTE_WAIT_MS = 1000, NOTE_WAITS = 90;

export function MemoryPage({ session, lang, route, space, spaces, system, reload }: {
  session: Session; lang: Lang; route: MemoryRoute; space?: SystemSpace; spaces: SpacesSource; system: SystemDoc; reload(): void;
}) {
  const source = useMemo(() => memorySourceOf(session, lang), [session, lang]);
  const flowsSource = useMemo(() => flowsSourceOf(session, () => {}), [session]);
  const [view, setView] = useState<MemoryView>();
  const [error, setError] = useState<unknown>();
  const [flows, setFlows] = useState<FlowsIndex>();
  const [again, setAgain] = useState(0);
  const [hidden, setHidden] = useState<ReadonlySet<MemoryKind>>(new Set());
  const [query, setQuery] = useState("");
  const [starting, setStarting] = useState<string>();
  const [hiddenRun, setHiddenRun] = useState(() => { try { return localStorage.getItem(HIDDEN_RUN); } catch { return null; } });
  const hideRun = (run: string) => { setHiddenRun(run); try { localStorage.setItem(HIDDEN_RUN, run); } catch { /* hidden until the page is left */ } };
  // A question is waited for on its own tab: it shows as soon as the flow asks it.
  const queue = useWaiting(spaces, route.tab === "questions" ? ASKED_POLL_MS : undefined);
  // The header lies over the graph and takes a second line in a narrow window: what is under it starts at its foot.
  const [head, setHead] = useState(84), watch = useRef<ResizeObserver>(undefined);
  const header = useCallback((e: HTMLElement | null) => { watch.current?.disconnect(); if (e) { watch.current = new ResizeObserver(() => setHead(e.offsetHeight)); watch.current.observe(e); } }, []);
  const id = space?.id;
  const busy = !!id && !!flows && !!view && "flows" in view && [view.flows.import, ...(view.flows.ask ?? [])].some(f => flows.flows.some(x => (x.key ?? x.id) === flowKeyOf(f, id) && x.runs.running > 0));
  const changed = useCallback(() => setAgain(n => n + 1), []);
  useEffect(() => { setView(undefined); }, [source, id]);
  useEffect(() => {
    if (!id) return;
    let gone = false;
    const read = () => {
      // The same document read again changes nothing: the graph is not made again.
      source.index(id).then(v => { if (!gone) { setView(was => (was && "at" in was && "at" in v && was.at === v.at && was.state === v.state ? was : v)); setError(undefined); } }, e => { if (!gone) setError(e); });
      flowsSource.index().then(f => { if (!gone) setFlows(f); }, () => {});
    };
    read();
    const tm = setInterval(read, busy ? BUSY_POLL_MS : MEMORY_POLL_MS);
    return () => { gone = true; clearInterval(tm); };
  }, [source, flowsSource, id, again, busy]);

  const ready = view?.state === "ready" ? view : undefined;
  const kept = view && view.state !== "none" ? view : undefined;
  const pages = useMemo(() => ready?.pages.filter(p => !hidden.has(p.kind)) ?? [], [ready, hidden]);
  const found = useMemo(() => (ready ? searched(pages, query) : undefined), [ready, pages, query]);
  const foundIds = useMemo(() => found && new Set(found.map(p => p.id)), [found]);
  const pick = useCallback((p?: string) => { location.hash = memoryHash({ tab: "graph", ...(p !== undefined ? { id: p } : {}) }); }, []);
  if (!space || !id) return <main className="main memory" id="memory" aria-busy="true" />;

  const flowOf = (f?: string) => (f ? flows?.flows.find(x => (x.key ?? x.id) === flowKeyOf(f, id)) : undefined);
  const startOf = (f?: string) => { const x = flowOf(f); return x && flows?.can.write && !flows.demo ? () => setStarting(x.key ?? x.id) : undefined; };
  // What the owner adds to a page, and what is decided of a line of it: the chart's flow is started with its inputs, and waited for.
  const played = (f?: string) => {
    const flow = flowOf(f);
    return flow && flows?.can.write && !flows.demo ? async (inputs: Record<string, string>) => {
      const run = await flowsSource.start(flow.key ?? flow.id, { inputs });
      for (let i = 0; i < NOTE_WAITS; i++) {
        await new Promise(r => setTimeout(r, NOTE_WAIT_MS));
        // A read that fails (the server restarts) says nothing of the run: it is read again, never told as a failure.
        const summary = await flowsSource.run(run.id).then(r => r.summary, e => { if (e instanceof AltaError && e.status === 404) throw e; });
        if (!summary) continue;
        if (summary.state === "done") return;
        if (summary.state !== "running") throw new Error(summary.error ? saidIn(summary.error, lang) : summary.state);
      }
      throw new Error("timeout");
    } : undefined;
  };
  const noting = played(kept?.flows.note), settling = played(kept?.flows.settle);
  const note = noting && ((page: string, said: string) => noting({ page, said }));
  const settle = settling && ((page: string, row: number, decision: string, said?: string) => settling({ page, row: String(row), decision, ...(said !== undefined ? { said } : {}) }));
  const importing = flowOf(kept?.flows.import), stopped = !!kept && "stopped" in kept && kept.stopped && !importing?.runs.running, startImport = startOf(kept?.flows.import), startFollow = startOf(kept?.flows.follow);
  const asked = kept ? sectionDecisions(queue, id, kept.chart, kept.flows.ask ?? []).length + (("questions" in kept && kept.questions?.length) || 0) : 0;
  const tab: MemoryTab = !ready && ["graph", "timeline", "pages"].includes(route.tab) ? "graph" : route.tab;
  const dark = tab === "graph";
  const over = ["graph", "timeline", "pages"].includes(tab);
  const selected = over && route.id !== undefined && ready?.pages.some(p => p.id === route.id) ? route.id : undefined;
  const hrefOf = (p?: string) => memoryHash({ tab: over ? tab : "pages", ...(p !== undefined ? { id: p } : {}) });
  const toggle = (k: MemoryKind) => setHidden(was => { const next = new Set(was); if (!next.delete(k)) next.add(k); return next; });
  const voice = system.state === "ready" ? (system.doc as { ownerVoice?: OwnerVoice }).ownerVoice : undefined;

  const main = () => {
    if (error !== undefined && !view) return <p className="notice" role="alert">{t(lang, "failed", { error: error instanceof AltaError ? error.code : String(error) })}</p>;
    if (tab === "voice") return <Voice lang={lang} client={session.client} voice={voice} add={chartsHash({ chart: "owner-voice", act: "add" })} changed={reload} />;
    if (!view) return <p className="memory-muted" aria-busy="true">{t(lang, "reading")}</p>;
    if (view.state === "broken") return <p className="notice" role="alert" data-part="broken">{t(lang, "broken", { problem: view.problems[0] ?? "" })}</p>;
    if (view.state === "none") return <Empty lang={lang} add={view.offers.map(o => ({ href: spacesHash({ view: "add", space: id, chart: o.chart }) }))[0]?.href} />;
    if (tab === "questions") return <Questions lang={lang} spaces={spaces} space={space} chart={view.chart} ask={view.flows.ask ?? []} questions={view.questions ?? []} queue={queue} flows={flows} importing={importing} open={route.id} start={setStarting} changed={changed} />;
    if (tab === "sources") return <Sources lang={lang} counts={view.counts} stopped={stopped} followed={view.followed ?? []} importing={importing} startImport={startImport} startFollow={startFollow} />;
    if (view.state === "empty") return <Empty lang={lang} counts={view.counts} stopped={stopped} start={importing && importing.runs.running + importing.runs.asking > 0 ? undefined : startImport}><ImportLine lang={lang} flow={importing} /></Empty>;
    if (tab === "timeline") return <Timeline lang={lang} source={source} space={id} pages={found ?? pages} query={query.trim()} at={view.at} hrefOf={hrefOf} selected={selected} />;
    if (tab === "pages") return <PagesList lang={lang} pages={found ?? pages} query={query.trim()} hrefOf={hrefOf} selected={selected} />;
    return <GraphStage lang={lang} pages={view.pages} links={view.links} hidden={hidden} toggle={toggle} found={foundIds} selected={selected} pick={pick} covered={selected ? FICHE : 0} />;
  };

  return (
    <>
    <main className="main memory" id="memory" data-view={tab} data-state={view?.state} data-dark={dark || undefined} data-open={selected ? "" : undefined} style={{ "--memory-head": `${head}px` } as CSSProperties}>
      <header className="memory-head" ref={header}>
        <h1>{t(lang, "title")}</h1>
        <nav className="part-tabs" aria-label={t(lang, "tabs")}>
          <MemoryTabs lang={lang} space={id} tabs={memoryTabs(view)} on={tab} asked={asked} />
        </nav>
        {ready && over && (
          <form className="memory-search" role="search" onSubmit={e => { e.preventDefault(); if (found?.[0]) location.hash = hrefOf(found[0].id); }}>
            <input type="search" value={query} placeholder={t(lang, "search")} aria-label={t(lang, "search")} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Escape") setQuery(""); }} />
            {found && dark && (
              <ul>
                {found.slice(0, 7).map(p => <li key={p.id}><a href={hrefOf(p.id)} onClick={() => setQuery("")}><i style={{ background: colorOf(p.kind), color: colorOf(p.kind) }} aria-hidden="true" />{p.title}</a></li>)}
                {!found.length && <li className="memory-muted">{t(lang, "search.none")}</li>}
              </ul>
            )}
          </form>
        )}
        {startImport && over && <button type="button" className="memory-button" onClick={startImport}>{t(lang, "import")}</button>}
        {ready && over && importing?.last?.id !== hiddenRun && <ImportLine lang={lang} flow={importing} hide={hideRun} />}
      </header>
      {ready && over && !dark && (
        <div className="memory-chips" role="group" aria-label={t(lang, "kinds")}>
          {KINDS.map(({ kind, color }) => <button key={kind} type="button" data-kind={kind} aria-pressed={!hidden.has(kind)} onClick={() => toggle(kind)}><i style={{ background: color }} aria-hidden="true" />{t(lang, `kind.${kind}`)}</button>)}
        </div>
      )}
      <div className="memory-body">
        <div className="memory-main">{main()}</div>
        {selected && ready && <Fiche lang={lang} source={source} space={id} index={ready} id={selected} hrefOf={hrefOf} note={note} settle={settle} />}
      </div>
    </main>
    {/* Beside the page, not in it: the graph turns the page's colours over, never the form's. */}
    <StartDialog source={flowsSource} lang={lang} flow={starting} close={() => setStarting(undefined)} started={() => { setStarting(undefined); changed(); }} />
    </>
  );
}

/** Before the first page: how to fill the memory, and how far the reading is. */
function Empty({ lang, add, counts, stopped, start, children }: { lang: Lang; add?: string; counts?: { sources: number; read: number }; stopped?: boolean; start?(): void; children?: React.ReactNode }) {
  const n = counts?.sources ?? 0;
  return (
    <>
      {n > 0 && <SourcesSky sources={n} read={counts!.read} />}
      <section className="memory-empty" data-part="empty">
        {n > 0 ? (
          <>
            <h2>{counts!.read ? t(lang, "empty.read", { read: count(counts!.read, lang), n: count(n, lang) }) : tn(lang, "empty.waits", n)}</h2>
            {counts!.read > 0 && <Reading lang={lang} read={counts!.read} sources={n} />}
            <p>{t(lang, stopped ? "sources.stopped" : "empty.readBut")}</p>
          </>
        ) : <><h2>{t(lang, "empty.title")}</h2><p>{t(lang, "empty.none")}</p></>}
        {children}
        <p className="memory-empty-do">
          {add && <a className="memory-button" href={add}>{t(lang, "empty.add")}</a>}
          {start && <button type="button" className="memory-button" onClick={start}>{t(lang, stopped && counts?.read ? "sources.resume" : n > 0 ? "empty.start" : "sources.import")}</button>}
          <a className="memory-button memory-button-quiet" href={memoryHash({ tab: "voice" })}>{t(lang, "empty.voice")}</a>
        </p>
      </section>
    </>
  );
}
