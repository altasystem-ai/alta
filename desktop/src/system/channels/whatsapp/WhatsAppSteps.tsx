// Connecting WhatsApp (Settings › Channels, and an install), in place of the common steps (../own-steps): what to do on the
// phone and who may write to the agents, one button, then the QR code. The button is the agreement: the action starts by
// itself (../ConnectCard `start`), its parts shown as they go (the plugin added once, the account closed to the contacts,
// the code, the scan), the code renewed until it is scanned, the linked phone seen by itself.
// The owner may give the main agent access to their messages with the same QR code: asked before the scan, since the phone
// sends the recent past once, when it is linked.
// WhatsAppNext, once linked: where the first message is written, the agents' groups, and the access to the messages.
import { useEffect, useState } from "react";
import type { RunS } from "@altasystem/ui-core";
import { connectedNow, ConnectCard, READ } from "../ConnectCard";
import type { OwnAfterProps, OwnStepsProps } from "../own-steps";
import { WhatsAppGroups } from "./WhatsAppGroups";
import { WhatsAppMessages } from "./WhatsAppMessages";
import { wa } from "./strings";
import "./whatsapp.css";

const ARGS = { channel: "whatsapp" }, READ_ON = { channel: "whatsapp", state: "on" }, NONE: readonly never[] = [];

/** The QR code the run shows now: a PNG image only. */
export function qrOf(s: RunS): string | undefined {
  const live = s.state === "running" || s.state === "waiting" ? s.run?.live : undefined;
  return live?.phase === "qr" && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(live.qr ?? "") ? live.qr : undefined;
}

export function WhatsAppSteps({ client, lang, demo, installOn, again, onDone }: OwnStepsProps) {
  const [asked, setAsked] = useState(false);
  const [read, setRead] = useState(false), [given, setGiven] = useState(false);
  const [qr, setQr] = useState<string>();
  // Linked already (the machine's own answer): straight to what comes next. Not after "Connect again".
  useEffect(() => {
    if (asked || again || demo) return;
    let gone = false;
    void connectedNow(client, ARGS).then(yes => { if (!gone && yes) onDone(); });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, asked, again, demo]);

  return (
    <section className="channels-panel wa-panel" data-part="wa-link" data-asked={asked || undefined}>
      <div className="wa-phone">
        <p className="spaces-label">{wa(lang, "phone")}</p>
        <ol className="channels-howto">{(["s1", "s2", "s3"] as const).map(s => <li key={s}><p className="channels-howto-do">{wa(lang, s)}</p></li>)}</ol>
        <div className="wa-private" data-part="wa-private">
          <p className="channels-howto-do">{wa(lang, "private.title")}</p>
          <p className="spaces-hint">{wa(lang, "private")}</p>
        </div>
      </div>
      <div className="wa-code">
        {asked ? (
          <>
            {qr && (
              <figure className="wa-qr" data-part="wa-qr">
                <img src={qr} alt={wa(lang, "qr")} width={300} height={300} />
                <figcaption className="spaces-hint" role="status">{wa(lang, "qr.renews")}</figcaption>
              </figure>
            )}
            {/* What the run does before the code and after it, a failure and its "Try again": the card's own words. */}
            <div className="wa-run" hidden={!!qr}>
            {read && !given
              ? <ConnectCard key="read" client={client} lang={lang} executor={READ} args={READ_ON} inputs={NONE} start onReady={r => { if (r) setGiven(true); }} />
              : <ConnectCard key="link" client={client} lang={lang} args={ARGS} inputs={NONE} again={again} start onState={s => setQr(qrOf(s))} onReady={r => { if (r) onDone(); }} />}
            </div>
            <p><button type="button" className="channels-back" data-act="back" onClick={() => { setAsked(false); setQr(undefined); }}>{wa(lang, "leave")}</button></p>
          </>
        ) : (
          <>
            <label className="wa-check wa-read">
              <input type="checkbox" checked={read} onChange={e => setRead(e.currentTarget.checked)} data-act="read" />
              <span><span className="channels-howto-do">{wa(lang, "read.title")}</span><span className="spaces-hint">{wa(lang, "read.before")}</span></span>
            </label>
            <button type="button" className="setup-button" data-act="show-qr" disabled={installOn === false} onClick={() => setAsked(true)}>{wa(lang, "show")}</button>
            <p className="spaces-hint">{wa(lang, "first")}</p>
          </>
        )}
      </div>
    </section>
  );
}

export function WhatsAppNext({ client, lang, demo }: OwnAfterProps) {
  return (
    <>
      <section className="channels-panel" data-part="wa-next">
        <p className="spaces-label">{wa(lang, "next")}</p>
        <ol className="channels-howto">
          {(["next.1", "next.2"] as const).map(s => (
            <li key={s}><p className="channels-howto-do">{wa(lang, s)}</p><p className="spaces-hint">{wa(lang, `${s}.more`)}</p></li>
          ))}
        </ol>
      </section>
      {!demo && <WhatsAppGroups client={client} lang={lang} />}
      {!demo && <WhatsAppMessages client={client} lang={lang} />}
    </>
  );
}
