// An account already signed in to on this machine, shown to its owner before it is used: who it is and whether it
// answers (core/runs/signin.ts `kept`). `claude auth status` says "signed in" for an account whose payment is past due or
// whose organization closed the access; only a real answer tells. Read only: one short question, nothing kept.
//
//   trySignin({ type: "signin", tool: "claude" }) → { signedIn, account?, answers?, why? }
//
// The proof says which account: a tool's (`signin`), Google's (`account`), a chat channel's (`channel`), a site's in the
// agent's browser (`browser`). Its check is run first, as any proof.
//
// `account`: the name the tool gives it (an e-mail), for the owner's own page only, never kept nor logged. `answers` is
// absent when it is not known (a tool with no such question, no answer in time). `why`: the tool's own first line.

import { HOME } from "../lib/paths.mjs";
import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { signinProgram } from "../lib/signin-program.mjs";
import { ANSWER_MS, ask, askLive } from "../lib/signin-live.mjs";
import { runCheck } from "../checks/index.mjs";
import { kept } from "../checks/signin.mjs";

const S = await core("runs/signin.ts");
const named = v => (typeof v === "string" && v ? { account: v.slice(0, 120) } : {});
const ID = /^[a-z0-9][a-z0-9.-]{0,252}$/;

/** The check to run for a proof a page names: only the fields that say which account, never another check. */
function proofOf(p) {
  if (p?.type === "signin" && S.signinTool(p.tool)?.kept) return { type: "signin", tool: p.tool };
  if (p?.type === "account" && p.service === "google") return { type: "account", service: "google", ...(typeof p.scope === "string" ? { scope: p.scope } : {}) };
  if (p?.type === "channel" && ID.test(p.id)) return { type: "channel", id: p.id };
  if (p?.type === "browser" && ID.test(p.site)) return { type: "browser", site: p.site };
  throw Object.assign(new Error("not an account that can be tried"), { status: 400 });
}

/** Google's account: `alta-google status --live` asks Google whether the access it keeps still holds, for that service. */
async function tryGoogle(scope) {
  const r = await ask(bin("alta-google"), ["status", "--live", "--json"], ANSWER_MS);
  let j;
  try { j = JSON.parse(r.out.trim().split("\n").find(l => l.startsWith("{")) ?? ""); } catch { return { signedIn: true }; }
  const who = { signedIn: true, ...named(j.email) };
  if (j.state === "revoked") return { ...who, answers: false, why: String(j.error ?? "").slice(0, 240) };
  return j.state === "ok" ? { ...who, answers: !scope || j.services?.[scope] === true } : who;
}

export async function trySignin(proof) {
  const check = proofOf(proof), env = { home: HOME, map: null, bridges: null };
  // A site's sign-in is read in the browser of its own space, which the step's proof just did: it has no name to give.
  if (check.type === "browser") return { signedIn: true };
  // A tool's account its provider refused is there all the same: it is shown, and asked again below.
  if ((await (check.type === "signin" ? kept(check) : runCheck(check, env))).status !== "pass") return { signedIn: false };
  if (check.type === "account") return tryGoogle(proof.scope);
  if (check.type === "channel") {
    const live = (await runCheck({ ...check, live: true }, env)).status;
    return { signedIn: true, ...(live === "pass" ? { answers: true } : live === "fail" ? { answers: false } : {}) };
  }
  const t = S.signinTool(check.tool), field = t.kept.account;
  const [said, live] = await Promise.all([field ? ask(signinProgram(t), t.status.argv, 10_000) : null, askLive(t)]);
  let account;
  try { account = JSON.parse(said?.out ?? "")[field]; } catch { /* no name: the page shows none */ }
  return { signedIn: true, ...named(account), ...live };
}
