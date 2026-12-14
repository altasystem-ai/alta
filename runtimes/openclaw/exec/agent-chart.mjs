// Executors agent.create and agent.archive (docs/standards/alta-chart-0.1.md §9, §19): the agents of an installed
// Agent Chart. agent.create takes the verb's RenderInput (alta-runtime §3), resolved by the server from the chart and
// its release: its text files (rendered), its model, its tools (Alta tools, turned into OpenClaw's own names by the
// manifest's map, runtimes/lib/tools.mjs `nativeLists`) and its automations (when, text). Nothing here reads Alta's
// files. Commands, from `openclaw agents --help` and `openclaw config --help` of OpenClaw 2026.12.2:
//
//   probe    openclaw agents list --json                                   is the agent there already
// <home> is OpenClaw's home (alta-runtime §2.3, runtimes/lib/home.mjs): ~/.openclaw, or ~/.openclaw-<profile>.
//
//   create   1. its text files are written into <home>/workspace-<agent>/ (a workspace already there is moved
//               to the archive first, never deleted)
//            2. openclaw agents add <agent> --workspace <dir> [--model <id>] --non-interactive --json
//               then each skill of the input ({ id, dir }: a folder of the installed chart) is copied to
//               <home>/workspace-<agent>/skills/<id>/, where OpenClaw reads an agent's own skills
//            3. openclaw agents set-identity --agent <agent> --name <name> --json
//            4. openclaw config set agents.entries.<agent>.tools {"allow":[…],"deny":[…]} --strict-json (OpenClaw's
//               own tool names; only when the input has `tools`)
//            5. each automation of the input, created OFF (only a part's automation.enable turns it on): openclaw
//               cron add --name <title> --declaration-key <key> --agent <agent> (--cron <expr> [--tz <zone>] | --every
//               <duration>) --message <its text> --session isolated --no-deliver --disabled --json (a second add with
//               the same key reconciles the job: never two)
//   undo     (archive) the workspace moves to ~/.local/share/archive/<date>/openclaw/, then
//            openclaw agents delete <agent> --force --json
//   archive  the same as the undo of create, as a step of its own (a chart's removal)
//   locate   runtime: { home, profile? }; with an agent, home = work = <home>/workspace-<agent>/ (main:
//            <home>/workspace/); files: the files present in it
//
// The flags of `agents add` and `agents delete` and the `tools` path were read in the help, not yet run on a real
// machine. Never `main` (the Daemon is not a chart's). Proof: the check `agent { id }`.

import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, readdirSync, statSync } from "node:fs";
import { cp, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { nativeLists } from "../../lib/tools.mjs";
import { locateRuntime, runtimeHome } from "../../lib/home.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";
import { manifest } from "../lib/manifest.mjs";

export const AGENT = /^[a-z][a-z0-9-]{0,31}$/;
const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
/** A render mark left in a text (no value for it): `{{name}}`. */
const MARK = /\{\{([a-z_]+)\}\}/g;
export const workspace = agent => join(runtimeHome(manifest).home, `workspace-${agent}`);
/** The workspace as a plan card shows it (`~/…`). */
const shownWorkspace = agent => `${runtimeHome(manifest).shown}/workspace-${agent}`;
const addArgs = (agent, dir, model) => ["agents", "add", agent, "--workspace", dir, ...(model ? ["--model", model] : []), "--non-interactive", "--json"];
const identityArgs = (agent, name) => ["agents", "set-identity", "--agent", agent, "--name", name, "--json"];
const toolsArgs = (agent, tools) => ["config", "set", `agents.entries.${agent}.tools`, JSON.stringify(tools), "--strict-json"];
const deleteArgs = agent => ["agents", "delete", agent, "--force", "--json"];

function validate(a) {
  const p = Object.keys(a ?? {}).filter(k => !["chart", "agent"].includes(k)).map(k => `unknown argument ${k}`);
  if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: a lowercase id");
  else if (a.agent === "main") p.push("agent: main is the runtime's own main agent, never a chart's");
  if (a?.chart !== undefined && (typeof a.chart !== "string" || !CHART_ID.test(a.chart))) p.push("chart: a chart id");
  return p;
}

/** Is `agent` in OpenClaw's list: true, false, or null when OpenClaw did not answer. */
export async function agentListed(agent, signal) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 20000 });
  const list = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.agents) ? r.json.agents : null;
  return r.ok && list ? list.some(x => x?.id === agent) : null;
}

/** A path inside `folder` (never outside it), or null. */
function inside(folder, rel) {
  const root = resolve(folder), p = resolve(root, String(rel ?? ""));
  return p.startsWith(root + sep) ? p : null;
}

