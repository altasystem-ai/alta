// Settings › Channels › Slack, the steps (one action per screen): create the owner's own app, already filled (app.ts);
// its app-level token; its installation and bot token; who talks with the agents. Then the connection starts by itself,
// and a private channel per agent is made (SlackTalk).
//
// Nobody is asked for a code: the owner is chosen among the persons of the workspace (Slack's tokens do not say who made
// the app), or known at once when the workspace has one person. Everybody else gets no answer at all.
//
// The app-level token comes first: Slack shows its place right after Create, and the token names its app, so the next
// link opens that app's own installation page. Both tokens are typed in the one card of channel.connect (ConnectCard,
// its secret fields), of which each screen shows one field. As soon as a field holds something, the server asks Slack
// (client.checkSecrets, read only): this page learns whether it is good and what it is instead, never its value. Once
// both are accepted and the owner is known, the card's agreement goes with them, with no other press.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { textOf } from "@altasystem/ui-core";
import type { Lang } from "../../../i18n/strings";
import type { OwnAfterProps, OwnStepsProps } from "../own-steps";
import { ConnectCard, connectedNow, ROOMS, type ConnectInput } from "../ConnectCard";
import { APP_NAME, createUrl, generalUrl, installUrl, keepPlace, placeNow, talkUrl } from "./app";
import { checkOf, saidOf, twoApps, type Check, type TokenId } from "./said";
import { s, type SlackKey } from "./words";
import "./slack.css";

const both = (k: SlackKey) => ({ en: s("en", k), fr: s("fr", k) });
/** The two fields of the card, in the order they are asked. */
export const SLACK_TOKENS: readonly ConnectInput[] = [
  { id: "app_token", label: both("app.label"), hint: both("app.hint") },
  { id: "token", label: both("bot.label"), hint: both("bot.hint") },
];
const SLACK = { channel: "slack" };
const open = (href: string, label: string, act: string) => <p><a className="setup-button slack-open" data-act={act} href={href} target="_blank" rel="noreferrer">{label}</a></p>;
const EMPTY: Check = { state: "empty" };
/** How long after the last key a field is checked: a paste is one change, a token typed by hand is many. */
const PAUSE_MS = 350;

/** The states of a run the tokens left with. */
const GOING: readonly string[] = ["agreeing", "queued", "running", "waiting", "stopping", "proving"];

type Step = "create" | "app" | "bot";
const ORDER: readonly Step[] = ["create", "app", "bot"];
/** How many names are shown at once: more are found by typing. */
const SHOWN = 6;
type Field = HTMLElement & { readonly filled: boolean };

