// The Charts page: what the agent can do next. `#charts` is the catalog (the UI library's <alta-chart-catalog>: the
// charts on this Mac, the one put forward, the filters, the cards); `#charts/<chart>/add` adds one in the setup's
// drawer (<alta-setup> over the guide chartGuideOf makes: its questions, one agreement, the install), with what the
// chart makes on the left (<alta-chart-preview>) in place of the agent's card; `#charts/<chart>` is the page of a
// chart added (<alta-chart-detail>), `#charts/<chart>/update` updates it to the catalog's version once
// what that version asks for is agreed to, and `#charts/<chart>/remove` plays its remove quest. Nothing is decided here.
// A chart of space scope on a machine of several spaces is added in a space: `#charts/<chart>/add` leads to
// `#spaces/<space>/add/<chart>` for the workspace shown (picked at the foot of the left bar, chrome/workspace.ts),
// which plays this same drawer for that space (`ChartAdd` with `into`). The
// removal and a value's change of an instance of a space carry it: `…/remove?space=<space>`, `…/change/<v>?space=<space>`.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addedFrom } from "../chrome/origin";
import { accountsKept, addable, answeredRequires, setupUses, chartDetailOf, chartGuideOf, instanceKey, questSpace, requiresInSpace, spaceClient, textOf, titledSpaces, valueEditOf, valuesWith, type AltaClient, type ValueEdit, type ListedChart, type SpaceChart, type SystemDocument, type SystemSource, type ChartDetail, type ChartUpdatePlan } from "@altasystem/ui-core";
import { installGuide, installKey, leftToInstall, missingRequires, requiresFirst, type Session } from "../journey/session";
import { chartsHash, spacesHash, type ChartsRoute } from "../chrome/pages";
import { currentOf, keptSpace, PICK_SPACE, useCurrentSpace, type SpaceItem } from "../chrome/workspace";
import { tr, type Lang } from "../i18n/strings";
import { chartsSource } from "./source";
import { AddPlugin } from "./AddPlugin";
import { CatalogUpdate } from "./CatalogUpdate";
import { Preferences, talkAbout } from "./Preferences";
import { listIn, nameOf } from "../system/accounts-words";
import { t as tAccounts } from "../system/strings-accounts";
import type { ChannelSteps } from "@altasystem/ui";
import { mountChannelSteps } from "../system/channels/mount-steps";
import { TodoRows } from "../system/TodoRows";
import { Places } from "./Places";

type Go = (hash: string) => void;
const goTo: Go = hash => { location.hash = hash; };

/** The main agent as the server says it (GET /api/game): its name, and the model it thinks with as the last check read it. */
function mainOf(game: unknown): { name?: string; model?: string } {
  const g = game as { identity?: { name?: unknown }; mind?: { model?: unknown } };
  return { ...(typeof g.identity?.name === "string" ? { name: g.identity.name } : {}), ...(typeof g.mind?.model === "string" ? { model: g.mind.model } : {}) };
}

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

export function ChartsPage({ session, lang, route, reload }: { session: Session; lang: Lang; route: ChartsRoute; /** Reads the document of the window again. */ reload(): void }) {
  const [example, setExample] = useState(session.demo);
  const source = useRef<SystemSource | undefined>(undefined);
  source.current ??= chartsSource(session, setExample);
  const agent = useAgent(session);
  const p = { session, lang, source: source.current, agent, example };
  if (route.chart && route.act === "add") return <ChartAdd key={route.chart} {...p} chart={route.chart} />;
  if (route.chart && route.act === "remove") return <ChartRemove key={`${route.chart}/${route.space ?? ""}`} {...p} reload={reload} chart={route.chart} space={route.space} />;
  if (route.chart && route.act === "update") return <ChartUpdate key={`${route.chart}/${route.space ?? ""}`} {...p} chart={route.chart} space={route.space} />;
  if (route.chart && route.act === "change" && route.value) return <ChartValue key={`${route.chart}/${route.value}/${route.space ?? ""}`} {...p} chart={route.chart} value={route.value} space={route.space} />;
  if (route.chart) return <ChartDetailPage key={route.chart} {...p} chart={route.chart} />;
  return <Catalog {...p} tab={route.tab} />;
}

type P = { session: Session; lang: Lang; source: SystemSource; agent?: string; example: boolean };

/** The client of the requests about an instance: the session's, or the same naming the space of the instance. */
const clientIn = (session: Session, space?: string): AltaClient => (space ? spaceClient(session.client, space, { token: () => session.token ?? "" }) : session.client);
/** Where a page about an instance of a space goes back to: the space's Team tab; else the Charts page. */
const backOf = (chart: string, space?: string) => (space ? spacesHash({ view: "space", space, tab: "team" }) : chartsHash({ chart }));

/**
 * The drawer played for one space (AddChart.tsx): the space's catalog, its client (the space named in every request),
 * the words of its one agreement ("Add to <space>"), where it closes to, what it does once done, and what the page
 * adds on the left beside what the chart makes (the channel group of the space).
 */
