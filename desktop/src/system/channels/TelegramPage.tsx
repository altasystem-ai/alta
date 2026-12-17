// System › Channels › Telegram: connecting Telegram for a workspace's agents, one group per workspace with a topic for
// each agent (no other layout is offered). The page of the connection `provider/telegram`, registered in
// ../connection-pages.ts: `#system/channels/provider/telegram[/<space>]`. It reads the document the window read
// (alta.system/1: `spaces`, `connections`); it computes nothing of the machine's state. Three steps:
//   1. a workspace (`spaces` of the document) and its agents that talk on a channel: the instances of its catalog
//      (`GET /api/charts?space=`) whose `uses` has a need of kind `channel`;
//   2. how to make the bot with BotFather, then the bot's own card (ConnectCard: channel.connect for the workspace's
//      group, the token typed in the card, never here). Only once the bot is connected, one gesture moves the agents:
//      the workspace says it talks on Telegram (`POST /api/spaces/<space>/channels/telegram`) and each agent's channel
//      need moves to Telegram (`/api/charts/change/plan` then `/api/charts/change`, or `/api/charts/answer` before its
//      release is Ready). Leaving before that changes no agent. The workspace's group (`POST /api/spaces/<space>/talk`)
//      is made when the card opens: the bot connects for it, and it is no agent's channel until one moves;
//   3. the install of each agent moved, played in <alta-journey>: the bot's step, already in place, then the agent's
//      topic in the group (channel.group: the group found from a /start).
// Once the machine's document says the connection holds (connected and healthy), the page opens on what is connected:
// each workspace's agents that talk on Telegram, and one button to connect others (the steps above). It never replays
// the connection of a bot that answers.
// The demo shows the steps and connects nothing.
import { useEffect, useMemo, useRef, useState } from "react";
import { AltaError, spaceCatalogSource, spaceClient, spaceTalk, textOf, type AltaClient, type SpaceCatalogSource, type SpaceChart } from "@altasystem/ui-core";
import { spaceCatalogDemo } from "@altasystem/ui-core/testing";
import { planUid } from "@alta/core/charts/plan-uid";
import type { Lang } from "../../i18n/strings";
import type { Session } from "../../journey/session";
import { systemHash } from "../../chrome/pages";
import { refusalOf } from "../../spaces/SpacesPage";
import { spacesSourceOf } from "../../spaces/source";
import type { ConnectionPageProps } from "../connection-pages";
import { ConnectCard, connectedNow, type ConnectInput } from "./ConnectCard";
import { ConnectedChannel, holdsIn } from "./ConnectedChannel";
import { channelName, spaceName, t, type Key } from "./strings";
import "./channels.css";

export const TELEGRAM_CONNECTION = "provider/telegram";
const TELEGRAM = "telegram";
const BOTFATHER = "https://t.me/BotFather";

/** The address of the Telegram page, for a workspace or not. */
export const telegramHash = (space?: string): string =>
  systemHash({ view: "channels", connection: TELEGRAM_CONNECTION, ...(space ? { tail: [space] } : {}) });

/** Whether the server may install (`caps.install` of GET /api/game). */
export function useInstallOn(session: Session, demo: boolean): boolean | undefined {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    if (demo) { setOn(false); return; }
    let gone = false;
    session.client.game().then(g => { if (!gone) setOn((g as { caps?: { install?: boolean } })?.caps?.install !== false); }, () => { if (!gone) setOn(false); });
    return () => { gone = true; };
  }, [session, demo]);
  return on;
}

// ---------------------------------------------------------------- connecting Telegram

/** An agent of a workspace that talks on a channel: its instance, its channel need, the provider it goes with now. */
interface Talker { chart: string; title: string; need: string; provider?: string }

/**
 * The instances of a space's catalog that talk on a channel (their `uses`, RFC 0031 §7), as the catalog says them. The
 * machine's own charts (scope `machine`) are the space `default`'s only.
 */
export function talkersOf(charts: readonly SpaceChart[], lang: Lang, space: string): Talker[] {
  return charts.flatMap(c => {
    if (!c.installed || (c.scope === "machine" && space !== "default")) return [];
    const u = (c.uses ?? []).find(x => "need" in x && x.kind === "channel") as { need: string; provider?: string } | undefined;
    if (!u) return [];
    const name = textOf((c.agents?.length === 1 ? c.agents[0].name : c.title) as never, lang) || c.id;
    return [{ chart: c.id, title: name, need: u.need, ...(u.provider ? { provider: u.provider } : {}) }];
  });
}

/**
 * The agents ticked when a channel's page opens: those on no online channel yet (none, or the local inbox) and those
 * already on this one. One that talks on another online channel is never ticked for the owner: moving it takes it
 * off that channel.
 */