export function SlackSteps({ client, lang, again, onDone }: OwnStepsProps) {
  const w = (k: SlackKey, v?: Record<string, string | number>) => s(lang, k, { app: APP_NAME, ...v });
  const [step, setStep] = useState<Step>("create");
  const [checks, setChecks] = useState<Record<TokenId, Check>>({ app_token: EMPTY, token: EMPTY });
  // The tokens left with the agreement: only its run shows (`going`), then both fields if it has to be done again.
  const [sent, setSent] = useState<false | "going" | "again">(false);
  // Where the accepted tokens belong: kept once the fields are emptied, for the links to the app.
  const [place, setPlace] = useState(placeNow);
  const card = useRef<HTMLDivElement>(null);
  // Who talks with the agents: the person pressed, or the only one there is.
  const [chosen, setChosen] = useState<string>();
  const [find, setFind] = useState("");
  const done = useRef(onDone);
  done.current = onDone;

  // Slack already connected: nothing to ask again.
  useEffect(() => {
    if (again) return;
    let gone = false;
    void connectedNow(client, SLACK).then(yes => { if (!gone && yes) done.current(); });
    return () => { gone = true; };
  }, [client, again]);

  const typing = step === "app" || step === "bot";
  const fields = () => (card.current?.querySelector('[data-part="values"]') as (HTMLElement & { secrets: Record<TokenId, Field> }) | null)?.secrets;

  // Each field is checked as soon as it holds something; an answer to a value replaced meanwhile is dropped.
  const turn = useRef<Record<TokenId, number>>({ app_token: 0, token: 0 });
  const timers = useRef<Partial<Record<TokenId, ReturnType<typeof setTimeout>>>>({});
  const check = useCallback((id: TokenId, wait = 0) => {
    const mine = ++turn.current[id];
    const say = (c: Check) => { if (turn.current[id] === mine) setChecks(was => ({ ...was, [id]: c })); };
    clearTimeout(timers.current[id]);
    const field = fields()?.[id];
    if (!field?.filled) { say(EMPTY); return; }
    say({ state: "going" });
    timers.current[id] = setTimeout(() => {
      client.checkSecrets({ executor: "channel.connect", args: SLACK }, { [id]: field })
        .then(a => {
          const c = checkOf(a[id]);
          say(c);
          if (turn.current[id] !== mine || c.state !== "ok") return;
          keepPlace({ app: c.said.app, team: c.said.team?.id });
          setPlace(placeNow());
          if (id === "app_token") setStep(x => (x === "app" ? "bot" : x));
        }, () => say({ state: "unreachable" }));
    }, wait);
  }, [client]);
  useEffect(() => {
    const at = card.current;
    if (!typing || !at) return;
    const changed = (e: Event) => {
      const f = fields();
      const id = f && (Object.keys(f) as TokenId[]).find(k => f[k] === e.target);
      if (id) check(id, PAUSE_MS);
    };
    at.addEventListener("alta-secret-change", changed);
    return () => at.removeEventListener("alta-secret-change", changed);
  }, [typing, check]);
  useEffect(() => () => { for (const t of Object.values(timers.current)) clearTimeout(t); }, []);
  // The app-level token emptied before it was sent (its field forgets it after ten minutes): asked again.
  useEffect(() => { if (step === "bot" && !sent && checks.app_token.state === "empty") setStep("app"); }, [step, sent, checks.app_token.state]);

  // The agreement empties the fields: whatever ends it before "connected" (a failure, a refusal, a plan too old) asks both again.
  const onRun = useCallback(({ state }: { state: string }) => setSent(was => (GOING.includes(state) ? "going" : was === "going" && !["done", "already"].includes(state) ? "again" : was)), []);
  const other = twoApps(checks.app_token, checks.token);
  const good = checks.app_token.state === "ok" && checks.token.state === "ok" && !other;
  const persons = checks.token.state === "ok" ? checks.token.said.people ?? [] : [];
  const owner = persons.length === 1 ? persons[0].id : persons.find(x => x.id === chosen)?.id;
  const who = good && !owner && !sent;
  const typed = find.trim().toLocaleLowerCase(lang);
  const matching = typed ? persons.filter(x => x.name.toLocaleLowerCase(lang).includes(typed)) : persons;
  const shows = (id: TokenId) => sent === "again" || (!sent && (step === "app" ? id === "app_token" : id === "token"));

  const line = (id: TokenId) => {
    const said = saidOf(id, checks[id], id === "token" && other);
    if (!said) return null;
    return (
      <p className="slack-said" data-token={id} data-tone={said.tone} role={said.tone === "bad" ? "alert" : "status"}>
        {w(said.key, said.vars)}
        {checks[id].state === "unreachable" && <> <button type="button" className="channels-back" data-act="retry" onClick={() => check(id)}>{w("retry")}</button></>}
      </p>
    );
  };
  const screen = (at: Step, title: string, body: ReactNode, back?: Step) => (
    <section className="channels-panel slack-screen" data-slack-step={at}>
      <p className="spaces-label">{w("step", { n: ORDER.indexOf(at) + 1, of: ORDER.length })}</p>
      <h2>{title}</h2>
      {body}
      {back && <p><button type="button" className="channels-back" data-act="back" onClick={() => setStep(back)}>{w("back")}</button></p>}
    </section>
  );

  if (step === "create") return screen("create", w("create.title"), (
    <>
      <p>{w("create.do")}</p>
      {open(createUrl(lang), w("create.button"), "create")}
      <p className="spaces-hint">{w("create.own")}</p>
      <p><button type="button" className="slack-next" data-act="created" onClick={() => setStep("app")}>{w("create.next")}</button></p>
    </>
  ));

  const k = sent === "going" ? "going" : sent ? "both" : who ? "who" : step === "app" ? "app" : "bot";
  return screen(step, w(`${k}.title`), (
    <>
      <p>{w(`${k}.do`)}</p>
      {k === "app" && <p><a className="link" data-act="open-app" href={generalUrl(place.app)} target="_blank" rel="noreferrer">{w("app.open")}</a></p>}
      {k === "bot" && open(installUrl(place.app), w("bot.open"), "install")}
      {k === "both" && <p><a className="link" href={installUrl(place.app)} target="_blank" rel="noreferrer">{w("app.open")}</a></p>}
      {/* What Slack said stands above the fields: the card's own lines come under them. */}
      {(k === "bot" || k === "both") && line("app_token")}
      {k !== "going" && line(k === "app" ? "app_token" : "token")}
      {k === "who" && (
        <div className="slack-who" data-part="who">
          {persons.length > SHOWN && (
            <label className="slack-find">{w("who.find")}<input type="search" autoComplete="off" value={find} onChange={e => setFind(e.target.value)} /></label>
          )}
          {matching.slice(0, SHOWN).map(x => <button key={x.id} type="button" className="slack-next" data-person={x.id} onClick={() => setChosen(x.id)}>{x.name}</button>)}
          {persons.length === 0 ? <p>{w("who.none")}</p> : matching.length === 0 ? <p>{w("who.nobody")}</p> : matching.length > SHOWN && <p className="spaces-hint">{w("who.more", { n: matching.length - SHOWN })}</p>}
        </div>
      )}
      {/* Never moved nor made again between the screens: a field taken out of the page is emptied. */}
      <div ref={card} className="slack-card" data-app={shows("app_token") ? "" : undefined} data-bot={shows("token") && !who ? "" : undefined} data-good={(good && owner) || sent ? "" : undefined}>
        <ConnectCard client={client} lang={lang} args={SLACK} inputs={SLACK_TOKENS} again={again} start
          wait={!(good && owner) && sent !== "going"} values={{ owner }} onState={onRun} onReady={r => { if (r) { keepPlace({ fresh: true }); onDone(); } }} />
      </div>
      {k === "bot" && <p className="spaces-hint">{w("bot.admin")}</p>}
      {k === "who" && <p className="spaces-hint">{w("who.only")}</p>}
    </>
  ), sent ? undefined : step === "app" ? "create" : "app");
}