export interface AddIn { space: string; title: string; charts(): Promise<SpaceChart[]>; client: AltaClient; close: string; /** Added: the space is read again. */ added?(): void; done(): void; made?: HTMLElement }

/** The workspace shown, where a chart of workspace scope is added, and the way to change it (the left bar's picker). */
function SpaceShown({ lang, source }: { lang: Lang; source: Pick<SystemSource, "system"> }) {
  const [spaces, setSpaces] = useState<SpaceItem[]>();
  useEffect(() => {
    let gone = false;
    source.system().then(d => { if (!gone && d?.spaces?.length) setSpaces(d.spaces.map(x => ({ id: x.id, title: x.title }))); }, () => {});
    return () => { gone = true; };
  }, [source]);
  const space = useCurrentSpace(useMemo(() => spaces && titledSpaces(spaces, lang), [spaces, lang]));
  if (!space) return null;
  return (
    <p className="charts-space" role="note" data-space={space.id}>
      <span>{tr(lang, "charts.space", { space: space.title })}</span>
      <button type="button" className="link" onClick={e => { e.stopPropagation(); dispatchEvent(new Event(PICK_SPACE)); }}>{tr(lang, "charts.spaceChange")}</button>
    </p>
  );
}

function Catalog({ session, lang, source, example, tab }: P & { tab?: ChartsRoute["tab"] }) {
  const box = useRef<HTMLDivElement>(null);
  // Bumped when an update of the catalog ends: the catalog is made again, so it reads the charts brought in.
  const [read, setRead] = useState(0);
  const el = useRef<HTMLElement & { source?: SystemSource } | undefined>(undefined);
  useEffect(() => {
    const c = document.createElement("alta-chart-catalog") as HTMLElement & { source?: SystemSource };
    c.source = source;
    c.setAttribute("lang", document.documentElement.lang || "en");
    const add = (e: Event) => goTo(chartsHash({ chart: (e as CustomEvent<{ chart: string }>).detail.chart, act: "add" }));
    const open = (e: Event) => goTo(chartsHash({ chart: (e as CustomEvent<{ chart: string }>).detail.chart }));
    const system = () => goTo("#system");
    // A tab is an address of its own (`#charts?tab=added`): the way back returns to it.
    const tabbed = (e: Event) => { const t = (e as CustomEvent<{ tab: string }>).detail.tab; goTo(chartsHash(t === "added" || t === "updates" ? { tab: t } : {})); };
    c.addEventListener("alta-chart-tab", tabbed);
    c.addEventListener("alta-chart-add", add);
    c.addEventListener("alta-chart-open", open);
    c.addEventListener("alta-chart-system", system);
    box.current!.append(c);
    el.current = c;
    return () => { c.remove(); };
  }, [source, read]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang, read]);
  useEffect(() => { if (tab) el.current?.setAttribute("tab", tab); else el.current?.removeAttribute("tab"); }, [tab, read]);
  const reread = useCallback(() => setRead(n => n + 1), []);
  return (
    <main className="main charts" id="charts">
      <div className="page page-wide">
        <h1>{tr(lang, "charts.title")}</h1>
        <p className="lead">{tr(lang, "charts.lead")}</p>
        <SpaceShown lang={lang} source={source} />
        {example && <p className="notice" role="note">{tr(lang, "charts.demo")}</p>}
        {!example && <CatalogUpdate session={session} lang={lang} onDone={reread} />}
        {!example && <AddPlugin session={session} lang={lang} />}
        <div className="charts-catalog" ref={box} />
      </div>
    </main>
  );
}

type SetupEl = HTMLElement & { onboarding?: unknown; shipped?: readonly string[]; adding?: boolean; talks?: string; channelSteps?: ChannelSteps; begin(): void; journey?: { get(): { game?: { caps?: Record<string, boolean> } } } };
type PreviewEl = HTMLElement & { chart?: ListedChart; source?: SystemSource; catalog?: readonly ListedChart[] };

