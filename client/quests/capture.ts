// The recorder of a plan card (an executor with `capture: "audio"`: voice.hear, voice.make in clone mode). It lives in
// the card, before the player's agreement: a record button, a level meter and a clock, Stop, then the recording goes
// to the player's own server (POST /api/capture/<planId>, with the token, as every call of the page). Local only: a
// hosted world refuses it before the card (the executors are not hosted) and the server refuses it again.
//
// The browser records with MediaRecorder; the page turns the recording into a 16 kHz mono WAV (what whisper.cpp and the
// voice engine read, and what the server checks) and stops at 30 s by itself. Nothing is kept in the page: the sound is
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
import "../styles/capture.css";

/** What the recorder needs: the plan to attach to; the words to read (cloning); the longest recording, in seconds. */
export interface CaptureTarget { planId: string; read?: string | null; maxSeconds?: number }
/** Said to the card when a recording is sent (ok) or could not be (the reason, in words). */
export interface CaptureDone { ok: boolean; seconds?: number; bytes?: number; error?: string }

export const MAX_SECONDS = 30;
export const MAX_BYTES = 2 * 1024 * 1024;
const RATE = 16000;

/** A mono Float32 signal as a 16-bit PCM WAV. */
export function toWav(samples: Float32Array, rate = RATE): Uint8Array {
  const n = samples.length, out = new DataView(new ArrayBuffer(44 + n * 2));
  const str = (at: number, s: string) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  str(0, "RIFF"); out.setUint32(4, 36 + n * 2, true); str(8, "WAVE"); str(12, "fmt "); out.setUint32(16, 16, true);
  out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true);
  out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, "data"); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const s = Math.max(-1, Math.min(1, samples[i])); out.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true); }
  return new Uint8Array(out.buffer);
}

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** The recorded sound (whatever MediaRecorder made) as a 16 kHz mono WAV of `max` seconds at most. */
async function asWav(blob: Blob, max: number): Promise<{ wav: Uint8Array; seconds: number }> {
  // Offline contexts only: decoding and resampling open no sound device.
  const decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await blob.arrayBuffer());
  const seconds = Math.min(decoded.duration, max - 0.05);
  const off = new OfflineAudioContext(1, Math.max(1, Math.floor(seconds * RATE)), RATE);
  const src = off.createBufferSource();
  src.buffer = decoded; src.connect(off.destination); src.start();
  const rendered = await off.startRendering();
  return { wav: toWav(rendered.getChannelData(0)), seconds };
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Draws the recorder in `container` for the plan `step.planId`, and calls `onDone` each time a recording is sent (or
 * fails). Returns a function that stops everything and releases the microphone (call it when the card closes).
 */
export function mountCapture(container: HTMLElement, step: CaptureTarget, onDone: (r: CaptureDone) => void): () => void {
  const max = Math.min(MAX_SECONDS, step.maxSeconds ?? MAX_SECONDS);
  const box = el("div", "capture");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", T("capture.label"));
  container.append(box);
  let stream: MediaStream | null = null, rec: MediaRecorder | null = null, ctx: AudioContext | null = null;
  let raf = 0, timer = 0, gone = false;

  const release = () => {
    cancelAnimationFrame(raf); clearInterval(timer);
    stream?.getTracks().forEach(t => t.stop()); stream = null;
    if (ctx) { void ctx.close(); ctx = null; }
  };

  function idle(note?: { text: string; cls: string }, again = false) {
    const ctl = el("div", "capCtl");
    ctl.append(button(`● ${T(again ? "capture.again" : "capture.record")}`, `btn small ${again ? "" : "primary "}capRecord`, () => void start()));
    box.replaceChildren(...(step.read ? [el("small", "gloss", T("capture.read")), el("blockquote", "capRead", step.read)] : []), ctl,
      note ? el("p", `capNote ${note.cls}`, note.text) : el("small", "gloss capHint", T("capture.hint", { s: max })));
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return idle({ text: T("capture.noMic"), cls: "bad" });
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch (e: any) {
      return idle({ text: T(e?.name === "NotAllowedError" ? "capture.denied" : "capture.noMic"), cls: "bad" });
    }
    if (gone) return release();
    // Only to measure the level: nothing is played, so no output device is opened ("none" where the browser knows it).
    ctx = new AudioContext({ sinkId: { type: "none" } } as AudioContextOptions);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const chunks: Blob[] = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => void finish(new Blob(chunks, { type: rec?.mimeType || "audio/webm" }));

    const meter = el("div", "capMeter"), level = el("i");
    meter.append(level);
    meter.setAttribute("role", "meter"); meter.setAttribute("aria-label", T("capture.level"));
    meter.setAttribute("aria-valuemin", "0"); meter.setAttribute("aria-valuemax", "100");
    const time = el("span", "capTime", `${clock(0)} / ${clock(max)}`);
    const stopB = button(`■ ${T("capture.stop")}`, "btn small primary capStop", () => rec?.state === "recording" && rec.stop());
    const ctl = el("div", "capCtl");
    ctl.append(el("span", "capDot"), stopB, time);
    box.replaceChildren(...(step.read ? [el("small", "gloss", T("capture.read")), el("blockquote", "capRead", step.read)] : []), ctl, meter);
    box.classList.add("recording");

    const data = new Uint8Array(analyser.fftSize);
    const draw = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const pct = Math.min(100, Math.round(Math.sqrt(sum / data.length) * 300));
      level.style.width = `${pct}%`;
      meter.setAttribute("aria-valuenow", String(pct));
      raf = requestAnimationFrame(draw);
    };
    draw();
    const began = performance.now();
    timer = window.setInterval(() => {
      const s = (performance.now() - began) / 1000;
      time.textContent = `${clock(s)} / ${clock(max)}`;
      if (s >= max && rec?.state === "recording") rec.stop();
    }, 200);
    rec.start(250);
  }

  async function finish(blob: Blob) {
    release();
    box.classList.remove("recording");
    if (gone) return;
    box.replaceChildren(el("p", "capNote", T("capture.sending")));
    let wav: Uint8Array, seconds: number;
    try { ({ wav, seconds } = await asWav(blob, max)); } catch { idle({ text: T("capture.failed"), cls: "bad" }); return onDone({ ok: false, error: "unreadable" }); }
    if (seconds < 0.3) { idle({ text: T("capture.short"), cls: "bad" }, true); return onDone({ ok: false, error: "too short" }); }
    if (wav.length > MAX_BYTES) { idle({ text: T("capture.tooBig"), cls: "bad" }, true); return onDone({ ok: false, error: "too large" }); }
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
  return () => { gone = true; if (rec?.state === "recording") rec.stop(); release(); box.remove(); };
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
