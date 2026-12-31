// signin { tool } (or { mind }, its first name, for claude and codex): the player is signed in to a tool's own
// command line on this machine. Read only, from the closed table of the core (core/runs/signin.ts, `status`):
//   read "json-loggedIn"  the program's JSON says loggedIn: true (only that field is read): claude auth status --json
//   read "json-authenticated"  its JSON envelope says data.authenticated: true (only that field): wacli auth status
//   read "exit-0"         the program exits 0 (its output is not read): codex login status, gh auth status,
//                         plaud recordings list (asks Plaud's servers: the program has no local status command)
//   read "file"           one of the tool's own files exists (never read, nothing run): rmapi's pairing
// With `live: true` the account is then asked to its provider (`live` of the same table, server/lib/signin-live.mjs): one
// it refuses fails, a provider not reached is unverifiable.
// Without `live`, an account its provider is known to refuse (server/system/signins.mjs `refusedOf`: a turn of an agent
// failed for it and the provider said so) fails too, asked again every 10 minutes until it answers.
// A tool that is not installed fails with a reason the player can read. Never a token, an e-mail or an account name
// in the result: only "signed in" or why not.

import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { signinProgram } from "../lib/signin-program.mjs";
import { askLive } from "../lib/signin-live.mjs";
import { refusedOf } from "../system/signins.mjs";
import { run } from "./run.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
let table = null;
const tools = async () => (table ??= await import(pathToFileURL(join(CORE, "runs", "signin.ts")).href));

/** What the tool itself says, whether or not its provider still accepts the account. */
export async function kept(k) {
  const S = await tools();
  const id = k.tool ?? k.mind;
  const t = S.signinTool(id);
  if (!t) return { status: "unverifiable", detail: `signin: unknown tool ${String(id)}` };
  const path = signinProgram(t);
  if (!path) return { status: "fail", detail: `${t.product} is not installed on this machine (no ${t.program} command)`, reason: "not-installed" };
  if (t.status.read === "file") {
    const ok = (t.status.files ?? []).some(f => existsSync(f.startsWith("~/") ? join(HOME, f.slice(2)) : f));
    return ok ? { status: "pass", detail: `signed in to ${t.product}` } : { status: "fail", detail: `not signed in to ${t.product} yet` };
  }
  const r = await run(path, [...t.status.argv], 10000);
  let ok = false;
  if (t.status.read === "exit-0") ok = r.ok;
  else if (t.status.read === "json-authenticated") { try { ok = r.ok && JSON.parse(r.out)?.data?.authenticated === true; } catch { /* not JSON: not signed in */ } }
  else { try { ok = JSON.parse(r.out).loggedIn === true; } catch { /* not JSON: not signed in */ } }
  return ok ? { status: "pass", detail: `signed in to ${t.product}` } : { status: "fail", detail: `not signed in to ${t.product} yet` };
}

/** How often an account its provider refused is asked again (a refused question costs nothing). */
export const ASK_AGAIN_MS = 10 * 60 * 1000;

export default async function signin(k) {
  const r = await kept(k);
  if (r.status !== "pass") return r;
  const t = (await tools()).signinTool(k.tool ?? k.mind), no = refusedOf(t.id);
  const refused = { status: "fail", detail: `signed in to ${t.product}, but the account is refused` };
  if (k.live !== true) {
    if (!no) return r;
    if (Date.now() - Date.parse(no.askedAt) < ASK_AGAIN_MS) return refused;
    const now = await askLive(t);
    // Not known (the provider not reached): it stays as it was last said. At its limit: the account is accepted.
    return now.answers || refusedOf(t.id) === null ? r : refused;
  }
  const { answers } = await askLive(t);
  if (answers) return { status: "pass", detail: `signed in to ${t.product}, and the account answers` };
  return answers === false ? refused : { status: "unverifiable", detail: `signed in to ${t.product}, but the account could not be asked` };
}