export const tickedFirst = (ts: readonly Talker[], here: string): Set<string> =>
  new Set(ts.filter(x => !x.provider || x.provider === "inbox" || x.provider === here).map(x => x.chart));

/** The agents picked that leave another channel, each with that channel's name: "Briefs (Telegram), …". */
export const leaving = (ts: readonly Talker[], here: string, lang: Lang): string =>
  ts.filter(x => x.provider && x.provider !== here).map(x => `${x.title} (${channelName(x.provider!, lang)})`).join(", ");

/** The server's refusal word of an error (`Ready`, `NotReady`, …), if any. */
const reasonOf = (e: unknown): string | undefined => (e instanceof AltaError ? e.reason : undefined);

/**
 * Binds an instance's need to another provider: a new revision once its release is Ready (`change/plan` then
 * `change`), else the need's answer on the current revision (`answer`). Whether a release is Ready is read again by
 * each request, and moving one agent can change another's (they share the bot): a `change` refused `NotReady` is
 * answered in place instead, an `answer` refused `Ready` goes through a new revision.
 */
export async function moveNeed(client: AltaClient, a: { id: string; need: string; provider: string }): Promise<void> {
  const viaChange = async () => {
    const p = await client.chartChangePlan(a);
    if (p.same) return;
    if (p.inPlace) { await client.chartAnswer(a); return; }
    try { await client.chartChange({ ...a, revision: p.from.revision }); }
    catch (e) { if (reasonOf(e) !== "NotReady") throw e; await client.chartAnswer(a); }
  };
  try { await viaChange(); }
  catch (e) { if (reasonOf(e) !== "Ready") throw e; await viaChange(); }
}

/** The bot's token, typed in its card. */
const TOKEN: readonly ConnectInput[] = [{ id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } }];

/** The steps of an install that Telegram adds for a channel need (core/charts/plan.ts): the bot's connection, the topic. */
export const telegramSteps = (need: string): string[] => ["signin-need-telegram", `need-${need}-group`];

type JourneyEl = HTMLElement & { onboarding?: unknown; view?: { complete?: boolean } };

