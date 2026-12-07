// transcription { local: true }: OpenClaw transcribes voice notes on this machine. Read only:
// `openclaw infer audio providers --json` (OpenClaw 2026.12.2). Passes when a provider of this machine (`local/…`) is
// configured for audio and no online provider is configured or selected (OpenClaw would pick that one first, and the
// recording would leave the machine). Only provider ids are read; no key, account or model leaves this file.

import { run } from "../../../server/checks/run.mjs";
import { argv } from "../lib/transcribe.mjs";

/** The verdict on a providers list: { local: boolean, cloud: string[] } or null when it is not a list. */
export function verdictOf(list) {
  if (!Array.isArray(list)) return null;
  const ok = p => p && typeof p.id === "string";
  const audio = p => !Array.isArray(p.capabilities) || p.capabilities.includes("audio");
  const local = list.some(p => ok(p) && p.id.startsWith("local/") && p.configured === true && audio(p));
  const cloud = list.filter(p => ok(p) && !p.id.startsWith("local/") && (p.configured === true || p.selected === true)).map(p => p.id);
  return { local, cloud };
}

export default async function transcription(k, env, via = "") {
  if (k.local !== true) return { status: "unverifiable", detail: `transcription: only local: true is checked${via}` };
  const r = await run(env.openclaw, argv.providers, 30000);
  let list = null;
  try { list = JSON.parse(r.out.slice(r.out.indexOf("["))); } catch {}
  const v = r.ok ? verdictOf(list) : null;
  if (!v) return { status: "fail", detail: `OpenClaw did not say how it transcribes${via}` };
  if (v.cloud.length) return { status: "fail", detail: `voice notes would go to an online service first (${v.cloud.length})${via}` };
  if (!v.local) return { status: "fail", detail: `no transcription on this machine yet${via}` };
  return { status: "pass", detail: `voice notes are transcribed on this machine${via}` };
}
