// An account already signed in to on this machine, shown to its owner before it is used: who it is and whether it
// answers (core/runs/signin.ts `kept`). `claude auth status` says "signed in" for an account whose payment is past due or
// whose organization closed the access; only a real answer tells. Read only: one short question, nothing kept.
//
//   trySignin("claude") → { signedIn, account?, answers?, why? }
//
// `account`: the name the tool gives it (an e-mail), for the owner's own page only, never kept nor logged. `answers` is
// absent when it is not known (a tool with no such question, no answer in time). `why`: the tool's own first line.

import { execFile } from "node:child_process";
import { HOME } from "../lib/paths.mjs";
import { childEnv } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { signinProgram } from "../lib/signin-program.mjs";
import signin from "../checks/signin.mjs";

const S = await core("runs/signin.ts");
const ANSWER_MS = 90_000;

/** `{ out, late }` of a program run from the home folder, its standard input closed. Never throws. */
const ask = (path, argv, timeout) => new Promise(resolve => {
  try {
    const child = execFile(path, [...argv], { cwd: HOME, timeout, maxBuffer: 1 << 20, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout, stderr) =>
      resolve({ out: S.plainText(`${stdout ?? ""}\n${stderr ?? ""}`), late: !!e?.killed }));
    child.stdin?.on("error", () => {});
    child.stdin?.end();
  } catch { resolve({ out: "", late: false }); }
});

export async function trySignin(id) {
  const t = S.signinTool(id);
  if (!t?.kept) throw Object.assign(new Error("not an account that can be tried"), { status: 400 });
  if ((await signin({ tool: t.id })).status !== "pass") return { signedIn: false };
  const path = signinProgram(t), { account: field, answer } = t.kept;
  const [said, live] = await Promise.all([field ? ask(path, t.status.argv, 10_000) : null, answer ? ask(path, answer, ANSWER_MS) : null]);
  let account;
  try { account = JSON.parse(said?.out ?? "")[field]; } catch { /* no name: the page shows none */ }
  const r = { signedIn: true, ...(typeof account === "string" && account ? { account: account.slice(0, 120) } : {}) };
  if (!live) return r;
  // A whole word OK: "OAuth token has expired" holds the letters and is no answer.
  if (/(?<![A-Za-z0-9_])ok(?![A-Za-z0-9_])/i.test(live.out)) return { ...r, answers: true };
  const why = live.out.split("\n").map(l => l.replace(/\s+/g, " ").trim()).find(Boolean);
  if (live.late || !why) return r;
  return { ...r, answers: false, why: why.slice(0, 240) };
}
