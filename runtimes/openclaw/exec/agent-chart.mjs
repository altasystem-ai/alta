// Executors agent.create and agent.archive (docs/standards/alta-chart-extensions-0.2.md §9, §19): the agents of an installed
// Agent Chart. agent.create takes the verb's RenderInput (alta-runtime §3), resolved by the server from the chart and
// its release: its text files (rendered), its model, its tools (Alta tools, turned into OpenClaw's own names by the
// manifest's map, runtimes/lib/tools.mjs `nativeLists`) and its automations (when, text). Nothing here reads Alta's
// files. Commands, from `openclaw agents --help` and `openclaw config --help` of OpenClaw 2026.12.2:
//
//   probe    openclaw agents list --json                                   is the agent there already
// <home> is OpenClaw's home (alta-runtime §2.3, runtimes/lib/home.mjs): ~/.openclaw, or ~/.openclaw-<profile>.
//
//   create   1. its text files are written into <home>/workspace-<agent>/. An agent OpenClaw already lists keeps its
//               folder, with all it wrote there (its memory, its notes, the skills given to it since): only the chart's
//               own files and skills that changed, or that the chart no longer gives (<home>/alta-files.json: what the
//               last render gave each agent), leave it for the archive. A folder with no agent (one removed) is moved to
//               the archive whole, never deleted
//            2. openclaw agents add <agent> --workspace <dir> [--model <id>] --non-interactive --json
//               then each skill of the input ({ id, dir }: a folder of the installed chart) is copied to
//               <home>/workspace-<agent>/skills/<id>/, where OpenClaw reads an agent's own skills
//            3. openclaw agents set-identity --agent <agent> --name <name> --json
//            4. openclaw config set agents.entries.<agent>.tools {"allow":[…],"deny":[…],"agentToAgent":{"send":[…]},
//               "message"?:{…}} --strict-json: OpenClaw's own tool names (the units of the server `alta` written with
//               the instance's own server, RenderInput.alta), the agents of its own instance it may send to (none
//               when its chart allows no multi tool), and for an agent of a space that writes on a channel, no message
//               to another conversation (`message.crossContext`)
//            4b. openclaw config set agents.entries.<agent>.subagents {"allowAgents":[…]} --strict-json: itself and the
//               agents of its own instance (itself only without a multi tool), so a `defaults` value never widens it
//            4c. openclaw config set agents.entries.<agent>.tts {"auto":"always",…} --strict-json with RenderInput.voice:
//               its final answers are said aloud by that program (OpenClaw's speech provider of type command,
//               docs/tools/tts/configuration.md), and arrive as a voice note where the channel has one. Without a voice,
//               the setting an earlier revision wrote is unset
//            5. each automation of the input, created OFF (only a part's automation.enable turns it on): openclaw
//               cron add --name <title> --declaration-key <key> --agent <agent> (--cron <expr> [--tz <zone>] | --every
//               <duration>) --message <its text> --session isolated --no-deliver --disabled --json (a second add with
//               the same key reconciles the job: never two)
//   undo     (archive) 1. the workspace is copied (plain fs code, links kept as links) into the folder of the archive
//               the input names (RemoveInput.archive: the archive of the instance being removed), else
//               ~/.local/share/archive/<date>/openclaw/, as workspace-<agent>.<time>/; the copy must hold every file
//               of the workspace, or nothing else runs
//            2. openclaw agents delete <agent> --force --json: OpenClaw takes the agent out of its config and itself
//               deletes the workspace, the agent's state and its conversations (<home>/agents/<agent>/), moving them to
//               the system Trash when there is one (docs/cli/agents.md of OpenClaw); it may leave
//               <home>/agents/<agent>/ empty
//            3. that folder is removed only when it is a folder of <home>/agents/ and empty; anything else stays
//            The run ends well only when the copy is in the archive and OpenClaw no longer lists the agent.
//   archive  the same as the undo of create, as a step of its own (a chart's removal)
//   locate   runtime: { home, profile? }; with an agent, home = work = <home>/workspace-<agent>/ (main:
//            <home>/workspace/); files: the files present in it
//
// The flags of `agents add` and `agents delete` and the `tools` path were read in the help, not yet run on a real
// machine. Never `main` (the Daemon is not a chart's), except with `main: true` below. Proof: the check `agent { id }`.
//
// `main: true` (RFC 0032; agent `main`): the agent of a chart is the runtime's own main agent. create copies the
// input's skills into <home>/workspace/skills/<id>/ (a folder already there moves to the archive first) and adds its
// automations for `main` (cron add --agent main …, created off); it runs no `agents add`, no `set-identity`, no
// `config set`: the main agent's config is left byte for byte. Its undo and archive move exactly those skill folders to
// the archive and remove those automations (openclaw cron rm <id> --json, the job found by its declaration key); the
// main agent stays.
//
// `host` (alta-plugin-0.1 §8): the same for another agent already there, the one chosen for a plugin installed alone. Its
// skills go into that agent's workspace, and the agent's tools are written again with the plugin's (create) or without
// them (undo, archive), when its chart limits its tools; nothing else of it is written.
//
// OpenClaw's limits (read in its source, 2026.11.1 to 2026.12.10): an agent id is 1 to 64 of a-z 0-9 _ -, and `agents
// add` silently rewrites any other (lower case, a run of other characters becomes -, cut at 64), saying nothing with
// --json; `openclaw` and `crestodian` are its own. So the adapter takes only `^[a-z][a-z0-9-]{0,63}$`, never one of
// those two, and fails when `agents add` answers another `agentId` than the one asked. An MCP tool is
// `<server>__<tool>`: OpenClaw cuts the server's part to 30 characters and the whole name to 64, and matches its tool
// policy on the cut name, so a longer unit is refused rather than written (it would match nothing).

