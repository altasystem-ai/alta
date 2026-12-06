// Transcription with OpenClaw, for the server's voice.hear (alta.runtime/0.1 has no verb for it yet: an in-process
// helper of the adapter). `openclaw infer audio transcribe --file <recording> --json` (read on this Mac, OpenClaw
// 2026.12.2: the answer is { ok, outputs: [{ text, kind: "audio.transcription" }] }), only when OpenClaw would use a
// program of this machine too. OpenClaw picks a configured cloud provider (OpenAI, Deepgram, Google…) before any local
// program, and its `--model` cannot name a local one: so `transcribeProviders` reads
// `openclaw infer audio providers --json` (read only), and the server uses this way only when no provider outside
// `local/…` is configured or selected.

import { oc, program } from "./oc.mjs";

/** The constant argv. */
export const argv = {
  infer: file => ["infer", "audio", "transcribe", "--file", file, "--json"],
  providers: ["infer", "audio", "providers", "--json"],
};
/** The command the card shows. */
export const transcribeCommand = "openclaw infer audio transcribe --file <recording> --json";

/** Providers of OpenClaw that would take the recording off this machine (configured or selected, not `local/…`). */
export function cloudProviders(list) {
  if (!Array.isArray(list)) return null;
  return list.filter(p => p && typeof p.id === "string" && !p.id.startsWith("local/") && (p.configured === true || p.selected === true)).map(p => p.id);
}

/**
 * Read only: can OpenClaw transcribe here, on this machine? { local: true }, { local: false, cloud: [ids] } (it would
 * send the recording to these providers), or null (OpenClaw is missing or did not answer).
 */
export async function transcribeProviders() {
  if (!program().includes("/")) return null;
  const r = await oc(argv.providers, { timeout: 30000 });
  let list = null;
  try { list = JSON.parse(r.out.slice(r.out.indexOf("["))); } catch {}
  const cloud = cloudProviders(list);
  if (cloud === null) return null;
  return cloud.length ? { local: false, cloud } : { local: true };
}

/** The text heard in a recording, or null when the transcription did not work. */
export async function transcribe(file, { signal } = {}) {
  const r = await oc(argv.infer(file), { timeout: 120000, signal });
  try {
    const d = JSON.parse(r.out.slice(r.out.indexOf("{")));
    if (d?.ok) return (d.outputs ?? []).filter(o => o?.kind === "audio.transcription" || typeof o?.text === "string").map(o => o.text).join(" ");
  } catch {}
  return null;
}

/** Why the card is blocked when OpenClaw would send the recording off this machine. */
export const transcribeLeaves = cloud => ({
  en: `To keep your voice on this machine, install whisper.cpp and its model with Alta's installer: here OpenClaw would send the recording to an online service (${cloud.join(", ")}).`,
  fr: `Pour garder ta voix sur cette machine, installe whisper.cpp et son modèle avec l'installeur d'Alta : ici OpenClaw enverrait l'enregistrement à un service en ligne (${cloud.join(", ")}).`,
});

/** The helper the server calls (server/exec/voice-hear.mjs). */
export const transcriber = { argv, command: transcribeCommand, providers: transcribeProviders, transcribe, leaves: transcribeLeaves, cloudProviders };
