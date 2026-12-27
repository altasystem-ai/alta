// Discord's own steps (../own-steps): three things to do, all the rest is Alta's. Create an application in Discord, paste
// its bot's token (channel.connect sets the application up and lets its owner in, so no code is copied back), add the bot
// to a server (Rooms.tsx sees it arrive and makes one channel per agent).
import { useEffect, useState } from "react";
import { ConnectCard, connectedNow, type ConnectInput } from "../ConnectCard";
import type { OwnAfterProps, OwnStepsProps } from "../own-steps";
import { t as common } from "../strings";
import { Rooms } from "./Rooms";
import { t } from "./words";

const TOKEN: readonly ConnectInput[] = [{ id: "token", label: { en: "The bot's token", fr: "Le jeton du bot" } }];
const PORTAL = "https://discord.com/developers/applications";
const DISCORD = { channel: "discord" };

export function DiscordSteps({ client, lang, demo, again, onDone }: OwnStepsProps) {
  const [ready, setReady] = useState(false);

  // A bot whose token is already in, left before it joined a server: the steps go on from there. Not after "Connect
  // again", where a new token is the point.
  useEffect(() => {
    if (again || demo) return;
    let gone = false;
    void connectedNow(client, DISCORD).then(yes => { if (!gone && yes) setReady(true); });
    return () => { gone = true; };
  }, [client, demo, again]);

  const label = (n: number, words: string) => <p className="spaces-label">{common(lang, "ch.step", { n, of: 3 })} · {words}</p>;
  return (
    <ol className="channels-steps" aria-label={common(lang, "discord.title")}>
      <li data-step="create" data-state={ready ? "done" : "now"}>
        <section className="channels-panel">
          {label(1, t(lang, "create"))}
          {ready ? <p className="spaces-hint">{common(lang, "ch.prepared")}</p> : (
            <>
              <ol className="channels-howto">
                <li><p className="channels-howto-do">{t(lang, "create.s1")}</p></li>
                <li><p className="channels-howto-do">{t(lang, "create.s2")}</p></li>
              </ol>
              <p><a className="setup-button" href={PORTAL} target="_blank" rel="noreferrer">{t(lang, "create.link")}</a></p>
            </>
          )}
        </section>
      </li>
      <li data-step="token" data-state={ready ? "done" : "now"}>
        <section className="channels-panel">
          {label(2, t(lang, "token"))}
          {ready ? <p className="spaces-hint">{t(lang, "token.done")}</p> : (
            <>
              <p className="spaces-hint">{t(lang, "token.more")}</p>
              <ConnectCard client={client} lang={lang} args={DISCORD} inputs={TOKEN} again={again} onReady={r => { if (r) setReady(true); }} />
            </>
          )}
        </section>
      </li>
      <li data-step="add" data-state={ready ? "now" : "later"}>
        <section className="channels-panel">
          {label(3, t(lang, "add"))}
          {ready ? <Rooms client={client} lang={lang} onReady={onDone} /> : <p className="spaces-hint">{t(lang, "add.later")}</p>}
        </section>
      </li>
    </ol>
  );
}

/** Once connected: whether every agent has its channel (an agent added since has not). */
export function DiscordAfter({ client, lang, demo, onChange }: OwnAfterProps) {
  if (demo) return null;
  return <section className="channels-panel channels-after" data-part="rooms"><Rooms client={client} lang={lang} onMade={onChange} /></section>;
}