export function TelegramPage({ session, lang, route, doc, reload }: ConnectionPageProps) {
  const demo = session.demo;
  const asked = route.tail?.[0];
  const spaces = doc.spaces;
  const [space, setSpace] = useState<string | undefined>(asked);
  useEffect(() => { if (!space && spaces.length) setSpace(spaces[0].id); }, [space, spaces]);
  const catalog = useMemo<SpaceCatalogSource>(() => (demo ? spaceCatalogDemo() : spaceCatalogSource({ token: session.token })), [demo, session]);
  const [talkers, setTalkers] = useState<Talker[]>();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [going, setGoing] = useState(false);
  const [moving, setMoving] = useState<{ agent: string; n: number }>();
  const [refused, setRefused] = useState<string[]>([]);
  const [moved, setMoved] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [group, setGroup] = useState<string>();
  const [botReady, setBotReady] = useState(false);
  const installOn = useInstallOn(session, demo);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!space) return;
    let gone = false;
    setTalkers(undefined);
    catalog.catalog(space).then(cs => {
      if (gone) return;
      const ts = talkersOf(cs, lang, space);
      setTalkers(ts);
      setPicked(tickedFirst(ts, TELEGRAM));
    }, () => { if (!gone) setTalkers([]); });
    return () => { gone = true; };
  }, [catalog, space, lang]);

  // Decided when the page opens: a connection that starts to hold while its steps are played does not close them.
  const [adding, setAdding] = useState(() => !holdsIn(doc, TELEGRAM_CONNECTION));

  const chosen = (talkers ?? []).filter(x => picked.has(x.chart));
  // Agents bound to Telegram while the machine's document says its connection does not hold (no bot, or one that no
  // longer answers): "already on Telegram" alone would read as if nothing were left to do.
  const noBot = (talkers ?? []).some(x => x.provider === TELEGRAM) && (doc.connections.find(c => c.id === TELEGRAM_CONNECTION)?.health ?? "healthy") !== "healthy";
  const off = demo || installOn === false;

  // Step 2: the workspace's Telegram group, for the bot's card to connect for (made once; no agent moves with it).
  const known = space ? spaceTalk(doc, space, TELEGRAM)[0]?.id : undefined;
  useEffect(() => {
    if (step !== 2 || !space) return;
    setBotReady(false); setGroup(undefined);
    if (known || off) { setGroup(known ?? TELEGRAM); return; }
    let gone = false;
    spacesSourceOf(session).talk(space, { id: TELEGRAM, title: "Telegram", provider: TELEGRAM, for: "all" })
      .then(() => { if (!gone) { setGroup(TELEGRAM); reload(); } }, e => { if (!gone) setRefused([refusalOf(e, lang)]); });
    return () => { gone = true; };
  }, [step, space, known, off, session, lang, reload]);

  // Whether the bot is already connected on this machine (the machine's own answer): its token step is then skipped.
  useEffect(() => {
    if (step !== 2 || !space || !group) return;
    let gone = false;
    void connectedNow(session.client, { channel: TELEGRAM, space, talk: group }).then(yes => { if (!gone && yes) setBotReady(true); });
    return () => { gone = true; };
  }, [step, space, group, session]);

  const go = async () => {
    if (!space || !group || !botReady) return;
    setGoing(true); setRefused([]);
    const said: string[] = [];
    const ok: string[] = [];
    try {
      const spaces = spacesSourceOf(session);
      await spaces.channel(space, TELEGRAM, { uses: ["talk"] });
      const client = spaceClient(session.client, space, {
        token: () => session.token ?? "",
        talk: () => chosen.map(x => ({ chart: x.chart, need: x.need, talk: group, provider: TELEGRAM })),
      });
      for (const x of chosen) {
        try {
          const a = { id: x.chart, need: x.need, provider: TELEGRAM };
          setMoving({ agent: x.title, n: ok.length + said.length + 1 });
          await moveNeed(client, a);
          ok.push(x.chart);
        } catch (e) { said.push(t(lang, "tg.bot.refused", { agent: x.title, error: refusalOf(e, lang) })); }
      }
    } catch (e) { said.push(refusalOf(e, lang)); }
    setRefused(said); setMoved(ok); setGoing(false); setMoving(undefined);
    if (ok.length) { setStep(5); reload(); }
  };

  // Step 3: the install of each agent moved, step by step (the token's card, then its topic in the group).
  useEffect(() => {
    if (step !== 5 || !space || !moved.length) return;
    const j = document.createElement("alta-journey") as JourneyEl;
    j.setAttribute("play", ""); j.setAttribute("hide-skipped", "");
    j.addEventListener("alta-journey-change", () => { if (j.view?.complete) setDone(true); });
    // Only what Telegram adds to each install (alta.onboarding/0.3 `only`): the bot's connection, then the agent's topic
    // in the group; the rest of the install is not shown here.
    const needOf = new Map((talkers ?? []).map(x => [x.chart, x.need]));
    j.onboarding = { schema: "alta.onboarding/0.3", beats: moved.map(chart => ({ id: chart, kind: "quest", quest: planUid(chart, space), only: telegramSteps(needOf.get(chart) ?? "channel") })) };
    box.current?.append(j);
    return () => j.remove();
  }, [step, space, moved, talkers]);

  if (!adding) return <ConnectedChannel lang={lang} doc={doc} catalog={catalog} provider={TELEGRAM} name="Telegram" lead={t(lang, "tg.on.lead")} onAdd={() => setAdding(true)} />;

  return (
    <>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.eyebrow")}</a></p>
      <h1>{t(lang, "tg.title")}</h1>
      <p className="lead">{t(lang, "tg.lead")}</p>
      {!demo && installOn === false && <p className="notice" role="note">{t(lang, "tg.off")}</p>}
      <ol className="channels-steps" aria-label={t(lang, "tg.title")}>
        <li data-step="1" data-state={step === 1 ? "now" : "done"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 1 })} · {t(lang, "tg.where.title")}</p>
            {step === 1 ? (
              <>
                <p className="spaces-hint">{t(lang, "tg.where.lead")}</p>
                <p className="spaces-hint" data-part="one-channel">{t(lang, "ch.one", { name: "Telegram" })}</p>
                <label className="spaces-field">
                  <span className="spaces-label">{t(lang, "tg.where.space")}</span>
                  <select value={space ?? ""} onChange={e => setSpace(e.target.value)}>
                    {spaces.map(s => <option key={s.id} value={s.id}>{spaceName(s, lang)}</option>)}
                  </select>
                </label>
                <fieldset className="spaces-field spaces-choice">
                  <legend className="spaces-label">{t(lang, "tg.where.agents")}</legend>
                  {talkers === undefined ? <p className="spaces-hint" role="status">{t(lang, "loading")}</p>
                    : talkers.length === 0 ? <p className="spaces-hint">{t(lang, "tg.where.none")}</p>
                    : talkers.map(x => (
                      <label key={x.chart} data-chart={x.chart}>
                        <input type="checkbox" checked={picked.has(x.chart)} onChange={e => setPicked(s => { const n = new Set(s); if (e.target.checked) n.add(x.chart); else n.delete(x.chart); return n; })} />
                        {" "}{x.title}{x.provider === TELEGRAM ? <span className="spaces-muted"> · {t(lang, "tg.where.already")}</span> : x.provider ? <span className="spaces-muted"> · {t(lang, "ch.where.now", { channel: channelName(x.provider, lang) })}</span> : null}
                      </label>
                    ))}
                </fieldset>
                {noBot && <p className="notice" role="note" data-part="no-bot">{t(lang, "tg.where.noBot")}</p>}
                <p><button type="button" className="setup-button" disabled={!chosen.length} onClick={() => setStep(2)}>{t(lang, "tg.where.go")}</button></p>
              </>
            ) : <p className="spaces-hint">{spaceName(spaces.find(s => s.id === space), lang, space)} · {chosen.map(x => x.title).join(", ")}</p>}
          </section>
        </li>
        <li data-step="2" data-state={step === 2 ? "now" : step > 2 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 2 })} · {t(lang, "tg.bot.title")}</p>
            {step === 2 && (botReady ? (
              <>
                <p className="notice" role="note">{t(lang, "tg.bot.done")}</p>
                <p><button type="button" className="setup-button" onClick={() => setStep(4)}>{t(lang, "tg.where.go")}</button></p>
              </>
            ) : (
              <>
                <p className="spaces-hint">{t(lang, "tg.bot.lead")}</p>
                <ol className="channels-howto">
                  {(["s1", "s2", "s3"] as const).map(s => (
                    <li key={s} data-howto={s}>
                      <p className="channels-howto-do">{t(lang, `tg.bot.${s}` as Key)}</p>
                      <p className="spaces-hint">{t(lang, `tg.bot.${s}.more` as Key)}</p>
                      {s === "s1" && <a className="link" href={BOTFATHER} target="_blank" rel="noreferrer">{t(lang, "tg.bot.s1.link")}</a>}
                    </li>
                  ))}
                </ol>
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <p><button type="button" className="setup-button" data-act="have-token" disabled={!group} onClick={() => setStep(3)}>{t(lang, "tg.bot.have")}</button></p>
              </>
            ))}
            {step > 2 && <p className="spaces-hint">{t(lang, "tg.bot.made")}</p>}
          </section>
        </li>
        <li data-step="3" data-state={step === 3 ? "now" : step > 3 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 3 })} · {t(lang, "tg.token.title")}</p>
            {step === 3 && (
              <>
                {group && <ConnectCard client={session.client} lang={lang} args={{ channel: TELEGRAM, space, talk: group }} inputs={TOKEN} onReady={ready => { setBotReady(ready); if (ready) setStep(4); }} />}
                <p><button type="button" className="channels-back" data-act="back" onClick={() => setStep(2)}>{t(lang, "tg.back")}</button></p>
              </>
            )}
            {step > 3 && <p className="spaces-hint">{t(lang, "tg.token.done")}</p>}
          </section>
        </li>
        <li data-step="4" data-state={step === 4 ? "now" : step > 4 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 4 })} · {t(lang, "tg.group.title")}</p>
            {step === 4 && (
              <>
                <ol className="channels-howto">
                  {(["s4", "s5"] as const).map(s => (
                    <li key={s} data-howto={s}>
                      <p className="channels-howto-do">{t(lang, `tg.bot.${s}` as Key)}</p>
                      <p className="spaces-hint">{t(lang, `tg.bot.${s}.more` as Key)}</p>
                    </li>
                  ))}
                </ol>
                {leaving(chosen, TELEGRAM, lang) && <p className="notice" role="note" data-part="leaves">{t(lang, "ch.leaves", { name: "Telegram", agents: leaving(chosen, TELEGRAM, lang) })}</p>}
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <p><button type="button" className="setup-button" disabled={off || going || !botReady || !group} onClick={() => void go()}>{going ? (moving ? t(lang, "tg.bot.goingOne", { agent: moving.agent, n: moving.n, of: chosen.length }) : t(lang, "tg.bot.going")) : t(lang, "tg.bot.go")}</button></p>
              </>
            )}
          </section>
        </li>
        <li data-step="5" data-state={step === 5 ? (done ? "done" : "now") : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "tg.step", { n: 5 })} · {t(lang, "tg.run.title")}</p>
            {step === 5 && (
              <>
                <p className="spaces-hint">{t(lang, "tg.run.lead")}</p>
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <div className="journey" ref={box} />
                {done && <p className="notice" role="status">{t(lang, "tg.run.done")}</p>}
                <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.close")}</a></p>
              </>
            )}
          </section>
        </li>
      </ol>
    </>
  );
}