/** Adds a chart: its questions, one agreement (the Add button), then its install, the charts it requires first. */
export function ChartAdd({ session, lang, source, chart, into }: P & { chart: string; into?: AddIn }) {
  const box = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState("loading");
  const [row, setRow] = useState<ListedChart>();
  // Its screens are there: until then, what is installed is read (slower while something installs).
  const [opened, setOpened] = useState(false);
  const [missing, setMissing] = useState(false);
  const [writesOff, setWritesOff] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const shown = useRef<HTMLElement[]>([]);
  // Who it is added to, read before the screen shows: its button keeps one name from the start.
  const to = useRef<string | undefined>(undefined);
  useEffect(() => { for (const n of shown.current) n.setAttribute("lang", lang); }, [lang]);
  useEffect(() => {
    let gone = false, el: SetupEl | undefined;
    (async () => {
      const [listed, left]: [SpaceChart[], ReadonlySet<string>] = await Promise.all([into ? into.charts() : source.charts(), source.system().catch(() => null).then(d => leftToInstall(d, into?.space))]);
      // One agreed to whose install did not end is still to install: it comes first, as one never added.
      const catalog = listed.map(x => (x.id !== chart && x.kind !== "system" && left.has(x.id) ? { ...x, installed: undefined } : x));
      const c = catalog.find(x => x.id === chart);
      if (gone) return;
      if (!c) { setMissing(true); return; }
      setRow(c);
      // A chart this machine cannot take (or not ready yet) is not added: the page says why.
      if (!addable(c)) { setBlocked(true); return; }
      // A chart of space scope on a machine of several spaces goes in one of them, named (400 SpaceMissing without):
      // the workspace shown, picked at the foot of the left bar (chrome/workspace.ts). With `default` alone, it goes
      // there (alta-spaces-0.1 §3).
      if (!into && c.scope && c.scope !== "machine") {
        const doc = await source.system().catch(() => null);
        if (gone) return;
        const space = doc && doc.spaces.length > 1 ? currentOf(doc.spaces, keptSpace()) : undefined;
        if (space) { location.replace(`${location.pathname}${location.search}${spacesHash({ view: "add", space: space.id, chart })}`); return; }
      }
      // The charts it requires that are not installed come first, each with its own install quest. The guide reads
      // the steps of the install quests and the releases, not the proofs: the game the server keeps is enough (no
      // check run again), and the last one read already serves those quests. The drawer's journey proves the steps.
      // In a space, each chart is asked as its instance (`<space>/<chart>`, a chart of the machine scope bare).
      const key = (id: string) => (into ? instanceKey(id, catalog.find(x => x.id === id)?.scope) : id);
      const requires = (g: unknown) => {
        const of = (id: string) => (into ? requiresInSpace(g, id, into.space, catalog) : missingRequires(g, id, undefined, left));
        // Those one answer asks for (the reMarkable's or the iPad's connector) are all known before it is given.
        const asked = answeredRequires(catalog, chart).map(r => r.id);
        const base = [...new Set([...of(chart), ...asked.flatMap(of)])].filter(id => !asked.includes(id));
        return [...base, ...asked];
      };
      let first: string[] = [];
      let game = await session.client.game(false, [key(chart)]);
      for (let i = 0; i < 4; i++) {
        const next = requires(game);
        if (next.join() === first.join()) break;
        first = next;
        game = await session.client.game(false, [...first, chart].map(key));
      }
      const ids = [...first, chart];
      const guide = chartGuideOf(game, ids, catalog, into ? questSpace(catalog, into.space) : undefined);
      if (gone) return;
      if (!guide) { setMissing(true); return; }
      const s = document.createElement("alta-setup") as SetupEl;
      const preview = document.createElement("alta-chart-preview") as PreviewEl;
      preview.dataset.slot = "made";
      preview.chart = c; preview.source = source; preview.catalog = catalog;
      if (into) (s as unknown as { client: AltaClient }).client = into.client;
      if (into?.made) { const made = document.createElement("div"); made.dataset.slot = "made"; made.className = "charts-made"; preview.removeAttribute("data-slot"); made.append(preview, into.made); s.append(made); }
      else s.append(preview);
      for (const n of [s, preview]) n.setAttribute("lang", document.documentElement.lang || "en");
      shown.current = [s, preview];
      // Its end: the page it was asked from, else the space's team, else the page that says it is added.
      const back = addedFrom();
      const end = (ph: string) => { if (back) { into?.added?.(); goTo(back); } else if (into) into.done(); else setPhase(ph); };
      s.addEventListener("alta-setup-change", e => {
        const ph = (e as CustomEvent<{ phase: string }>).detail.phase;
        if (ph === "start") { s.begin(); return; }
        // Once installed, a chart that is personalised goes on in a conversation with its agent (alta-chart §9a): the
        // page follows it there. No conversation (the runtime has none, it is turned off): the end of any install.
        if (ph === "done" && c.personalized && !session.demo) {
          void talkAbout(into?.client ?? session.client, chart).catch(() => undefined).then(to => {
            if (gone) return;
            if (to) goTo(to); else end(ph);
          });
          return;
        }
        if (ph === "done") { end(ph); return; }
        setPhase(ph);
        setWritesOff(!session.demo && s.journey?.get().game?.caps?.setup === false);
      });
      // Adding a chart from the catalog is the agreement to it and to the charts it requires: one Add button.
      // A question of its own says which agent gets it: the button names none.
      to.current = c.ask?.length ? undefined : into?.title ?? mainOf(game).name;
      (s as unknown as { strings: unknown }).strings = addWords(to.current);
      s.shipped = ids;
      s.adding = true;
      // Personalised: the conversation that follows is said before the agreement.
      if (c.personalized) s.talks = to.current ?? "";
      // A channel is connected with the steps of its own page.
      s.channelSteps = mountChannelSteps;
      s.onboarding = guide;
      // What it uses, said before the one agreement: each need with the provider it goes with, connected or not yet.
      (s as unknown as { uses: unknown }).uses = setupUses(c, catalog, await source.system().catch(() => null), mainOf(game));
      if (gone) return;
      box.current?.append(s);
      setOpened(true);
      el = s;
    })().catch(() => { if (!gone) setMissing(true); });
    return () => { gone = true; el?.remove(); };
  }, [session, source, chart, into]);
  useEffect(() => { const s = shown.current[0] as SetupEl | undefined; if (s) { (s as unknown as { strings: unknown }).strings = addWords(to.current); shown.current[0].setAttribute("lang", lang); } }, [lang]);
  const name = row ? textOf(row.title as never, lang) : chart;
  const [close] = useState(() => addedFrom() ?? into?.close ?? "#charts");
  return (
    <main className="main setup charts-add" id="charts" data-phase={phase}>
      <a className="link charts-close" href={close}>{tr(lang, "charts.close")}</a>
      {writesOff && <p className="notice setup-off" role="note">{tr(lang, "setup.writesOff")}</p>}
      {!opened && !missing && !blocked && <div className="page charts-opening" aria-busy="true">{row && <h1>{name}</h1>}<p className="lead" role="status">{tr(lang, "charts.loading")}</p></div>}
      {missing && <div className="page"><p className="notice" role="note">{tr(lang, "charts.missing")}</p></div>}
      {blocked && row && (
        <div className="page charts-done">
          <h1>{name}</h1>
          <p className="notice" role="note">{row.off ? textOf(row.off as never, lang) : tr(lang, "charts.notYet")}</p>
          <p><a className="link" href={close}>{tr(lang, "charts.back")}</a></p>
        </div>
      )}
      {phase === "done" && !into && (
        <div className="page charts-done">
          <h1>{tr(lang, "charts.added", { chart: name })}</h1>
          <p className="lead">{tr(lang, "charts.addedLead")}</p>
          <Places client={session.client} chart={chart} lang={lang} />
          <p><a className="setup-button charts-open" href={chartsHash({ chart })}>{tr(lang, "charts.open")}</a></p>
        </div>
      )}
      <div className="setup-screens" ref={box} hidden={phase === "done" || missing || blocked} />
    </main>
  );
}

