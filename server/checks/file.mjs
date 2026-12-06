// A file exists, under the home folder only.

import { existsSync } from "node:fs";
import { join, normalize } from "node:path";

export default async function file(k, env, via) {
  const p = String(k.path ?? "");
  if (!p.startsWith("~/") || p.includes("..")) return { status: "unverifiable", detail: "only paths under ~/ are checked" };
  const full = normalize(join(env.home, p.slice(2)));
  if (!full.startsWith(env.home)) return { status: "unverifiable", detail: "outside the home folder" };
  return existsSync(full) ? { status: "pass", detail: `${p} exists${via}` } : { status: "fail", detail: `${p} does not exist yet${via}` };
}
