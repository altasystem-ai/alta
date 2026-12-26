// The microphone of a page, for a plan card that records (`capture: "audio"`): the browser records with MediaRecorder,
// and the sound becomes the 16 kHz mono WAV the server takes (POST /api/capture/<planId>, server/lib/audio.mjs). The
// recording stops by itself at the longest length. Nothing is kept here: the microphone is released when it stops, and
// the sound is the caller's to send and drop.

export const MAX_RECORDING_SECONDS = 30;
export const MAX_RECORDING_BYTES = 2 * 1024 * 1024;
const RATE = 16000;

/** Why there is no recording: the microphone refused, none on this machine, the sound unreadable, too short, or cancelled. */
export type RecordingStop = "denied" | "no-microphone" | "unreadable" | "too-short" | "cancelled";
export interface Recording {
  /** The recording once stopped, or why there is none. */
  done: Promise<{ wav: Uint8Array; seconds: number } | { why: RecordingStop }>;
  stop(): void;
  cancel(): void;
}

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

/**
 * Asks for the microphone and records until `stop()` or `maxSeconds`. `onLevel` is told the level heard (0 to 1) and
 * the seconds gone, at each frame, from the moment the microphone is open.
 */
export function recordVoice(o: { maxSeconds?: number; onLevel?(level: number, seconds: number): void } = {}): Recording {
  const max = Math.min(MAX_RECORDING_SECONDS, o.maxSeconds ?? MAX_RECORDING_SECONDS);
  let rec: MediaRecorder | undefined, cancelled = false, stopped = false;
  const stop = () => { stopped = true; if (rec?.state === "recording") rec.stop(); };
  const run = async (): Promise<Awaited<Recording["done"]>> => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return { why: "no-microphone" };
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { return { why: (e as Error)?.name === "NotAllowedError" ? "denied" : "no-microphone" }; }
    const release = () => stream.getTracks().forEach(t => t.stop());
    if (cancelled || stopped) { release(); return { why: "cancelled" }; }
    // Only to measure the level: nothing is played, so no output device is opened ("none" where the browser knows it).
    const ctx = new AudioContext({ sinkId: { type: "none" } } as AudioContextOptions), analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const chunks: Blob[] = [], data = new Uint8Array(analyser.fftSize);
    const recorder = rec = new MediaRecorder(stream), began = performance.now();
    let frame = 0;
    const draw = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      o.onLevel?.(Math.min(1, Math.sqrt(sum / data.length) * 3), (performance.now() - began) / 1000);
      frame = requestAnimationFrame(draw);
    };
    draw();
    const limit = setTimeout(stop, max * 1000);
    try {
      await new Promise<void>(ok => { recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; recorder.onstop = () => ok(); recorder.start(250); });
    } finally { cancelAnimationFrame(frame); clearTimeout(limit); release(); void ctx.close(); }
    if (cancelled) return { why: "cancelled" };
    try {
      const got = await asWav(new Blob(chunks, { type: recorder.mimeType || "audio/webm" }), max);
      return got.seconds < 0.3 ? { why: "too-short" } : got;
    } catch { return { why: "unreadable" }; }
  };
  return { done: run(), stop, cancel: () => { cancelled = true; stop(); } };
}