/** The words of the setup's one agreement, for a chart: "Add to Nova". */
const addWords = (agent?: string) => Object.fromEntries((["en", "fr"] as const).map(l => [l, { "setup.install": agent ? tr(l, "charts.addTo", { agent }) : tr(l, "charts.addPlain") }]));

/** A chart whose state is not read yet (a setting just changed): the page asks again this often, this many times. */
const NOT_READ_POLL_MS = 2000, NOT_READ_TRIES = 30;

type DetailEl = HTMLElement & { detail?: unknown; source?: SystemSource };

/** The page of a chart added: its state, its settings, what came with it, what it did lately, its version. */
function ChartDetailPage({ session, lang, source, agent, example, chart }: P & { chart: string }) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<DetailEl | undefined>(undefined);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState<unknown>();
  const [doc, setDoc] = useState<SystemDocument | null>(null);
  const [driven, setDriven] = useState(false);
  useEffect(() => {
    const d = document.createElement("alta-chart-detail") as DetailEl;
    let gone = false, again: ReturnType<typeof setTimeout> | undefined;
    d.source = source;
    d.setAttribute("lang", document.documentElement.lang || "en");
    d.addEventListener("alta-chart-change", e => {
      const x = (e as CustomEvent<{ chart: string; need?: string; value?: string }>).detail;
      goTo(x.value ? chartsHash({ chart: x.chart, act: "change", value: x.value }) : `#setup/${x.chart}/need-${x.need}`);
    });
    d.addEventListener("alta-chart-update", () => goTo(chartsHash({ chart, act: "update" })));
    d.addEventListener("alta-chart-remove", () => goTo(chartsHash({ chart, act: "remove" })));
    // Automatic updates on or off: the release is unpinned or pinned, then the page shows what the server kept.
    d.addEventListener("alta-chart-updates", e => {
      const x = (e as CustomEvent<{ chart: string; on: boolean }>).detail;
      const l = document.documentElement.lang === "fr" ? "fr" : "en";
      void session.client.chartUpdates?.({ id: x.chart, on: x.on, reason: tr(l, "charts.updatesOffReason") })
        .then(async r => {
          const kept = (x: Partial<ChartDetail>) => { const now = d.detail as ChartDetail | undefined; if (!gone && now) d.detail = { ...now, ...x }; };
          kept({ pinned: r.pinned || undefined });
          // What a newer version waits for follows the switch: the catalog says it.
          const c = (await source.charts()).find(y => y.id === x.chart);
          kept({ update: c?.update ? { version: c.version, how: c.update } : undefined });
        })
        .catch(() => { /* refused (capability off): the switch stays as the server keeps it */ });
    });
    box.current!.append(d);
    el.current = d;
    const read = async (tries: number) => {
      const [doc, catalog] = await Promise.all([source.system().catch(() => null), source.charts()]);
      const c = catalog.find(x => x.id === chart);
      if (gone) return;
      if (!c) { setMissing(true); return; }
      // Not added anywhere on this machine (no release in the document, none listed here): its page is the drawer that
      // adds it, never the page of a chart added.
      if (doc && !c.installed && !doc.releases.some(x => x.chart === chart)) { location.replace(chartsHash({ chart, act: "add" })); return; }
      setTitle(c.title); setDoc(doc);
      const history = !session.demo && session.client.chartHistory ? (await session.client.chartHistory(chart).catch(() => null))?.releases ?? [] : [];
      if (gone) return;
      const detail = chartDetailOf(c, doc, history, catalog);
      d.detail = detail;
      setDriven(!!detail.driven);
      // An update under way is followed to its end, however long; then its state is read.
      if (detail.driven) again = setTimeout(() => { read(NOT_READ_TRIES).catch(() => { /* the page keeps what it shows */ }); }, NOT_READ_POLL_MS);
      else if (detail.sync === "unknown" && tries > 0) again = setTimeout(() => { read(tries - 1).catch(() => { /* the page keeps what it shows */ }); }, NOT_READ_POLL_MS);
    };
    read(NOT_READ_TRIES).catch(() => { if (!gone) setMissing(true); });
    return () => { gone = true; clearTimeout(again); d.remove(); };
  }, [session, source, chart]);
  useEffect(() => { if (agent) el.current?.setAttribute("agent", agent); }, [agent]);
  useEffect(() => { el.current?.setAttribute("lang", lang); }, [lang]);
  const todo = doc?.todo.filter(t => t.chart === chart) ?? [];
  return (
    <main className="main charts" id="charts">
      <div className="page page-wide">
        <p className="eyebrow"><a className="link" href="#charts">{tr(lang, "charts.back")}</a> / <span>{title ? textOf(title as never, lang) : chart}</span></p>
        {example && <p className="notice" role="note">{tr(lang, "charts.demo")}</p>}
        {missing && <p className="notice" role="note">{tr(lang, "charts.missing")}</p>}
        {/* What is left to do on it (an install left halfway, a proof that fails): the document's todos, each resumed from here. */}
        {!!todo.length && !driven && <TodoRows todo={todo} connections={doc!.connections} lang={lang} />}
        {!driven && !missing && doc && <Places client={session.client} chart={chart} lang={lang} />}
        <div className="charts-detail" ref={box} />
        {!example && !missing && doc && <Preferences client={session.client} chart={chart} lang={lang} agent={agent} />}
      </div>
    </main>
  );
}

