// System › Channels › Telegram, Slack, Discord, WhatsApp (RFC 0040): connecting a channel for the machine. The channels
// add up: connecting one never moves an agent off another, every agent answers on each channel connected, and a reply
// goes back to the channel the message was written on (the runtime's own routing). The machine's default channel (the
// document's `defaults`, kind `channel`) is where an agent writes when nobody wrote to it first: an automation, a
// reminder, a later answer, an alert. It changes through the same drawer as an account's default (ChangeDrawer).
//
// The page of the connections `provider/<id>`, registered in ../connection-pages.ts
// (`#system/channels/provider/<id>`). It reads the document the window read (alta.system/1: `connections`,
// `defaults`); it computes nothing of the machine's state. Its steps:
//   1. how to make the bot, the app or the link in the service;
//   2. the channel's own card (ConnectCard: channel.connect, the tokens typed in the card, never here; WhatsApp: a QR
//      code shown in the card, renewed until scanned);
//   3. for a channel that pairs (Telegram, Slack, Discord): the owner writes to the bot, which answers with a code,
//      typed in the card of channel.pair-approve;
//   then what is connected, with a way to make it the default channel.
// Once the document says the connection holds (connected and healthy), the page opens on what is connected
// (ConnectedChannel). A workspace's own group in a channel is the workspace's ("Where to talk", SpacesPage.tsx), not
// this page's. The demo shows the steps and connects nothing.
import { useEffect, useRef, useState } from "react";
import { systemHash } from "../../chrome/pages";
import type { ConnectionPageProps } from "../connection-pages";
import { ChangeDrawer } from "../ChangeDrawer";
import { ConnectedChannel, DefaultLine, holdsIn } from "./ConnectedChannel";
import { ConnectCard, connectedNow, PAIR, type ConnectInput } from "./ConnectCard";
import { SLACK_TOKENS } from "./slack-tokens";
import { t, type Key } from "./strings";
import "./channels.css";

/**
 * A channel of this page: its words' prefix, its how-to steps (`before` its card), the step that pairs (after the
 * card, when it has one), a link for the first, a block to copy, the secret fields of its card (each says where its
 * value is found in the service), and whether its card has a line above it (`<words>.card.lead`).
 */
interface Channel { name: string; words: "tg" | "slack" | "discord" | "wa"; steps: readonly string[]; before: number; pairs: boolean; link?: string; copy?: string; inputs: readonly ConnectInput[]; cardLead?: true }

const BOT_TOKEN: ConnectInput = { id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } };
const CODE: readonly ConnectInput[] = [{ id: "code", kind: "text", label: { en: "The pairing code", fr: "Le code d'appairage" } }];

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
  telegram: { name: "Telegram", words: "tg", steps: ["s1", "s2", "s3", "s4"], before: 3, pairs: true, link: "https://t.me/BotFather", inputs: [BOT_TOKEN] },
  slack: { name: "Slack", words: "slack", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, pairs: true, link: "https://api.slack.com/apps/new", copy: SLACK_MANIFEST,
    inputs: SLACK_TOKENS, cardLead: true },
  discord: { name: "Discord", words: "discord", steps: ["s1", "s2", "s3", "s4", "s5"], before: 4, pairs: true, link: "https://discord.com/developers/applications", inputs: [BOT_TOKEN] },
  whatsapp: { name: "WhatsApp", words: "wa", steps: ["s1", "s3"], before: 1, pairs: false, inputs: [], cardLead: true },
};
/** The connections this page serves: `provider/<id>`. */
export const channelOf = (connection: string): string | undefined => {
  const id = connection.startsWith("provider/") ? connection.slice(9) : "";
  return Object.hasOwn(CHANNEL_PAGES, id) ? id : undefined;
};
/** The address of a channel's page. */
export const channelHash = (id: string): string => systemHash({ view: "channels", connection: `provider/${id}` });

/** Whether the server may install (`caps.install` of GET /api/game). */
export function useInstallOn(session: ConnectionPageProps["session"], demo: boolean): boolean | undefined {
  const [on, setOn] = useState<boolean>();
  useEffect(() => {
    if (demo) { setOn(false); return; }
    let gone = false;
    session.client.game().then(g => { if (!gone) setOn((g as { caps?: { install?: boolean } })?.caps?.install !== false); }, () => { if (!gone) setOn(false); });
    return () => { gone = true; };
  }, [session, demo]);
  return on;
}

type Step = "how" | "card" | "pair" | "done";

