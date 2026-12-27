// The owner's voice: three short readings, then the recordings of the memory know which voice is the owner's. Each
// reading is a plan of the executor `owner-voice.learn` (its card gives the words to read): the page records, sends
// the sound to the server of this machine, which keeps only what recognises the voice. `owner-voice.forget` erases it.
import { useCallback, useEffect, useRef, useState } from "react";
import { AltaError, recordVoice, textIn, type AltaClient, type Plan, type Recording, type RunView } from "@altasystem/ui-core";
import type { Lang } from "../i18n/strings";
import { runEnded } from "../spaces/follow-run";
import { t, tn, type MemoryKey } from "./strings";

export const LEARN = "owner-voice.learn";
export const FORGET = "owner-voice.forget";
/** How many readings are asked for at least: the machine says when it knows enough (`ready`), and asks for more until then. */
export const TAKES = 3;
/** What the machine's document says of the owner's voice (`ownerVoice`). */
export interface OwnerVoice { state: "absent" | "none" | "learning" | "ready"; takes: number; recordings?: number }

type Said = { good: boolean; words: string };
type Step = "idle" | "asking" | "recording" | "sending" | "erasing";

const POLL_MS = 400;
/** Why a run that ended did not do it, in the words it gives. */
const notDone = (r: RunView, lang: Lang) => {
  const words = (r.result as { message?: Parameters<typeof textIn>[0] } | undefined)?.message;
  return new Error(r.result?.error ?? (words ? textIn(words, lang) : r.log?.at(-1)?.msg ?? r.state));
};