import { randomBytes } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from "node:fs";
import { cp, mkdir, readFile, rename, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { HOME } from "../../../server/lib/paths.mjs";
import { altaUnits, multiTools, nativeLists } from "../../lib/tools.mjs";
import { holdsFolder } from "../../lib/folder.mjs";
import { locateRuntime, runtimeHome } from "../../lib/home.mjs";
import { oc, ocJson, say, setting, shown, why } from "../lib/oc.mjs";
import { manifest } from "../lib/manifest.mjs";
import { core } from "../../../server/lib/core.mjs";

const N = await core("charts/needs.ts");

export const AGENT = /^[a-z][a-z0-9-]{0,63}$/;
/** The agent ids OpenClaw keeps for itself (`agents add` refuses them). */
export const RESERVED = ["openclaw", "crestodian"];
/** OpenClaw's cut of an MCP tool's name: the server's part, and the whole `<server>__<tool>`. */
export const MCP_SERVER_MAX = 30, MCP_TOOL_MAX = 64;
const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
/** A render mark left in a text (no value for it): `{{name}}`. */
const MARK = /\{\{([a-z_]+)\}\}/g;
export const workspace = agent => join(runtimeHome(manifest).home, `workspace-${agent}`);
/** The workspace as a plan card shows it (`~/…`). */
const shownWorkspace = agent => `${runtimeHome(manifest).shown}/workspace-${agent}`;
/** OpenClaw's own folder of an agent (its state, its conversations): <home>/agents/<agent>/. */
export const agentFolder = agent => join(runtimeHome(manifest).home, "agents", agent);
const shownAgentFolder = agent => `${runtimeHome(manifest).shown}/agents/${agent}`;
const addArgs = (agent, dir, model) => ["agents", "add", agent, "--workspace", dir, ...(model ? ["--model", model] : []), "--non-interactive", "--json"];
const identityArgs = (agent, name) => ["agents", "set-identity", "--agent", agent, "--name", name, "--json"];
const toolsArgs = (agent, tools) => ["config", "set", `agents.entries.${agent}.tools`, JSON.stringify(tools), "--strict-json"];
const deleteArgs = agent => ["agents", "delete", agent, "--force", "--json"];

function validate(a) {
  const p = Object.keys(a ?? {}).filter(k => !["chart", "agent", "main", "host"].includes(k)).map(k => `unknown argument ${k}`);
  if (a?.main !== undefined && a.main !== true) p.push("main: true, or left out");
  if (a?.host !== undefined && (typeof a.host !== "string" || !AGENT.test(a.host) || a.host === "main" || a.main !== undefined)) p.push("host: the runtime name of another agent than main, without main");
  if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: a lowercase id");
  else if (a.agent === "main" && a.main !== true) p.push("agent: main is the runtime's own main agent, never a chart's");
  else if (RESERVED.includes(a.agent)) p.push(`agent: ${a.agent} is a name OpenClaw keeps for itself`);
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

/**
 * The model the agent is given: `{ model }`, null for OpenClaw's default. With `modelDefault` the default OpenClaw is set
 * on wins when it is of the same provider: the agent then has no model of its own, and follows that setting later too.
 * `{ error }` when OpenClaw does not say its default: a model is never written over a setting that was not read.
 */
async function wantedModel(a, signal) {
  const model = modelOf(a);
  if (!model || a.modelDefault !== true) return { model };
  const r = await ocJson(["models", "status", "--json"], { signal, timeout: 20000 });
  if (!r.ok || !r.json || typeof r.json !== "object") return { model, error: "openclaw models status did not answer" };
  return { model: N.sameMind(r.json.resolvedDefault ?? r.json.defaultModel, model) ? null : model };
}
/**
 * An agent already in OpenClaw thinks with the model it is given now: written when it has another, taken away when it
 * follows OpenClaw's default. An input that names no model leaves the agent's as it is. The error, or null.
 */
async function setModel(a, model, signal) {
  if (!modelOf(a)) return null;
  const path = `agents.entries.${a.agent}.model`;
  const r = await ocJson(["config", "get", path, "--json"], { signal, timeout: 20000 });
  const now = r.ok ? (typeof r.json === "string" ? r.json : r.json?.primary ?? null) : null;
  if (now === model) return null;
  const w = await oc(model ? ["config", "set", path, JSON.stringify(model), "--strict-json"] : ["config", "unset", path], { signal, timeout: 30000 });
  return w.ok ? null : why(w, "the agent's model was not set");
}

/** Moves a workspace to today's archive; the path it went to. */
async function archiveWorkspace(dir, agent) {
  const slot = archiveSlot();
  await mkdir(slot.dir, { recursive: true, mode: 0o700 });
  const to = join(slot.dir, `workspace-${agent}.${slot.stamp}`);
  try { await rename(dir, to); } catch { await cp(dir, to, { recursive: true, errorOnExist: true }); await rename(dir, `${to}.moved`); }
  return to;
}

/** What the last render gave each agent, in OpenClaw's home beside the labels: { <agent>: { files: [path], skills: [id] } }. */
const givenPath = () => join(runtimeHome(manifest).home, "alta-files.json");
function readGiven() {
  try { const x = JSON.parse(readFileSync(givenPath(), "utf8")); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch { return {}; }
}
/** Keeps what `agent` was given (null: the agent is gone). */
async function writeGiven(agent, given) {
  const { [agent]: was, ...rest } = readGiven();
  if (!given && !was) return;
  const tmp = `${givenPath()}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify(given ? { ...rest, [agent]: given } : rest, null, 2) + "\n", { mode: 0o600 });
  await rename(tmp, givenPath());
}

const statOf = p => { try { return lstatSync(p); } catch { return null; } };
const holdsText = (p, text) => { try { return lstatSync(p).isFile() && readFileSync(p, "utf8") === text; } catch { return false; } };

/**
 * Makes room in the workspace of an agent already there for what the chart gives it now: the chart's files and skills
 * that differ, and those the last render gave that this one does not, move to today's archive; all the rest, which the
 * agent wrote, stays. A link the agent put on the way is moved too, never written through. The folder of the archive,
 * or null when nothing moved.
 */
async function makeRoom(dir, a, skills) {
  const slot = archiveSlot(), to = join(slot.dir, `workspace-${a.agent}.${slot.stamp}`);
  let moved = false;
  const put = async rel => {
    const dest = join(to, rel);
    await mkdir(dirname(dest), { recursive: true, mode: 0o700 });
    try { await rename(join(dir, rel), dest); }
    catch { await cp(join(dir, rel), dest, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true }); await rm(join(dir, rel), { recursive: true }); }
    moved = true;
  };
  /** Moves what is at `rel`, or the first thing on its way that is not a folder, unless `same` says it stays. */
  const clear = async (rel, same) => {
    const parts = rel.split("/").filter(x => x && x !== ".");
    for (let n = 1; n <= parts.length; n++) {
      const at = parts.slice(0, n).join("/"), st = statOf(join(dir, at));
      if (!st) return;
      if (n < parts.length ? !st.isDirectory() : !same(join(dir, at))) return put(at);
    }
  };
  const was = readGiven()[a.agent];
  const texts = new Map(a.files.filter(f => inside(dir, f.path) && typeof f.text === "string").map(f => [f.path, f.text]));
  const ids = new Map(skills.map(k => [k.id, k.dir]));
  const gone = () => false;
  for (const rel of Array.isArray(was?.files) ? was.files : []) if (typeof rel === "string" && inside(dir, rel) && !texts.has(rel)) await clear(rel, gone);
  for (const id of Array.isArray(was?.skills) ? was.skills : []) if (typeof id === "string" && SKILL.test(id) && !ids.has(id)) await clear(`skills/${id}`, gone);
  for (const [rel, text] of texts) await clear(rel, p => holdsText(p, text));
  for (const [id, from] of ids) await clear(`skills/${id}`, p => !!statOf(p)?.isDirectory() && holdsFolder(from, p));
  return moved ? to : null;
}

/** The number of files under `dir` (links counted as files, never followed). */
export function countFiles(dir) {
  let n = 0;
  const walk = d => {
    let names;
    try { names = readdirSync(d); } catch { return; }
    for (const name of names) {
      const p = join(d, name);
      let st;
      try { st = lstatSync(p); } catch { continue; }
      if (st.isDirectory()) walk(p); else n++;
    }
  };
  walk(dir);
  return n;
}

/**
 * Copies a workspace into `folder` (absolute) as workspace-<agent>.<time>/, links kept as links: { to, files } once
 * the copy holds as many files as the workspace, else { error }. The workspace itself is left as it is.
 */
async function copyWorkspace(dir, agent, folder) {
  const files = countFiles(dir);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const to = join(folder, `workspace-${agent}.${archiveSlot().stamp}`);
  await cp(dir, to, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true });
  const got = countFiles(to);
  return got >= files ? { to, files: got } : { error: `the copy in the archive holds ${got} of the workspace's ${files} files` };
}

/** Removes <home>/agents/<agent>/ when it and <home>/agents/ are folders (not links) and it is empty: "removed", "kept" or "none". */
async function dropEmptyAgentFolder(agent) {
  const d = agentFolder(agent), root = dirname(d);
  let st;
  try { st = lstatSync(d); } catch { return "none"; }
  if (!st.isDirectory()) return "kept";
  try { if (!lstatSync(root).isDirectory()) return "kept"; } catch { return "kept"; }   // <home>/agents itself, never through a link
  try { if (readdirSync(d).length) return "kept"; await rmdir(d); return "removed"; } catch { return "kept"; }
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

/**
 * Copies a skill's folder to `to`. OpenClaw knows a skill by the `name` of its SKILL.md: when the skill has another
 * name here (two plugins brought the same one, alta-chart §10b), the copy says that name.
 */
async function copySkill(k, to) {
  await mkdir(dirname(to), { recursive: true, mode: 0o700 });
  await cp(k.dir, to, { recursive: true, dereference: false, filter: src => !lstatSync(src).isSymbolicLink() });
  const file = join(to, "SKILL.md"), text = await readFile(file, "utf8");
  const named = text.replace(/^(---\r?\n(?:(?!---\s*$).*\n)*?name:[ \t]*)[^\r\n]*/m, `$1${k.id}`);
  if (named !== text) await writeFile(file, named);
}

/** Copies the agent's own skills into `dir`/skills/<id>/; the ids copied. */
async function writeSkills(skills, dir) {
  const done = [];
  for (const k of skills) {
    if (!existsSync(join(k.dir, "SKILL.md"))) continue;
    const to = join(dir, "skills", k.id);
    await copySkill(k, to);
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

/**
 * OpenClaw's own tool lists of an input's Alta tools (the manifest's map), the units of the server `alta` written with
 * the instance's own Alta server (`alta`, RenderInput.alta), so an agent's switches name its own instance's server only.
 */
export function toolsOf(tools, alta) {
  const { allow, deny } = nativeLists(tools, manifest);
  return { allow: altaUnits(allow, manifest, alta), deny: altaUnits(deny, manifest, alta) };
}

/** The MCP units OpenClaw would cut (a server's part over 30, a name over 64): they would match nothing. */
export function unitProblems(units) {
  const out = [];
  for (const u of units) {
    const i = u.indexOf("__");
    if (i < 0) continue;
    if (i > MCP_SERVER_MAX) out.push(`${u}: the server's part is longer than ${MCP_SERVER_MAX} characters`);
    else if (u.length > MCP_TOOL_MAX) out.push(`${u}: longer than ${MCP_TOOL_MAX} characters`);
  }
  return out;
}

const MULTI = new Set(multiTools());
/**
 * What OpenClaw keeps of one agent at agent.render, beside its files (RFC 0020 §6, RFC 0023 §10):
 *   tools      { allow, deny } when the input has `tools`; `agentToAgent.send`, the runtime names of the other agents
 *              of its own instance (`instanceAgents`) when its chart allows a multi tool (or gives no tools at all),
 *              else []: never an agent of another instance, so a send across spaces is refused; and for an agent of
 *              a space (`owner.space`) that may write on a channel, `message.crossContext` off, so it writes only in
 *              the conversation it is in; and `fs.workspaceOnly` for an agent whose chart gives tools without
 *              `shell.run`: its file tools stay in its own folder, or in the folder its turn is given (`send`'s `dir`).
 *              With `shell.run` it would hold nothing: its programs open any file of the account
 *   subagents  { allowAgents }: itself, and the other agents of its instance when it may start or spawn one
 * Written for every agent, so that OpenClaw's own default (any agent reaches any other) never applies to a chart's.
 */
export function agentConfig(a) {
  const self = String(a.agent);
  const others = [...new Set((Array.isArray(a.instanceAgents) ? a.instanceAgents : []).filter(x => typeof x === "string" && AGENT.test(x) && x !== self))];
  const denied = new Set(Array.isArray(a.tools?.deny) ? a.tools.deny : []);
  const allowed = a.tools ? new Set((Array.isArray(a.tools.allow) ? a.tools.allow : []).filter(t => !denied.has(t))) : null;
  const may = t => (allowed ? allowed.has(t) : true);
  const multi = allowed ? [...allowed].some(t => MULTI.has(t)) : true;
  /** @type {{ allow?: string[], deny?: string[] }} */
  const lists = a.tools ? toolsOf(a.tools, a.alta) : {};
  const inside = !!allowed && !may("shell.run");
  const quiet = typeof a.owner?.space === "string" && a.owner.space && may("channel.send");
  return {
    tools: { ...lists, ...(inside ? { fs: { workspaceOnly: true } } : {}), agentToAgent: { send: multi ? others : [] }, ...(quiet ? { message: { crossContext: { allowWithinProvider: false, allowAcrossProviders: false } } } : {}) },
    subagents: { allowAgents: [self, ...(may("agent.spawn") || may("agent.start") ? others : [])] },
  };
}
/**
 * The `agents.entries.<agent>.tts` of an agent that answers aloud, from RenderInput.voice. OpenClaw hands the text on
 * standard input when no argument holds it, and splits `command` on spaces outside quotes. The text waits
 * for the voice: past this time OpenClaw sends the text alone.
 */
const VOICE_MS = 180_000;
export const voiceConfig = v => ({ auto: "always", mode: "final", provider: "tts-local-cli",
  providers: { "tts-local-cli": { command: JSON.stringify(v.program), args: [...v.args, "-", "{{OutputPath}}"], outputFormat: "wav", timeoutMs: VOICE_MS } } });
const voicePath = agent => `agents.entries.${agent}.tts`;
const voiceArgs = (agent, v) => ["config", "set", voicePath(agent), JSON.stringify(voiceConfig(v)), "--strict-json"];
const subagentsArgs = (agent, sub) => ["config", "set", `agents.entries.${agent}.subagents`, JSON.stringify(sub), "--strict-json"];

/**
 * The verb `locate`: where OpenClaw keeps its state (`runtime`: its home and profile) and, with an agent, the agent's one
 * folder (its home and its work) and the files present in it.
 */
export function locate(i, ctx = {}) {
  const runtime = locateRuntime(manifest, ctx);
  if (i?.agent === undefined) return { runtime };
  const agent = String(i.agent);
  if (!AGENT.test(agent)) return { error: "agent: a lowercase id, 64 characters at most" };
  const dir = agent === "main" ? join(runtime.home, "workspace") : join(runtime.home, `workspace-${agent}`);
  const files = [];
  const walk = (d, depth) => {
    let names;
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

/**
 * The undo of agent.create, and agent.archive: the workspace copied into the archive (`a.archive.dir`, else the
 * runtime's own folder of today's archive), then the agent deleted by OpenClaw, then its folder of state removed when
 * OpenClaw left it empty. Ends well only when the copy holds the workspace and OpenClaw no longer lists the agent.
 * @param {any} a
 * @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
async function remove(a, { signal, log } = {}) {
  const dir = workspace(a.agent);
  let archived = null;
  if (existsSync(dir)) {
    const c = await copyWorkspace(dir, a.agent, a.archive?.dir ?? archiveSlot().dir);
    if (c.error) return { ok: false, error: `${c.error}: the agent was not deleted` };
    archived = c.to;
    log?.(`workspace copied to the archive (${c.files} files)`);
  }
  const listed = await agentListed(a.agent, signal);
  if (listed === null) return { ok: false, error: "openclaw agents list did not answer: the agent was not deleted", ...(archived ? { archived } : {}) };
  if (listed) {
    const r = await oc(deleteArgs(a.agent), { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, "openclaw agents delete failed"), ...(archived ? { archived } : {}) };
    if ((await agentListed(a.agent, signal)) !== false) return { ok: false, error: "OpenClaw still lists the agent", ...(archived ? { archived } : {}) };
    log?.(`agent ${a.agent} deleted by OpenClaw`);
  }
  if (existsSync(dir)) log?.("OpenClaw left the workspace where it was: it stays there, and its copy is in the archive");
  await writeGiven(a.agent, null);
  const folder = await dropEmptyAgentFolder(a.agent);
  if (folder === "removed") log?.("the agent's empty folder of OpenClaw's state was removed");
  if (folder === "kept") log?.("the agent's folder of OpenClaw's state is not empty: it stays");
  return { ok: true, ...(archived ? { archived } : {}) };
}

// ---------------------------------------------------------------- the main agent's work (RFC 0032)

const skillHome = agent => (agent === "main" ? "workspace" : `workspace-${agent}`);
const givenSkillDir = (agent, id) => join(runtimeHome(manifest).home, skillHome(agent), "skills", id);
const shownGivenSkill = (agent, id) => `${runtimeHome(manifest).shown}/${skillHome(agent)}/skills/${id}/`;
/** An agent already there, given the work of a plugin installed alone (RenderInput.host): never the main one. */
const isHost = a => !!a?.host && typeof a.host === "object";
const isGiven = a => a?.main === true || isHost(a);
const givenProblem = a => (typeof a.error === "string" ? a.error : isHost(a) === (a.agent === "main") ? "main: true goes with the agent main, host with another one" : null);
/** The tools of the agent `a.host`, with the plugin's (`a.tools`) or without: written only when a chart limits them. */
async function writeHostTools(a, units, signal) {
  if (!isHost(a) || !a.host.tools) return null;
  const config = agentConfig({ ...a.host, agent: a.agent, tools: { allow: [...new Set([...(a.host.tools.allow ?? []), ...units])], deny: a.host.tools.deny ?? [] } });
  const long = unitProblems(config.tools.allow ?? []);
  if (long.length) return long.join("; ");
  const r = await oc(toolsArgs(a.agent, config.tools), { signal, timeout: 30000 });
  return r.ok ? null : why(r, "the agent's tools were not set");
}
const KEY = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const keysOf = a => (Array.isArray(a?.automations) ? a.automations.map(x => (typeof x === "string" ? x : x?.key)) : []).filter(k => typeof k === "string" && KEY.test(k));
const skillIdsOf = a => (Array.isArray(a?.skills) ? a.skills.map(x => (typeof x === "string" ? x : x?.id)) : []).filter(k => typeof k === "string" && SKILL.test(k));

/** The jobs of OpenClaw by declaration key, or null when it did not answer. */
async function jobsByKey(signal) {
  const r = await ocJson(["cron", "list", "--all", "--json"], { signal, timeout: 40000 });
  const jobs = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.jobs) ? r.json.jobs : null;
  return r.ok && jobs ? new Map(jobs.filter(j => typeof j?.declarationKey === "string").map(j => [j.declarationKey, j])) : null;
}

/**
 * Gives the main agent the skills and automations of the input; nothing else of it is written.
 * @param {any} a
 * @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
async function giveWork(a, { signal, log, keep } = {}) {
  const listed = isHost(a) ? await agentListed(a.agent, signal) : true;
  const wrong = givenProblem(a) ?? (listed === null ? "openclaw agents list did not answer" : !listed ? `OpenClaw has no agent ${a.agent}` : null);
  if (wrong) return { ok: false, error: wrong };
  const moved = [];
  for (const k of skillsOf(a)) {
    if (!existsSync(join(k.dir, "SKILL.md"))) continue;
    const to = givenSkillDir(a.agent, k.id);
    if (existsSync(to)) { const slot = archiveSlot(); await mkdir(slot.dir, { recursive: true, mode: 0o700 }); const was = join(slot.dir, `skill-${k.id}.${slot.stamp}`); await rename(to, was); moved.push(was); }
    await copySkill(k, to);
    log?.(`skill ${k.id} given to the agent ${a.agent}`);
  }
  if (moved.length) keep?.({ archived: moved });
  const failed = await writeHostTools(a, a.tools?.allow ?? [], signal);
  if (failed) return { ok: false, error: failed };
  for (const au of a.automations ?? []) {
    const argv = cronArgs("main", au);
    if (!argv) { log?.(`automation ${au.key}: its schedule is not created by the game`); continue; }
    const r = await oc(argv, { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, `the automation ${au.key} was not created`) };
    log?.(`automation ${au.key} created for the main agent, off`);
  }
  return { ok: true };
}

/**
 * Takes back from the main agent the skills (to the archive) and automations of the input; the main agent stays.
 * @param {any} a
 * @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
async function takeWork(a, { signal, log } = {}) {
  const wrong = givenProblem({ ...a, error: undefined });
  if (wrong) return { ok: false, error: wrong };
  const folder = a.archive?.dir ?? archiveSlot().dir;
  const archived = [];
  for (const id of skillIdsOf(a)) {
    const dir = givenSkillDir(a.agent, id);
    if (!existsSync(dir)) continue;
    await mkdir(folder, { recursive: true, mode: 0o700 });
    const to = join(folder, `skill-${id}.${archiveSlot().stamp}`);
    try { await rename(dir, to); } catch { await cp(dir, to, { recursive: true, errorOnExist: true, verbatimSymlinks: true }); await rename(dir, `${to}.moved`); }
    archived.push(to);
    log?.(`skill ${id} taken back from the agent ${a.agent}, kept in the archive`);
  }
  const failed = await writeHostTools(a, [], signal);
  if (failed) return { ok: false, error: failed, ...(archived.length ? { archived } : {}) };
  const keys = keysOf(a);
  if (keys.length) {
    const jobs = await jobsByKey(signal);
    if (!jobs) return { ok: false, error: "openclaw cron list did not answer: the automations stay", ...(archived.length ? { archived } : {}) };
    for (const key of keys) {
      const job = jobs.get(key);
      if (!job) continue;
      const r = await oc(["cron", "rm", String(job.id), "--json"], { signal, timeout: 40000 });
      if (!r.ok) return { ok: false, error: why(r, `the automation ${key} was not removed`), ...(archived.length ? { archived } : {}) };
      log?.(`automation ${key} removed`);
    }
  }
  return { ok: true, ...(archived.length ? { archived } : {}) };
}

/** The card of the main agent's work given (create) or taken back (archive). */
function givenCard(a, give) {
  const skills = give ? skillsOf(a).map(k => k.id) : skillIdsOf(a);
  const autos = give ? (a.automations ?? []).map(x => x?.key).filter(Boolean) : keysOf(a);
  const host = isHost(a), called = l => a.host?.name?.[l] ?? a.agent, who = host ? { en: `the agent ${called("en")}`, fr: `l'agent ${called("fr")}` } : { en: "the main agent", fr: "l'agent principal" };
  const The = { en: `T${who.en.slice(1)}`, fr: `L${who.fr.slice(1)}` }, of = host ? `de l'agent ${called("fr")}` : "de l'agent principal";
  const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
  const listEn = `${n(skills.length, "skill", "skills")}${autos.length ? ` and ${n(autos.length, "automation", "automations")}` : ""}${host ? " and its tools" : ""}`;
  const listFr = `${n(skills.length, "compétence", "compétences")}${autos.length ? ` et ${n(autos.length, "automatisation", "automatisations")}` : ""}${host ? " et ses outils" : ""}`;
  const at = a.archive?.shown ?? "~/.local/share/archive/<date>/openclaw";
  const command = host ? (a.host.tools ? `openclaw config set agents.entries.${a.agent}.tools …` : "") : autos.length && give ? shown(cronArgs("main", a.automations[0]) ?? []) : "";
  const writes = [...skills.map(id => shownGivenSkill(a.agent, id)), ...(autos.length ? ["OpenClaw's automations"] : []), ...(host && a.host.tools ? [`the tools of ${a.agent}, in OpenClaw's settings`] : [])];
  return give ? {
    summary: `Give ${who.en} the work of ${a.chart ?? "a chart"}`,
    title: say(`Give ${who.en} its work`, `Donner son travail à ${who.fr}`),
    body: say(`${The.en} gets ${listEn}${autos.length ? " (created off)" : ""}. Nothing else of it changes: its files, its model, its name${host ? "" : ", its tools"} and its conversations stay as they are.`,
      `${The.fr} reçoit ${listFr}${autos.length ? " (créées désactivées)" : ""}. Rien d'autre ne change : ses fichiers, son modèle, son nom${host ? "" : ", ses outils"} et ses conversations restent tels quels.`),
    command, writes,
    reversible: true,
    undo: { how: "archive", text: say(`Turning it off puts these skills in the archive${autos.length ? " and removes these automations" : ""}; ${who.en} stays.`, `Le désactiver range ces compétences aux archives${autos.length ? " et retire ces automatisations" : ""} ; ${who.fr} reste.`) },
    ...(a.error ? { blocked: say(`Not possible: ${a.error}.`, `Pas possible : ${a.error}.`) } : {}),
  } : {
    summary: `Take the work of ${a.chart ?? "a chart"} back from ${who.en}`,
    title: say(`Take its work back from ${who.en}`, `Reprendre son travail à ${who.fr}`),
    body: say(`${listEn} leave ${who.en}: the skills go to the archive (${at})${autos.length ? ", the automations are removed" : ""}. ${The.en}, its files, its name and its conversations stay.`,
      `${listFr} quittent ${who.fr} : les compétences vont aux archives (${at})${autos.length ? ", les automatisations sont retirées" : ""}. Les fichiers, le nom et les conversations ${of} restent.`),
    command, writes,
    reversible: false,
    undo: { how: "none", text: say("Turning it on again gives the work back.", "Le réactiver redonne le travail.") },
  };
}

const create = {
  id: "agent.create",
  validate,
  async probe(a) {
    if (isGiven(a)) return { main: true, ...(typeof a.error === "string" ? { error: a.error } : {}), skills: skillsOf(a).length };
    const error = errorOf(a);
    const units = error ? [] : unitProblems(Object.values(agentConfig(a).tools).filter(Array.isArray).flat());
    return { ...(error ? { error } : units.length ? { error: units.join("; ") } : { name: a.name, model: (await wantedModel(a)).model, files: a.files.length, skills: skillsOf(a).length }),
      listed: await agentListed(a.agent), workspace: existsSync(workspace(a.agent)) };
  },
  plan(a, probe) {
    if (isGiven(a)) return givenCard(a, true);
    const name = probe?.name?.en ?? a.agent;
    return {
      summary: `Create the agent ${a.agent}`,
      title: say(`Create the agent ${probe?.name?.en ?? a.agent}`, `Créer l'agent ${probe?.name?.fr ?? a.agent}`),
      body: say(
        `Its ${probe?.files ?? 0} text files${probe?.skills ? ` and ${probe.skills} skills` : ""} go into its own folder, then OpenClaw adds the agent with the tools its chart allows.${probe?.workspace ? (probe.listed ? " What the agent wrote there, its memory and its notes, stays; the chart's files and skills that change go to the archive first." : " The folder already there goes to the archive first.") : ""}`,
        `Ses ${probe?.files ?? 0} fichiers texte${probe?.skills ? ` et ${probe.skills} compétences` : ""} vont dans son propre dossier, puis OpenClaw ajoute l'agent avec les outils que son chart permet.${probe?.workspace ? (probe.listed ? " Ce que l'agent y a écrit, sa mémoire et ses notes, reste ; les fichiers et compétences du chart qui changent partent d'abord aux archives." : " Le dossier déjà là part d'abord aux archives.") : ""}`),
      command: shown(addArgs(a.agent, shownWorkspace(a.agent), probe?.model)),
      writes: [`${shownWorkspace(a.agent)}/`, "OpenClaw's list of agents"],
      reversible: true,
      undo: { how: "archive", text: say("Removing it copies its folder to the archive, then OpenClaw deletes the agent, its folder and its conversations.", "Le retirer copie son dossier aux archives, puis OpenClaw efface l'agent, son dossier et ses conversations.") },
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
      ...(probe?.listed && !probe?.error ? { note: say(`${name} is already in OpenClaw: its files are written again.`, `${name} est déjà dans OpenClaw : ses fichiers sont réécrits.`) } : {}),
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log, keep } = {}) {
    const error = errorOf(a);
    if (error) return { ok: false, error };
    if (isGiven(a)) return giveWork(a, { signal, log, keep });
    const config = agentConfig(a);
    const units = unitProblems([...(config.tools.allow ?? []), ...(config.tools.deny ?? [])]);
    if (units.length) return { ok: false, error: units.join("; ") };
    const listed = await agentListed(a.agent, signal);
    if (listed === null) return { ok: false, error: "openclaw agents list did not answer" };
    const dir = workspace(a.agent), given = skillsOf(a).filter(k => existsSync(join(k.dir, "SKILL.md")));
    // An agent already there keeps what it wrote: its memory is not the chart's.
    const archived = !existsSync(dir) ? null : listed ? await makeRoom(dir, a, given) : await archiveWorkspace(dir, a.agent);
    keep?.({ archived });
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const left = await writeFiles(a.files, dir);
    if (left.length) log?.(`render marks left as they are: ${left.join(", ")}`);
    const skills = await writeSkills(given, dir);
    if (skills.length) log?.(`skills copied: ${skills.join(", ")}`);
    await writeGiven(a.agent, { files: a.files.map(f => f.path), skills });
    const added = !listed;
    const wanted = await wantedModel(a, signal);
    if (wanted.error) return { ok: false, error: wanted.error };
    if (!added) { const e = await setModel(a, wanted.model, signal); if (e) return { ok: false, error: e }; }
    if (added) {
      const r = await ocJson(addArgs(a.agent, dir, wanted.model), { signal, timeout: 120000 });
      if (!r.ok) return { ok: false, error: why(r, "openclaw agents add failed") };
      // OpenClaw rewrites an id it does not take, in silence: the agent it added must be the one asked.
      const got = r.json?.agentId;
      if (typeof got === "string" && got !== a.agent) return { ok: false, error: `OpenClaw added the agent as ${got}, not ${a.agent}` };
    }
    const name = a.name?.en;
    if (name) { const r = await oc(identityArgs(a.agent, name), { signal, timeout: 30000 }); if (!r.ok) log?.("the name was not set"); }
    // OpenClaw writes in the workspace it is given (the Name line of IDENTITY.md, as it adds the agent): the chart's
    // texts are put back, so the files on the machine are those the release wrote (an upgrade reads them as not edited).
    await writeFiles(a.files, dir);
    /** @type {[string[], string][]} */
    const limits = [[toolsArgs(a.agent, config.tools), "the agent's tools were not set"], [subagentsArgs(a.agent, config.subagents), "the agents it may start were not set"]];
    for (const [args, said] of limits) {
      const r = await oc(args, { signal, timeout: 30000 });
      if (r.ok) continue;
      // An agent OpenClaw has just added never stays with OpenClaw's own default tools: it leaves again (also when the
      // run is cancelled, so without its signal).
      if (added) { const d = await oc(deleteArgs(a.agent), { timeout: 60000 }); log?.(d.ok ? "the agent was taken out of OpenClaw again" : `the agent stays in OpenClaw without its limits: ${shown(deleteArgs(a.agent))} removes it`); }
      return { ok: false, error: why(r, said) };
    }
    const spoke = a.voice || added ? null : await setting(voicePath(a.agent), signal);
    if (a.voice || spoke?.set) {
      const r = await oc(a.voice ? voiceArgs(a.agent, a.voice) : ["config", "unset", voicePath(a.agent)], { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "the agent's voice was not set") };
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
  undo: (a, ctx) => (isGiven(a) ? takeWork({ ...a, skills: skillIdsOf(a) }, ctx) : remove(a, ctx)),
};

const archive = {
  id: "agent.archive",
  validate,
  async probe(a) {
    if (isGiven(a)) return { main: true };
    const dir = workspace(a.agent), here = existsSync(dir);
    return { listed: await agentListed(a.agent), workspace: here, ...(here ? { files: countFiles(dir) } : {}), folder: existsSync(agentFolder(a.agent)) };
  },
  plan(a, probe) {
    if (isGiven(a)) return givenCard(a, false);
    const to = `${a.archive?.shown ?? `~/.local/share/archive/<date>/openclaw`}/workspace-${a.agent}.<time>/`;
    const ws = `${shownWorkspace(a.agent)}/`, state = `${shownAgentFolder(a.agent)}/`;
    const copy = probe?.workspace === false
      ? say(`It has no folder here (${ws}): nothing is copied.`, `Il n'a pas de dossier ici (${ws}) : rien n'est copié.`)
      : say(`1. Its folder ${ws} (${probe?.files ?? "its"} files: what the agent wrote there, notes, memory, files) is copied to ${to}`,
        `1. Son dossier ${ws} (${probe?.files ?? "ses"} fichiers : ce que l'agent y a écrit, notes, mémoire, fichiers) est copié dans ${to}`);
    return {
      summary: `Archive the agent ${a.agent}`,
      title: say(`Put the agent ${a.agent} away`, `Ranger l'agent ${a.agent}`),
      body: say(
        `${copy.en} 2. Then OpenClaw deletes the agent: it leaves OpenClaw's list, and OpenClaw deletes its folder ${ws}, its state and its conversations (${state}), moving them to the system Trash when there is one. 3. The folder ${state}, if OpenClaw leaves it empty, is removed; if anything is left in it, it stays. The step ends well only once the copy is in the archive and OpenClaw no longer lists the agent.`,
        `${copy.fr} 2. Puis OpenClaw efface l'agent : il sort de la liste d'OpenClaw, et OpenClaw efface son dossier ${ws}, son état et ses conversations (${state}), en les mettant à la corbeille du système quand il y en a une. 3. Le dossier ${state}, si OpenClaw le laisse vide, est retiré ; s'il y reste quelque chose, il est gardé. L'étape ne se finit bien qu'une fois la copie aux archives et l'agent absent de la liste d'OpenClaw.`),
      command: shown(deleteArgs(a.agent)),
      writes: [to, ws, state, "OpenClaw's list of agents"],
      reversible: false,
      undo: { how: "none", text: say("The copy stays in the archive. Installing the chart again creates the agent anew with its chart's files; what it wrote is in the copy.", "La copie reste aux archives. Réinstaller le chart recrée l'agent avec les fichiers de son chart ; ce qu'il a écrit est dans la copie.") },
      ...(probe && !probe.listed && !probe.workspace ? { note: say("This agent is not here: nothing to do.", "Cet agent n'est pas là : rien à faire.") } : {}),
    };
  },
  run: (a, ctx) => (isGiven(a) ? takeWork(a, ctx) : remove(a, ctx)),
};

export default { ids: ["agent.create", "agent.archive"], byId: { "agent.create": create, "agent.archive": archive } };
