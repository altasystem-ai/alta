// Settings › This Mac (#system/machine): Alta OS itself, only as the routes already say it. Its version and update state
// (GET /api/update, the Mac app's; "Check" asks the server to look), the system chart's release (the document), the
// language of the pages (the switch the left bar has too), the guard's repair policy and alert channel (the document's
// `repair` and `alert`, in the standard's words), what the server may do (the capabilities GET /api/game reports, each
// turned on when the server starts), the owner's telemetry answer (GET /api/telemetry), and the first install (the
// document's `setup`) with a link that opens its steps in Setup, and the parts of the machine its charts use (the
// document's connections of kind `machine`: a local model, database, browser or service). Each part says what can be
// done with it: Manage or Add its chart, Use it (the default of its kind changes, in one agreement), or sign in again
// to it (the password of a Postgres already there), played alone in a drawer. No other change is offered here.
import { useEffect, useState } from "react";
import { alertText, kindProviders, statusWord, type CatalogChart, type SystemDocument, type SystemSource } from "@altasystem/ui-core";
import { WhichDoesWhat } from "./AccountsPage";
import { ChangeDrawer } from "./ChangeDrawer";
import { SigninDrawer, type SigninOpen } from "./SigninDrawer";
import { tr, textIn, type Key, type Lang } from "../i18n/strings";
import type { Session } from "../journey/session";
import type { Update } from "../chrome/update";
import { ActivityCap } from "./ActivityCap";
import { BackupSection } from "./BackupSection";
import { DevicesSection } from "./DevicesSection";
import { RestartSection } from "./RestartSection";
import { resumeHash } from "./resume";

/**
 * The capabilities a page shows, in this order (server/lib/caps.mjs; `forge` and `pay` belong to an app). `repair` is
 * not one of them: the repairs are the guard's, which runs on its own with its own right (the section Guard says how it
 * repairs); the window's server never repairs, so its "No" contradicted "Repairs: automatic".
 */
export const SHOWN_CAPS = ["install", "flows", "ask", "setup"] as const;
type Telemetry = { answered: boolean; answer: "yes" | "no" | null; enabled: boolean };

/** The capabilities the server reports (GET /api/game `caps`), or undefined when it does not say. */
export async function readCaps(session: Session): Promise<Record<string, boolean> | undefined> {
  try {
    const g = (await session.client.game()) as { caps?: Record<string, unknown> } | undefined;
    const caps = g?.caps;
    return caps && typeof caps === "object" ? Object.fromEntries(Object.entries(caps).filter(([, v]) => typeof v === "boolean")) as Record<string, boolean> : undefined;
  } catch { return undefined; }
}
/** The owner's telemetry answer (GET /api/telemetry), or undefined without a server. */
export async function readTelemetry(token: string | undefined, f: typeof fetch = fetch): Promise<Telemetry | undefined> {
  if (!token) return undefined;
  try {
    const r = await f("/api/telemetry", { headers: { "X-Alta-Token": token } });
    if (!r.ok) return undefined;
    const t = (await r.json()) as Telemetry;
    return typeof t?.answered === "boolean" ? t : undefined;
  } catch { return undefined; }
}

/** The owner's answer sent (POST /api/telemetry): the answer as the server keeps it, or undefined when refused. */
export async function answerTelemetry(token: string | undefined, answer: "yes" | "no", f: typeof fetch = fetch): Promise<Telemetry | undefined> {
  if (!token) return undefined;
  try {
    const r = await f("/api/telemetry", { method: "POST", headers: { "X-Alta-Token": token, "Content-Type": "application/json" }, body: JSON.stringify({ answer }) });
    if (!r.ok) return undefined;
    const t = (await r.json()) as Telemetry;
    return typeof t?.answered === "boolean" ? t : undefined;
  } catch { return undefined; }
}

function Row({ label, value, action }: { label: string; value: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="system-kv-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
      <dd className="system-kv-act">{action}</dd>
    </div>
  );
}

