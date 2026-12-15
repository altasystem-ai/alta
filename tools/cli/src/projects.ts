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
//   alta project ask <id> --space <id> "<request>" | --file <f>  [--yes] [--tool <t>]: the plan card of project.run (the
//                                                                team of the project started on the request), the
//                                                                owner's yes (typed on a terminal, or --yes), then the
//                                                                run followed to its end and its result printed. The
//                                                                server needs --allow-projects. The request (1 to
//                                                                4000 characters) goes in the body of the plan, never
//                                                                in a URL; --file is read here.
//
// The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { server, type Server } from "./net";
import { why, type ChartIO } from "./release";
import { REQUEST_MAX, requestProblem } from "../../../core/projects/kits";

type Json = Record<string, any>;
const ID = /^[a-z][a-z0-9-]{1,31}$/;

export interface ProjectOptions {
  json?: boolean; server?: string; space?: string; title?: string; path?: string; yes?: boolean;
  /** ask: the request read from this file. */
  file?: string;
  /** ask: a tool word of the kit (default: the project's own tool list says). */
  tool?: string;
  /** ask: how long to follow the run, in seconds (default 3900: the run's own 60 minutes, and a margin). */
  timeout?: number;
  /** ask: a question typed on a terminal (absent: no terminal, so --yes is needed). */
  ask?: (q: string) => Promise<string>;
}

export const PROJECT_USAGE = "usage: alta project list --space <id> [--json] | add <id> --space <id> --title \"<title>\" --path <dir> | rename <id> --space <id> \"<title>\" | remove <id> --space <id> [--yes] | ask <id> --space <id> \"<request>\" | --file <path> [--tool <tool>] [--yes]";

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

const en = (x: unknown): string => (typeof x === "string" ? x : x && typeof x === "object" && typeof (x as Json).en === "string" ? (x as Json).en : "");
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The lines of project.run's plan card, as the owner reads them before saying yes. */
export function askCardLines(card: Json): string[] {
  const lines = [en(card.title), "", en(card.body)];
  if (en(card.notice)) lines.push("", en(card.notice));
  if (card.command) lines.push("", `  ${card.command}`);
  return lines;
}

/** The lines of a finished run of a project's team: how it ended, the team's text, the git state after. */
export function askResultLines(v: Json): string[] {
  const r = (v.result ?? {}) as Json;
  if (v.state !== "ok") return [`${v.state}: ${en(r.message) || r.error || "see the run journal"}`];
  const g = (r.git ?? {}) as Json;
  const lines = [en(r.message) || "The team answered.", ""];
  if (r.text) lines.push(String(r.text), "");
  lines.push(`git: branch ${g.branch ?? "?"}, ${g.changed ?? "?"} changed file(s) not committed${g.commit ? `, last commit: ${g.commit}` : ""}${g.committed ? " (new)" : ""}`);
  if (r.question) lines.push("The team waits for an answer: ask it again with the answer.");
  if (r.session) lines.push(`To go on with it in a terminal, in the project's folder: claude --resume ${r.session}`);
  return lines;
}

/** `alta project ask`: plan, the owner's yes, the run followed to its end. */
async function ask(s: Server, id: string, request: string, o: ProjectOptions, io: ChartIO): Promise<number> {
  const args = { space: o.space, project: id, request, ...(o.tool ? { tool: o.tool } : {}) };
  const p = await s.post("/api/runs/plan", { executor: "project.run", args });
  if (p.status !== 200) {
    const b = p.body ?? {};
    io.err(`${id}: ${b.error === "turned off" ? `the server does not start teams: start it with ${b.flag ?? "--allow-projects"}` : why(b)}`);
    return 1;
  }
  const card = (p.body.card ?? {}) as Json;
  io.out(askCardLines(card).join("\n"));
  if (card.blocked) { io.err(`\nblocked: ${en(card.blocked)}`); return 1; }
  if (card.unsupported) { io.err(`\nunsupported: ${en(card.unsupported)}`); return 1; }
  if (!o.yes) {
    if (!o.ask) { io.err("\nNothing was started. Run it again with --yes, or in a terminal to answer yes."); return 1; }
    const typed = (await o.ask("\nAsk the team? Type yes: ")).trim().toLowerCase();
    if (typed !== "yes" && typed !== "y") { io.err("Nothing was started."); return 1; }
  }
  const r = await s.post("/api/runs/run", { planId: p.body.planId, agree: true, executor: "project.run" });
  if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
  io.out("The team is working. It may take a while.");
  const limit = Date.now() + (o.timeout ?? 3900) * 1000;
  let seen = 0;
  while (Date.now() < limit) {
    const v = (await s.get(`/api/runs/${r.body.id}`)).body as Json;
    const log = Array.isArray(v.log) ? v.log : [];
    for (const l of log.slice(seen)) io.out(`  ${l.msg}`);
    seen = log.length;
    if (v.state && v.state !== "running") {
      if (o.json) io.out(JSON.stringify(v.result ?? {}, null, 2));
      else io.out(["", ...askResultLines(v)].join("\n"));
      return v.state === "ok" ? 0 : 1;
    }
    await pause(1000);
  }
  io.err(`still running after ${Math.round((o.timeout ?? 3900) / 60)} min: \`alta status\` or the project's page says how it ends`);
  return 1;
}

export async function project(words: string[], o: ProjectOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err(PROJECT_USAGE); return 2; };
  const [sub, id, ...rest] = words;
  if (!o.space) return usage();
  if (sub !== "ask" && (o.file !== undefined || o.tool !== undefined)) return usage();
  if (sub === "list") { if (id !== undefined || o.title !== undefined || o.path !== undefined || o.yes) return usage(); }
  else if (sub === "add") { if (!id || rest.length || o.title === undefined || o.path === undefined || o.yes) return usage(); }
  else if (sub === "rename") { if (!id || rest.length !== 1 || o.title !== undefined || o.path !== undefined || o.yes) return usage(); }
  else if (sub === "remove") { if (!id || rest.length || o.title !== undefined || o.path !== undefined) return usage(); }
  else if (sub === "ask") { if (!id || rest.length > 1 || (rest.length === 1) === (o.file !== undefined) || o.title !== undefined || o.path !== undefined) return usage(); }
  else return usage();
  if (!ID.test(o.space)) { io.err(`${o.space}: a space id is 2 to 32 lower-case letters, digits and dashes, starting with a letter`); return 2; }
  if (id !== undefined && !ID.test(id)) { io.err(`${id}: a project id is 2 to 32 lower-case letters, digits and dashes, starting with a letter`); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  const out = (b: Json, line: string) => io.out(o.json ? JSON.stringify(b, null, 2) : line);
  if (sub === "ask") {
    let request = rest[0];
    if (o.file !== undefined) {
      try { request = readFileSync(resolve(io.cwd, o.file), "utf8"); } catch { io.err(`${o.file}: cannot be read`); return 2; }
    }
    request = String(request).replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "").trim();
    const bad = requestProblem(request);
    if (bad) { io.err(`${bad} (a request is 1 to ${REQUEST_MAX} characters of plain text)`); return 2; }
    if (o.tool !== undefined && !ID.test(o.tool)) { io.err(`${o.tool}: a tool word of the kit (claude-code)`); return 2; }
    try { return await ask(s, id!, request, o, io); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  }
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
