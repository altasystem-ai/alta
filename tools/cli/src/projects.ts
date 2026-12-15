// `alta project`: the projects of a space (RFC 0029 §2, docs/standards/alta-spaces-0.1.md §6), through its server: the
// folders of the owner's, under git, that the space works on. The server alone writes the spaces file and reads the
// folder (a real folder inside the home, holding .git); it never writes in it. The refusals are the server's
// (ProjectExists, ProjectsFull, ProjectPathTaken, ProjectPathRefused, InstancesLeft, Stale).
//
//   alta project list --space <id> [--json]                      each project: id, title, folder, its charts
//   alta project add <id> --space <id> --title "<title>" --path <dir>
//   alta project rename <id> --space <id> "<title>"              its title only; an id and a folder never change
//   alta project remove <id> --space <id> [--yes]                the plan (its charts to remove first), then, with
//                                                                --yes, it leaves the spaces file; the folder stays
//
// The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { resolve } from "node:path";
import { server } from "./net";
import { why, type ChartIO } from "./release";

type Json = Record<string, any>;
const ID = /^[a-z][a-z0-9-]{1,31}$/;

export interface ProjectOptions { json?: boolean; server?: string; space?: string; title?: string; path?: string; yes?: boolean }

export const PROJECT_USAGE = "usage: alta project list --space <id> [--json] | add <id> --space <id> --title \"<title>\" --path <dir> | rename <id> --space <id> \"<title>\" | remove <id> --space <id> [--yes]";

/** The lines of `alta project list`. */
export function projectLines(space: string, projects: Json[]): string[] {
  if (!projects.length) return [`no project in ${space}: \`alta project add <id> --space ${space} --title "<title>" --path <dir>\``];
  return projects.map(p => {
    const inst = (p.instances ?? []) as Json[];
    return `${String(p.id).padEnd(20)} ${p.title}  ${p.path}${inst.length ? `  (${inst.map(i => `${i.chart}${i.removing ? ", being removed" : ""}`).join("; ")})` : ""}`;
  });
}

/** The lines of a project's removal plan. */
export function projectRemoveLines(plan: Json): string[] {
  const sp = plan.space?.id, id = plan.project?.id;
  const lines = [`remove the project ${plan.project?.title} (${id}) from ${sp}:`];
  const inst = (plan.instances ?? []) as Json[];
  if (inst.length) lines.push("  first, each of its charts with its own plan:", ...inst.map(i => `    alta uninstall ${i.chart} --space ${sp} --project ${id} --yes${i.removing ? "   (being removed)" : ""}`));
  lines.push("  then it leaves the spaces file; its folder is kept as it is (nothing is moved or deleted)");
  return lines;
}

export async function project(words: string[], o: ProjectOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err(PROJECT_USAGE); return 2; };
  const [sub, id, ...rest] = words;
  if (!o.space) return usage();
  if (sub === "list") { if (id !== undefined || o.title !== undefined || o.path !== undefined || o.yes) return usage(); }
  else if (sub === "add") { if (!id || rest.length || o.title === undefined || o.path === undefined || o.yes) return usage(); }
  else if (sub === "rename") { if (!id || rest.length !== 1 || o.title !== undefined || o.path !== undefined || o.yes) return usage(); }
  else if (sub === "remove") { if (!id || rest.length || o.title !== undefined || o.path !== undefined) return usage(); }
  else return usage();
  if (!ID.test(o.space)) { io.err(`${o.space}: a space id is 2 to 32 lower-case letters, digits and dashes, starting with a letter`); return 2; }
  if (id !== undefined && !ID.test(id)) { io.err(`${id}: a project id is 2 to 32 lower-case letters, digits and dashes, starting with a letter`); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  const out = (b: Json, line: string) => io.out(o.json ? JSON.stringify(b, null, 2) : line);
  const base = `/api/spaces/${o.space}/projects`;
  try {
    if (sub === "list") {
      const r = await s.get(base);
      if (r.status !== 200) { io.err(`${o.space}: ${why(r.body)}`); return 1; }
      out(r.body, projectLines(o.space, r.body.projects ?? []).join("\n"));
      return 0;
    }
    if (sub === "add") {
      const r = await s.post(base, { id, title: o.title, path: resolve(o.path!) });
      if (r.status !== 201) { io.err(`${id}: ${why(r.body)}`); return 1; }
      out(r.body, `project ${r.body.project.id} added to ${o.space}: ${r.body.project.title}\nnext: \`alta install alta-architecture --space ${o.space} --project ${r.body.project.id}\``);
      return 0;
    }
    if (sub === "rename") {
      const r = await s.post(`${base}/${id}/title`, { title: rest[0] });
      if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
      out(r.body, `project ${id}: ${r.body.project.title}`);
      return 0;
    }
    const p = await s.post(`${base}/${id}/remove/plan`, {});
    if (p.status !== 200) { io.err(`${id}: ${why(p.body)}`); return 1; }
    const plan = p.body.plan as Json;
    if (!o.yes) {
      out(p.body, [...projectRemoveLines(plan), "", (plan.instances ?? []).length ? "Nothing changed. Remove its charts first, then run it again with --yes." : "Nothing changed. Run it again with --yes to remove it."].join("\n"));
      return 0;
    }
    io.out(projectRemoveLines(plan).join("\n"));
    const r = await s.post(`${base}/${id}/remove`, { digest: plan.digest });
    if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
    out(r.body, `project ${id} removed from ${o.space}; its folder is kept`);
    return 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
}
