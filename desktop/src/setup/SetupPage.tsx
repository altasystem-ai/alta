// The Setup page: what Alta OS gives an agent, the setup itself (the UI library's <alta-setup> over the guide
// setup/journey.json: the questions, one install, the sign-in), then the agent ready. `#setup/<chart>` is one chart's
// install (./ChartSetup).
import { useCallback, useEffect, useRef, useState } from "react";
import { iconSvg } from "@altasystem/ui";
import { JOURNEY, SHIPPED, type Session } from "../journey/session";
import { tr, type Lang } from "../i18n/strings";
import type { Page } from "../chrome/pages";
import { moveNeed } from "../system/channels/TelegramPage";
import { ChartSetup } from "./ChartSetup";

type Go = (page: Page, chart?: string, step?: string) => void;
type Made = { name?: string; icon?: string; facts: { label: string; value: string }[] };
type SetupEl = HTMLElement & { onboarding?: unknown; shipped?: readonly string[]; made: Made; begin(): void; journey?: { get(): { game?: { caps?: Record<string, boolean> } } } };

export function SetupPage(p: { session: Session; lang: Lang; chart?: string; step?: string; space?: string; go: Go }) {
  return p.chart ? <ChartSetup {...p} chart={p.chart} /> : <FirstSetup session={p.session} lang={p.lang} go={p.go} />;
}

/** An icon of the library's set. */
function Icon({ name, size }: { name: string; size: number }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => { const s = iconSvg(name); if (s) { s.setAttribute("width", String(size)); s.setAttribute("height", String(size)); box.current?.replaceChildren(s); } }, [name, size]);
  return <span className="setup-icon" ref={box} aria-hidden="true" />;
}

function FirstSetup({ session, lang, go }: { session: Session; lang: Lang; go: Go }) {
  const box = useRef<HTMLDivElement>(null);
  const el = useRef<SetupEl | null>(null);
  const [phase, setPhase] = useState("loading");
  const [made, setMade] = useState<Made>({ facts: [] });
  const [writesOff, setWritesOff] = useState(false);
  const words = useRef(lang);
  words.current = lang;

  // Made once: the element keeps its install while the page re-renders around it.
  useEffect(() => {
    const s = document.createElement("alta-setup") as SetupEl;
    const onPhase = (e: Event) => {
      setPhase((e as CustomEvent<{ phase: string }>).detail.phase);
      setMade(s.made);
      setWritesOff(!session.demo && s.journey?.get().game?.caps?.setup === false);
    };
    // The person is elsewhere while it installs: the system says that something is needed.
    const onNeed = (e: Event) => {
      if (session.demo || document.hasFocus() || typeof Notification === "undefined") return;
      const body = (e as CustomEvent<{ title: string }>).detail.title;
      void Notification.requestPermission().then(p => { if (p === "granted") new Notification(tr(words.current, "setup.needed"), { body }).onclick = () => window.focus(); });
    };
    s.addEventListener("alta-setup-change", onPhase);
    s.addEventListener("alta-setup-need", onNeed);
    s.shipped = SHIPPED;
    s.onboarding = JOURNEY;
    s.setAttribute("heading", tr(words.current, "setup.title"));
    box.current!.append(s);
    el.current = s;
    return () => { s.removeEventListener("alta-setup-change", onPhase); s.removeEventListener("alta-setup-need", onNeed); s.remove(); el.current = null; };
  }, [session]);
  useEffect(() => { el.current?.setAttribute("heading", tr(lang, "setup.title")); if (el.current) setMade(el.current.made); }, [lang]);

  return (
    <main className="main setup" id="setup" data-phase={phase}>
      {session.demo && phase === "start" && <p className="setup-demo">{tr(lang, "demo.note")}</p>}
      {writesOff && <p className="notice setup-off" role="note">{tr(lang, "setup.writesOff")}</p>}
      {phase === "start" && <Welcome lang={lang} start={() => el.current?.begin()} />}
      {phase === "done" && <Ready session={session} lang={lang} made={made} go={go} />}
      <div className="setup-screens" ref={box} hidden={phase === "start" || phase === "done"} />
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

/** The last page: the agent is there. Its conversation first, the rest for later. */
function Ready({ session, lang, made, go }: { session: Session; lang: Lang; made: Made; go: Go }) {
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
  // Telegram is the answer to a question of the team's chart: given here, then its steps (the bot, the phone) follow.
  // The answer takes a few seconds (the agents are asked first): the card says so, and says when it did not go through.
  const [phone, setPhone] = useState<"" | "opening" | "failed">("");
  const telegram = useCallback(async () => {
    const a = { id: "core-agents", need: "channel", provider: "telegram" };
    setPhone("opening");
    try {
      if (!session.demo) await moveNeed(session.client, a);
      go("setup", a.id, "signin-need-telegram");
    } catch { setPhone("failed"); }
  }, [session, go]);
  const next = [
    ["telegram", "ready.phone", phone === "opening" ? "ready.opening" : phone === "failed" ? "ready.phoneFailed" : "ready.phoneLink", () => void telegram()],
    ["mac", "ready.system", "ready.systemLink", () => go("system")],
    ["apps", "ready.apps", "ready.appsLink", () => go("charts")],
  ] as const;
  return (
    <div className="ready">
      <header className="ready-head">
        <span className="setup-tile"><Icon name={made.icon ?? "openclaw"} size={84} /></span>
        <div>
          <h1>{tr(lang, "ready.title", { agent })}</h1>
          <p className="lead">{person ? tr(lang, "ready.lead", { agent, person }) : tr(lang, "ready.leadPlain")}</p>
        </div>
      </header>
      <div className="setup-go">
        <button type="button" className="setup-button" disabled={state === "opening"} onClick={() => void hello()}>{state === "opening" ? tr(lang, "ready.opening") : tr(lang, "ready.hello", { agent })}</button>
        <p role="status">{state === "failed" ? tr(lang, "ready.helloFailed", { agent }) : tr(lang, "ready.helloNote")}</p>
      </div>
      <section>
        <h2 className="ready-next">{tr(lang, "ready.next")}</h2>
        <ul className="ready-cards">
          {next.map(([icon, title, link, open]) => (
            <li key={icon}><button type="button" data-card={icon} disabled={icon === "telegram" && phone === "opening"} onClick={open}>
              <span className="setup-tile setup-tile-s"><Icon name={icon} size={24} /></span>
              <span className="ready-words"><span className="ready-title">{tr(lang, title, { agent })}</span><span className="ready-link" role={icon === "telegram" ? "status" : undefined}>{tr(lang, link)}</span></span>
            </button></li>
          ))}
        </ul>
      </section>
      <p className="ready-care">{tr(lang, "ready.care")}</p>
    </div>
  );
}
