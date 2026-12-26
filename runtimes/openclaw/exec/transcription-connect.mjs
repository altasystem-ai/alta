// Step transcription.connect (verb `bind { kind: "transcription", provider: "local" }`): OpenClaw transcribes voice
// notes (Telegram, the app) on this machine with whisper-cli and the model the module local-transcription downloaded,
// and the words of a video sent to an agent with `alta-hear` (OpenClaw converts a voice note for whisper-cli itself, not a video),
// and on macOS Talk mode answers aloud with the Mac's own voice in the owner's language. The server gives the paths
// (`program`, `model`, `hear`) and the speech locale (`locale`); the adapter reads no file of Alta. Commands (OpenClaw
// 2026.12.2, `openclaw config get|set|unset --help`):
//
//   probe   openclaw config get <path> --json          for tools.media.models, tools.media.audio.enabled, talk.provider,
//                                                      talk.speechLocale (an unset path exits 1)
//   run     openclaw config set tools.media.models <list + the entries missing: audio, video> --strict-json
//           openclaw config set tools.media.audio.enabled true --strict-json             when unset
//           openclaw config set talk.providers.system {} --strict-json, talk.provider system  (macOS, when unset)
//           openclaw config set talk.speechLocale <locale>                                (macOS, when unset)
//   undo    each value before set back, or `openclaw config unset <path>` when it was unset
//
// Nothing already set is replaced: an owner's own audio model or Talk voice is kept. Proof: the `transcription
// { local: true }` check.

import { platform } from "node:os";
import { existsSync } from "node:fs";
import { oc, say, setting, shown, why } from "../lib/oc.mjs";
import { BCP47, setArgs, undoArgs } from "./config-set.mjs";

const ABS = /^\/[^\0\n]{1,500}$/;
const MODEL = /\/\.local\/share\/alta\/models\/whisper\/[A-Za-z0-9._-]{1,80}\.bin$/;
const PATHS = ["tools.media.models", "tools.media.audio.enabled", "talk.provider", "talk.speechLocale"];
const mac = () => platform() === "darwin";

/** Is an audio model already named in OpenClaw's media models (the owner's own, or ours)? */
export const audioSet = v => Array.isArray(v) && v.some(e => e && typeof e === "object" && (e.capabilities ?? []).includes("audio"));

/** Is a video model already named there? */
export const videoSet = v => Array.isArray(v) && v.some(e => e && typeof e === "object" && (e.capabilities ?? []).includes("video"));

/** The entry that hears a video: its words, whole (OpenClaw cuts what a video model says at 500 characters by itself). */
export const videoEntry = (hear, program, model) => ({ type: "cli", command: hear, capabilities: ["video"], timeoutSeconds: 600, maxChars: 20000,
  args: ["--program", program, "--model", model, "{{AttachmentPath}}"] });

/** The entry that names whisper-cli and the model (OpenClaw's media model of type cli). */
export const entry = (program, model) => ({ type: "cli", command: program, capabilities: ["audio"], timeoutSeconds: 180,
  args: ["-m", model, "-otxt", "-of", "{{OutputBase}}", "-nt", "-l", "auto", "{{AttachmentPath}}"] });

/** What apply writes, from the values now: [path, value][] (each path only when it needs it). */
export function writesOf(a, before) {
  const out = [];
  const models = before["tools.media.models"]?.value;
  const missing = [...(audioSet(models) ? [] : [entry(a.program, a.model)]), ...(videoSet(models) ? [] : [videoEntry(a.hear, a.program, a.model)])];
  if (missing.length) out.push(["tools.media.models", [...(Array.isArray(models) ? models : []), ...missing]]);
  if (!before["tools.media.audio.enabled"]?.set) out.push(["tools.media.audio.enabled", true]);
  if (mac()) {
    if (!before["talk.provider"]?.set) out.push(["talk.providers.system", {}], ["talk.provider", "system"]);
    if (a.locale && !before["talk.speechLocale"]?.set) out.push(["talk.speechLocale", a.locale]);
  }
  return out;
}

