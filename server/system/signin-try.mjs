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

import { execFile } from "node:child_process";
import { HOME } from "../lib/paths.mjs";
import { bin, childEnv } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { signinProgram } from "../lib/signin-program.mjs";
import { runCheck } from "../checks/index.mjs";

const S = await core("runs/signin.ts");
const ANSWER_MS = 90_000;

/** `{ out, late }` of a program run from the home folder, its standard input closed. Never throws. */
const ask = (path, argv, timeout) => new Promise(resolve => {
  try {
    const child = execFile(path, [...argv], { cwd: HOME, timeout, maxBuffer: 1 << 20, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout, stderr) =>
      resolve({ out: S.plainText(`${stdout ?? ""}\n${stderr ?? ""}`), late: !!e?.killed, ok: !e }));
    child.stdin?.on("error", () => {});
    child.stdin?.end();
  } catch { resolve({ out: "", late: false, ok: false }); }
});

const firstLine = out => out.split("\n").map(l => l.replace(/\s+/g, " ").trim()).find(Boolean);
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

/** Google's account: `alta-google status --live` asks Google whether the access it keeps still holds. */
async function tryGoogle() {
  const r = await ask(bin("alta-google"), ["status", "--live", "--json"], ANSWER_MS);
  let j;
  try { j = JSON.parse(r.out.trim().split("\n").find(l => l.startsWith("{")) ?? ""); } catch { return { signedIn: true }; }
  return { signedIn: true, ...named(j.email), ...(j.state === "ok" ? { answers: true } : j.state === "revoked" ? { answers: false, why: String(j.error ?? "").slice(0, 240) } : {}) };
}

export async function trySignin(proof) {
  const check = proofOf(proof);
  // A site's sign-in is read in the browser of its own space, which the step's proof just did: it has no name to give.
  if (check.type === "browser") return { signedIn: true };
  if ((await runCheck(check, { home: HOME, map: null, bridges: null })).status !== "pass") return { signedIn: false };
  if (check.type === "account") return tryGoogle();
  if (check.type !== "signin") return { signedIn: true };
  const t = S.signinTool(check.tool);
  if (t.kept.who) {
    const said = await ask(signinProgram(t), t.kept.who.argv, ANSWER_MS);
    const name = new RegExp(t.kept.who.name, "m").exec(said.out)?.[1];
    if (said.ok) return { signedIn: true, ...named(name), ...(name ? { answers: true } : {}) };
    const why = firstLine(said.out);
    return { signedIn: true, ...(said.late || !why ? {} : { answers: false, why: why.slice(0, 240) }) };
  }
  const path = signinProgram(t), { account: field, answer } = t.kept;
  const [said, live] = await Promise.all([field ? ask(path, t.status.argv, 10_000) : null, answer ? ask(path, answer, ANSWER_MS) : null]);
  let account;
  try { account = JSON.parse(said?.out ?? "")[field]; } catch { /* no name: the page shows none */ }
  const r = { signedIn: true, ...named(account) };
  if (!live) return r;
  // A whole word OK: "OAuth token has expired" holds the letters and is no answer.
  if (/(?<![A-Za-z0-9_])ok(?![A-Za-z0-9_])/i.test(live.out)) return { ...r, answers: true };
  const why = firstLine(live.out);
  if (live.late || !why) return r;
  return { ...r, answers: false, why: why.slice(0, 240) };
}
