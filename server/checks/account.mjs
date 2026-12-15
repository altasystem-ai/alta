// An account is connected: `alta-google status --json` (modules/google-tools/alta-google, read only). Without `live`
// no network: the saved connection is read. With `live: true`, `--live`: the token is checked with Google and each
// allowed service answers one read-only call (Gmail labels, the calendar list); a service that fails is not allowed. Passes when `connected` is true and, with a scope, when that service is allowed
// (`services.gmail`, `services.calendar`). The result never carries the address, a token or an account name: only
// the state word of the package (missing, ok, revoked, offline, no_gog).

import { bin } from "../lib/bins.mjs";
import { run } from "./run.mjs";

/** The verdict from the JSON of `alta-google status --json` (pure: tested on its own). */
export function verdict(k, j) {
  if (!j || typeof j !== "object") return { status: "unverifiable", detail: "alta-google status did not answer" };
  const scope = k.scope ? String(k.scope) : null;
  if (j.state === "no_gog") return { status: "fail", detail: "the Google package has no gog yet" };
  // Live, Google could not be reached: nothing is proven either way.
  if (k.live === true && j.state === "offline") return { status: "unverifiable", detail: "Google could not be reached to check the account" };
  if (!j.connected) return { status: "fail", detail: `no Google account connected (${String(j.state ?? "missing").replace(/[^a-z_]/g, "").slice(0, 20)})` };
  if (scope && j.services?.[scope] !== true) return { status: "fail", detail: `Google is connected, without ${scope}` };
  const how = k.live === true ? (scope ? `${scope} answers` : "the account answers") : null;
  return { status: "pass", detail: how ? `Google is connected, ${how}` : scope ? `Google is connected, with ${scope}` : "Google is connected" };
}

export default async function account(k, env, via = "") {
  if (k.service !== "google") return { status: "unverifiable", detail: `account: unknown service ${String(k.service).slice(0, 20)}` };
  const p = bin("alta-google");
  if (!p.includes("/")) return { status: "fail", detail: `the Google module is not installed${via}` };
  // Exit 3 means "not connected": the JSON is on standard output all the same.
  const r = await run(p, k.live === true ? ["status", "--live", "--json"] : ["status", "--json"], 70000);
  let j = null;
  try { j = JSON.parse(r.out.trim().split("\n").at(-1) ?? ""); } catch { /* not JSON: no answer */ }
  const v = verdict(k, j);
  return { ...v, detail: v.detail + via };
}
