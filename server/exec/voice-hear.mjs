// Executor voice.hear {}: the game listens to the player. The plan card holds a recorder (the page records up to 30 s,
// server/routes/capture.mjs checks it and keeps it as a temporary file); after the player's agreement the recording is
// transcribed on this machine, and the run says what it heard, once. Capability `ask`, macOS, never hosted.
//
// Local only. Two ways, in this order, both on this machine:
//   1. whisper.cpp itself: `whisper-cli -m <model> -f <recording> -l <en|fr> -nt -np` (read on this Mac, whisper.cpp
//      1.9.6), with the model the Alta installer puts in ~/.local/share/alta/models/whisper/ (ggml-*.bin). Offline.
//   2. the bound runtime's own transcription (its adapter's helper `transcriber`), only when the runtime would use a
//      program of this machine too: its probe (read only) lists the providers it would use, and the game takes this
//      way only when none would send the recording off this machine. Otherwise the card is blocked and says why, in
//      the adapter's words.
//
// What was heard is never logged, saved or kept: it is in the run's result once (`once`, shown in the first view of the
// finished run, then forgotten by the engine), cut to 120 characters. The recording is deleted when the run ends
// (the engine). The proof of the step is `seen { key: "heard:<step>" }`, marked by the page when `pass` is true.

import { execFile } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { helpers } from "../runtimes/index.mjs";

// The runtime's transcription. alta.runtime/0.1 has no verb for it yet: an in-process helper of the adapter.
const runtime = () => helpers().transcriber ?? null;
import { HOME } from "../lib/paths.mjs";
import { MAX_BYTES, MAX_SECONDS } from "../lib/audio.mjs";
import { readSave } from "../save.mjs";
import { programPath } from "./terminal.mjs";

export const MODEL_DIR = () => join(process.env.LOCAL_VOICE_DATA ?? join(HOME, ".local/share/alta"), "models", "whisper");
const MODEL = /^ggml-[A-Za-z0-9._-]{1,80}\.bin$/;
/** The whisper model the Alta installer put on this machine, or null. */
export function whisperModel() {
  const dir = MODEL_DIR();
  if (!existsSync(dir)) return null;
  const m = readdirSync(dir).filter(f => MODEL.test(f)).sort()[0];
  return m ? join(dir, m) : null;
}

/** The constant argv of whisper.cpp (the runtime's argv is its adapter's). */
export const argv = {
  whisper: (model, file, lang) => ["-m", model, "-f", file, "-l", lang, "-nt", "-np"],
};

/**
 * @param {string} bin
 * @param {string[]} args
 * @param {{ timeout?: number, signal?: AbortSignal }} [opts]
 * @returns {Promise<{ ok: boolean, out: string }>}
 */
const exec = (bin, args, { timeout, signal } = {}) => new Promise(resolve => {
  execFile(bin, args, { timeout, signal, maxBuffer: 4 * 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout) =>
    resolve({ ok: !e, out: String(stdout ?? "") }));
});

