// The recorder of a plan card (an executor with `capture: "audio"`: voice.hear, voice.make in clone mode). It lives in
// the card, before the player's agreement: a record button, a level meter and a clock, Stop, then the recording goes
// to the player's own server (POST /api/capture/<planId>, with the token, as every call of the page). Local only: a
// hosted world refuses it before the card (the executors are not hosted) and the server refuses it again.
//
// The recording itself is the UI library's (packages/ui-core/src/microphone.ts): a 16 kHz mono WAV (what whisper.cpp and
// the voice engine read, and what the server checks), stopped at 30 s by itself. Nothing is kept in the page: the sound is
// dropped once sent, the microphone is released at Stop.
//
// How the step's plan card uses it (client/quests/run.ts):
//
//   const card = p.card;                                  // POST /api/runs/plan → { planId, card }
//   if (card.capture) {
//     agree.disabled = true;                              // nothing to agree to before a recording
//     const stop = mountCapture(cardEl, { planId: p.planId, read: card.read, maxSeconds: card.capture.maxSeconds },
//       r => { agree.disabled = !r.ok; });
//     // call stop() when the card closes (it releases the microphone)
//   }
//   … after the run of voice.hear:   showHeard(box, run.result); if (run.result.pass) markSeen(`heard:${step.id}`);
//   … after the run of voice.say:    if (await playSaid(run.result)) markSeen(`played:${step.id}`);
//
// What was heard comes once, in the first poll of the finished run (the server forgets it): show it, never save it.

import { call } from "../app/api";
import { button, el } from "../app/dom";
import { T } from "../app/i18n";
import { MAX_RECORDING_BYTES, MAX_RECORDING_SECONDS, recordVoice, type Recording } from "../../packages/ui-core/src/microphone";
import "../styles/capture.css";

/** What the recorder needs: the plan to attach to; the words to read (cloning); the longest recording, in seconds. */
export interface CaptureTarget { planId: string; read?: string | null; maxSeconds?: number }
/** Said to the card when a recording is sent (ok) or could not be (the reason, in words). */
export interface CaptureDone { ok: boolean; seconds?: number; bytes?: number; error?: string }

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Draws the recorder in `container` for the plan `step.planId`, and calls `onDone` each time a recording is sent (or
 * fails). Returns a function that stops everything and releases the microphone (call it when the card closes).
 */
