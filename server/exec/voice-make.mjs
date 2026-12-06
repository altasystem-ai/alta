// Executor voice.make { mode, preset?, description? }: makes the Daemon's own voice on this Mac with the local-voice
// workflow (Qwen3-TTS through mlx-audio, offline once its models are there). Capability `install`, a plan card and the
// player's agreement; macOS only, never hosted. The argv is built here only (execFile, no shell):
//   preset   local-voice preset <name> --lang <en|fr>         <name> from the closed list below (lib.sh LV_PRESETS)
//   design   local-voice design <description> --lang <en|fr>  the player's own words (300 characters, one argument)
//   clone    local-voice clone <recording> --lang <en|fr>     the recording of the card (needs the capture), which says
//                                                             the sentence of `local-voice sentence` (shown on the card)
// Read in modules/local-voice/local-voice. A new voice replaces the old one only once it is made, and the tool
// archives the old one (~/.local/share/archive/<date>/voice), never deletes it.
//
// Undo (`undo: "auto"`): before the run the game copies the current voice (voice.json and reference.wav) to the
// archive itself; the undo archives the new voice the same way and puts the copied one back. With no voice before, the
// undo moves the new one to the archive. Nothing is ever deleted.
//
// The proof is `file ~/.local/share/alta/voice/voice.json`. A missing `local-voice` command makes the card offer
// `workflow.install { id: "local-voice" }` first (the table's `installs`).

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { constants, existsSync } from "node:fs";
import { copyFile, mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { MAX_SECONDS } from "../lib/audio.mjs";
import { run as read } from "../checks/run.mjs";
import { readSave } from "../save.mjs";
import { programPath } from "./terminal.mjs";

/** The presets of local-voice (modules/local-voice/lib.sh, LV_PRESETS). */
export const PRESETS = ["ryan", "aiden", "eric", "dylan", "serena", "vivian", "uncle_fu", "ono_anna", "sohee"];
export const MODES = ["preset", "design", "clone"];
const DESCRIPTION = /^[^\u0000-\u001f\u007f]{1,300}$/;

export const voiceDir = () => join(process.env.LOCAL_VOICE_DATA ?? join(HOME, ".local/share/alta"), "voice");
const archiveDir = () => join(HOME, ".local/share/archive", new Date().toISOString().slice(0, 10), "voice");
const stamp = () => `${new Date().toISOString().slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}`;
const FILES = ["voice.json", "reference.wav"];

/** The constant argv of each mode. */
export const argv = {
  preset: (a, lang) => ["preset", a.preset, "--lang", lang],
  design: (a, lang) => ["design", a.description, "--lang", lang],
  clone: (a, lang, file) => ["clone", file, "--lang", lang],
  sentence: lang => ["sentence", "--lang", lang],
  status: ["status"],
};
const shown = (a, lang) => a.mode === "design" ? `local-voice design "…" --lang ${lang}` : a.mode === "clone" ? `local-voice clone <recording> --lang ${lang}` : `local-voice ${argv.preset(a, lang).join(" ")}`;
const langOf = async () => ((await readSave().catch(() => ({}))).lang === "fr" ? "fr" : "en");

/** Copies (or moves) the voice files to the archive; the copies' paths, or null when there is no voice. */
async function archive(tag, move = false) {
  const from = voiceDir();
  if (!FILES.some(f => existsSync(join(from, f)))) return null;
  const to = archiveDir();
  await mkdir(to, { recursive: true, mode: 0o700 });
  const out = {};
  for (const f of FILES) {
    if (!existsSync(join(from, f))) continue;
    const dest = join(to, `${tag}.${stamp()}.${f}`);
    if (move) await rename(join(from, f), dest); else await copyFile(join(from, f), dest, constants.COPYFILE_EXCL);
    out[f] = dest;
  }
  return out;
}

export default {
  id: "voice.make",
  validate(a) {
    const p = [];
    const keys = Object.keys(a ?? {});
    if (!MODES.includes(a?.mode)) return [`mode must be one of ${MODES.join(", ")}`];
    const allowed = { preset: ["mode", "preset"], design: ["mode", "description"], clone: ["mode"] }[a.mode];
    for (const k of keys) if (!allowed.includes(k)) p.push(`${k} is not an argument of mode ${a.mode}`);
    if (a.mode === "preset" && !PRESETS.includes(a.preset)) p.push(`preset must be one of ${PRESETS.join(", ")}`);
    if (a.mode === "design" && (typeof a.description !== "string" || !DESCRIPTION.test(a.description) || !a.description.trim())) p.push("description: 1 to 300 characters, plain text");
    return p;
  },
  needsCapture: a => a?.mode === "clone",

  /** Read only: is local-voice there, which models, the sentence to read when cloning. */
  async probe(a) {
    const lv = programPath("local-voice");
    if (!lv) return { installed: false };
    const lang = await langOf();
    const status = (await read(lv, argv.status, 20000)).out;
    const models = Object.fromEntries([...status.matchAll(/^model (\w+): (ok|not installed)/gm)].map(m => [m[1], m[2] === "ok"]));
    const sentence = a.mode === "clone" ? (await read(lv, argv.sentence(lang), 10000)).out.trim().slice(0, 300) : null;
    return { installed: true, lang, models, voice: /^voice: (?!none)/m.test(status), sentence };
  },

  plan(a, probe) {
    const lang = probe?.lang ?? "en";
    const what = {
      preset: { en: `the ready-made voice “${a.preset}”`, fr: `la voix toute prête « ${a.preset} »` },
      design: { en: "a voice made from your description", fr: "une voix faite d'après ta description" },
      clone: { en: "a voice cloned from your recording", fr: "une voix clonée depuis ton enregistrement" },
    }[a.mode];
    const need = a.mode === "design" ? "design" : a.mode === "preset" ? "custom" : "base";
    const noModel = probe?.installed && probe.models && probe.models[need] === false;
    return {
      summary: `Make the Daemon's voice: ${a.mode}`,
      title: { en: "Give me a voice", fr: "Donne-moi une voix" },
      body: {
        en: `The voice engine of this Mac makes ${what.en}, offline. It becomes the voice I speak with. The voice I had is archived, never deleted.${a.mode === "clone" ? " Clone only your own voice, or one you may use. Record yourself reading the sentence below (up to " + MAX_SECONDS + " s); the recording is deleted once the voice is made." : ""}`,
        fr: `Le moteur de voix de ce Mac fabrique ${what.fr}, hors ligne. Ce sera la voix avec laquelle je te parle. La voix d'avant est archivée, jamais effacée.${a.mode === "clone" ? " Ne clone que ta propre voix, ou une voix que tu as le droit d'utiliser. Enregistre-toi en lisant la phrase ci-dessous (" + MAX_SECONDS + " s au plus) ; l'enregistrement est effacé une fois la voix faite." : ""}`,
      },
      command: shown(a, lang),
      writes: ["~/.local/share/alta/voice/voice.json", "~/.local/share/alta/voice/reference.wav"],
      reversible: true,
      progress: true,
      ...(a.mode === "clone" ? { capture: { kind: "audio", required: true, maxSeconds: MAX_SECONDS }, read: probe?.sentence ?? null } : {}),
      ...(noModel ? { blocked: a.mode === "design"
        ? { en: "The design model is not installed yet (about 3 GB). Install it with the voice workflow's installer (--with-design), then come back.",
          fr: "Le modèle de description n'est pas encore installé (environ 3 Go). Installe-le avec l'installeur du module de voix (--with-design), puis reviens." }
        : { en: "The voice models are not installed yet. Install the voice workflow again, then come back.",
          fr: "Les modèles de voix ne sont pas encore installés. Réinstalle le module de voix, puis reviens." } } : {}),
    };
  },

  async run(a, ctx) {
    const { signal, log, capture } = ctx;
    const progress = typeof ctx.progress === "function" ? ctx.progress : () => {};
    const lv = programPath("local-voice");
    if (!lv) return { ok: false, error: "the local-voice command is not installed" };
    if (a.mode === "clone" && !capture?.file) return { ok: false, error: "nothing was recorded" };
    const lang = await langOf();
    progress(5, "archiving the current voice");
    const before = await archive("before-game");
    ctx.keep?.({ before });
    log(before ? "the current voice is archived" : "no voice before");
    progress(15, "making the voice");
    log(`running ${shown(a, lang)}`);
    const args = a.mode === "clone" ? argv.clone(a, lang, capture.file) : argv[a.mode](a, lang);
    let pct = 15;
    const tick = setInterval(() => { pct = Math.min(90, pct + 5); progress(pct, "making the voice"); }, 3000);
    const code = await new Promise(resolve => {
      // The output is not kept: a description is the player's own words.
      const child = spawn(lv, args, { stdio: ["ignore", "ignore", "pipe"], env: childEnv({ NO_COLOR: "1" }) });
      let err = "";
      const timer = setTimeout(() => child.kill("SIGTERM"), 20 * 60 * 1000);
      const onAbort = () => child.kill("SIGTERM");
      signal?.addEventListener("abort", onAbort, { once: true });
      child.stderr.setEncoding("utf8").on("data", c => { err = (err + c).slice(-400); });
      child.on("error", () => { clearTimeout(timer); resolve(-1); });
      child.on("close", c => { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); resolve(c ?? -1); });
    }).finally(() => clearInterval(tick));
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (code !== 0) { log("the voice engine failed"); return { ok: false, error: "the voice could not be made" }; }
    const made = existsSync(join(voiceDir(), "voice.json"));
    progress(100);
    log(made ? "the new voice is saved" : "no voice.json after the run");
    return made ? { ok: true, mode: a.mode, said: { en: "My new voice is ready.", fr: "Ma nouvelle voix est prête." } } : { ok: false, error: "no voice was saved" };
  },

  /** Puts the voice of before back; the new one goes to the archive. Nothing is deleted. */
  async undo(a, { log, state }) {
    await archive("undone", !state?.before);
    if (!state?.before) { log("the new voice is archived; there was no voice before"); return { ok: true, restored: false }; }
    const dir = voiceDir();
    await mkdir(dir, { recursive: true, mode: 0o700 });
    for (const [f, src] of Object.entries(state.before)) if (existsSync(src)) await copyFile(src, join(dir, f));
    log("the voice of before is back");
    return { ok: true, restored: true };
  },
};