/** Plain words only: no control character, spaces folded, 120 characters at most. */
export const clean = t => String(t ?? "").replace(/\[[^\]]{0,40}\]/g, " ").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
// Speech models write words on silence (seen with whisper large-v3-turbo on two seconds of silence: a subtitle credit).
// So a recording without sound is not transcribed, and these credits count as nothing heard.
const CREDITS = /^(sous-titrage|sous-titres|subtitles by|merci d'avoir regardé|thanks for watching|thank you for watching|amara\.org)/i;
/** The loudness of a 16-bit PCM WAV, from 0 to 1 (root mean square); 1 for another kind (not measured). */
export function loudness(buf) {
  if (buf.length < 44 || buf.readUInt16LE(20) !== 1 || buf.readUInt16LE(34) !== 16) return 1;
  let sum = 0, n = 0;
  for (let at = 44; at + 1 < buf.length; at += 2, n++) { const v = buf.readInt16LE(at) / 32768; sum += v * v; }
  return n ? Math.sqrt(sum / n) : 0;
}
/** Below this, nothing was said. */
export const QUIET = 0.003;
const GREETINGS = /\b(hello|hi|hey|good (morning|afternoon|evening)|bonjour|salut|coucou|bonsoir)\b/i;

export default {
  id: "voice.hear",
  validate(a) { return Object.keys(a ?? {}).length ? ["voice.hear takes no argument"] : []; },
  needsCapture: () => true,

  /** Read only: which way would transcribe, and whether it stays on this machine. */
  async probe() {
    const whisper = programPath("whisper-cli"), model = whisperModel();
    if (whisper && model) return { way: "whisper" };
    const rt = runtime();
    const p = rt ? await rt.providers() : null;
    if (!p) return { way: null };
    return p.local ? { way: "runtime" } : { way: null, cloud: p.cloud };
  },

  plan(a, probe) {
    const way = probe?.way;
    const command = way === "whisper" ? "whisper-cli -m <model> -f <recording> -nt -np" : runtime()?.command ?? "";
    return {
      summary: "Record a voice, transcribe it on this machine, show what was heard",
      title: { en: "Record and transcribe", fr: "Enregistrer et transcrire" },
      body: {
        en: `A recording of up to ${MAX_SECONDS} seconds is made below, before agreeing. The voice is transcribed on this machine; nothing is sent elsewhere. The recording is deleted right after, and what was heard is shown once, never kept.`,
        fr: `Un enregistrement de ${MAX_SECONDS} secondes au plus se fait ci-dessous, avant l'accord. La voix est transcrite sur cette machine ; rien ne part ailleurs. L'enregistrement est effacé juste après, et ce qui a été entendu est montré une fois, jamais gardé.`,
      },
      command,
      writes: [],
      capture: { kind: "audio", required: true, maxSeconds: MAX_SECONDS, maxBytes: MAX_BYTES },
      ...(way ? {} : {
        blocked: probe?.cloud?.length && runtime()
          ? runtime().leaves(probe.cloud)
          : { en: "Nothing on this machine can transcribe a recording yet: whisper.cpp and its model come first, from Alta's installer.",
            fr: "Rien sur cette machine ne sait encore transcrire un enregistrement : whisper.cpp et son modèle doivent d'abord venir, par l'installeur d'Alta." },
      }),
    };
  },

  async run(a, { signal, log, capture }) {
    if (!capture?.file) return { ok: false, error: "nothing was recorded" };
    if (loudness(await readFile(capture.file)) < QUIET) { log("the recording is silent"); return { ok: true, pass: false, seconds: capture.seconds, once: { heard: "", greeting: false } }; }
    const lang = /** @type {{ lang?: string }} */ (await readSave().catch(() => ({}))).lang === "fr" ? "fr" : "en";
    // The way is read again at run time: the plan's probe may be five minutes old.
    const p = await this.probe();
    let text = null;
    if (p.way === "whisper") {
      log("transcribing on this machine (whisper.cpp)");
      const r = await exec(programPath("whisper-cli"), argv.whisper(whisperModel(), capture.file, lang), { timeout: 120000, signal });
      if (r.ok) text = r.out;
    } else if (p.way === "runtime") {
      log("transcribing on this machine (the runtime)");
      text = await runtime().transcribe(capture.file, { signal });
    } else {
      return { ok: false, error: p.cloud?.length ? "transcribing here would send the recording off this machine" : "nothing on this machine can transcribe" };
    }
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (text === null) { log("the transcription did not work"); return { ok: false, error: "the transcription did not work" }; }
    const words = clean(text);
    const heard = CREDITS.test(words) ? "" : words;
    log(heard ? "something was heard" : "nothing was heard");
    return { ok: true, pass: !!heard, seconds: capture.seconds, once: { heard, greeting: GREETINGS.test(heard) } };
  },
};
