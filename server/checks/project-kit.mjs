// project-kit { kit, space, project }: a kit of the closed list (core/projects/kits.ts) is in place in the project's
// folder: its marker is there with a version, the file only its generation writes is there (`generated`: the kit's own
// check does not look for it, so a folder where the installer ran and the generation was refused would pass), and the
// kit's own check (constant argv, read only) exits 0 (RFC 0029 §4).
// Its detail never names the path.

import { HOME } from "../lib/paths.mjs";
import { projectOf } from "../spaces/store.mjs";
import { kitCheck, kitGenerated, kitMarker, kitOf } from "../projects/kits.mjs";

const ID = /^[a-z][a-z0-9-]{1,31}$/;

export default async function projectKit(k, env = {}) {
  const kit = kitOf(k.kit);
  const space = k.space ?? env.space ?? "default", id = k.project ?? env.project;
  if (!kit) return { status: "unverifiable", detail: "project-kit: a kit of the list" };
  if (!ID.test(String(space)) || !ID.test(String(id ?? ""))) return { status: "unverifiable", detail: "project-kit: the space and the project" };
  const p = projectOf(space, id, env.home ?? HOME);
  if (!p) return { status: "fail", detail: `no project ${id} in the space ${space}` };
  const m = kitMarker(p.path, kit);
  if (!m) return { status: "fail", detail: `${k.kit} is not installed in ${p.title}` };
  if (!kitGenerated(p.path, kit)) return { status: "fail", detail: `${k.kit} is in ${p.title} but its team is not generated yet` };
  const ok = await kitCheck(p.path, kit);
  if (ok === null) return { status: "unverifiable", detail: `the check of ${k.kit} could not run in ${p.title}` };
  return ok ? { status: "pass", detail: `${k.kit} ${m.version} is in place in ${p.title}` } : { status: "fail", detail: `${k.kit} ${m.version} is in ${p.title}, and its check does not pass` };
}