const NONE: readonly ConnectInput[] = [];

/**
 * Once Slack is connected: a private channel per agent, made at once after the steps and offered on the page of a Slack
 * connected before; then where to write and who answers.
 */
export function SlackTalk({ client, lang, demo, onChange }: OwnAfterProps) {
  const w = (k: SlackKey) => s(lang, k, { app: APP_NAME });
  const { app, team, fresh } = placeNow();
  const talk = talkUrl(app, team);
  const [view, setView] = useState<"reading" | "offer" | "making" | "ready">("reading");
  const [rooms, setRooms] = useState<string[]>([]);
  const args = useMemo(() => ({ channel: "slack", lang }), [lang]);
  const read = useCallback(async () => {
    const card = demo ? undefined : await client.plan({ executor: ROOMS, args }).then(x => x.card, () => undefined);
    setRooms((card?.items ?? []).map(x => textOf(x.name, lang)));
    return !!card?.already;
  }, [client, args, lang, demo]);
  useEffect(() => {
    let gone = false;
    void read().then(ready => { if (!gone) setView(ready ? "ready" : fresh ? "making" : "offer"); });
    return () => { gone = true; };
  }, [read, fresh]);
  if (view === "reading") return null;
  return (
    <section className="channels-panel slack-screen" data-part="slack-talk" data-view={view}>
      <h2>{w(view === "ready" ? "done.title" : "rooms.title")}</h2>
      {view === "ready" ? (
        <>
          <p>{w("rooms.ready")}</p>
          <ul className="channels-topics" data-part="rooms">{rooms.map(r => <li key={r}>{r}</li>)}</ul>
          <p>{w("done.do")}</p>
          {talk ? open(talk, w("done.open"), "talk") : <p className="spaces-hint">{w("done.find")}</p>}
        </>
      ) : <p>{w("rooms.do")}</p>}
      {view === "offer" && <p><button type="button" className="setup-button" data-act="make-rooms" disabled={demo} onClick={() => setView("making")}>{w("rooms.make")}</button></p>}
      {view === "making" && <ConnectCard client={client} lang={lang} executor={ROOMS} args={args} inputs={NONE} start onReady={r => { if (r) void read().then(() => { keepPlace({ fresh: false }); setView("ready"); onChange(); }); }} />}
    </section>
  );
}
