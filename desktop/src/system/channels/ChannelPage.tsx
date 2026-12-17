// System › Channels › Slack, Discord, WhatsApp: connecting a channel the bound runtime carries (OpenClaw's own plugins)
// for a workspace's agents. The pages of the connections `provider/slack`, `provider/discord` and `provider/whatsapp`,
// registered in ../connection-pages.ts (`#system/channels/provider/<id>[/<space>]`). It reads the document the window
// read (alta.system/1: `spaces`, `connections`); it computes nothing of the machine's state. Three steps, as Telegram's:
//   1. a workspace (`spaces` of the document) and its agents that talk on a channel (talkersOf);
//   2. how to make the app, the bot or the link in the service, then the channel's own card (ConnectCard:
//      channel.connect, the tokens typed in the card, never here; WhatsApp: a QR code shown in the card, renewed until scanned). Only once
//      it is connected, one gesture moves the agents: the workspace says it talks on the channel
//      (`POST /api/spaces/<space>/channels/<id>`), and each agent's channel need moves to it (moveNeed, as Telegram's).
//      Leaving before that changes no agent;
//   3. the install of each agent moved, played in <alta-journey>, only what the channel adds to it: its connection,
//      already in place, then the pairing code (channel.pair-approve).
// No group and no topic: one account of the channel for the machine. The demo shows the steps and connects nothing.
import { useEffect, useMemo, useRef, useState } from "react";
import { spaceCatalogSource, spaceClient, type SpaceCatalogSource } from "@altasystem/ui-core";
import { spaceCatalogDemo } from "@altasystem/ui-core/testing";
import { planUid } from "@alta/core/charts/plan-uid";
import { systemHash } from "../../chrome/pages";
import { refusalOf } from "../../spaces/SpacesPage";
import { spacesSourceOf } from "../../spaces/source";
import type { ConnectionPageProps } from "../connection-pages";
import { leaving, moveNeed, talkersOf, tickedFirst, useInstallOn } from "./TelegramPage";
import { ConnectedChannel, holdsIn } from "./ConnectedChannel";
import { ConnectCard, connectedNow, type ConnectInput } from "./ConnectCard";
import { channelName, spaceName, t, type Key } from "./strings";
import "./channels.css";

/**
 * A channel of this page: its words' prefix, its how-to steps (`before` its card, the others after), a link for the
 * first, a block to copy, and the secret fields of its card.
 */
interface Channel { name: string; words: "slack" | "discord" | "wa"; steps: readonly string[]; before: number; link?: string; copy?: string; inputs: readonly ConnectInput[] }

const BOT_TOKEN: ConnectInput = { id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } };

// Slack's "Minimal" manifest of OpenClaw 2026.12.12 (docs/channels/slack/setup.md, Socket Mode): direct messages,
// channels and groups the app is in, mentions, its slash command. Named Alta.
const SLACK_MANIFEST = JSON.stringify({
  display_information: { name: "Alta", description: "The agents of Alta OS" },
  features: {
    bot_user: { display_name: "Alta", always_online: true },
    app_home: { home_tab_enabled: true, messages_tab_enabled: true, messages_tab_read_only_enabled: false },
    slash_commands: [{ command: "/alta", description: "Send a message to the agents", should_escape: false }],
  },
  oauth_config: { scopes: { bot: ["app_mentions:read", "assistant:write", "channels:history", "channels:read", "chat:write", "commands", "groups:history", "groups:read", "im:history", "im:read", "im:write", "users:read"] } },
  settings: { socket_mode_enabled: true, event_subscriptions: { bot_events: ["app_home_opened", "app_mention", "message.channels", "message.groups", "message.im"] } },
}, null, 2);

export const CHANNEL_PAGES: Readonly<Record<string, Channel>> = {
  slack: { name: "Slack", words: "slack", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, link: "https://api.slack.com/apps/new", copy: SLACK_MANIFEST,
    inputs: [{ id: "token", label: { en: "The bot token (xoxb-…)", fr: "Le jeton du bot (xoxb-…)" } }, { id: "app_token", label: { en: "The app-level token (xapp-…)", fr: "Le jeton d'app (xapp-…)" } }] },
  discord: { name: "Discord", words: "discord", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, link: "https://discord.com/developers/applications", inputs: [BOT_TOKEN] },
  whatsapp: { name: "WhatsApp", words: "wa", steps: ["s1", "s3"], before: 1, inputs: [] },
};
/** The connections this page serves: `provider/<id>`. */
export const channelOf = (connection: string): string | undefined => {
  const id = connection.startsWith("provider/") ? connection.slice(9) : "";
  return Object.hasOwn(CHANNEL_PAGES, id) ? id : undefined;
};
/** The steps of an install that a channel adds for a channel need (core/charts/plan.ts): its connection, the pairing. */
export const channelSteps = (id: string): string[] => [`signin-need-${id}`, `signin-need-${id}-pair`];
/** The address of a channel's page, for a workspace or not. */
export const channelHash = (id: string, space?: string): string =>
  systemHash({ view: "channels", connection: `provider/${id}`, ...(space ? { tail: [space] } : {}) });