export function ChannelPage({ session, lang, route, doc, source, catalog, reload }: ConnectionPageProps) {
  const id = channelOf(route.connection)!;
  const ch = CHANNEL_PAGES[id];
  const w = (k: string, v?: Record<string, string | number>) => t(lang, `${ch.words}.${k}` as Key, v);
  const named = { name: ch.name };
  const demo = session.demo;
  // Decided when the page opens: a connection that holds opens on what is connected, not on its steps played again.
  const [adding, setAdding] = useState(() => !holdsIn(doc, route.connection ?? ""));
  // Opened on its steps (not by "Connect again"): a bot that already answers goes straight to its pairing.
  const [openedOnSteps] = useState(() => !holdsIn(doc, route.connection ?? ""));
  const [step, setStep] = useState<Step>("how");
  const [ready, setReady] = useState(false);
  const [paired, setPaired] = useState(false);
  const [changing, setChanging] = useState(false);
  const installOn = useInstallOn(session, demo);
  const order: Step[] = ch.pairs ? ["how", "card", "pair", "done"] : ["how", "card", "done"];
  const at = order.indexOf(step);
  const total = order.length - 1;
  const stateOf = (s: Step) => (s === step ? (s === "done" ? "done" : "now") : order.indexOf(s) < at ? "done" : "later");

  // Whether the channel is already connected on this machine (the machine's own answer): its card is then skipped, and
  // a channel connected that nobody is paired on yet opens right on its pairing card (RFC 0041 §6).
  // Not after "Connect again": the owner came to give it new tokens (or a new QR code), so its steps stay open.
  useEffect(() => {
    if (step !== "how" || !openedOnSteps) return;
    let gone = false;
    void connectedNow(session.client, { channel: id }).then(yes => { if (!gone && yes) { setReady(true); if (ch.pairs && openedOnSteps) setStep("pair"); } });
    return () => { gone = true; };
  }, [step, session, id, ch.pairs, openedOnSteps]);

  // Connected: the server reads the channel's own proofs at once and writes the document again within seconds; the
  // window's document is read again a moment later, so the list says connected without waiting for its next poll.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (step !== "done" || demo) return;
    const ts = [3000, 10000].map(ms => setTimeout(() => reloadRef.current(), ms));
    return () => ts.forEach(clearTimeout);
  }, [step, demo]);

  const drawer = changing && (
    <ChangeDrawer kind="channel" to={id} where="channels" lang={lang} source={source} doc={doc} catalog={catalog}
      onClose={() => setChanging(false)} onDone={reload} />
  );
  if (!adding) return <>{<ConnectedChannel lang={lang} doc={doc} provider={id} name={ch.name} onAdd={() => setAdding(true)} onDefault={() => setChanging(true)} />}{drawer}</>;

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
  const after = () => setStep(ch.pairs ? "pair" : "done");
  const label = (s: Step) => `${t(lang, "ch.step", { n: order.indexOf(s) + 1, of: total })} · `;
  return (
    <div data-channel={id}>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.eyebrow")}</a></p>
      <h1>{w("title")}</h1>
      <p className="lead">{w("lead")}</p>
      <p className="spaces-hint" data-part="adds-up">{t(lang, "ch.addsUp", named)}</p>
      {!demo && installOn === false && <p className="notice" role="note">{t(lang, "ch.off")}</p>}
      <ol className="channels-steps" aria-label={w("title")}>
        <li data-step="how" data-state={stateOf("how")}>
          <section className="channels-panel">
            <p className="spaces-label">{label("how")}{w("how.title")}</p>
            {step === "how" && (ready ? (
              <>
                <p className="notice" role="note">{t(lang, "ch.already", named)}</p>
                <p><button type="button" className="setup-button" onClick={after}>{t(lang, "ch.continue")}</button></p>
              </>
            ) : (
              <>
                <ol className="channels-howto">{ch.steps.slice(0, ch.before).map(how)}</ol>
                <p><button type="button" className="setup-button" data-act="have-token" onClick={() => setStep("card")}>{w("have")}</button></p>
              </>
            ))}
            {at > 0 && <p className="spaces-hint">{t(lang, "ch.prepared")}</p>}
          </section>
        </li>
        <li data-step="card" data-state={stateOf("card")}>
          <section className="channels-panel">
            <p className="spaces-label">{label("card")}{w("card.title")}</p>
            {step === "card" && (
              <>
                {ch.cardLead && <p className="spaces-hint" data-part="card-lead">{w("card.lead")}</p>}
                <ConnectCard client={session.client} lang={lang} args={{ channel: id }} inputs={ch.inputs} again={!openedOnSteps} onReady={r => { setReady(r); if (r) after(); }} />
                <p><button type="button" className="channels-back" data-act="back" onClick={() => setStep("how")}>{t(lang, "ch.back")}</button></p>
              </>
            )}
            {at > 1 && <p className="spaces-hint">{t(lang, "ch.connected", named)}</p>}
          </section>
        </li>
        {ch.pairs && (
          <li data-step="pair" data-state={stateOf("pair")}>
            <section className="channels-panel">
              <p className="spaces-label">{label("pair")}{t(lang, "ch.pair.title")}</p>
              {step === "pair" && (
                <>
                  <ol className="channels-howto">{ch.steps.slice(ch.before).map(how)}</ol>
                  <ConnectCard client={session.client} lang={lang} executor={PAIR} args={{ channel: id }} inputs={CODE} onReady={r => { setPaired(r); if (r) { setStep("done"); reload(); } }} />
                  <p><button type="button" className="channels-back" data-act="paired-before" onClick={() => { setStep("done"); reload(); }}>{t(lang, "ch.pair.before")}</button></p>
                </>
              )}
              {step === "done" && paired && <p className="spaces-hint">{t(lang, "ch.pair.done")}</p>}
            </section>
          </li>
        )}
      </ol>
      {step === "done" && (
        <section className="channels-panel" data-part="done">
          <p className="notice" role="status">{t(lang, "ch.run.done", named)}</p>
          {!ch.pairs && ch.steps.length > ch.before && <ol className="channels-howto">{ch.steps.slice(ch.before).map(how)}</ol>}
          <DefaultLine lang={lang} doc={doc} provider={id} name={ch.name} onDefault={() => setChanging(true)} />
          <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.close")}</a></p>
        </section>
      )}
      {drawer}
    </div>
  );
}
