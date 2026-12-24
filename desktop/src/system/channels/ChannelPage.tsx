// System › Channels › Telegram, Slack, Discord, WhatsApp (RFC 0040): connecting a channel for the machine. The channels
// add up: connecting one never moves an agent off another, every agent answers on each channel connected, and a reply
// goes back to the channel the message was written on (the runtime's own routing). The machine's default channel (the
// document's `defaults`, kind `channel`) is where an agent writes when nobody wrote to it first: an automation, a
// reminder, a later answer, an alert. It changes through the same drawer as an account's default (ChangeDrawer).
//
// The page of the connections `provider/<id>`, registered in ../connection-pages.ts
// (`#system/channels/provider/<id>`). It reads the document the window read (alta.system/1: `connections`,
// `defaults`); it computes nothing of the machine's state. A channel's steps are its own (./own-steps) or the common ones
// (./ChannelSteps): how to make the bot in the service, the card of `channel.connect`, the pairing. Then what is
// connected, what the channel offers next (OWN_AFTER), and a way to make it the default channel.
// Once the document says the connection holds (connected and healthy), the page opens on what is connected
// (ConnectedChannel). A workspace's own group in a channel is the workspace's ("Where to talk", SpacesPage.tsx), not
// this page's. The demo shows the steps and connects nothing.
import { useEffect, useRef, useState } from "react";
import { systemHash } from "../../chrome/pages";
import type { ConnectionPageProps } from "../connection-pages";
import { ChangeDrawer } from "../ChangeDrawer";
import { ConnectedChannel, DefaultLine, holdsIn } from "./ConnectedChannel";
import { CHANNEL_PAGES } from "./channels";
import { ChannelSteps, HowStep } from "./ChannelSteps";
import { OWN_AFTER, OWN_STEPS } from "./own-steps";
import { common, t, type Key } from "./strings";
import "./channels.css";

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

export function ChannelPage({ session, lang, route, doc, source, catalog, reload }: ConnectionPageProps) {
  const id = channelOf(route.connection)!;
  const ch = CHANNEL_PAGES[id];
  const w = (k: string) => t(lang, `${ch.words}.${k}` as Key);
  const named = { name: ch.name };
  const demo = session.demo;
  // Decided when the page opens: a connection that holds opens on what is connected, not on its steps played again.
  const [held] = useState(() => holdsIn(doc, route.connection ?? ""));
  const [adding, setAdding] = useState(!held);
  const [done, setDone] = useState(false);
  const [changing, setChanging] = useState(false);
  const installOn = useInstallOn(session, demo);
  const Steps = OWN_STEPS[id] ?? ChannelSteps, After = OWN_AFTER[id];

  // Connected: the server reads the channel's own proofs at once and writes the document again within seconds; the
  // window's document is read again a moment later, so the list says connected without waiting for its next poll.
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    if (!done || demo) return;
    const ts = [0, 3000, 10000].map(ms => setTimeout(() => reloadRef.current(), ms));
    return () => ts.forEach(clearTimeout);
  }, [done, demo]);

  const after = After && <After channel={id} client={session.client} lang={lang} demo={demo} installOn={installOn} onChange={reload} />;
  const drawer = changing && (
    <ChangeDrawer kind="channel" to={id} where="channels" lang={lang} source={source} doc={doc} catalog={catalog}
      onClose={() => setChanging(false)} onDone={reload} />
  );
  if (!adding) return <><ConnectedChannel lang={lang} doc={doc} provider={id} name={ch.name} lead={common(lang, ch.words, "on.lead", named)} onAdd={() => setAdding(true)} onDefault={ch.pairs ? () => setChanging(true) : undefined}>{after}</ConnectedChannel>{drawer}</>;

  return (
    <div data-channel={id}>
      <p className="eyebrow"><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.eyebrow")}</a></p>
      <h1>{w("title")}</h1>
      <p className="lead">{w("lead")}</p>
      <p className="spaces-hint" data-part="adds-up">{common(lang, ch.words, "addsUp", named)}</p>
      {!demo && installOn === false && <p className="notice" role="note">{t(lang, "ch.off")}</p>}
      {!done && <Steps channel={id} client={session.client} lang={lang} demo={demo} installOn={installOn} again={held} onDone={() => setDone(true)} />}
      {done && (
        <>
          <section className="channels-panel" data-part="done">
            <p className="notice" role="status">{common(lang, ch.words, "run.done", named)}</p>
            {!ch.pairs && ch.steps.length > ch.before && <ol className="channels-howto">{ch.steps.slice(ch.before).map(s => <HowStep key={s} channel={id} lang={lang} step={s} />)}</ol>}
            {ch.pairs && <DefaultLine lang={lang} doc={doc} provider={id} name={ch.name} onDefault={() => setChanging(true)} />}
          </section>
          {after}
          <p><a className="link" href={systemHash({ view: "channels" })}>{t(lang, "ch.close")}</a></p>
        </>
      )}
      {drawer}
    </div>
  );
}