export default {
  id: "transcription.connect",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (!["provider", "program", "model", "hear", "locale"].includes(k)) p.push(`unknown argument ${k}`);
    if (a?.provider !== "local") p.push("provider must be local");
    if (a?.program !== undefined && !ABS.test(String(a.program))) p.push("program must be a full path");
    if (typeof a?.hear !== "string" || !ABS.test(a.hear)) p.push("hear must be a full path");
    if (typeof a?.model !== "string" || !ABS.test(a.model) || !MODEL.test(a.model)) p.push("model must be the path of a whisper model of Alta");
    if (a?.locale !== undefined && !BCP47.test(String(a.locale))) p.push("locale must be a locale such as fr-FR");
    return p;
  },
  async probe(a) {
    const before = {};
    for (const path of PATHS) before[path] = await setting(path);
    const model = !!a.model && existsSync(a.model);
    // `installed: false` while the model is missing: the card offers to install the module local-transcription first.
    return { before, program: !!a.program, model, installed: model };
  },
  plan(a, probe) {
    const before = probe?.before ?? {};
    const writes = writesOf(a, before);
    // The model missing is the card's "Install it first" (the module local-transcription); whisper-cli missing blocks.
    const missing = probe && !probe.program ? say("whisper-cli is not installed on this machine: the machine part of Alta OS installs it.", "whisper-cli n'est pas installé sur cette machine : la partie « machine » d'Alta OS l'installe.") : null;
    return {
      summary: "Let OpenClaw transcribe voice notes and videos on this machine (whisper-cli)",
      title: say("Transcribe the voice on this machine", "Transcrire la voix sur cette machine"),
      body: say(
        "OpenClaw transcribes voice notes and videos here, with whisper-cli and the voice model of this machine: nothing leaves it. An audio or video model or a Talk voice set by hand is kept." + (mac() ? " Talk mode answers aloud with the Mac's own voice." : ""),
        "OpenClaw transcrit les messages vocaux et les vidéos ici, avec whisper-cli et le modèle de voix de cette machine : rien n'en sort. Un modèle audio ou vidéo ou une voix Talk réglés à la main sont gardés." + (mac() ? " Le mode Talk répond à voix haute avec la voix du Mac." : "")),
      command: writes.length ? writes.map(([p, v]) => shown(setArgs(p, p === "tools.media.models" ? "<list + whisper-cli>" : v))).join("; ") : shown(["config", "get", "tools.media.models"]),
      writes: writes.map(([p]) => `OpenClaw's config: ${p}`),
      reversible: true,
      ...(writes.length ? {} : { already: true }),
      undo: { how: "auto", text: say("The game puts OpenClaw's settings before back.", "Le jeu remet les réglages d'OpenClaw d'avant.") },
      ...(missing ? { blocked: missing } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    if (!a.program || !existsSync(a.model)) return { ok: false, error: "whisper-cli or the voice model is missing on this machine" };
    const before = {};
    for (const path of [...PATHS, "talk.providers.system"]) {
      before[path] = await setting(path, signal);
      if (!before[path]) return { ok: false, error: "openclaw config get did not answer" };
    }
    const done = [];
    for (const [path, v] of writesOf(a, before)) {
      const r = await oc(setArgs(path, v), { signal, timeout: 30000 });
      if (!r.ok) { log?.("transcription not turned on", { path }); return { ok: false, error: why(r, `openclaw config set ${path} failed`), before, done }; }
      done.push(path);
    }
    log?.("transcription on this machine", { changed: done.length });
    return { ok: true, before, done };
  },
  async verify() {
    const m = await setting("tools.media.models");
    return { ok: audioSet(m?.value) && videoSet(m?.value) };
  },
  /**
   * Puts back each value this run changed. `ctx.result` is the result of the run being undone.
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async undo(a, { result, signal, log } = {}) {
    if (!result?.ok || !Array.isArray(result.done)) return { ok: false, error: "nothing to undo" };
    for (const path of [...result.done].reverse()) {
      const r = await oc(undoArgs(path, result.before?.[path]), { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "openclaw config failed") };
    }
    log?.("transcription settings put back", { changed: result.done.length });
    return { ok: true };
  },
};
