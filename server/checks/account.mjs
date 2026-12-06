// An account is connected: `alta-google status --json` (modules/google-tools/alta-google, read only, no network: the
// live probe `--live` is not used). Passes when `connected` is true and, with a scope, when that service is allowed
// (`services.gmail`, `services.calendar`). The result never carries the address, a token or an account name: only
// the state word of the package (missing, ok, revoked, offline, no_gog).

import { bin } from "../lib/bins.mjs";
import { run } from "./run.mjs";

/** The verdict from the JSON of `alta-google status --json` (pure: tested on its own). */
export function verdict(k, j) {
  if (!j || typeof j !== "object") return { status: "unverifiable", detail: "alta-google status did not answer" };
  const scope = k.scope ? String(k.scope) : null;
  if (j.state === "no_gog") return { status: "fail", detail: "the Google package has no gog yet" };
  if (!j.connected) return { status: "fail", detail: `no Google account connected (${String(j.state ?? "missing").replace(/[^a-z_]/g, "").slice(0, 20)})` };
  if (scope && j.services?.[scope] !== true) return { status: "fail", detail: `Google is connected, without ${scope}` };
  return { status: "pass", detail: scope ? `Google is connected, with ${scope}` : "Google is connected" };
}

export default async function account(k, env, via = "") {
  if (k.service !== "google") return { status: "unverifiable", detail: `account: unknown service ${String(k.service).slice(0, 20)}` };
  const p = bin("alta-google");
  if (!p.includes("/")) return { status: "fail", detail: `the Google module is not installed${via}` };
  // Exit 3 means "not connected": the JSON is on standard output all the same.
  const r = await run(p, ["status", "--json"], 30000);
  let j = null;
  try { j = JSON.parse(r.out.trim().split("\n").at(-1) ?? ""); } catch {}
  const v = verdict(k, j);
  return { ...v, detail: v.detail + via };
}