type JourneyEl = HTMLElement & { onboarding?: unknown; kept?: readonly string[]; view?: { complete?: boolean; missing?: string[] } };

/** Removes a chart: asked once, then its remove quest undoes what it made, each step with its plan; then it is forgotten. */
/** The title of a space as the machine's document names it (`spaces[].title`); its id until it is read, or when absent. */
export function useSpaceTitle(source: SystemSource, lang: Lang, space?: string): string | undefined {
  const [title, setTitle] = useState<string>();
  useEffect(() => {
    if (!space) return;
    let gone = false;
    source.system().then(d => { const t = d?.spaces?.find(x => x.id === space)?.title; if (!gone && t) setTitle(t); }, () => {});
    return () => { gone = true; };
  }, [source, space]);
  return space ? titledSpaces([{ id: space, title: title ?? space }], lang)[0]!.title : undefined;
}

/** The title of a chart of the catalog, in the page's language; its id until it is read. */
const chartTitleIn = (cs: readonly { id: string; title?: unknown }[], chart: string, lang: Lang): string => { const t = cs.find(c => c.id === chart)?.title; return t ? textOf(t as never, lang) : chart; };
export function useChartTitle(source: SystemSource, chart: string, lang: Lang): string {
  const [title, setTitle] = useState<unknown>();
  useEffect(() => {
    let gone = false;
    source.charts().then(cs => { const c = cs.find(x => x.id === chart); if (!gone && c) setTitle(c.title); }, () => {});
    return () => { gone = true; };
  }, [source, chart]);
  return title ? textOf(title as never, lang) : chart;
}

/** Where a page about one chart is: Charts, or its space, then the chart. */
export function ChartCrumb({ lang, chart, title, space, spaceTitle }: { lang: Lang; chart: string; title: string; space?: string; spaceTitle?: string }) {
  return (
    <p className="eyebrow">
      {space ? <a className="link" href={backOf(chart, space)}>{spaceTitle}</a> : <a className="link" href="#charts">{tr(lang, "charts.back")}</a>}
      {" / "}
      <a className="link" href={space ? spacesHash({ view: "instance", space, chart }) : chartsHash({ chart })}>{title}</a>
    </p>
  );
}

