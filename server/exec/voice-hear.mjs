// Executor voice.hear {}: the game listens to the player. The plan card holds a recorder (the page records up to 30 s,
// server/routes/capture.mjs checks it and keeps it as a temporary file); after the player's agreement the recording is
// transcribed on this machine, and the run says what it heard, once. Capability `ask`, macOS, never hosted.
//
// Local only. Two ways, in this order, both on this machine:
//   1. whisper.cpp itself: `whisper-cli -m <model> -f <recording> -l <en|fr> -nt -np` (read on this Mac, whisper.cpp
//      1.9.6), with the model the Alta installer puts in ~/.local/share/alta/models/whisper/ (ggml-*.bin). Offline.
//   2. `openclaw infer audio transcribe --file <recording> --json` (read on this Mac, OpenClaw 2026.12.2: the answer is
//      { ok, outputs: [{ text, kind: "audio.transcription" }] }), only when OpenClaw would use a program of this machine
//      too. OpenClaw picks a configured cloud provider (OpenAI, Deepgram, Google…) before any local program, and its
//      `--model` cannot name a local one: so the probe reads `openclaw infer audio providers --json` (read only), and
//      the game uses this way only when no provider outside `local/…` is configured or selected. Otherwise the card is
//      blocked and says why: the recording would leave the machine.
//
// What was heard is never logged, saved or kept: it is in the run's result once (`once`, shown in the first view of the
// finished run, then forgotten by the engine), cut to 120 characters. The recording is deleted when the run ends
// (the engine). The proof of the step is `seen { key: "heard:<step>" }`, marked by the page when `pass` is true.

import { execFile } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { childEnv, openclaw } from "../lib/bins.mjs";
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

/** The constant argv of each way. */
export const argv = {
  whisper: (model, file, lang) => ["-m", model, "-f", file, "-l", lang, "-nt", "-np"],
  infer: file => ["infer", "audio", "transcribe", "--file", file, "--json"],
  providers: ["infer", "audio", "providers", "--json"],
};

const exec = (bin, args, { timeout, signal } = {}) => new Promise(resolve => {
  execFile(bin, args, { timeout, signal, maxBuffer: 4 * 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout) =>
    resolve({ ok: !e, out: String(stdout ?? "") }));
});

/** Providers of OpenClaw that would take the recording off this machine (configured or selected, not `local/…`). */
export function cloudProviders(list) {
  if (!Array.isArray(list)) return null;
  return list.filter(p => p && typeof p.id === "string" && !p.id.startsWith("local/") && (p.configured === true || p.selected === true)).map(p => p.id);
}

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
    const oc = openclaw();
    if (!oc.includes("/")) return { way: null };
    const r = await exec(oc, argv.providers, { timeout: 30000 });
    let list = null;
    try { list = JSON.parse(r.out.slice(r.out.indexOf("["))); } catch {}
    const cloud = cloudProviders(list);
    if (cloud === null) return { way: null };
    return cloud.length ? { way: null, cloud } : { way: "openclaw" };
  },

  plan(a, probe) {
    const way = probe?.way;
    const command = way === "whisper" ? "whisper-cli -m <model> -f <recording> -nt -np" : "openclaw infer audio transcribe --file <recording> --json";
    return {
      summary: "Record your voice, transcribe it on this machine, show what was heard",
      title: { en: "Let me hear you", fr: "Laisse-moi t'écouter" },
      body: {
        en: `Record up to ${MAX_SECONDS} seconds below, then agree. Your voice is transcribed on this machine; nothing is sent elsewhere. The recording is deleted right after, and what I heard is shown to you once, never kept.`,
        fr: `Enregistre jusqu'à ${MAX_SECONDS} secondes ci-dessous, puis donne ton accord. Ta voix est transcrite sur cette machine ; rien ne part ailleurs. L'enregistrement est effacé juste après, et ce que j'ai entendu t'est montré une fois, jamais gardé.`,
      },
      command,
      writes: [],
      capture: { kind: "audio", required: true, maxSeconds: MAX_SECONDS, maxBytes: MAX_BYTES },
      ...(way ? {} : {
        blocked: probe?.cloud?.length
          ? { en: `To keep your voice on this machine, install whisper.cpp and its model with Alta's installer: here OpenClaw would send the recording to an online service (${probe.cloud.join(", ")}).`,
            fr: `Pour garder ta voix sur cette machine, installe whisper.cpp et son modèle avec l'installeur d'Alta : ici OpenClaw enverrait l'enregistrement à un service en ligne (${probe.cloud.join(", ")}).` }
          : { en: "Nothing on this machine can transcribe a recording yet: install whisper.cpp and its model with Alta's installer, then come back.",
            fr: "Rien sur cette machine ne sait encore transcrire un enregistrement : installe whisper.cpp et son modèle avec l'installeur d'Alta, puis reviens." },
      }),
    };
  },

  async run(a, { signal, log, capture }) {
    if (!capture?.file) return { ok: false, error: "nothing was recorded" };
    if (loudness(await readFile(capture.file)) < QUIET) { log("the recording is silent"); return { ok: true, pass: false, seconds: capture.seconds, once: { heard: "", greeting: false } }; }
    const lang = (await readSave().catch(() => ({}))).lang === "fr" ? "fr" : "en";
    // The way is read again at run time: the plan's probe may be five minutes old.
    const p = await this.probe();
    let text = null;
    if (p.way === "whisper") {
      log("transcribing on this machine (whisper.cpp)");
      const r = await exec(programPath("whisper-cli"), argv.whisper(whisperModel(), capture.file, lang), { timeout: 120000, signal });
      if (r.ok) text = r.out;
    } else if (p.way === "openclaw") {
      log("transcribing on this machine (openclaw infer)");
      const r = await exec(openclaw(), argv.infer(capture.file), { timeout: 120000, signal });
      try {
        const d = JSON.parse(r.out.slice(r.out.indexOf("{")));
        if (d?.ok) text = (d.outputs ?? []).filter(o => o?.kind === "audio.transcription" || typeof o?.text === "string").map(o => o.text).join(" ");
      } catch {}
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
