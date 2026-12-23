// The Setup page: what Alta OS gives an agent, the setup itself (the UI library's <alta-setup> over the guide
// setup/journey.json: the questions, one install, the sign-in), then the agent ready. `#setup/<chart>` is one chart's
// install (./ChartSetup).
import { useCallback, useEffect, useRef, useState } from "react";
import { iconSvg } from "@altasystem/ui";
import { JOURNEY, SHIPPED, type Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";
import { systemHash, type Page } from "../chrome/pages";

type Go = (page: Page, chart?: string, step?: string) => void;
type Made = { name?: string; icon?: string; facts: { label: string; value: string }[] };
/** What is left to install once the agent answers (the element's `rest`). */
type Rest = { done: number; total: number; now?: string; doing?: string; percent?: number; minutes?: number; waits: boolean };
type SetupEl = HTMLElement & { rest?: Rest; onboarding?: unknown; shipped?: readonly string[]; made: Made; begin(): void; journey?: { get(): { game?: { caps?: Record<string, boolean> } } } };


/** An icon of the library's set. */
function Icon({ name, size }: { name: string; size: number }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => { const s = iconSvg(name); if (s) { s.setAttribute("width", String(size)); s.setAttribute("height", String(size)); box.current?.replaceChildren(s); } }, [name, size]);
  return <span className="setup-icon" ref={box} aria-hidden="true" />;
}

/**
 * The setup itself. Once its install goes, the window keeps it whatever page is shown (`hidden`): the agent is opened as
 * soon as it answers, and the rest goes on behind. `onGoing` says when it does and when it is over.
 */
export function FirstSetup({ session, lang, go, hidden, onGoing }: { session: Session; lang: Lang; go: Go; hidden: boolean; onGoing(going: boolean): void }) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<SetupEl | null>(null);
  const [phase, setPhase] = useState("loading");
  const [made, setMade] = useState<Made>({ facts: [] });
  const [writesOff, setWritesOff] = useState(false);
  const [rest, setRest] = useState<Rest | undefined>();
  /** The install in front, though the agent answers. */
  const [shown, setShown] = useState(false);
  const words = useRef(lang);
  words.current = lang;

  // Made once: the element keeps its install while the page re-renders around it.
  useEffect(() => {
    const s = document.createElement("alta-setup") as SetupEl;
    const onPhase = (e: Event) => {
      const now = (e as CustomEvent<{ phase: string }>).detail.phase;
      setPhase(now); onGoing(now === "install");
      setMade(s.made);
      setWritesOff(!session.demo && s.journey?.get().game?.caps?.setup === false);
    };
    const onRest = () => { setRest(s.rest); setMade(s.made); };
    // The person is elsewhere while it installs: the system says that something is needed.
    const onNeed = (e: Event) => {
      if (session.demo || document.hasFocus() || typeof Notification === "undefined") return;
      const body = (e as CustomEvent<{ title: string }>).detail.title;
      void Notification.requestPermission().then(p => { if (p === "granted") new Notification(tr(words.current, "setup.needed"), { body }).onclick = () => window.focus(); });
    };
    s.addEventListener("alta-setup-change", onPhase);
    s.addEventListener("alta-setup-need", onNeed);
    s.addEventListener("alta-setup-rest", onRest);
    s.shipped = SHIPPED;
    s.onboarding = JOURNEY;
    s.setAttribute("heading", tr(words.current, "setup.title"));
    box.current!.append(s);
    el.current = s;
    return () => { s.removeEventListener("alta-setup-change", onPhase); s.removeEventListener("alta-setup-need", onNeed); s.removeEventListener("alta-setup-rest", onRest); s.remove(); el.current = null; onGoing(false); };
  }, [session, onGoing]);
  useEffect(() => { el.current?.setAttribute("heading", tr(lang, "setup.title")); if (el.current) setMade(el.current.made); }, [lang]);

  const early = phase === "install" && !!rest, front = phase === "done" || (early && !shown);
  return (
    <main className="main setup" id="setup" data-phase={front ? "done" : phase} hidden={hidden}>
      {session.demo && phase === "start" && <p className="setup-demo">{tr(lang, "demo.note")}</p>}
      {writesOff && <p className="notice setup-off" role="note">{tr(lang, "setup.writesOff")}</p>}
      {phase === "start" && <Welcome lang={lang} start={() => el.current?.begin()} />}
      {early && shown && <p className="ready-rest"><button type="button" onClick={() => setShown(false)}>{tr(lang, "ready.restBack", { agent: made.name ?? tr(lang, "ready.agent") })}</button></p>}
      {front && <Ready session={session} lang={lang} made={made} go={go} rest={early ? rest : undefined} open={() => setShown(true)} />}
      <div className="setup-screens" ref={box} hidden={phase === "start" || front} />
    </main>
  );
}

const PARTS = [["memory", "setup.memory", "setup.memoryText"], ["team", "setup.team", "setup.teamText"], ["flow", "setup.flow", "setup.flowText"], ["pulse", "setup.pulse", "setup.pulseText"]] as const;