function ChartRemove({ session, lang, source, chart, space, reload }: P & { chart: string; space?: string; reload(): void }) {
  const box = useRef<HTMLDivElement>(null);
  const spaceTitle = useSpaceTitle(source, lang, space);
  const chartTitle = useChartTitle(source, chart, lang);
  const [asked, setAsked] = useState(false);
  // The first step agreed to: until then nothing is marked, and leaving keeps the chart as it is.
  const [begun, setBegun] = useState(false);
  // Refused (any reason but InUse): the server's own words, so the page never says a reason it did not give.
  const [failed, setFailed] = useState<string>();
  // Refused because other agents use this connector (409 InUse): who, as the refusal names them (the document may not list them yet).
  const [inUse, setInUse] = useState<{ chart: string; list: string }>();
  useEffect(() => {
    if (!asked) return;
    let gone = false, j: JourneyEl | undefined;
    (async () => {
      const client = clientIn(session, space);
      const r = await client.chartRemovePlan?.(chart);
      if (gone || !r) return;
      // The window's document is read again: the page gone back to no longer shows the chart.
      const back = () => { reload(); goTo(space ? backOf(chart, space) : "#charts"); };
      if (!r.steps) { await client.chartRemove?.(chart); await client.chartForget?.(chart); if (!gone) back(); return; }
      setBegun(r.removing);
      // The title is read before the steps show: the page may be opened and the button pressed before the catalog answered.
      const named = chartTitleIn(await source.charts().catch(() => []), chart, lang);
      if (gone) return;
      const agreed = () => { setBegun(true); reload(); };
      j = document.createElement("alta-journey") as JourneyEl;
      j.setAttribute("play", "");
      j.setAttribute("hide-skipped", "");
      j.setAttribute("heading", tr(lang, "charts.removeSteps", { chart: named }));
      j.addEventListener("alta-agreed", agreed);
      j.addEventListener("alta-run-state", agreed);
      j.addEventListener("alta-journey-change", async () => {
        // Its remove quest gone from the game: the server forgot it after its last step.
        const forgotten = !!j?.view?.missing?.includes(chart);
        if (!j?.view?.complete && !forgotten) return;
        // After the server's own, forget answers that it is done.
        if (!forgotten) await client.chartForget?.(chart).catch(() => undefined);
        back();
      });
      j.onboarding = { schema: "alta.onboarding/0.3", beats: [{ id: chart, kind: "quest", quest: r.quest }] };
      box.current?.append(j);
    })().catch(async (e: { reason?: string; code?: string; message?: string; usedBy?: string[] }) => {
      if (gone) return;
      if (e?.reason !== "InUse") { setFailed(e?.code || e?.message || "error"); setAsked(false); return; }
      const [doc, catalog] = await Promise.all([source.system().catch(() => null), source.charts().catch(() => [])]);
      if (!gone) setInUse({ chart: chartTitleIn(catalog, chart, lang), list: listIn(lang, (e.usedBy ?? []).map(ref => nameOf(ref, doc, catalog, lang))) });
      setAsked(false);
    });
    return () => { gone = true; j?.remove(); };
  }, [session, chart, asked, space]);
  return (
    <main className="main charts" id="charts" data-space={space}>
      <div className="page">
        <ChartCrumb lang={lang} chart={chart} title={chartTitle} space={space} spaceTitle={spaceTitle} />
        {!asked && (
          <div className="charts-remove">
            <h1>{tr(lang, "charts.removeTitle", { chart: chartTitle })}</h1>
            <p className="lead">{tr(lang, "charts.removeAsk", { chart: chartTitle })}</p>
            <p className="charts-remove-acts">
              <button type="button" className="setup-button" onClick={() => setAsked(true)}>{tr(lang, "charts.removeYes")}</button>
              <a className="link" href={space ? spacesHash({ view: "instance", space, chart }) : chartsHash({ chart })}>{tr(lang, "charts.removeNo")}</a>
            </p>
          </div>
        )}
        {failed && <p className="notice charts-remove-refused" role="alert">{tr(lang, "charts.removeRefused", { why: failed })}</p>}
        {inUse && <p className="notice charts-in-use" role="alert">{tAccounts(lang, "remove.inUse", inUse)}</p>}
        {asked && !begun && <p className="charts-remove-acts"><a className="link" href={space ? spacesHash({ view: "instance", space, chart }) : chartsHash({ chart })}>{tr(lang, "charts.removeNo")}</a></p>}
        <div className="journey" ref={box} />
      </div>
    </main>
  );
}

