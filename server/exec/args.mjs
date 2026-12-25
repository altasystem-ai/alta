// The server's own check of an executor's arguments, from its row of the closed table (server/runs/registry.mjs):
// the same rules as the core's `paramProblems` (core/runs/inputs.ts), because the server never trusts the page.
// Unknown arguments, values outside a closed list, text that breaks its pattern or length, a path outside `~/` and
// `/Volumes/`, anything that looks like a credential: refused, in words, never repeating the value. A `secret`
// parameter never travels in the arguments: it reaches the executor through the run's own secret seam.
//
// Not an executor: the engine only loads the files its table names.

import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { executorInfo } from "../runs/registry.mjs";
import { HOME } from "../lib/paths.mjs";
import { SANDBOX } from "../lib/sandbox.mjs";

const { looksCredential } = await core("runs/inputs.ts");
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@.]{2,}$/;
export const SECRETISH = /(\bsk-[a-z0-9]|api[_-]?key|password|token=|secret=|\bghp_|\bxox[bp]-|-----BEGIN)/i;

const anchored = p => { try { return typeof p === "string" && p.startsWith("^") && p.endsWith("$") ? new RegExp(p, "u") : null; } catch { return null; } };

function valueProblems(k, s, v) {
  if (Array.isArray(s)) return typeof v === "string" && s.includes(v) ? [] : [`${k} must be one of ${s.join(", ")}`];
  if (s.kind === "secret") return [`${k} is a secret: it is never given in the arguments`];
  if (s.values) return typeof v === "string" && s.values.includes(v) ? [] : [`${k} must be one of ${s.values.join(", ")}`];
  if (s.kind === "text") {
    if (typeof v !== "string") return [`${k} must be text`];
    const n = [...v].length, max = Math.min(s.max ?? 200, 2000), min = s.min ?? 1;
    if (n < min) return [min <= 1 ? `${k} is empty` : `${k} is shorter than ${min} characters`];
    if (n > max) return [`${k} is longer than ${max} characters`];
    if (CONTROL.test(v)) return [`${k} holds a control character`];
    if (s.pattern !== undefined && !anchored(s.pattern)?.test(v)) return [`${k} does not have the expected form`];
    return [];
  }
  if (s.kind === "email") return typeof v === "string" && v.length <= 254 && EMAIL.test(v) && !CONTROL.test(v) ? [] : [`${k} is not an e-mail address`];
  if (s.kind === "path") return pathProblems(v, k);
  if (s.kind === "time") return typeof v === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v) ? [] : [`${k} is not a time (HH:MM)`];
  if (s.kind === "boolean") return typeof v === "boolean" ? [] : [`${k} must be true or false`];
  if (s.kind === "number") return typeof v === "number" && Number.isFinite(v) ? [] : [`${k} must be a number`];
  return [`${k}: unknown kind`];
}

export function pathProblems(v, what = "path") {
  if (typeof v !== "string" || !v) return [`${what} is empty`];
  if (v.length > 1024 || CONTROL.test(v)) return [`${what} is not a path`];
  if (!/^(~\/|\/Volumes\/)/.test(v)) return [`${what} must start with ~/ or /Volumes/`];
  if (v.split("/").includes("..")) return [`${what} cannot go up with ..`];
  return [];
}

/**
 * The real place of a path given as `~/…` or `/Volumes/…` (the player's home is the server's HOME). In the test sandbox
 * the disks are folders of the test home (`<HOME>/Volumes/<name>`): a test never looks at the machine's real disks, and
 * runs the same where there is no /Volumes (Linux).
 */
export const resolvePath = v => (v.startsWith("~/") ? join(HOME, v.slice(2)) : SANDBOX && v.startsWith("/Volumes/") ? join(HOME, v.slice(1)) : v);

/** `must`: "dir" or "file" or "exist", checked on the resolved path. */
export function pathIs(v, must) {
  const p = resolvePath(v);
  try {
    if (!existsSync(p)) return false;
    const st = statSync(p);
    return must === "dir" ? st.isDirectory() : must === "file" ? st.isFile() : true;
  } catch { return false; }
}

/** Problems of the arguments of executor `id`, from its table row. */
export function argsProblems(id, args) {
  const spec = executorInfo(id)?.args ?? {};
  const a = args ?? {};
  if (typeof a !== "object" || Array.isArray(a)) return ["arguments must be an object"];
  const p = [];
  for (const [k, v] of Object.entries(a)) {
    const prose = Object.hasOwn(spec, k) && spec[k].prose === true;
    if (typeof v === "string" && (prose ? looksCredential(v) : SECRETISH.test(v))) { p.push(`${k} looks like a secret: secrets never travel in the arguments`); continue; }
    if (!Object.hasOwn(spec, k)) { p.push(`unknown argument ${k}`); continue; }
    p.push(...valueProblems(k, spec[k], v));
  }
  for (const [k, s] of Object.entries(spec)) {
    const required = Array.isArray(s) ? true : s.required !== false;
    if (required && !(s.kind === "secret") && !Object.hasOwn(a, k)) p.push(`${k} is required`);
  }
  return p;
}