export function MachinePage({ session, lang, setLang, doc, catalog, update, check, source, reload }: {
  session: Session; lang: Lang; setLang(l: Lang): void; doc: SystemDocument; catalog: CatalogChart[];
  update: Update | null; check(): void; source: SystemSource; reload(): void;
}) {
  type Kind = Parameters<typeof ChangeDrawer>[0]["kind"];
  const [changing, setChanging] = useState<{ kind: Kind; to?: string } | null>(null);
  const [signin, setSignin] = useState<SigninOpen | null>(null);
  const closeSignin = () => { setSignin(null); reload(); source.checkSignins?.().then(reload, reload); };
  const [caps, setCaps] = useState<Record<string, boolean> | undefined>();
  const [telemetry, setTelemetry] = useState<Telemetry | undefined>();
  useEffect(() => {
    let gone = false;
    readCaps(session).then(c => { if (!gone) setCaps(c); });
    readTelemetry(session.token).then(t => { if (!gone) setTelemetry(t); });
    return () => { gone = true; };
  }, [session]);
  // The parts of the machine (alta.system/1 §3b, kind `machine`): local models, databases, browsers, services.
  const local = (doc.connections ?? []).filter(c => c.kind === "machine" && c.status !== "soon");
  const systemChart = doc.releases.find(r => catalog.find(c => c.id === r.chart)?.kind === "system");
  // What the document says is left to do for the system chart: the reason it does not read healthy.
  const chartTodo = systemChart ? doc.todo.filter(x => x.chart === systemChart.chart && x.space === systemChart.space) : [];
  const setup = doc.setup;
  const date = setup.at ? new Date(setup.at).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }) : "";
  const yes = (on: boolean) => tr(lang, on ? "system.machine.yes" : "system.machine.no");
  return (
    <>
      <h1>{tr(lang, "system.machine.title")}</h1>
      <p className="lead">{tr(lang, "system.machine.lead")}</p>
      <div className="system-columns">
        <div>
          <section className="system-section" aria-labelledby="machine-os">
            <h2 className="system-sec" id="machine-os">{tr(lang, "system.machine.altaOs")}</h2>
            <dl className="system-kv">
              {update && (
                <Row label={tr(lang, "system.machine.version")}
                  value={<><span className="system-dot" data-ok={update.state !== "error" ? "" : undefined} aria-hidden="true" />{[update.current,
                    update.state === "available" && update.latest ? tr(lang, "system.version.available", { version: update.latest.version })
                      : update.state === "idle" && update.checkedAt ? tr(lang, "system.version.upToDate") : "",
                    // When it was last looked at: the answer of "Check" when nothing is new.
                    update.state === "idle" && update.checkedAt ? tr(lang, "system.version.checkedAt", { time: new Date(update.checkedAt).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" }) }) : ""].filter(Boolean).join(" · ")}</>}
                  action={update.state === "idle" ? <button type="button" className="system-link" onClick={check}>{tr(lang, "system.machine.check")}</button> : undefined} />
              )}
              {systemChart && (
                <Row label={tr(lang, "system.machine.chart")}
                  value={<><span className="system-dot" data-ok={systemChart.health === "healthy" ? "" : undefined} aria-hidden="true" />{[
                    `${textIn(catalog.find(c => c.id === systemChart.chart)?.title ?? systemChart.chart, lang)} ${systemChart.version}`,
                    statusWord("health", systemChart.health, lang),
                    // Why it is not healthy: what the document says is left to do for it, by name.
                    chartTodo.length ? tr(lang, "system.machine.chartTodo", { n: chartTodo.length, list: chartTodo.map(x => textIn(x.title, lang).replace(/\.$/, "")).join(", ") }) : "",
                  ].filter(Boolean).join(" · ")}</>}
                  action={chartTodo.length ? <a className="system-link" data-part="chart-resume" href={resumeHash(chartTodo[0], doc.connections)}>{tr(lang, "system.todo.resume")}</a>
                    : systemChart.health !== "healthy" ? <a className="system-link" data-part="chart-open" href={`#charts/${systemChart.chart}`}>{tr(lang, "system.machine.manage")}</a> : undefined} />
              )}
              <Row label={tr(lang, "system.machine.language")} value={tr(lang, "system.machine.languageName")}
                action={<button type="button" className="system-link" lang={lang === "en" ? "fr" : "en"} aria-label={tr(lang, "system.machine.languageChangeLabel")} onClick={() => setLang(lang === "en" ? "fr" : "en")}>{tr(lang, "system.machine.languageChange")}</button>} />
            </dl>
          </section>
          {local.length > 0 && (
            <section className="system-section" aria-labelledby="machine-local">
              <h2 className="system-sec" id="machine-local">{tr(lang, "system.machine.local")}</h2>
              <dl className="system-kv" data-part="machine-local">
                {local.map(c => {
                  const kind = doc.defaults?.find(d => c.provider && kindProviders(d.kind).includes(c.provider))?.kind as Kind | undefined;
                  const browser = !!c.provider && kindProviders("browser").includes(c.provider);
                  const s = c.signins?.find(x => x.renew);
                  const action = c.chart
                    ? <a className="system-link" href={c.status === "connected" ? `#charts/${c.chart}` : `#charts/${c.chart}/add`}>{tr(lang, c.status === "connected" ? "system.machine.manage" : "system.machine.add")}</a>
                    : s?.renew
                      ? <button type="button" className="system-link" data-act="signin" onClick={() => setSignin({ use: s.renew!.use, args: s.renew!.args, title: c.title, renew: s.state !== "missing", at: { connection: c.id, signin: s.id } })}>{tr(lang, s.state !== "missing" ? "system.machine.renew" : "system.machine.connect")}</button>
                      : kind
                        ? <button type="button" className="system-link" data-act={c.status === "connected" ? "change" : "use"} onClick={() => setChanging(c.status === "connected" ? { kind } : { kind, to: c.provider })}>{tr(lang, c.status === "connected" ? "system.machine.change" : "system.machine.use")}</button>
                        : browser && c.status === "connected"
                          ? <a className="system-link" href="#system/sources">{tr(lang, "system.machine.sites")}</a>
                          : undefined;
                  // A part with nothing to do with it yet (a browser no chart uses) waits for the chart that needs it.
                  if (!action && c.status !== "connected") return null;
                  return (
                    <Row key={c.id} label={textIn(c.title, lang)}
                      value={<><span className="system-dot" data-ok={c.status === "connected" && c.health !== "degraded" && c.health !== "missing" ? "" : undefined} aria-hidden="true" />{[
                        c.status !== "connected" ? tr(lang, c.chart ? "system.machine.notAdded" : "system.machine.notUsed") : c.health ? statusWord("health", c.health, lang) : "",
                        c.usedBy.length ? tr(lang, c.usedBy.length === 1 ? "system.machine.usedOne" : "system.machine.usedN", { n: c.usedBy.length }) : "",
                      ].filter(Boolean).join(" · ")}</>}
                      action={action} />
                  );
                })}
              </dl>
            </section>
          )}
          <WhichDoesWhat lang={lang} doc={doc} catalog={catalog} change={kind => setChanging({ kind })} />
          <section className="system-section" aria-labelledby="machine-setup">
            <h2 className="system-sec" id="machine-setup">{tr(lang, "system.machine.setup")}</h2>
            <div className="system-runs" data-done={setup.done ? "" : undefined}>
              <div className="system-todo-words">
                <b>{setup.done && date ? tr(lang, "system.machine.setupDone", { date }) : tr(lang, "system.machine.setupLeft", { done: setup.steps - setup.left, steps: setup.steps })}</b>
                <small>{setup.done && setup.left > 0 ? tr(lang, "system.machine.setupRedo", { left: setup.left, steps: setup.steps }) : tr(lang, "system.machine.setupSteps", { steps: setup.steps })}</small>
              </div>
              {systemChart && <a className="system-link" href={`#setup/${systemChart.chart}`}>{tr(lang, "system.machine.setupOpen")}</a>}
            </div>
          </section>
        </div>
        <div>
          <section className="system-section" aria-labelledby="machine-guard">
            <h2 className="system-sec" id="machine-guard">{tr(lang, "system.machine.guard")}</h2>
            <dl className="system-kv">
              <Row label={tr(lang, "system.machine.repairs")} value={tr(lang, `system.machine.repair.${doc.repair}` as Key)} />
              <Row label={tr(lang, "system.machine.alerts")} value={alertText(doc.alert, lang)} />
            </dl>
          </section>
          <DevicesSection lang={lang} session={session} />
          <BackupSection lang={lang} session={session} />
          <RestartSection lang={lang} session={session} />
          <ActivityCap lang={lang} session={session} />
          {(caps || telemetry) && (
            <section className="system-section" aria-labelledby="machine-caps">
              <h2 className="system-sec" id="machine-caps">{tr(lang, "system.machine.caps")}</h2>
              <dl className="system-kv">
                {caps && SHOWN_CAPS.filter(c => c in caps).map(c => <Row key={c} label={tr(lang, `system.machine.cap.${c}` as Key)} value={yes(caps[c])} />)}
                {telemetry && (
                  <Row label={tr(lang, "system.machine.telemetry")}
                    value={tr(lang, !telemetry.answered ? "system.machine.telemetry.unanswered" : telemetry.enabled ? "system.machine.telemetry.on" : "system.machine.telemetry.off")}
                    // The answer is the owner's, here: turned on or off in one click (docs/oss/TELEMETRY.md).
                    action={(["yes", "no"] as const).filter(a => !telemetry.answered || (a === "yes") !== telemetry.enabled).map(a => (
                      <button key={a} type="button" className="system-link" data-part={`telemetry-${a}`}
                        onClick={() => { void answerTelemetry(session.token, a).then(t => { if (t) setTelemetry(t); }); }}>
                        {tr(lang, a === "yes" ? "system.machine.telemetry.turnOn" : "system.machine.telemetry.turnOff")}
                      </button>
                    ))} />
                )}
              </dl>
              {caps && <p className="system-quiet system-note">{tr(lang, "system.machine.capsNote")}</p>}
            </section>
          )}
        </div>
      </div>
      {changing && <ChangeDrawer kind={changing.kind} to={changing.to} where="machine" lang={lang} client={session.client} source={source} doc={doc} catalog={catalog} onClose={() => setChanging(null)} onDone={reload} />}
      {signin && <SigninDrawer open={signin} lang={lang} client={session.client} source={source} onClose={closeSignin} />}
    </>
  );
}