/** Updates a chart to the catalog's version: what that version asks for, one agreement, then its install quest. */
function ChartUpdate({ session, lang, source, chart, space }: P & { chart: string; space?: string }) {
  const client = clientIn(session, space);
  const after = space ? spacesHash({ view: "instance", space, chart }) : chartsHash({ chart });
  const spaceTitle = useSpaceTitle(source, lang, space);
  const title = useChartTitle(source, chart, lang);
  const [plan, setPlan] = useState<ChartUpdatePlan>();
  const [phase, setPhase] = useState<"ask" | "run">("ask");
  const [problem, setProblem] = useState<string>();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let gone = false;
    client.chartUpdatePlan?.(chart).then(p => { if (!gone) setPlan(p); }, (e: { reason?: string; message?: string }) => {
      if (gone) return;
      if (e?.reason === "UpToDate") goTo(after); else setProblem(String(e?.message ?? e));
    });
    return () => { gone = true; };
  }, [session, chart, space]);
  // One agreement: the server runs the steps, the chart's page follows them and shows what is left to do, if anything.
  const update = async () => {
    if (!plan) return;
    setProblem(undefined);
    setPhase("run");
    try {
      const r = await client.chartUpdate?.({ id: chart, version: plan.to.version, revision: plan.from.revision });
      if (!r) throw new Error("no update");
      // The server runs the steps from the agreement on, except when a chart is to be installed first.
      if (r.driving) { goTo(after); return; }
      const end = async () => { await client.chartDrive?.(chart, r.rewrite); goTo(after); };
      // A chart the new version requires, and that is not here yet, is installed first.
      const first = await requiresFirst(client, source, chart, space).catch((): string[] => []);
      if (!first.length) { await end(); return; }
      const j = document.createElement("alta-journey") as JourneyEl;
      j.setAttribute("play", ""); j.setAttribute("hide-skipped", "");
      j.addEventListener("alta-journey-change", () => { if (j.view?.complete) end().catch(() => goTo(after)); });
      j.onboarding = { schema: "alta.onboarding/0.3", beats: first.map(id => ({ id, kind: "quest", quest: `core.${id}.install` })) };
      box.current?.append(j);
    } catch (e) {
      setPhase("ask");
      setProblem(String((e as Error)?.message ?? e));
    }
  };
  const l = lang === "fr" ? "fr" : "en";
  return (
    <main className="main charts" id="charts" data-space={space}>
      <div className="page charts-update">
        <ChartCrumb lang={lang} chart={chart} title={title} space={space} spaceTitle={spaceTitle} />
        <h1>{tr(lang, "charts.updateTitle", { chart: title })}</h1>
        {plan && <p className="lead">{tr(lang, "charts.updateLead", { from: plan.from.version, to: plan.to.version })}</p>}
        {plan && phase === "ask" && (
          <>
            {plan.adds[l].length > 0 && (
              <section data-part="adds">
                <h2>{tr(lang, "charts.updateAdds")}</h2>
                <ul>{plan.adds[l].map(x => <li key={x}>{x}</li>)}</ul>
              </section>
            )}
            <details data-part="asks" open={plan.widens.length > 0 && !plan.adds[l].length}>
              <summary>{tr(lang, "charts.updateAsks")}</summary>
              <p>{plan.asks[l]}</p>
            </details>
            {plan.refused && <p className="notice" role="note">{plan.refused.detail}</p>}
          </>
        )}
        {problem && <p className="notice" role="alert">{tr(lang, "charts.updateRefused", { why: problem })}</p>}
        {phase === "ask" && (
          <p className="charts-remove-acts">
            {plan && !plan.refused && <button type="button" className="setup-button" onClick={() => void update()}>{tr(lang, "charts.updateYes")}</button>}
            <a className="link" href={after}>{tr(lang, "charts.updateNo")}</a>
          </p>
        )}
        <div className="journey" ref={box} hidden={phase === "ask"} />
      </div>
    </main>
  );
}

type ChoiceEl = HTMLElement & { choices?: unknown[] };