export function Voice({ lang, client, voice: told, add, changed }: { lang: Lang; client: AltaClient; voice?: OwnerVoice; /** Where the module that knows the voice is added. */ add: string; changed(): void }) {
  // The machine's document is read again a little after the voice is erased: until then, erased is what is shown.
  const [erased, setErased] = useState(false);
  const voice: OwnerVoice | undefined = erased ? { state: "none", takes: 0 } : told;
  const [able, setAble] = useState<boolean>();
  const there = able && voice?.state !== "absent";
  const [plan, setPlan] = useState<Plan>();
  const [step, setStep] = useState<Step>("idle");
  const [level, setLevel] = useState({ heard: 0, seconds: 0 });
  const [said, setSaid] = useState<Said>();
  const [kept, setKept] = useState(0);
  const [more, setMore] = useState(false);
  const [erasing, setErasing] = useState(false);
  const recording = useRef<Recording>(undefined);
  const wrong = useCallback((e: unknown) => setSaid({ good: false, words: t(lang, "voice.failed", { error: e instanceof AltaError ? [e.code, ...(e.problems ?? [])].join(". ") : String((e as Error)?.message ?? e) }) }), [lang]);
  const takes = Math.max(voice?.takes ?? 0, kept), ready = voice?.state === "ready", reading = !ready || more;

  useEffect(() => { if (erased && (told?.state === "none" || (kept > 0 && told?.takes === kept))) setErased(false); }, [erased, told, kept]);
  useEffect(() => { client.executors().then(l => setAble(l.some(x => x.id === LEARN && x.on !== false)), () => setAble(false)); return () => recording.current?.cancel(); }, [client]);
  const next = useCallback(() => { setPlan(undefined); client.plan({ executor: LEARN }).then(setPlan, wrong); }, [client, wrong]);
  useEffect(() => { if (there && reading) next(); }, [there, reading, next]);

  const record = async () => {
    if (!plan) return;
    setSaid(undefined); setStep("asking");
    recording.current = recordVoice({ maxSeconds: plan.card.capture?.maxSeconds, onLevel: (heard, seconds) => { setStep("recording"); setLevel({ heard, seconds }); } });
    const got = await recording.current.done;
    recording.current = undefined;
    if ("why" in got) { setStep("idle"); setSaid({ good: false, words: t(lang, `voice.why.${got.why}`) }); return; }
    setStep("sending");
    try {
      await client.attach(plan.planId, got.wav);
      const r = await runEnded(client, await client.agree(plan.planId, { executor: LEARN }), POLL_MS);
      const why = (r.result as { why?: string } | undefined)?.why;
      if (r.state !== "ok") throw notDone(r, lang);
      if (r.result?.pass) { setKept(takes + 1); setMore(false); setSaid({ good: true, words: t(lang, "voice.kept") }); changed(); }
      else setSaid({ good: false, words: why === "short" || why === "noise" || why === "voices" ? t(lang, `voice.why.${why}` as MemoryKey) : t(lang, "voice.why.unreadable") });
      next();
    } catch (e) { wrong(e); next(); } finally { setStep("idle"); }
  };
  const forget = async () => {
    setErasing(false); setSaid(undefined); setStep("erasing");
    try { const p = await client.plan({ executor: FORGET }); const r = await runEnded(client, await client.agree(p.planId, { executor: FORGET }), POLL_MS);
      if (r.state !== "ok") throw notDone(r, lang);
      setKept(0); setErased(true); setMore(false); setSaid({ good: true, words: t(lang, "voice.erased") }); next(); changed();
    } catch (e) { wrong(e); } finally { setStep("idle"); }
  };

  if (able === undefined) return <p className="memory-muted" aria-busy="true">{t(lang, "reading")}</p>;
  const max = plan?.card.capture?.maxSeconds ?? 30;
  return (
    <div className="memory-voice" data-part="voice" data-step={step}>
      <h2>{t(lang, ready && !more ? "voice.ready" : "voice.title")}</h2>
      {!there && <p className="memory-muted" data-part="voice-not">{t(lang, "voice.not")}</p>}
      {able && !there && <a className="memory-button" href={add}>{t(lang, "voice.add")}</a>}
      {there && !ready && <p className="memory-muted">{t(lang, takes ? "voice.going" : "voice.lead")}</p>}
      {there && ready && !more && !!voice?.recordings && <p className="memory-muted">{tn(lang, "voice.recordings", voice.recordings)}</p>}
      {there && (
        <ol className="memory-takes" aria-label={t(lang, "voice.take", { n: Math.min(takes + 1, TAKES), of: Math.max(TAKES, takes + 1) })}>
          {Array.from({ length: Math.max(TAKES, ready ? takes : takes + 1) }, (_, i) => <li key={i} data-done={i < takes || undefined} data-now={(reading && i === takes) || undefined} />)}
        </ol>
      )}
      {there && reading && (
        <>
          <p className="memory-voice-label">{t(lang, "voice.read")}</p>
          <blockquote aria-busy={!plan}>{!plan?.card.read ? "…" : typeof plan.card.read === "string" ? plan.card.read : textIn(plan.card.read, lang)}</blockquote>
          <div className="memory-mic">
            <button type="button" data-part="record" disabled={!plan || step === "asking" || step === "sending" || step === "erasing"} style={{ ["--level" as string]: step === "recording" ? level.heard : 0 }} onClick={() => (step === "recording" ? recording.current?.stop() : void record())}>
              <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d={step === "recording" ? "M7 7h10v10H7z" : "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M6 11v1a6 6 0 0 0 12 0v-1 M12 18v3"} fill={step === "recording" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              <span className="memory-hush">{t(lang, step === "recording" ? "voice.stop" : "voice.start")}</span>
            </button>
            <p aria-live="polite">{step === "recording" ? `${Math.floor(level.seconds)} s / ${max} s` : step === "asking" ? t(lang, "voice.asking") : step === "sending" ? t(lang, "voice.sending") : step === "erasing" ? t(lang, "voice.erasing") : t(lang, "voice.start")}</p>
          </div>
        </>
      )}
      {said && <p className="memory-said" role="status" data-good={said.good}>{said.words}</p>}
      {there && takes > 0 && step === "idle" && (
        <p className="memory-voice-more">
          {ready && !more && <button type="button" className="memory-link" onClick={() => { setSaid(undefined); setMore(true); }}>{t(lang, "voice.more")}</button>}
          {erasing ? <><button type="button" className="memory-link memory-link-bad" onClick={() => void forget()}>{t(lang, "voice.forget.sure")}</button><button type="button" className="memory-link" onClick={() => setErasing(false)}>{t(lang, "voice.keep")}</button></>
            : <button type="button" className="memory-link" onClick={() => setErasing(true)}>{t(lang, "voice.forget")}</button>}
        </p>
      )}
    </div>
  );
}
