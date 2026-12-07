// The machine's name (RFC 0004 §8; alta-runtime §3.1): `target = "…"` in ~/.config/alta/system.toml. The installer
// writes it once (alta-bootstrap O4: `m-` and six random lower-case letters or digits), on the owner's Mac and in a
// hosted world alike; the owner may rename it, the installer never rewrites it. Never a serial number or a user name.
// The word `local` stays "this machine" in a verb's context (ctx.target), so it is never a machine's name.
// Read only here; nothing in the server writes system.toml.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "./paths.mjs";

export const TARGET_RE = /^[a-z][a-z0-9-]{0,31}$/;

/** Why a value cannot be a machine's name (null: it can). */
export function targetProblem(name) {
  if (typeof name !== "string" || !TARGET_RE.test(name))
    return `${JSON.stringify(name ?? null)} is not a machine name: a lower-case letter, then up to 31 lower-case letters, digits or dashes`;
  if (name === "local") return `"local" is not a machine name: it stays the word for "this machine" in a verb's context`;
  return null;
}

/** The top-level `target` of a system.toml text: its string, null when it is not a double-quoted string, undefined
 *  when absent. Keys under a [table] are not top-level. */
export function parseTarget(text) {
  for (const line of String(text).split(/\r?\n/)) {
    if (/^\s*\[/.test(line)) return undefined;
    const m = /^\s*target\s*=\s*(.*)$/.exec(line);
    if (!m) continue;
    const v = /^"([^"\\]*)"\s*(#.*)?$/.exec(m[1]);
    return v ? v[1] : null;
  }
  return undefined;
}

/** This machine's name from `<home>/.config/alta/system.toml`: `{ target, problem }`, target null with the reason. */
export function readTarget(home = HOME) {
  const p = join(home, ".config", "alta", "system.toml");
  if (!existsSync(p)) return { target: null, problem: "no system.toml: the install has not named this machine yet" };
  let text;
  try { text = readFileSync(p, "utf8"); } catch { return { target: null, problem: "system.toml cannot be read" }; }
  const t = parseTarget(text);
  if (t === undefined) return { target: null, problem: "no target in system.toml: the install has not named this machine yet" };
  if (t === null) return { target: null, problem: "target in system.toml must be a string in double quotes" };
  const problem = targetProblem(t);
  return problem ? { target: null, problem: `target in system.toml: ${problem}` } : { target: t, problem: null };
}