/** Changes one value of a chart added: the value asked, then a new revision of its release and its install quest. */
function ChartValue({ session, lang, source, chart, value, space }: P & { chart: string; value: string; space?: string }) {
  const client = clientIn(session, space);
  const after = space ? spacesHash({ view: "instance", space, chart }) : chartsHash({ chart });
  const spaceTitle = useSpaceTitle(source, lang, space);
  const [edit, setEdit] = useState<ValueEdit | null>();
  const [name, setName] = useState<unknown>();
  const [picked, setPicked] = useState("");
  const [phase, setPhase] = useState<"ask" | "run">("ask");
  const [problem, setProblem] = useState<string>();
  const [ideas, setIdeas] = useState<string[]>([]);
  const pick = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let gone = false;
    (async () => {
      const c = (await source.charts()).find(x => x.id === chart);
      const history = !session.demo && client.chartHistory ? (await client.chartHistory(chart).catch(() => null))?.releases ?? [] : [];
      if (gone) return;
      const e = c ? valueEditOf(c, value, history) : undefined;
      setName(c?.title);
      setEdit(e ?? null);
      if (e) setPicked(e.now);
    })().catch(() => { if (!gone) setEdit(null); });
    return () => { gone = true; };
  }, [session, source, chart, value, space]);
  // A choice (or on and off) is the library's choice group; text and numbers are a field.
  useEffect(() => {
    if (!edit || (edit.kind !== "choice" && edit.kind !== "boolean") || phase !== "ask") return;
    const g = document.createElement("alta-choice-group") as ChoiceEl;
    g.setAttribute("density", "brief"); g.setAttribute("held", ""); g.setAttribute("lang", lang);
    if (edit.now) g.setAttribute("value", edit.now);
    g.choices = edit.kind === "boolean"
      ? [{ id: "true", label: { en: "On", fr: "Oui" } }, { id: "false", label: { en: "Off", fr: "Non" } }]
      : edit.choices;
    g.addEventListener("alta-choice-mark", e => setPicked((e as CustomEvent<{ id: string }>).detail.id));
    pick.current?.append(g);
    return () => g.remove();
  }, [edit, phase, lang]);
  // The names of this machine proposed under a text: read when the page opens, the field alone without them.
  useEffect(() => {
    if (!edit?.machineIdeas) return;
    let gone = false;
    client.chartIdeas?.({ id: chart, value }).then(x => { if (!gone) setIdeas(x.ideas); }, () => {});
    return () => { gone = true; };
  }, [edit, chart, value]);
  // An hour is picked, never typed.
  useEffect(() => {
    if (edit?.kind !== "time" || phase !== "ask") return;
    let gone = false, el: HTMLElement | undefined;
    void import("@altasystem/ui").then(({ timePicker }) => {
      if (gone) return;
      const p = timePicker(document, { hour: textOf({ en: "Hour", fr: "Heure" }, lang), minutes: "Minutes" }, setPicked);
      el = p.el;
      el.classList.add("charts-value-time"); el.setAttribute("aria-label", textOf(edit.label as never, lang));
      p.set(edit.now);
      pick.current?.append(el);
    });
    return () => { gone = true; el?.remove(); };
  }, [edit, phase, lang]);
  const save = async () => {
    if (!edit) return;
    if (edit.required && picked === "") { setProblem(tr(lang, "charts.valueNeeded")); return; }
    if (edit.pattern && !new RegExp(edit.pattern).test(picked)) { setProblem(tr(lang, "charts.valueBad")); return; }
    if (picked === edit.now) { goTo(after); return; }
    setProblem(undefined);
    setPhase("run");
    try {
      const kept = await accountsKept(client, installGuide(chart, [], space), [installKey(chart, space)]).catch((): string[] => []);
      const r = await client.chartInstall?.({ id: chart, values: valuesWith(edit, picked) });
      if (!r) throw new Error("no install");
      // The answer may ask for another chart (the iPad's connector in place of the reMarkable's): it is installed first.
      const first = await requiresFirst(client, source, chart, space).catch((): string[] => []);
      const j = document.createElement("alta-journey") as JourneyEl;
      j.setAttribute("play", ""); j.setAttribute("hide-skipped", "");
      // The steps the setting writes again (an agent's files) hold already for the journey: the server runs them.
      const end = async () => { if (r.rewrite?.length) await client.chartDrive?.(chart, r.rewrite).catch(() => undefined); goTo(after); };
      j.addEventListener("alta-journey-change", () => { if (j.view?.complete) void end(); });
      j.kept = kept;
      j.onboarding = { schema: "alta.onboarding/0.3", beats: [...first.map(id => ({ id, kind: "quest", quest: `core.${id}.install` })), { id: chart, kind: "quest", quest: r.quest }] };
      box.current?.append(j);
    } catch (e) {
      setPhase("ask");
      setProblem(String((e as Error)?.message ?? e));
    }
  };
  const title = name ? textOf(name as never, lang) : chart;
  return (
    <main className="main charts" id="charts">
      <div className="page charts-value">
        <ChartCrumb lang={lang} chart={chart} title={title} space={space} spaceTitle={spaceTitle} />
        {edit === null && <p className="notice" role="note">{tr(lang, "charts.missing")}</p>}
        {edit && (
          <>
            <h1>{textOf(edit.label as never, lang)}</h1>
            {edit.hint && <p className="lead">{textOf(edit.hint as never, lang)}</p>}
            {phase === "ask" && (
              <>
                <div ref={pick} />
                {(edit.kind === "text" || edit.kind === "number") && (
                  <input className="charts-value-field" type={edit.kind === "number" ? "number" : "text"} autoComplete="off" spellCheck={false}
                    aria-label={textOf(edit.label as never, lang)} value={picked} onChange={e => setPicked(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") void save(); }} />
                )}
                {ideas.length > 0 && (
                  <p className="charts-value-ideas">
                    {ideas.map(x => <button key={x} type="button" aria-pressed={picked === x} onClick={() => setPicked(x)}>{x}</button>)}
                  </p>
                )}
                {problem && <p className="notice" role="alert">{problem}</p>}
                <p className="charts-remove-acts">
                  <button type="button" className="setup-button" onClick={() => void save()}>{tr(lang, "charts.valueSave")}</button>
                  <a className="link" href={after}>{tr(lang, "charts.valueCancel")}</a>
                </p>
                <p className="charts-value-note">{tr(lang, "charts.valueNote")}</p>
              </>
            )}
          </>
        )}
        <div className="journey" ref={box} hidden={phase === "ask"} />
      </div>
    </main>
  );
}
