// A file exists, under the home folder only; or one of an agent's files, `agent:<id>/<path>`, where the runtime the
// chart is bound to keeps it (its verb `locate`, alta-runtime §4): the server never assumes a runtime's folders.

import { existsSync } from "node:fs";
import { join, normalize } from "node:path";
import { boundRuntime, locate } from "../runtimes/index.mjs";

const AGENT_FILE = /^agent:([a-z][a-z0-9-]{0,31})\/(.+)$/;

export default async function file(k, env, via) {
  const p = String(k.path ?? "");
  const a = AGENT_FILE.exec(p);
  if (a) {
    const rel = a[2];
    if (rel.split("/").some(s => s === ".." || s === "." || s === "")) return { status: "unverifiable", detail: "an agent's file is a plain path in its folder" };
    const l = locate(boundRuntime(env?.chart), a[1]);
    if (!l) return { status: "unverifiable", detail: `the runtime does not say where the agent ${a[1]} keeps its files${via}` };
    const at = l.files.find(f => f?.path === rel)?.at;
    return at && existsSync(at) ? { status: "pass", detail: `${p} exists${via}` } : { status: "fail", detail: `${p} does not exist yet${via}` };
  }
  if (!p.startsWith("~/") || p.includes("..")) return { status: "unverifiable", detail: "only paths under ~/ are checked" };
  const full = normalize(join(env.home, p.slice(2)));
  if (!full.startsWith(env.home)) return { status: "unverifiable", detail: "outside the home folder" };
  return existsSync(full) ? { status: "pass", detail: `${p} exists${via}` } : { status: "fail", detail: `${p} does not exist yet${via}` };
}