/** The first page: the agent in the middle, what Alta OS puts around it. */
function Welcome({ lang, start }: { lang: Lang; start(): void }) {
  return (
    <div className="welcome">
      <header>
        <h1>{tr(lang, "setup.head")}</h1>
        <p className="lead">{tr(lang, "setup.headLead")}</p>
      </header>
      <div className="welcome-grid">
        <section className="welcome-agent">
          <span className="setup-tile"><Icon name="openclaw" size={76} /></span>
          <h2>{tr(lang, "setup.agent")}</h2>
          <p>{tr(lang, "setup.agentText")}</p>
        </section>
        {PARTS.map(([icon, title, text]) => (
          <section key={icon} className="welcome-part">
            <h2><Icon name={icon} size={26} />{tr(lang, title)}</h2>
            <p>{tr(lang, text)}</p>
          </section>
        ))}
        <section className="welcome-store">
          <Icon name="apps" size={24} />
          <h2>{tr(lang, "setup.store")}</h2>
          <p>{tr(lang, "setup.storeText")}</p>
        </section>
      </div>
      <div className="setup-go">
        <button type="button" className="setup-button" onClick={start}>{tr(lang, "setup.start")}</button>
        <p>{tr(lang, "setup.startNote")}</p>
      </div>
    </div>
  );
}

/** The agent is there: its conversation first, what is still being installed (`rest`), the rest for later. */
function Ready({ session, lang, made, go, rest, open }: { session: Session; lang: Lang; made: Made; go: Go; rest?: Rest; open(): void }) {
  const [state, setState] = useState<"" | "opening" | "failed">("");
  const agent = made.name ?? tr(lang, "ready.agent"), person = made.facts.at(-1)?.value;
  const hello = useCallback(async () => {
    setState("opening");
    try {
      const plan = await session.client.plan({ executor: "app.open", args: { app: "chat" } });
      let run = await session.client.agree(plan.planId, { executor: plan.executor });
      for (let i = 0; run.state === "running" && i < 60; i++) { await new Promise(r => setTimeout(r, 500)); run = await session.client.run(run.id); }
      setState(run.state === "ok" ? "" : "failed");
    } catch { setState("failed"); }
  }, [session]);
  // The channels add up (RFC 0040): connecting one moves no agent, so the card opens System › Channels.
  const next = [
    ["telegram", "ready.phone", "ready.phoneLink", () => { location.hash = systemHash({ view: "channels" }); }],
    ["mac", "ready.system", "ready.systemLink", () => go("system")],
    ["apps", "ready.apps", "ready.appsLink", () => go("charts")],
  ] as const;
  return (
    <div className="ready">
      <header className="ready-head">
        <span className="setup-tile"><Icon name={made.icon ?? "openclaw"} size={84} /></span>
        <div>
          <h1>{tr(lang, "ready.title", { agent })}</h1>
          <p className="lead">{rest ? tr(lang, "ready.leadEarly", { agent }) : person ? tr(lang, "ready.lead", { agent, person }) : tr(lang, "ready.leadPlain")}</p>
        </div>
      </header>
      <div className="setup-go">
        <button type="button" className="setup-button" disabled={state === "opening"} onClick={() => void hello()}>{state === "opening" ? tr(lang, "ready.opening") : tr(lang, "ready.hello", { agent })}</button>
        <p role="status">{state === "failed" ? tr(lang, "ready.helloFailed", { agent }) : tr(lang, "ready.helloNote")}</p>
      </div>
      {rest && (
        <div className="ready-rest" role="status">
          <p><strong>{rest.waits ? tr(lang, "ready.restWaits") : tr(lang, "ready.rest", { done: String(rest.done), total: String(rest.total) })}</strong>{!rest.waits && rest.now && <span>{tr(lang, "ready.restNow", { what: rest.doing ?? rest.now })}{rest.percent ? tr(lang, "ready.restPercent", { n: String(rest.percent) }) : ""}</span>}
            {!rest.waits && !!rest.minutes && <span>{tr(lang, rest.minutes > 1 ? "ready.restLeft" : "ready.restLeftOne", { n: String(rest.minutes) })}</span>}</p>
          <button type="button" onClick={open}>{tr(lang, "ready.restOpen")}</button>
        </div>
      )}
      <section>
        <h2 className="ready-next">{tr(lang, "ready.next")}</h2>
        <ul className="ready-cards">
          {next.map(([icon, title, link, open]) => (
            <li key={icon}><button type="button" data-card={icon} onClick={open}>
              <span className="setup-tile setup-tile-s"><Icon name={icon} size={24} /></span>
              <span className="ready-words"><span className="ready-title">{tr(lang, title, { agent })}</span><span className="ready-link">{tr(lang, link)}</span></span>
            </button></li>
          ))}
        </ul>
      </section>
      {!rest && <p className="ready-care">{tr(lang, "ready.care")}</p>}
    </div>
  );
}
