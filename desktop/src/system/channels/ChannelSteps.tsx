// The steps of a channel that has none of its own (./own-steps): how to make the bot or the link in the
// service, then the channel's own card, then, for one that pairs, the code the bot answered with.
import { useEffect, useState } from "react";
import { connectedNow, ConnectCard, PAIR, pairedNow } from "./ConnectCard";
import { CHANNEL_PAGES, CODE } from "./channels";
import type { OwnStepsProps } from "./own-steps";
import { t, type Key } from "./strings";

type Step = "how" | "card" | "pair";

export function ChannelSteps({ channel: id, client, lang, again, onDone }: OwnStepsProps) {
  const ch = CHANNEL_PAGES[id];
  const w = (k: string) => t(lang, `${ch.words}.${k}` as Key);
  const named = { name: ch.name };
  const [step, setStep] = useState<Step>("how");
  const [ready, setReady] = useState(false);
  // "Already paired" is checked: with nobody paired, the bot answers no one and an install would stop at its next step.
  const [before, setBefore] = useState<"asked" | "nobody">();
  const pairedBefore = () => {
    if (before === "asked") return;
    setBefore("asked");
    void pairedNow(client, id).then(yes => { if (yes) onDone(); else setBefore("nobody"); });
  };
  const order: Step[] = ch.pairs ? ["how", "card", "pair"] : ["how", "card"];
  const at = order.indexOf(step);
  const stateOf = (s: Step) => (s === step ? "now" : order.indexOf(s) < at ? "done" : "later");

  // Whether the channel is already connected on this machine (the machine's own answer): its card is then skipped, and
  // a channel connected that nobody is paired on yet opens right on its pairing card (RFC 0041 §6).
  // Not after "Connect again": the owner came to give it new tokens (or a new QR code), so its steps stay open.
  useEffect(() => {
    if (step !== "how" || again) return;
    let gone = false;
    void connectedNow(client, { channel: id }).then(yes => { if (!gone && yes) { setReady(true); if (ch.pairs) setStep("pair"); } });
    return () => { gone = true; };
  }, [step, client, id, ch.pairs, again]);

  const how = (s: string) => <HowStep key={s} channel={id} lang={lang} step={s} />;
  const after = () => { if (ch.pairs) setStep("pair"); else onDone(); };
  const label = (s: Step) => `${t(lang, "ch.step", { n: order.indexOf(s) + 1, of: order.length })} · `;
  return (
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
              <ConnectCard client={client} lang={lang} args={{ channel: id }} inputs={ch.inputs} again={again} start={!ch.inputs.length} onReady={r => { setReady(r); if (r) after(); }} />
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
                <ConnectCard client={client} lang={lang} executor={PAIR} args={{ channel: id }} inputs={CODE} onReady={r => { if (r) onDone(); }} />
                <p><button type="button" className="channels-back" data-act="paired-before" aria-disabled={before === "asked" || undefined} onClick={pairedBefore}>{t(lang, "ch.pair.before")}</button></p>
                {before === "nobody" && <p className="notice" role="alert" data-part="nobody-paired">{t(lang, "ch.pair.nobody", named)}</p>}
              </>
            )}
          </section>
        </li>
      )}
    </ol>
  );
}

/** One thing to do in the service: a sentence, why, and for the first one the link. */
export function HowStep({ channel, lang, step: s }: { channel: string; lang: OwnStepsProps["lang"]; step: string }) {
  const ch = CHANNEL_PAGES[channel];
  const w = (k: string) => t(lang, `${ch.words}.${k}` as Key);
  return (
    <li data-howto={s}>
      <p className="channels-howto-do">{w(`how.${s}`)}</p>
      <p className="spaces-hint">{w(`how.${s}.more`)}</p>
      {s === "s1" && ch.link && <a className="link" href={ch.link} target="_blank" rel="noreferrer">{w("how.s1.link")}</a>}
    </li>
  );
}
