// project { space, project }: the project's folder is still there, a folder (no link) holding .git (RFC 0029 §4). The
// install plan gives it to every project instance first, with its space and project. Read only; its detail never
// names the path.

import { lstatSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { projectOf } from "../spaces/store.mjs";

const ID = /^[a-z][a-z0-9-]{1,31}$/;

export default async function project(k, env = {}) {
  const space = k.space ?? env.space ?? "default", id = k.project ?? env.project;
  if (!ID.test(String(space)) || !ID.test(String(id ?? ""))) return { status: "unverifiable", detail: "project: the space and the project" };
  const p = projectOf(space, id, env.home ?? HOME);
  if (!p) return { status: "fail", detail: `no project ${id} in the space ${space}` };
  try {
    const st = lstatSync(p.path);
    if (st.isSymbolicLink() || !st.isDirectory()) return { status: "fail", detail: `the folder of ${p.title} is no longer a folder` };
  } catch { return { status: "fail", detail: `the folder of ${p.title} is gone` }; }
  try { lstatSync(join(p.path, ".git")); } catch { return { status: "fail", detail: `the folder of ${p.title} is no longer a git work tree` }; }
  return { status: "pass", detail: `${p.title} is a git work tree` };
}
