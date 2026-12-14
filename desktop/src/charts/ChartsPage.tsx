// The Charts page: what the agent can do next. `#charts` is the catalog (the UI library's <alta-chart-catalog>: the
// charts on this Mac, the one put forward, the filters, the cards); `#charts/<chart>/add` adds one in the setup's
// drawer (<alta-setup> over the guide chartGuideOf makes: its questions, one agreement, the install), with what the
// chart makes on the left (<alta-chart-preview>) in place of the agent's card; `#charts/<chart>` is the page of a
// chart added (<alta-chart-detail>), and `#charts/<chart>/remove` plays its remove quest. Nothing is decided here.
import { useEffect, useRef, useState } from "react";
import { addable, chartDetailOf, chartGuideOf, textOf, type ListedChart, type SystemSource } from "@altasystem/ui-core";
import { missingRequires, type Session } from "../journey/session";
import { chartsHash, type ChartsRoute } from "../chrome/pages";
import { tr, type Lang } from "../i18n/strings";
import { chartsSource } from "./source";

type Go = (hash: string) => void;
const goTo: Go = hash => { location.hash = hash; };

/** The main agent's name, as the server says it (GET /api/game `identity`); undefined before it has one. */
function useAgent(session: Session): string | undefined {
  const [name, setName] = useState<string>();
  useEffect(() => {
    let gone = false;
    session.client.game().then(g => { const n = (g as { identity?: { name?: unknown } }).identity?.name; if (!gone && typeof n === "string" && n) setName(n); }, () => {});
    return () => { gone = true; };
  }, [session]);
  return name;
}

export function ChartsPage({ session, lang, route }: { session: Session; lang: Lang; route: ChartsRoute }) {
  const [example, setExample] = useState(session.demo);
  const source = useRef<SystemSource | undefined>(undefined);
  source.current ??= chartsSource(session, setExample);
  const agent = useAgent(session);
  const p = { session, lang, source: source.current, agent, example };
  if (route.chart && route.act === "add") return <ChartAdd key={route.chart} {...p} chart={route.chart} />;
  if (route.chart && route.act === "remove") return <ChartRemove key={route.chart} {...p} chart={route.chart} />;
  if (route.chart) return <ChartDetailPage key={route.chart} {...p} chart={route.chart} />;
  return <Catalog {...p} />;
}

type P = { session: Session; lang: Lang; source: SystemSource; agent?: string; example: boolean };

function Catalog({ lang, source, agent, example }: P) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLElement & { source?: SystemSource } | undefined>(undefined);
  useEffect(() => {
    const c = document.createElement("alta-chart-catalog") as HTMLElement & { source?: SystemSource };
    c.source = source;
    c.setAttribute("lang", document.documentElement.lang || "en");
    const add = (e: Event) => goTo(chartsHash({ chart: (e as CustomEvent<{ chart: string }>).detail.chart, act: "add" }));
    const open = (e: Event) => goTo(chartsHash({ chart: (e as CustomEvent<{ chart: string }>).detail.chart }));
    const system = () => goTo("#system");
    c.addEventListener("alta-chart-add", add);
    c.addEventListener("alta-chart-open", open);
    c.addEventListener("alta-chart-system", system);
    box.current!.append(c);
    el.current = c;
    return () => { c.remove(); };
  }, [source]);
  useEffect(() => { if (agent) el.current?.setAttribute("agent", agent); }, [agent]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang]);
  return (
    <main className="main charts" id="charts">
      <div className="page page-wide">
        <p className="eyebrow">{tr(lang, "nav.charts")}</p>
        <h1>{agent ? tr(lang, "charts.title", { agent }) : tr(lang, "charts.titlePlain")}</h1>
        <p className="lead">{tr(lang, "charts.lead")}</p>
        {example && <p className="notice" role="note">{tr(lang, "charts.demo")}</p>}
        <div className="charts-catalog" ref={box} />
      </div>
    </main>
  );
}

type SetupEl = HTMLElement & { onboarding?: unknown; shipped?: readonly string[]; begin(): void; journey?: { get(): { game?: { caps?: Record<string, boolean> } } } };
type PreviewEl = HTMLElement & { chart?: ListedChart; source?: SystemSource; catalog?: readonly ListedChart[] };

