// Alta OS's page: the left bar and the page shown (Setup, System and its pages, Charts, Flows, Spaces and the decisions, Apps, or an app for Alta OS in its
// frame, by the address's hash), inside the UI library's provider (theme `alta`, the system's light or dark, words that address
// nobody, neutral words: no quest, world or game). An app's own page speaks as it says (its manifest's `register`).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { configure } from "@altasystem/ui";
import { DEFAULT_SPACE, waitingCount } from "@altasystem/ui-core";
import { useCurrentSpace } from "./chrome/workspace";
import { alertsSourceOf } from "./alerts/source";
import { Sidebar } from "./chrome/Sidebar";
import { PartHead } from "./chrome/PartHead";
import type { Place } from "./chrome/parts";
import { FirstSetup } from "./setup/SetupPage";
import { restNow, type Rest } from "./setup/rest";
import { ChartSetup } from "./setup/ChartSetup";
import { SystemFrame } from "./system/SystemFrame";
import { systemSourceOf, useSystemDoc } from "./system/source";
import { FlowsPage } from "./flows/FlowsPage";
import { ChartsPage } from "./charts/ChartsPage";
import { AppPage } from "./apps/AppPage";
import { AppsPage } from "./apps/AppsPage";
import { loadApps, type App as AltaApp } from "./apps/apps";
import { SpacesPage } from "./spaces/SpacesPage";
import { DecisionsPage } from "./spaces/DecisionsPage";
import { spacesSourceOf, useWaiting } from "./spaces/source";
import { SessionsPage } from "./sessions/SessionsPage";
import { HomePage } from "./home/HomePage";
import { sessionsSourceOf, useSessionRows } from "./sessions/source";
import { DashboardsPage } from "./dashboards/DashboardsPage";
import { t as dashboardsWords } from "./dashboards/strings";
import { AutomationsPage } from "./automations/AutomationsPage";
import { automationsSourceOf, useAutomationRows } from "./automations/source";
import { t as automationsWords } from "./automations/strings";
import { MemoryPage } from "./memory/MemoryPage";
import { DocumentsTabs } from "./memory/tabs";
import { automationFailed } from "@altasystem/ui-core";
import {
  appRouteOf, automationsRouteOf, chartOf, chartsRouteOf, dashboardsRouteOf, decisionsRouteOf, flowsRouteOf, memoryRouteOf, noPage, pageOf, sessionsHash, sessionsRouteOf, spacesHash, spacesRouteOf, stepOf, setupSpaceOf, systemRouteOf,
  type AppRoute, type ChartsRoute, type DecisionsRoute, type FlowsRoute, type Page, type SessionsRoute, type SpacesRoute, type SystemRoute,
} from "./chrome/pages";
import { firstLang, tr, type Key, type Lang } from "./i18n/strings";
import { noteAddress } from "./chrome/origin";
import { PageBoundary } from "./chrome/PageBoundary";
import type { Session } from "./journey/session";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      "alta-provider": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { theme?: string; scheme?: string; motion?: string; register?: string; words?: string };
    }
  }
}

/** The language the page starts in: the one picked in this tab, else the system's. */
export const startLang = (): Lang => (sessionStorage.getItem("alta-os.lang") as Lang | null) ?? firstLang();

/** The name of a page, in words, as the left bar says it (an app's page: its own title). */
const PAGE_NAME: Record<Exclude<Page, "dashboards" | "automations">, Key> = {
  setup: "nav.setup", home: "nav.home", system: "nav.settings", charts: "nav.team", flows: "nav.flows", spaces: "nav.spaces", sessions: "nav.sessions",
  decisions: "nav.decisions", apps: "nav.apps", app: "nav.apps", memory: "nav.memory",
};

