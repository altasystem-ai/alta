// A setting of OpenClaw is set (`openclaw config get`, read only); its value is never sent back.

import { ask } from "../lib/oc.mjs";

const PATH_RE = /^[A-Za-z0-9_.\-[\]]{1,120}$/;

export default async function config(k, env, via) {
  if (!PATH_RE.test(String(k.path ?? ""))) return { status: "unverifiable", detail: "malformed config path" };
  const r = await ask(env.openclaw, ["config", "get", k.path]);
  if (r.busy) return { status: "unverifiable", detail: `openclaw config get did not answer${via}` };
  const out = r.out.trim();
  if (!r.ok || !out || out === "undefined" || out === "null") return { status: "fail", detail: `config ${k.path} not set${via}` };
  if (k.equals === undefined) return { status: "pass", detail: `config ${k.path} is set${via}` };
  let v = out; try { v = JSON.parse(out); } catch { /* not JSON: compared as text */ }
  return JSON.stringify(v) === JSON.stringify(k.equals) || out === String(k.equals)
    ? { status: "pass", detail: `config ${k.path} has the expected value${via}` }
    : { status: "fail", detail: `config ${k.path} has another value${via}` };
}