type JourneyEl = HTMLElement & { onboarding?: unknown; view?: { complete?: boolean } };

export function ChannelPage({ session, lang, route, doc, reload }: ConnectionPageProps) {
  const id = channelOf(route.connection)!;
  const ch = CHANNEL_PAGES[id];
  const w = (k: string, v?: Record<string, string | number>) => t(lang, `${ch.words}.${k}` as Key, v);
  const named = { name: ch.name };
  const demo = session.demo;
  const spaces = doc.spaces;
  const [space, setSpace] = useState<string | undefined>(route.tail?.[0]);
  useEffect(() => { if (!space && spaces.length) setSpace(spaces[0].id); }, [space, spaces]);
  const catalog = useMemo<SpaceCatalogSource>(() => (demo ? spaceCatalogDemo() : spaceCatalogSource({ token: session.token })), [demo, session]);
  const [talkers, setTalkers] = useState<ReturnType<typeof talkersOf>>();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  // Decided when the page opens: a connection that holds opens on what is connected, not on its steps played again.
  const [adding, setAdding] = useState(() => !holdsIn(doc, route.connection ?? ""));
  const [going, setGoing] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);
  const [moved, setMoved] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);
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
      setPicked(tickedFirst(ts, id));
    }, () => { if (!gone) setTalkers([]); });
    return () => { gone = true; };
  }, [catalog, space, lang]);

  const chosen = (talkers ?? []).filter(x => picked.has(x.chart));

  const go = async () => {
    if (!space || !ready) return;
    setGoing(true); setRefused([]);
    const said: string[] = [], ok: string[] = [];
    try {
      await spacesSourceOf(session).channel(space, id, { uses: ["talk"] });
      const client = spaceClient(session.client, space, { token: () => session.token ?? "" });
      for (const x of chosen) {
        try {
          const a = { id: x.chart, need: x.need, provider: id };
          await moveNeed(client, a);
          ok.push(x.chart);
        } catch (e) { said.push(t(lang, "ch.refused", { agent: x.title, error: refusalOf(e, lang), ...named })); }
      }
    } catch (e) { said.push(refusalOf(e, lang)); }
    setRefused(said); setMoved(ok); setGoing(false);
    if (ok.length) { setStep(5); reload(); }
  };

  // Step 3: the install of each agent moved, step by step (the channel's card, then its pairing code).
  useEffect(() => {
    if (step !== 5 || !space || !moved.length) return;
    const j = document.createElement("alta-journey") as JourneyEl;
    j.setAttribute("play", ""); j.setAttribute("hide-skipped", "");
    j.addEventListener("alta-journey-change", () => { if (j.view?.complete) setDone(true); });
    // Only what the channel adds to each install (alta.onboarding/0.3 `only`): its connection, then the pairing code.
    j.onboarding = { schema: "alta.onboarding/0.3", beats: moved.map(chart => ({ id: chart, kind: "quest", quest: planUid(chart, space), only: channelSteps(id) })) };
    box.current?.append(j);
    return () => j.remove();
  }, [step, space, moved, id]);

  const off = demo || installOn === false;
  // Whether the channel is already connected on this machine (the machine's own answer): its card is then skipped.
  useEffect(() => {
    if (step !== 2) return;
    let gone = false;
    void connectedNow(session.client, { channel: id }).then(yes => { if (!gone && yes) setReady(true); });
    return () => { gone = true; };
  }, [step, session, id]);
  const how = (s: string) => (
    <li key={s} data-howto={s}>
      <p className="channels-howto-do">{w(`how.${s}`)}</p>
      <p className="spaces-hint">{w(`how.${s}.more`)}</p>
      {s === "s1" && ch.link && <a className="link" href={ch.link} target="_blank" rel="noreferrer">{w("how.s1.link")}</a>}
      {s === "s1" && ch.copy && (
        <details className="channels-copy">
          <summary>{w("manifest")}</summary>
          <pre tabIndex={0}>{ch.copy}</pre>
        </details>
      )}
    </li>
  );
  if (!adding) return <ConnectedChannel lang={lang} doc={doc} catalog={catalog} provider={id} name={ch.name} lead={t(lang, "ch.on.lead", named)} onAdd={() => setAdding(true)} />;
  return (
    <div data-channel={id}>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.eyebrow")}</a></p>
      <h1>{w("title")}</h1>
      <p className="lead">{w("lead")}</p>
      {!demo && installOn === false && <p className="notice" role="note">{t(lang, "tg.off")}</p>}
      <ol className="channels-steps" aria-label={w("title")}>
        <li data-step="1" data-state={step === 1 ? "now" : "done"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "ch.step", { n: 1 })} · {t(lang, "tg.where.title")}</p>
            {step === 1 ? (
              <>
                <p className="spaces-hint">{t(lang, "ch.where.lead", named)}</p>
                <p className="spaces-hint" data-part="one-channel">{t(lang, "ch.one", named)}</p>
                <label className="spaces-field">
                  <span className="spaces-label">{t(lang, "tg.where.space")}</span>
                  <select value={space ?? ""} onChange={e => setSpace(e.target.value)}>
                    {spaces.map(s => <option key={s.id} value={s.id}>{spaceName(s, lang)}</option>)}
                  </select>
                </label>
                <fieldset className="spaces-field spaces-choice">
                  <legend className="spaces-label">{t(lang, "tg.where.agents")}</legend>
                  {talkers === undefined ? <p className="spaces-hint" role="status">{t(lang, "loading")}</p>
                    : talkers.length === 0 ? <p className="spaces-hint">{t(lang, "ch.where.none")}</p>
                    : talkers.map(x => (
                      <label key={x.chart} data-chart={x.chart}>
                        <input type="checkbox" checked={picked.has(x.chart)} onChange={e => setPicked(s => { const n = new Set(s); if (e.target.checked) n.add(x.chart); else n.delete(x.chart); return n; })} />
                        {" "}{x.title}{x.provider === id ? <span className="spaces-muted"> · {t(lang, "ch.where.already", named)}</span> : x.provider ? <span className="spaces-muted"> · {t(lang, "ch.where.now", { channel: channelName(x.provider, lang) })}</span> : null}
                      </label>
                    ))}
                </fieldset>
                <p><button type="button" className="setup-button" disabled={!chosen.length} onClick={() => setStep(2)}>{t(lang, "tg.where.go")}</button></p>
              </>
            ) : <p className="spaces-hint">{spaceName(spaces.find(s => s.id === space), lang, space)} · {chosen.map(x => x.title).join(", ")}</p>}
          </section>
        </li>
        <li data-step="2" data-state={step === 2 ? "now" : step > 2 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "ch.step", { n: 2 })} · {w("how.title")}</p>
            {step === 2 && (ready ? (
              <>
                <p className="notice" role="note">{t(lang, "ch.done", named)}</p>
                <p><button type="button" className="setup-button" onClick={() => setStep(4)}>{t(lang, "tg.where.go")}</button></p>
              </>
            ) : (
              <>
                <ol className="channels-howto">{ch.steps.slice(0, ch.before).map(how)}</ol>
                <p><button type="button" className="setup-button" data-act="have-token" onClick={() => setStep(3)}>{w("have")}</button></p>
              </>
            ))}
            {step > 2 && <p className="spaces-hint">{t(lang, "ch.prepared")}</p>}
          </section>
        </li>
        <li data-step="3" data-state={step === 3 ? "now" : step > 3 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "ch.step", { n: 3 })} · {w("card.title")}</p>
            {step === 3 && (
              <>
                {id === "whatsapp" && <p className="spaces-hint">{w("card.lead")}</p>}
                <ConnectCard client={session.client} lang={lang} args={{ channel: id }} inputs={ch.inputs} onReady={r => { setReady(r); if (r) setStep(4); }} />
                <p><button type="button" className="channels-back" data-act="back" onClick={() => setStep(2)}>{t(lang, "tg.back")}</button></p>
              </>
            )}
            {step > 3 && <p className="spaces-hint">{t(lang, "ch.connected", named)}</p>}
          </section>
        </li>
        <li data-step="4" data-state={step === 4 ? "now" : step > 4 ? "done" : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "ch.step", { n: 4 })} · {t(lang, "ch.agents.title")}</p>
            {step === 4 && (
              <>
                <ol className="channels-howto">{ch.steps.slice(ch.before).map(how)}</ol>
                {leaving(chosen, id, lang) && <p className="notice" role="note" data-part="leaves">{t(lang, "ch.leaves", { ...named, agents: leaving(chosen, id, lang) })}</p>}
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <p><button type="button" className="setup-button" disabled={off || going || !ready || !chosen.length} onClick={() => void go()}>{going ? t(lang, "ch.going", named) : t(lang, "ch.go", named)}</button></p>
              </>
            )}
          </section>
        </li>
        <li data-step="5" data-state={step === 5 ? (done ? "done" : "now") : "later"}>
          <section className="channels-panel">
            <p className="spaces-label">{t(lang, "ch.step", { n: 5 })} · {t(lang, "ch.run.title")}</p>
            {step === 5 && (
              <>
                <p className="spaces-hint">{w("run.lead")}</p>
                {refused.map((r, i) => <p key={i} className="notice" role="alert">{r}</p>)}
                <div className="journey" ref={box} />
                {done && <p className="notice" role="status">{t(lang, "ch.run.done", named)}</p>}
                <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "tg.close")}</a></p>
              </>
            )}
          </section>
        </li>
      </ol>
    </div>
  );
}