export function mountCapture(container: HTMLElement, step: CaptureTarget, onDone: (r: CaptureDone) => void): () => void {
  const max = Math.min(MAX_RECORDING_SECONDS, step.maxSeconds ?? MAX_RECORDING_SECONDS);
  const box = el("div", "capture");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", T("capture.label"));
  container.append(box);
  let recording: Recording | null = null, gone = false;

  function idle(note?: { text: string; cls: string }, again = false) {
    const ctl = el("div", "capCtl");
    ctl.append(button(`● ${T(again ? "capture.again" : "capture.record")}`, `btn small ${again ? "" : "primary "}capRecord`, () => void start()));
    box.replaceChildren(...(step.read ? [el("small", "gloss", T("capture.read")), el("blockquote", "capRead", step.read)] : []), ctl,
      note ? el("p", `capNote ${note.cls}`, note.text) : el("small", "gloss capHint", T("capture.hint", { s: max })));
  }

  async function start() {
    const meter = el("div", "capMeter"), level = el("i");
    meter.append(level);
    meter.setAttribute("role", "meter"); meter.setAttribute("aria-label", T("capture.level"));
    meter.setAttribute("aria-valuemin", "0"); meter.setAttribute("aria-valuemax", "100");
    const time = el("span", "capTime", `${clock(0)} / ${clock(max)}`);
    const stopB = button(`■ ${T("capture.stop")}`, "btn small primary capStop", () => recording?.stop());
    // Drawn once the microphone is open: until then the question of the system is in front.
    const draw = () => {
      const ctl = el("div", "capCtl");
      ctl.append(el("span", "capDot"), stopB, time);
      box.replaceChildren(...(step.read ? [el("small", "gloss", T("capture.read")), el("blockquote", "capRead", step.read)] : []), ctl, meter);
      box.classList.add("recording");
    };
    recording = recordVoice({ maxSeconds: max, onLevel: (heard, s) => {
      if (gone) return;
      if (!box.classList.contains("recording")) draw();
      const pct = Math.round(heard * 100);
      level.style.width = `${pct}%`;
      meter.setAttribute("aria-valuenow", String(pct));
      time.textContent = `${clock(s)} / ${clock(max)}`;
    } });
    const got = await recording.done;
    recording = null;
    box.classList.remove("recording");
    if (gone) return;
    if ("why" in got) {
      if (got.why === "denied" || got.why === "no-microphone") return idle({ text: T(got.why === "denied" ? "capture.denied" : "capture.noMic"), cls: "bad" });
      const short = got.why === "too-short";
      idle({ text: T(short ? "capture.short" : "capture.failed"), cls: "bad" }, short);
      return onDone({ ok: false, error: short ? "too short" : "unreadable" });
    }
    const { wav, seconds } = got;
    if (wav.length > MAX_RECORDING_BYTES) { idle({ text: T("capture.tooBig"), cls: "bad" }, true); return onDone({ ok: false, error: "too large" }); }
    box.replaceChildren(el("p", "capNote", T("capture.sending")));
    try {
      const r = await call(`/api/capture/${encodeURIComponent(step.planId)}`, { method: "POST", body: JSON.stringify({ type: "audio/wav", audio: base64(wav) }) });
      if (gone) return;
      const s = r?.recorded?.seconds ?? Math.round(seconds * 10) / 10;
      idle({ text: T("capture.sent", { s }), cls: "good" }, true);
      onDone({ ok: true, seconds: s, bytes: wav.length });
    } catch (e: any) {
      if (gone) return;
      idle({ text: T(e?.status === 413 || e?.status === 400 ? "capture.refused" : e?.status === 409 ? "capture.notHere" : "capture.failed"), cls: "bad" }, true);
      onDone({ ok: false, error: e?.message ?? "failed" });
    }
  }

  idle();
  return () => { gone = true; recording?.cancel(); box.remove(); };
}

/** What voice.hear heard, said once under the card (never saved: the next poll of the run no longer has it). */
export function showHeard(container: HTMLElement, result: { pass?: boolean; heard?: string } | null | undefined): HTMLElement {
  const heard = typeof result?.heard === "string" ? result.heard : "";
  const p = el("p", `capHeard ${result?.pass ? "good" : "bad"}`, heard ? T("capture.heard", { text: heard }) : T("capture.nothing"));
  p.setAttribute("role", "status");
  container.append(p);
  return p;
}

/** Plays the line voice.say made (fetched once from the player's server). True once it has played to the end. */
export async function playSaid(result: { play?: string } | null | undefined): Promise<boolean> {
  if (typeof result?.play !== "string" || !/^\/api\/capture\/said\/[0-9a-f]{24}$/.test(result.play)) return false;
  const r = await call(result.play).catch(() => null);
  if (!r?.audio) return false;
  const bytes = Uint8Array.from(atob(r.audio), c => c.charCodeAt(0));
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(bytes.buffer);
    const src = ctx.createBufferSource();
    src.buffer = buf; src.connect(ctx.destination);
    // Ended, or given up when the sound device does not play (the clock does not move): never waits forever.
    return await new Promise<boolean>(resolve => {
      const limit = setTimeout(() => resolve(ctx.currentTime >= buf.duration), (buf.duration + 3) * 1000);
      src.onended = () => { clearTimeout(limit); resolve(true); };
      src.start();
    });
  } catch { return false; } finally { void ctx.close(); }
}
