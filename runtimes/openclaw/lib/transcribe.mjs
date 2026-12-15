// Transcription with OpenClaw, for the server's voice.hear (alta.runtime/0.1 has no verb for it yet: an in-process
// helper of the adapter). `openclaw infer audio transcribe --file <recording> --json` (read on this Mac, OpenClaw
// 2026.12.2: the answer is { ok, outputs: [{ text, kind: "audio.transcription" }] }), only when OpenClaw would use a
// program of this machine too. Which one it uses (read in OpenClaw 2026.12.4, media-understanding runner): the audio
// entries of `tools.media.models`, in order, when there are any; only without them does it pick a provider itself, a
// configured cloud provider (OpenAI, Deepgram, Google…) before any local program. So `transcribeProviders` reads
// `openclaw config get tools.media.models --json` first: entries for audio that are all programs of this machine
// (`cli`) keep the recording here, whatever `infer audio providers` calls configured (2026.12.4 calls OpenAI
// configured as soon as any plugin has settings). Without such entries it reads `openclaw infer audio providers
// --json`, and the server uses this way only when no provider outside `local/…` is configured or selected. A cloud
// provider `selected` fails in both cases. All read only.

import { oc, program } from "./oc.mjs";

/** The constant argv. */
export const argv = {
  infer: file => ["infer", "audio", "transcribe", "--file", file, "--json"],
  providers: ["infer", "audio", "providers", "--json"],
  models: ["config", "get", "tools.media.models", "--json"],
};
/** The command the card shows. */
export const transcribeCommand = "openclaw infer audio transcribe --file <recording> --json";

/**
 * OpenClaw's own audio entries (`tools.media.models` with the audio capability): null when there are none (OpenClaw
 * then picks a provider itself), else { local } — true when every one is a program of this machine (`cli`).
 */
export function explicitAudio(models) {
  if (!Array.isArray(models)) return null;
  const audio = models.filter(e => e && typeof e === "object" && Array.isArray(e.capabilities) && e.capabilities.includes("audio"));
  if (!audio.length) return null;
  return { local: audio.every(e => (e.type ?? (e.command ? "cli" : "provider")) === "cli") };
}

/**
 * Providers of OpenClaw that would take the recording off this machine (not `local/…`): the selected ones, and the
 * configured ones too unless OpenClaw's own audio entries are all programs of this machine (`explicit.local`).
 */
export function cloudProviders(list, explicit = null) {
  if (!Array.isArray(list)) return null;
  const cloud = p => p && typeof p.id === "string" && !p.id.startsWith("local/");
  if (explicit?.local) return list.filter(p => cloud(p) && p.selected === true).map(p => p.id);
  return list.filter(p => cloud(p) && (p.configured === true || p.selected === true)).map(p => p.id);
}

/** OpenClaw's audio entries, read: explicitAudio of `config get tools.media.models` (null when unset or unreadable). */
export async function readExplicitAudio(run = oc) {
  const r = await run(argv.models, { timeout: 30000 });
  if (!r.ok) return null;
  try { return explicitAudio(JSON.parse(r.out.slice(r.out.indexOf("[")))); } catch { return null; }
}

/**
 * Read only: can OpenClaw transcribe here, on this machine? { local: true }, { local: false, cloud: [ids] } (it would
 * send the recording to these providers), or null (OpenClaw is missing or did not answer).
 */
export async function transcribeProviders() {
  if (!program().includes("/")) return null;
  const r = await oc(argv.providers, { timeout: 30000 });
  let list = null;
  try { list = JSON.parse(r.out.slice(r.out.indexOf("["))); } catch { /* not JSON: providers unknown */ }
  const cloud = cloudProviders(list, await readExplicitAudio());
  if (cloud === null) return null;
  return cloud.length ? { local: false, cloud } : { local: true };
}

/**
 * The text heard in a recording, or null when the transcription did not work.
 * @param {string} file
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function transcribe(file, { signal } = {}) {
  const r = await oc(argv.infer(file), { timeout: 120000, signal });
  try {
    const d = JSON.parse(r.out.slice(r.out.indexOf("{")));
    if (d?.ok) return (d.outputs ?? []).filter(o => o?.kind === "audio.transcription" || typeof o?.text === "string").map(o => o.text).join(" ");
  } catch { /* not JSON: no text heard */ }
  return null;
}

/** Why the card is blocked when OpenClaw would send the recording off this machine. */
export const transcribeLeaves = cloud => ({
  en: `To keep the voice on this machine, whisper.cpp and its model are installed with Alta's installer: here OpenClaw would send the recording to an online service (${cloud.join(", ")}).`,
  fr: `Pour garder la voix sur cette machine, whisper.cpp et son modèle s'installent avec l'installeur d'Alta : ici OpenClaw enverrait l'enregistrement à un service en ligne (${cloud.join(", ")}).`,
});

/** The helper the server calls (server/exec/voice-hear.mjs). */
export const transcriber = { argv, command: transcribeCommand, providers: transcribeProviders, transcribe, leaves: transcribeLeaves, cloudProviders };