export function App({ session }: { session: Session }) {
  const [lang, setLang] = useState<Lang>(startLang);
  const [page, setPage] = useState<Page>(() => pageOf(location.hash));
  const [chart, setChart] = useState<string | undefined>(() => chartOf(location.hash));
  const [step, setStep] = useState<string | undefined>(() => stepOf(location.hash));
  const [setupSpace, setSetupSpace] = useState<string | undefined>(() => setupSpaceOf(location.hash));
  const [flows, setFlows] = useState<FlowsRoute>(() => flowsRouteOf(location.hash) ?? { tab: "runs" });
  const [charts, setCharts] = useState<ChartsRoute>(() => chartsRouteOf(location.hash));
  const [spaces, setSpaces] = useState<SpacesRoute>(() => spacesRouteOf(location.hash) ?? { view: "list" });
  const [sessionsRoute, setSessionsRoute] = useState<SessionsRoute>(() => sessionsRouteOf(location.hash) ?? { view: "list" });
  const [decisions, setDecisions] = useState<DecisionsRoute>(() => decisionsRouteOf(location.hash) ?? {});
  const [systemRoute, setSystemRoute] = useState<SystemRoute>(() => systemRouteOf(location.hash) ?? { view: "overview" });
  const [appRoute, setAppRoute] = useState<AppRoute | undefined>(() => appRouteOf(location.hash));
  const [shownNav, setShownNav] = useState<string | undefined>();
  const [hash, setHash] = useState(() => location.hash);
  const [apps, setApps] = useState<AltaApp[]>([]);
  useEffect(() => { loadApps(session.token).then(setApps); }, [session]);
  // The routes of spaces, decisions, knowledge and threads (or the demo's), and what waits as the queue counts it.
  const spacesSource = useMemo(() => spacesSourceOf(session), [session]);
  const queue = useWaiting(spacesSource);
  // The machine's document, read once for the window: the left bar and System's pages read the same one.
  const systemSource = useMemo(() => systemSourceOf(session), [session]);
  const { doc: system, reload: reloadSystem } = useSystemDoc(systemSource, lang);
  // Another page opened (back from a step just done): the document is read again, not at its next turn.
  useEffect(() => { reloadSystem(); }, [hash, reloadSystem]);
  // Where an address with no page goes, and Setup with no chart: decided once per address, as soon as the document
  // says whether the first install is finished. Finished (or the demo): Home (`#home`, what waits in the workspace
  // shown), and Setup alone opens
  // System's overview (a step of a chart, `#setup/<chart>[/<step>]`, still opens Setup). Not finished: Setup.
  const decided = system.state !== "loading";
  // The setup screen says when everything the app waits for is there; the document says it a moment later.
  const [setupNow, setSetupNow] = useState<{ going: boolean; open: boolean; heard: boolean; rest?: Rest }>({ going: false, open: false, heard: false });
  const setUp = session.demo || setupNow.open || (system.state === "ready" && system.doc.setup.done);
  const behind = setupNow.going || (system.state === "ready" && !session.demo && !!system.doc.setup.behind);
  const rest = restNow(behind, setUp, setupNow.heard, setupNow.rest);
  const home = noPage(hash);
  const bareSetup = /^#setup\/?$/.test(hash);
  const checked = useRef<string | null>(null);
  useEffect(() => {
    if (!decided || checked.current === hash) return;
    checked.current = hash;
    // What still goes on in the background has its page at Setup's address.
    if (!setUp || !(home || bareSetup) || (bareSetup && behind)) return;
    location.replace(`${location.pathname}${location.search}${home ? "#home" : "#system"}`);
  }, [decided, setUp, hash, home, bareSetup, behind, system]);
  useEffect(() => {
    const on = (e: HashChangeEvent) => {
      noteAddress(e.oldURL, e.newURL);
      setPage(pageOf(location.hash)); setChart(chartOf(location.hash)); setStep(stepOf(location.hash)); setSetupSpace(setupSpaceOf(location.hash));
      setFlows(flowsRouteOf(location.hash) ?? { tab: "runs" });
      setCharts(chartsRouteOf(location.hash));
      setSpaces(spacesRouteOf(location.hash) ?? { view: "list" });
      setSessionsRoute(sessionsRouteOf(location.hash) ?? { view: "list" });
      setDecisions(decisionsRouteOf(location.hash) ?? {});
      setSystemRoute(systemRouteOf(location.hash) ?? { view: "overview" });
      setAppRoute(appRouteOf(location.hash)); setShownNav(undefined); setHash(location.hash);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  // The sessions of the workspace shown (the menu lists the latest), once the machine is set up.
  const sessionsSource = useMemo(() => sessionsSourceOf(session), [session]);
  const space = useCurrentSpace(system.state === "ready" ? system.doc.spaces : undefined);
  const spaceId = space?.id ?? DEFAULT_SPACE;
  const sessionRows = useSessionRows(sessionsSource, decided && setUp ? spaceId : undefined);
  // The automations of the workspace shown whose last run failed: the menu counts them.
  const automationRows = useAutomationRows(useMemo(() => automationsSourceOf(session), [session]), decided && setUp ? spaceId : undefined, 120_000);
  const automationsLook = automationRows?.filter(automationFailed).length ?? 0;
  // ⌘N / Ctrl+N: a new session in the workspace shown.
  useEffect(() => {
    if (!decided || !setUp) return;
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "n") return;
      e.preventDefault();
      location.hash = sessionsHash({ view: "new", space: spaceId });
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [decided, setUp, spaceId]);
  const go = useCallback((p: Page, c?: string, st?: string) => { location.hash = c ? (st ? `${p}/${c}/${st}` : `${p}/${c}`) : p; }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    sessionStorage.setItem("alta-os.lang", lang);
    configure({ client: session.client, lang });
  }, [lang, session]);
  const onNav = useCallback((id: string) => setShownNav(id), []);
  const app = appRoute ? apps.find(a => a.id === appRoute.app) : undefined;
  const current = page === "app" && appRoute && app ? { app: app.id, nav: shownNav ?? appRoute.nav ?? app.nav[0]?.id ?? "" } : undefined;
  // The first setup: shown at its address, wherever nothing else is yet, and alone while the app waits for its install;
  // what it leaves in the background goes on behind the other pages.
  const waits = !decided && (home || bareSetup), first = !waits && (setupNow.going && !setupNow.open || (!chart && (page === "setup" || (page === "home" && decided && !setUp))));
  // Opened: the page that says so stays in front, at Setup's own address, until another one is picked.
  const onSetup = useCallback((going: boolean, open: boolean, rest?: Rest) => {
    if (open && /^#?(home)?$/.test(location.hash)) { checked.current = "#setup"; location.replace(`${location.pathname}${location.search}#setup`); }
    setSetupNow(was => ({ going, open: was.open || open, heard: was.heard || !!rest, ...(rest ? { rest } : {}) }));
  }, []);
  const place: Place = { page, ...(page === "spaces" ? { spaces } : page === "charts" ? { charts } : page === "system" ? { system: systemRoute } : {}) };
  const motion = matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : undefined;
  return (
    <alta-provider theme="alta" scheme="auto" register="impersonal" words="neutral" motion={motion}>
      <div className="shell">
        <Sidebar setUp={setUp} rest={rest} lang={lang} setLang={setLang} demo={session.demo} place={place} token={session.token} system={system}
          sessionsRoute={page === "sessions" ? sessionsRoute : undefined} sessions={sessionRows} automationsLook={automationsLook} alerts={alertsSourceOf(session)}
          spaceWaiting={queue ? (space: string) => waitingCount(queue, space) : undefined} />
        <div className="shell-page">
        {!first && !waits && <PartHead lang={lang} place={place} space={spaceId} todo={system.state === "ready" ? system.doc.todo.length : 0} app={app} nav={current?.nav}
          memory={<DocumentsTabs session={session} lang={lang} space={spaceId} open={place.spaces?.view === "space" && place.spaces.doc !== undefined} />} />}
        <PageBoundary lang={lang} page={page === "app" && app ? app.name[lang] : page === "dashboards" ? dashboardsWords(lang, "title") : page === "automations" ? automationsWords(lang, "title") : tr(lang, PAGE_NAME[page])} at={hash}>
        {first ? null : waits ? <main className="main" aria-busy="true" />
          : page === "app" && appRoute ? <AppPage app={app} route={appRoute} lang={lang} token={session.token} onNav={onNav} />
          : page === "system" ? <SystemFrame session={session} lang={lang} setLang={setLang} route={systemRoute} system={system} source={systemSource} reload={reloadSystem} go={go} rest={rest} />
          : page === "charts" ? <ChartsPage key={charts.chart ? `${charts.chart}/${charts.act ?? ""}` : ""} session={session} lang={lang} route={charts} reload={reloadSystem} />
          : page === "flows" ? <FlowsPage session={session} lang={lang} route={flows} space={spaceId} spaces={system.state === "ready" ? Object.fromEntries((system.doc.spaces ?? []).map(x => [x.id, x.title])) : undefined} />
          : page === "spaces" ? <SpacesPage session={session} lang={lang} route={spaces} source={spacesSource} system={system} reload={reloadSystem} />
          : page === "home" && (setUp || !decided) ? <HomePage lang={lang} sessions={sessionsSource} spaces={spacesSource} system={system} space={space} rows={sessionRows} queue={queue} alerts={alertsSourceOf(session)} />
          : page === "sessions" ? <SessionsPage lang={lang} source={sessionsSource} route={sessionsRoute} system={system} space={space} />
          : page === "dashboards" ? <DashboardsPage session={session} lang={lang} route={dashboardsRouteOf(hash) ?? {}} space={space} />
          : page === "automations" ? <AutomationsPage session={session} lang={lang} route={automationsRouteOf(hash) ?? { view: "list" }} system={system} space={space} />
          : page === "memory" ? <MemoryPage session={session} lang={lang} route={memoryRouteOf(hash) ?? { tab: "graph" }} space={space} spaces={spacesSource} system={system} reload={reloadSystem} />
          : page === "decisions" ? <DecisionsPage lang={lang} source={spacesSource} route={decisions} example={spacesSource.mode() === "demo"} go={hash => { location.hash = hash; }} />
          : page === "apps" ? <AppsPage lang={lang} apps={apps} />
          : chart ? <ChartSetup key={`${setupSpace ?? ""}/${chart}/${step ?? ""}`} session={session} lang={lang} chart={chart} step={step} space={setupSpace} go={go} /> : null}
        </PageBoundary>
        {(first || behind) && <PageBoundary lang={lang} page={tr(lang, "nav.setup")} at="setup"><FirstSetup session={session} lang={lang} go={go} hidden={!first} onGoing={onSetup} /></PageBoundary>}
        </div>
      </div>
    </alta-provider>
  );
}