/** The folder of today's archive for this runtime, and a stamp for a name in it. */
function archiveSlot() {
  const now = new Date().toISOString();
  return { dir: join(HOME, ".local/share/archive", now.slice(0, 10), "openclaw"), stamp: `${now.slice(11, 23).replace(/[:.]/g, "")}-${randomBytes(3).toString("hex")}` };
}

/** The input's error (the server could not resolve the chart), or null. */
const errorOf = a => (typeof a?.error === "string" ? a.error : !Array.isArray(a?.files) ? "no chart named" : null);
/** The model the input names; null leaves OpenClaw's default. */
const modelOf = a => (typeof a?.model === "string" && a.model ? a.model : null);

/** Moves a workspace to today's archive; the path it went to. */
async function archiveWorkspace(dir, agent) {
  const slot = archiveSlot();
  await mkdir(slot.dir, { recursive: true, mode: 0o700 });
  const to = join(slot.dir, `workspace-${agent}.${slot.stamp}`);
  try { await rename(dir, to); } catch { await cp(dir, to, { recursive: true, errorOnExist: true }); await rename(dir, `${to}.moved`); }
  return to;
}

/** Writes the agent's text files into `dir`; the names of the render marks left in them (no value for them). */
async function writeFiles(files, dir) {
  const left = new Set();
  for (const { path: rel, text } of files) {
    const to = inside(dir, rel);
    if (!to || typeof text !== "string") continue;
    for (const m of text.matchAll(MARK)) left.add(m[1]);
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await writeFile(to, text, { mode: 0o600 });
  }
  return [...left];
}

/** The input's skills that can be copied: { id, dir }, `id` a slug and `dir` an absolute folder. */
const SKILL = /^[a-z0-9][a-z0-9-]{0,63}$/;
const skillsOf = a => (Array.isArray(a?.skills) ? a.skills : []).filter(k => typeof k?.id === "string" && SKILL.test(k.id) && typeof k?.dir === "string" && resolve(k.dir) === k.dir);

/** Copies the agent's own skills into `dir`/skills/<id>/; the ids copied. */
async function writeSkills(skills, dir) {
  const done = [];
  for (const k of skills) {
    if (!existsSync(join(k.dir, "SKILL.md"))) continue;
    const to = join(dir, "skills", k.id);
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await cp(k.dir, to, { recursive: true, dereference: false, filter: src => !lstatSync(src).isSymbolicLink() });
    done.push(k.id);
  }
  return done;
}

/** `openclaw cron add …` for one automation of the input (created off), or null for a `when` OpenClaw is not given. */
export function cronArgs(agent, au) {
  const w = au?.when ?? {};
  const when = typeof w.cron === "string" ? ["--cron", w.cron, ...(typeof w.tz === "string" && w.tz ? ["--tz", w.tz] : [])]
    : typeof w.every === "string" ? ["--every", w.every] : null;
  if (!when || typeof au.text !== "string") return null;
  return ["cron", "add", "--name", String(au.title?.en ?? au.key), "--declaration-key", au.key, "--agent", agent, ...when,
    "--message", au.text, "--session", "isolated", "--no-deliver", "--disabled", "--json"];
}

/** OpenClaw's own tool lists of an input's Alta tools (the manifest's map). */
export const toolsOf = tools => nativeLists(tools, manifest);

/**
 * The verb `locate`: where OpenClaw keeps its state (`runtime`: its home and profile) and, with an agent, the agent's one
 * folder (its home and its work) and the files present in it.
 */
export function locate(i, ctx = {}) {
  const runtime = locateRuntime(manifest, ctx);
  if (i?.agent === undefined) return { runtime };
  const agent = String(i.agent);
  if (!AGENT.test(agent)) return { error: "agent: a lowercase id" };
  const dir = agent === "main" ? join(runtime.home, "workspace") : join(runtime.home, `workspace-${agent}`);
  const files = [];
  const walk = (d, depth) => {
    let names = [];
    try { names = readdirSync(d).sort(); } catch { return; }
    for (const n of names) {
      if (files.length >= 2000) return;
      if (n === ".git" || n === "node_modules") continue;
      const p = join(d, n);
      let st;
      try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) { if (depth < 8) walk(p, depth + 1); } else if (st.isFile()) files.push({ path: relative(dir, p).split(sep).join("/"), at: p });
    }
  };
  walk(dir, 0);
  return { runtime, home: dir, work: dir, files };
}

async function remove(a, { signal, log } = {}) {
  const dir = workspace(a.agent);
  const kept = existsSync(dir) ? await archiveWorkspace(dir, a.agent) : null;
  if (kept) log?.("workspace moved to the archive");
  if (await agentListed(a.agent, signal)) {
    const r = await oc(deleteArgs(a.agent), { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, "openclaw agents delete failed") };
  }
  return { ok: true, ...(kept ? { archived: kept } : {}) };
}