/** Adds a chart: its questions, one agreement (the Add button), then its install, the charts it requires first. */
function ChartAdd({ session, lang, source, agent, chart }: P & { chart: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState("loading");
  const [row, setRow] = useState<ListedChart>();
  const [missing, setMissing] = useState(false);
  const [writesOff, setWritesOff] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const shown = useRef<HTMLElement[]>([]);
  useEffect(() => { for (const n of shown.current) n.setAttribute("lang", lang); }, [lang]);
  useEffect(() => {
    let gone = false, el: SetupEl | undefined;
    (async () => {
      const catalog = await source.charts();
      const c = catalog.find(x => x.id === chart);
      if (gone) return;
      if (!c) { setMissing(true); return; }
      setRow(c);
      // A chart this machine cannot take (or not ready yet) is not added: the page says why.
      if (!addable(c)) { setBlocked(true); return; }
      // The charts it requires that are not installed come first, each with its own install quest.
      let first: string[] = [];
      for (let i = 0; i < 4; i++) {
        const next = missingRequires(await session.client.game(true, [...first, chart]), chart);
        if (next.join() === first.join()) break;
        first = next;
      }
      const ids = [...first, chart];
      const guide = chartGuideOf(await session.client.game(true, ids), ids, catalog);
      if (gone) return;
      if (!guide) { setMissing(true); return; }
      const s = document.createElement("alta-setup") as SetupEl;
      const preview = document.createElement("alta-chart-preview") as PreviewEl;
      preview.dataset.slot = "made";
      preview.chart = c; preview.source = source; preview.catalog = catalog;
      s.append(preview);
      for (const n of [s, preview]) n.setAttribute("lang", document.documentElement.lang || "en");
      shown.current = [s, preview];
      s.addEventListener("alta-setup-change", e => {
        const ph = (e as CustomEvent<{ phase: string }>).detail.phase;
        if (ph === "start") { s.begin(); return; }
        setPhase(ph);
        setWritesOff(!session.demo && s.journey?.get().game?.caps?.setup === false);
      });
      // Adding a chart from the catalog is the agreement to it and to the charts it requires: one Add button.
      (s as unknown as { strings: unknown }).strings = addWords(agent);
      s.shipped = ids;
      s.onboarding = guide;
      box.current?.append(s);
      el = s;
    })().catch(() => { if (!gone) setMissing(true); });
    return () => { gone = true; el?.remove(); };
  }, [session, source, chart]);
  useEffect(() => { const s = shown.current[0] as unknown as { strings?: unknown } | undefined; if (s) { s.strings = addWords(agent); shown.current[0].setAttribute("lang", lang); } }, [agent, lang]);
  const name = row ? textOf(row.title as never, lang) : chart;
  return (
    <main className="main setup charts-add" id="charts" data-phase={phase}>
      <a className="link charts-close" href="#charts">{tr(lang, "charts.close")}</a>
      {writesOff && <p className="notice setup-off" role="note">{tr(lang, "setup.writesOff")}</p>}
      {missing && <div className="page"><p className="notice" role="note">{tr(lang, "charts.missing")}</p></div>}
      {blocked && row && (
        <div className="page charts-done">
          <p className="eyebrow">{tr(lang, "nav.charts")}</p>
          <h1>{name}</h1>
          <p className="notice" role="note">{row.off ? textOf(row.off as never, lang) : tr(lang, "charts.notYet")}</p>
          <p><a className="link" href="#charts">{tr(lang, "charts.back")}</a></p>
        </div>
      )}
      {phase === "done" && (
        <div className="page charts-done">
          <p className="eyebrow">{tr(lang, "nav.charts")}</p>
          <h1>{tr(lang, "charts.added", { chart: name })}</h1>
          <p className="lead">{tr(lang, "charts.addedLead")}</p>
          <p><a className="setup-button charts-open" href={chartsHash({ chart })}>{tr(lang, "charts.open")}</a></p>
        </div>
      )}
      <div className="setup-screens" ref={box} hidden={phase === "done" || missing || blocked} />
    </main>
  );
}

/** The words of the setup's one agreement, for a chart: "Add to Nova". */
const addWords = (agent?: string) => Object.fromEntries((["en", "fr"] as const).map(l => [l, { "setup.install": agent ? tr(l, "charts.addTo", { agent }) : tr(l, "charts.addPlain") }]));

type DetailEl = HTMLElement & { detail?: unknown; source?: SystemSource };

/** The page of a chart added: its state, its settings, what came with it, what it did lately, its version. */
function ChartDetailPage({ session, lang, source, agent, example, chart }: P & { chart: string }) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<DetailEl | undefined>(undefined);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState<unknown>();
  useEffect(() => {
    const d = document.createElement("alta-chart-detail") as DetailEl;
    d.source = source;
    d.setAttribute("lang", document.documentElement.lang || "en");
    d.addEventListener("alta-chart-change", e => { const x = (e as CustomEvent<{ chart: string; need: string }>).detail; goTo(`#setup/${x.chart}/need-${x.need}`); });
    d.addEventListener("alta-chart-remove", () => goTo(chartsHash({ chart, act: "remove" })));
    box.current!.append(d);
    el.current = d;
    let gone = false;
    (async () => {
      const [doc, catalog] = await Promise.all([source.system().catch(() => null), source.charts()]);
      const c = catalog.find(x => x.id === chart);
      if (gone) return;
      if (!c) { setMissing(true); return; }
      setTitle(c.title);
      const history = !session.demo && session.client.chartHistory ? (await session.client.chartHistory(chart).catch(() => null))?.releases ?? [] : [];
      if (!gone) d.detail = chartDetailOf(c, doc, history, catalog);
    })().catch(() => { if (!gone) setMissing(true); });
    return () => { gone = true; d.remove(); };
  }, [session, source, chart]);
  useEffect(() => { if (agent) el.current?.setAttribute("agent", agent); }, [agent]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang]);
  return (
    <main className="main charts" id="charts">
      <div className="page page-wide">
        <p className="eyebrow"><a className="link" href="#charts">{tr(lang, "charts.back")}</a> / <span>{title ? textOf(title as never, lang) : chart}</span></p>
        {example && <p className="notice" role="note">{tr(lang, "charts.demo")}</p>}
        {missing && <p className="notice" role="note">{tr(lang, "charts.missing")}</p>}
        <div className="charts-detail" ref={box} />
      </div>
    </main>
  );
}

