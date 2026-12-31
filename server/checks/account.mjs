// An account is connected: `alta-google status --json` (modules/google-tools/alta-google, read only). Without `live`
// no network: the saved connection is read. With `live: true`, `--live`: the token is checked with Google and each
// allowed service answers one read-only call (Gmail labels, the calendar list); a service that fails is not allowed. Passes when `connected` is true and, with a scope, when that service is allowed
// (`services.gmail`, `services.calendar`). The result never carries the address, a token or an account name: only
// the state word of the package (missing, ok, revoked, offline, no_gog). A pass says what the account allowed
// (`grants`: read, send), which is what the machine's document shows its connection used for.
// An account Google is known to refuse fails without `live` too, asked again every 10 minutes until it answers.

import { bin } from "../lib/bins.mjs";
import { noteRefused, refusedOf } from "../system/signins.mjs";
import { run } from "./run.mjs";

const GOOGLE = "account:google", ASK_AGAIN_MS = 10 * 60 * 1000;

/** What the services allowed let the agents do, in the words of a connection's directions (core/charts/needs.ts DIRECTIONS). */
const grantsOf = (s = {}) => [
  ...(["gmail", "calendar", "search_console", "analytics"].some(x => s[x] === true) ? ["read"] : []),
  ...(s.gmail_send === true ? ["send"] : []),
];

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
  return { status: "pass", detail: how ? `Google is connected, ${how}` : scope ? `Google is connected, with ${scope}` : "Google is connected", grants: grantsOf(j.services) };
}

export default async function account(k, env, via = "") {
  if (k.service !== "google") return { status: "unverifiable", detail: `account: unknown service ${String(k.service).slice(0, 20)}` };
  const p = bin("alta-google");
  if (!p.includes("/")) return { status: "fail", detail: `the Google module is not installed${via}` };
  // Exit 3 means "not connected": the JSON is on standard output all the same.
  const status = async live => {
    const r = await run(p, live ? ["status", "--live", "--json"] : ["status", "--json"], 70000);
    try { return JSON.parse(r.out.trim().split("\n").at(-1) ?? ""); } catch { return null; }   // not JSON: no answer
  };
  // The connection kept says "connected" for a token Google revoked: what Google said last is kept beside it.
  const no = refusedOf(GOOGLE), ask = k.live === true || (!!no && Date.now() - Date.parse(no.askedAt) >= ASK_AGAIN_MS);
  const j = await status(ask);
  if (ask && ["ok", "missing", "revoked"].includes(j?.state)) noteRefused(GOOGLE, j.state === "revoked");
  const v = refusedOf(GOOGLE) && k.live !== true ? verdict(k, { connected: false, state: "revoked" }) : verdict(k, j);
  return { ...v, detail: v.detail + via };
}
