// alert { provider? }: the owner's alert channel (~/.config/alta/alert.json, alta-chart §13 "Telling") is set and usable
// by the engine's sender (mode 600, a known channel, its fields, no inline token). With `provider`, it also goes with
// that provider (the provider table's `alert` word: telegram → telegram-bot). Read only, no program run, no network: the
// result never carries the destination nor where the token is kept.

import { readAlert } from "../lib/alert.mjs";
import { core } from "../lib/core.mjs";

const N = await core("charts/needs.ts");

export default async function alert(k, env, via = "") {
  const p = k.provider === undefined ? null : N.provider(k.provider);
  if (k.provider !== undefined && !p?.alert) return { status: "unverifiable", detail: `alert: ${String(k.provider ?? "").slice(0, 20)} is not a provider the guard can alert on` };
  const a = readAlert(env?.home);
  if (!a.channel && !a.problem) return { status: "fail", detail: `no alert channel yet${via}` };
  if (a.problem) return { status: "fail", detail: `the alert channel cannot be used: ${a.problem}${via}` };
  if (p && a.channel !== p.alert) return { status: "fail", detail: `the alert channel is ${a.channel}, not ${p.alert}${via}` };
  return { status: "pass", detail: `alerts go to ${N.alertProvider(a.channel)}${via}` };
}