type JourneyEl = HTMLElement & { onboarding?: unknown; view?: { complete?: boolean; missing?: string[] } };

/** Removes a chart: asked once, then its remove quest undoes what it made, each step with its plan; then it is forgotten. */
function ChartRemove({ session, lang, chart }: P & { chart: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [asked, setAsked] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!asked) return;
    let gone = false, j: JourneyEl | undefined;
    (async () => {
      const r = await session.client.chartRemove?.(chart);
      if (gone || !r) return;
      j = document.createElement("alta-journey") as JourneyEl;
      j.setAttribute("play", "");
      j.setAttribute("hide-skipped", "");
      j.addEventListener("alta-journey-change", async () => {
        if (!j?.view?.complete) return;
        await session.client.chartForget?.(chart).catch(() => undefined);
        goTo("#charts");
      });
      j.onboarding = { schema: "alta.onboarding/0.3", beats: [{ id: chart, kind: "quest", quest: r.quest }] };
      box.current?.append(j);
    })().catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; j?.remove(); };
  }, [session, chart, asked]);
  return (
    <main className="main charts" id="charts">
      <div className="page">
        <p className="eyebrow"><a className="link" href="#charts">{tr(lang, "charts.back")}</a> / <a className="link" href={chartsHash({ chart })}>{chart}</a></p>
        {!asked && (
          <div className="charts-remove">
            <p className="lead">{tr(lang, "charts.removeAsk", { chart })}</p>
            <p className="charts-remove-acts">
              <button type="button" className="setup-button" onClick={() => setAsked(true)}>{tr(lang, "charts.removeYes")}</button>
              <a className="link" href={chartsHash({ chart })}>{tr(lang, "charts.removeNo")}</a>
            </p>
          </div>
        )}
        {failed && <p className="notice" role="note">{tr(lang, "charts.missing")}</p>}
        <div className="journey" ref={box} />
      </div>
    </main>
  );
}
