// transcription { local: true }: OpenClaw transcribes voice notes on this machine. Read only:
// `openclaw config get tools.media.models --json` and `openclaw infer audio providers --json` (OpenClaw 2026.12.2 and
// 2026.12.4). OpenClaw uses its own audio entries (`tools.media.models`) when it has any, and picks a provider itself
// only without them (lib/transcribe.mjs). Passes when its audio entries are all programs of this machine and no online
// provider is selected; without entries, when a provider of this machine (`local/…`) is configured for audio and no
// online provider is configured or selected (OpenClaw would pick that one first, and the recording would leave the
// machine), and a video model is named there, so an agent gets the words of a video. Only provider ids and entry kinds are read; no key, account or model leaves this file.

import { ask } from "../lib/oc.mjs";
import { videoSet } from "../exec/transcription-connect.mjs";
import { argv, cloudProviders, explicitAudio } from "../lib/transcribe.mjs";

/** The verdict: { local: boolean, cloud: string[] } or null when the providers are not a list. */
export function verdictOf(list, explicit = null) {
  if (!Array.isArray(list)) return null;
  const ok = p => p && typeof p.id === "string";
  const audio = p => !Array.isArray(p.capabilities) || p.capabilities.includes("audio");
  const local = explicit ? explicit.local : list.some(p => ok(p) && p.id.startsWith("local/") && p.configured === true && audio(p));
  return { local, cloud: cloudProviders(list, explicit) };
}

export default async function transcription(k, env, via = "") {
  if (k.local !== true) return { status: "unverifiable", detail: `transcription: only local: true is checked${via}` };
  const m = await ask(env.openclaw, argv.models, 30000);
  let models = null, explicit = null;
  try { models = m.ok ? JSON.parse(m.out.slice(m.out.indexOf("["))) : null; explicit = explicitAudio(models); } catch { /* not JSON: no explicit audio model */ }
  const r = await ask(env.openclaw, argv.providers, 30000);
  if (m.busy || r.busy) return { status: "unverifiable", detail: `OpenClaw did not say how it transcribes${via}` };
  let list = null;
  try { list = JSON.parse(r.out.slice(r.out.indexOf("["))); } catch { /* not JSON: no providers read */ }
  const v = r.ok ? verdictOf(list, explicit) : null;
  if (!v) return { status: "fail", detail: `OpenClaw did not say how it transcribes${via}` };
  if (v.cloud.length) return { status: "fail", detail: `voice notes would go to an online service first (${v.cloud.length})${via}` };
  if (!v.local) return { status: "fail", detail: `no transcription on this machine yet${via}` };
  if (!videoSet(models)) return { status: "fail", detail: `the words of a video are not transcribed yet${via}` };
  return { status: "pass", detail: `voice notes and videos are transcribed on this machine${via}` };
}