const create = {
  id: "agent.create",
  validate,
  async probe(a) {
    const error = errorOf(a);
    return { ...(error ? { error } : { name: a.name, model: modelOf(a), files: a.files.length, skills: skillsOf(a).length }),
      listed: await agentListed(a.agent), workspace: existsSync(workspace(a.agent)) };
  },
  plan(a, probe) {
    const name = probe?.name?.en ?? a.agent;
    return {
      summary: `Create the agent ${a.agent}`,
      title: say(`Create the agent ${probe?.name?.en ?? a.agent}`, `Créer l'agent ${probe?.name?.fr ?? a.agent}`),
      body: say(
        `Its ${probe?.files ?? 0} text files${probe?.skills ? ` and ${probe.skills} skills` : ""} go into its own folder, then OpenClaw adds the agent with the tools its chart allows.${probe?.workspace ? " The folder already there goes to the archive first." : ""}`,
        `Ses ${probe?.files ?? 0} fichiers texte${probe?.skills ? ` et ${probe.skills} compétences` : ""} vont dans son propre dossier, puis OpenClaw ajoute l'agent avec les outils que son chart permet.${probe?.workspace ? " Le dossier déjà là part d'abord aux archives." : ""}`),
      command: shown(addArgs(a.agent, shownWorkspace(a.agent), probe?.model)),
      writes: [`${shownWorkspace(a.agent)}/`, "OpenClaw's list of agents"],
      reversible: true,
      undo: { how: "archive", text: say("Removing it moves its folder to the archive and takes it out of OpenClaw's list.", "Le retirer déplace son dossier aux archives et le sort de la liste d'OpenClaw.") },
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
      ...(probe?.listed && !probe?.error ? { note: say(`${name} is already in OpenClaw: its files are written again.`, `${name} est déjà dans OpenClaw : ses fichiers sont réécrits.`) } : {}),
    };
  },
  async run(a, { signal, log, keep } = {}) {
    const error = errorOf(a);
    if (error) return { ok: false, error };
    const dir = workspace(a.agent);
    const archived = existsSync(dir) ? await archiveWorkspace(dir, a.agent) : null;
    keep?.({ archived });
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const left = await writeFiles(a.files, dir);
    if (left.length) log?.(`render marks left as they are: ${left.join(", ")}`);
    const skills = await writeSkills(skillsOf(a), dir);
    if (skills.length) log?.(`skills copied: ${skills.join(", ")}`);
    if (!(await agentListed(a.agent, signal))) {
      const r = await oc(addArgs(a.agent, dir, modelOf(a)), { signal, timeout: 120000 });
      if (!r.ok) return { ok: false, error: why(r, "openclaw agents add failed") };
    }
    const name = a.name?.en;
    if (name) { const r = await oc(identityArgs(a.agent, name), { signal, timeout: 30000 }); if (!r.ok) log?.("the name was not set"); }
    if (a.tools) {
      const r = await oc(toolsArgs(a.agent, toolsOf(a.tools)), { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "the agent's tools were not set") };
    }
    for (const au of a.automations ?? []) {
      const argv = cronArgs(a.agent, au);
      if (!argv) { log?.(`automation ${au.key}: its schedule is not created by the game`); continue; }
      const r = await oc(argv, { signal, timeout: 60000 });
      if (!r.ok) return { ok: false, error: why(r, `the automation ${au.key} was not created`) };
      log?.(`automation ${au.key} created, off`);
    }
    log?.(`agent ${a.agent} created`);
    return { ok: true };
  },
  undo: (a, ctx) => remove(a, ctx),
};

const archive = {
  id: "agent.archive",
  validate,
  async probe(a) { return { listed: await agentListed(a.agent), workspace: existsSync(workspace(a.agent)) }; },
  plan(a, probe) {
    return {
      summary: `Archive the agent ${a.agent}`,
      title: say(`Put the agent ${a.agent} away`, `Ranger l'agent ${a.agent}`),
      body: say(
        "Its folder moves to the archive (~/.local/share/archive/), nothing is deleted, and OpenClaw no longer lists it.",
        "Son dossier part aux archives (~/.local/share/archive/), rien n'est effacé, et OpenClaw ne le liste plus."),
      command: shown(deleteArgs(a.agent)),
      writes: [`${shownWorkspace(a.agent)}/`, "OpenClaw's list of agents"],
      reversible: false,
      undo: { how: "none", text: say("Its folder stays in the archive: installing the chart again brings the agent back.", "Son dossier reste aux archives : réinstaller le chart ramène l'agent.") },
      ...(probe && !probe.listed && !probe.workspace ? { note: say("This agent is not here: nothing to do.", "Cet agent n'est pas là : rien à faire.") } : {}),
    };
  },
  run: (a, ctx) => remove(a, ctx),
};

export default { ids: ["agent.create", "agent.archive"], byId: { "agent.create": create, "agent.archive": archive } };
