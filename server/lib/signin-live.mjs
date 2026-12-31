// Whether the account a tool keeps on this machine really answers, asked to its provider (core/runs/signin.ts `live`): one
// short question, read only, nothing kept. The check `signin { tool, live: true }` and the page that shows an account
// already connected (server/system/signin-try.mjs) both ask it here.

import { execFile } from "node:child_process";
import { HOME } from "./paths.mjs";
import { childEnv } from "./bins.mjs";
import { core } from "./core.mjs";
import { signinProgram } from "./signin-program.mjs";
import { noteRefused } from "../system/signins.mjs";

const S = await core("runs/signin.ts");
export const ANSWER_MS = 90_000;
/** The provider was not reached: nothing is known of the account. */
const UNREACHED = /could ?n[o']t resolve|no such host|error connecting|connection (refused|reset|error)|network (is|error)|unable to connect|timed? ?out|ENOTFOUND|ECONN|EAI_AGAIN|fetch failed|i\/o timeout/i;

/** The provider answered that this account does not get in (a limit, or an error of its own, is no refusal). */
const REFUSED = /\b40[13]\b|authenticat|unauthori[sz]ed|(invalid|expired|revoked)[^\n]{0,40}(key|token|credential|session)|(key|token|credential|session)[^\n]{0,40}(invalid|expired|revoked)|not (logged|signed) in|(log|sign) ?in again|\/login\b|past due|(account|organi[sz]ation)[^\n]{0,60}(disabled|suspended|no longer|not have access)/i;
const LIMITED = /\b429\b|(usage|rate|session|weekly|request)[^\n]{0,20}limit|limit (reached|exceeded)|quota|overloaded/i;
/** Whether a provider's words turn the account away. */
export const isRefusal = text => !LIMITED.test(text) && REFUSED.test(text);

/** `{ out, err, late, code }` of a program run from the home folder, its standard input closed. Never throws. */
export const ask = (path, argv, timeout) => new Promise(resolve => {
  try {
    const child = execFile(path, [...argv], { cwd: HOME, timeout, maxBuffer: 1 << 20, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout, stderr) =>
      resolve({ out: S.plainText(String(stdout ?? "")), err: S.plainText(String(stderr ?? "")), late: !!e?.killed, code: e ? (typeof e.code === "number" ? e.code : 1) : 0 }));
    child.stdin?.on("error", () => {});
    child.stdin?.end();
  } catch { resolve({ out: "", err: "", late: false, code: 3 }); }
});

const firstLine = text => text.split("\n").map(l => l.replace(/\s+/g, " ").trim()).find(l => l && !/^[{[]/.test(l));

/**
 * What it says is kept (`noteRefused`): the check `signin` then fails for an account its provider refuses, also where the
 * tool's own status says "signed in". `{ answers?, account?, why? }`: `answers` true, false (no answer now: refused, or
 * at its limit), or absent when it is not known (the tool has no such question, no answer in time, the provider not
 * reached). `why`: the tool's own first line. `account`: the name the tool gives it, for the owner's page only.
 */
export async function askLive(t) {
  const path = t.live && signinProgram(t);
  if (!path) return {};
  const r = await ask(path, t.live.argv, ANSWER_MS);
  const said = r.code === 0 ? new RegExp(t.live.says, "m").exec(r.out) : null;
  if (said) { noteRefused(t.id, false); return { answers: true, ...(said[1] ? { account: said[1].slice(0, 120) } : {}) }; }
  const why = firstLine(r.out) ?? firstLine(r.err);
  if (r.late || !why || (t.product === "Alta" && r.code === 3) || UNREACHED.test(`${r.out}\n${r.err}`)) return {};
  const all = `${r.out}\n${r.err}`, limited = LIMITED.test(all), refused = !limited && (t.product === "Alta" || isRefusal(all));
  if (refused || limited) noteRefused(t.id, refused);
  return { answers: false, why: why.slice(0, 240) };
}
