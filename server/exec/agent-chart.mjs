// Executors agent.create and agent.archive (docs/standards/alta-chart-0.1.md §9, §19): the agents of an installed
// Agent Chart. The chart is read from its release (server/lib/charts.mjs); its agent entry gives the text files, the
// model and the tools. Commands, from `openclaw agents --help` and `openclaw config --help` of OpenClaw 2026.12.2:
//
//   probe    openclaw agents list --json                                   is the agent there already
//   create   1. its text files are written into ~/.openclaw/workspace-<agent>/, `{{name}}` marks replaced by the
//               release's render values (a workspace already there is moved to the archive first, never deleted)
//            2. openclaw agents add <agent> --workspace <dir> [--model <id>] --non-interactive --json
//            3. openclaw agents set-identity --agent <agent> --name <name> --json
//            4. openclaw config set agents.entries.<agent>.tools {"allow":[…],"deny":[…]} --strict-json
//            5. each automation of the chart that runs this agent, created OFF (only a part's automation.enable turns
//               it on): openclaw cron add --name <title> --declaration-key <key> --agent <agent> (--cron <expr> [--tz
//               <zone>] | --every <duration>) --message <text of its message file> --session isolated --no-deliver
//               --disabled --json (a second add with the same key reconciles the job: never two)
//   undo     (archive) the workspace moves to ~/.local/share/archive/<date>/openclaw/, then
//            openclaw agents delete <agent> --force --json
//   archive  the same as the undo of create, as a step of its own (a chart's removal)
//
// The flags of `agents add` and `agents delete` and the `tools` path were read in the help, not yet run on a real
// machine. Never `main` (the Daemon is not a chart's). Proof: the check `agent { id }`.

import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { archiveSlot, CHART_ID, inside, installedChart } from "../lib/charts.mjs";
import { oc, ocJson, say, shown, why } from "./openclaw-read.mjs";

export const AGENT = /^[a-z][a-z0-9-]{0,31}$/;
const RENDER = /\{\{([a-z_]+)\}\}/g;
const workspace = agent => join(HOME, ".openclaw", `workspace-${agent}`);
const addArgs = (agent, dir, model) => ["agents", "add", agent, "--workspace", dir, ...(model ? ["--model", model] : []), "--non-interactive", "--json"];
const identityArgs = (agent, name) => ["agents", "set-identity", "--agent", agent, "--name", name, "--json"];
const toolsArgs = (agent, tools) => ["config", "set", `agents.entries.${agent}.tools`, JSON.stringify(tools), "--strict-json"];
const deleteArgs = agent => ["agents", "delete", agent, "--force", "--json"];

function validate(a) {
  const p = Object.keys(a ?? {}).filter(k => !["chart", "agent"].includes(k)).map(k => `unknown argument ${k}`);
  if (typeof a?.agent !== "string" || !AGENT.test(a.agent)) p.push("agent: a lowercase id");
  else if (a.agent === "main") p.push("agent: main is the Daemon, never a chart's");
  if (a?.chart !== undefined && (typeof a.chart !== "string" || !CHART_ID.test(a.chart))) p.push("chart: a chart id");
  return p;
}

/** Is `agent` in OpenClaw's list: true, false, or null when OpenClaw did not answer. */
export async function agentListed(agent, signal) {
  const r = await ocJson(["agents", "list", "--json"], { signal, timeout: 20000 });
  const list = Array.isArray(r.json) ? r.json : Array.isArray(r.json?.agents) ? r.json.agents : null;
  return r.ok && list ? list.some(x => x?.id === agent) : null;
}

/** The chart's agent entry, its folder and its release; or { error }. */
function agentOf(a) {
  if (!a.chart) return { error: "no chart named" };
  const c = installedChart(a.chart);
  if (!c) return { error: `the chart ${a.chart} is not installed` };
  const entry = (c.chart.agents ?? []).find(x => x?.id === a.agent);
  if (!entry) return { error: `the chart ${a.chart} has no agent ${a.agent}` };
  return { ...c, entry };
}

/** The model the agent asks for, from the release's values; null leaves OpenClaw's default. */
function modelOf(entry, values = {}) {
  const m = entry.model ?? {};
  if (typeof m.id === "string") return m.id;
  if (typeof m.from === "string" && m.from.startsWith("$")) { const v = values[m.from.slice(1)]; return typeof v === "string" && v ? v : null; }
  return null;
}

/** Moves a workspace to today's archive; the path it went to. */
async function archiveWorkspace(dir, agent) {
  const slot = archiveSlot("openclaw");
  await mkdir(slot.dir, { recursive: true, mode: 0o700 });
  const to = join(slot.dir, `workspace-${agent}.${slot.stamp}`);
  try { await rename(dir, to); } catch { await cp(dir, to, { recursive: true, errorOnExist: true }); await rename(dir, `${to}.moved`); }
  return to;
}

/**
 * The text files an agent of a chart gets in its workspace, as create writes them: `files` maps the path in the
 * workspace to its text, `{{name}}` marks replaced by `render` (a release's render values); `left` names the marks
 * that had no value (kept as they were). Read only. Also what server/lib/releases.mjs compares a workspace with.
 */
export function agentTexts(folder, entry, render) {
  const files = {};
  const left = new Set();
  for (const rel of entry?.files ?? []) {
    const src = inside(join(folder, "agents", entry.id), rel) ?? inside(folder, rel);
    if (!src || !existsSync(src)) continue;
    files[rel.replace(/^agents\/[^/]+\//, "")] = readFileSync(src, "utf8").replace(RENDER, (m, n) => (typeof render[n] === "string" ? render[n] : (left.add(n), m)));
  }
  return { files, left: [...left] };
}

/** Writes the agent's text files into `dir`, render marks replaced; the names of marks left as they were. */
async function writeFiles(c, dir) {
  const { files, left } = agentTexts(c.folder, c.entry, { home: HOME, ...(c.release.render ?? {}) });
  for (const [rel, text] of Object.entries(files)) {
    const to = inside(dir, rel);
    if (!to) continue;
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await writeFile(to, text, { mode: 0o600 });
  }
  return left;
}

/** `openclaw cron add …` for one automation of the chart (created off), or null for a schedule the game does not create. */
async function cronArgs(c, au) {
  const v = c.release.values ?? {};
  const val = x => (typeof x === "string" && x.startsWith("$") ? v[x.slice(1)] : x);
  const s = au.schedule ?? {};
  let when;
  if (typeof s.cron === "string") {
    const tz = s.tz === "owner" ? c.release.render?.timezone : s.tz;
    when = ["--cron", s.cron, ...(typeof tz === "string" && tz ? ["--tz", tz] : [])];
  } else if (s.daily !== undefined) {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(val(s.daily)));
    if (!m) return null;
    const tz = c.release.render?.timezone;
    when = ["--cron", `${Number(m[2])} ${Number(m[1])} * * *`, ...(typeof tz === "string" && tz ? ["--tz", tz] : [])];
  } else if (typeof s.every === "string") when = ["--every", s.every];
  else return null;
  const file = inside(c.folder, au.message);
  if (!file || !existsSync(file)) return null;
  const render = { home: HOME, ...(c.release.render ?? {}) };
  const message = (await readFile(file, "utf8")).replace(RENDER, (m, n) => (typeof render[n] === "string" ? render[n] : m)).trim().slice(0, 4000);
  return ["cron", "add", "--name", String(au.title?.en ?? au.key), "--declaration-key", au.key, "--agent", au.agent, ...when,
    "--message", message, "--session", "isolated", "--no-deliver", "--disabled", "--json"];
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
    const c = agentOf(a);
    return { ...(c.error ? { error: c.error } : { name: c.entry.name, model: modelOf(c.entry, c.release.values), files: (c.entry.files ?? []).length }),
      listed: await agentListed(a.agent), workspace: existsSync(workspace(a.agent)) };
  },
  plan(a, probe) {
    const name = probe?.name?.en ?? a.agent;
    return {
      summary: `Create the agent ${a.agent}`,
      title: say(`Create the agent ${probe?.name?.en ?? a.agent}`, `Créer l'agent ${probe?.name?.fr ?? a.agent}`),
      body: say(
        `Its ${probe?.files ?? 0} text files go into its own folder, then OpenClaw adds the agent with the tools its chart allows.${probe?.workspace ? " The folder already there goes to the archive first." : ""}`,
        `Ses ${probe?.files ?? 0} fichiers texte vont dans son propre dossier, puis OpenClaw ajoute l'agent avec les outils que son chart permet.${probe?.workspace ? " Le dossier déjà là part d'abord aux archives." : ""}`),
      command: shown(addArgs(a.agent, `~/.openclaw/workspace-${a.agent}`, probe?.model)),
      writes: [`~/.openclaw/workspace-${a.agent}/`, "OpenClaw's list of agents"],
      reversible: true,
      undo: { how: "archive", text: say("Removing it moves its folder to the archive and takes it out of OpenClaw's list.", "Le retirer déplace son dossier aux archives et le sort de la liste d'OpenClaw.") },
      ...(probe?.error ? { blocked: say(`Not possible: ${probe.error}.`, `Pas possible : ${probe.error}.`) } : {}),
      ...(probe?.listed && !probe?.error ? { note: say(`${name} is already in OpenClaw: its files are written again.`, `${name} est déjà dans OpenClaw : ses fichiers sont réécrits.`) } : {}),
    };
  },
  async run(a, { signal, log, keep } = {}) {
    const c = agentOf(a);
    if (c.error) return { ok: false, error: c.error };
    const dir = workspace(a.agent);
    const archived = existsSync(dir) ? await archiveWorkspace(dir, a.agent) : null;
    keep?.({ archived });
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const left = await writeFiles(c, dir);
    if (left.length) log?.(`render marks left as they are: ${left.join(", ")}`);
    if (!(await agentListed(a.agent, signal))) {
      const r = await oc(addArgs(a.agent, dir, modelOf(c.entry, c.release.values)), { signal, timeout: 120000 });
      if (!r.ok) return { ok: false, error: why(r, "openclaw agents add failed") };
    }
    const name = c.entry.name?.en;
    if (name) { const r = await oc(identityArgs(a.agent, name), { signal, timeout: 30000 }); if (!r.ok) log?.("the name was not set"); }
    const tools = c.entry.permissions?.tools;
    if (tools) {
      const r = await oc(toolsArgs(a.agent, { allow: tools.allow ?? [], deny: tools.deny ?? [] }), { signal, timeout: 30000 });
      if (!r.ok) return { ok: false, error: why(r, "the agent's tools were not set") };
    }
    for (const au of (c.chart.automations ?? []).filter(x => x?.agent === a.agent)) {
      const argv = await cronArgs(c, au);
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
      writes: [`~/.openclaw/workspace-${a.agent}/`, "OpenClaw's list of agents"],
      reversible: false,
      undo: { how: "none", text: say("Its folder stays in the archive: installing the chart again brings the agent back.", "Son dossier reste aux archives : réinstaller le chart ramène l'agent.") },
      ...(probe && !probe.listed && !probe.workspace ? { note: say("This agent is not here: nothing to do.", "Cet agent n'est pas là : rien à faire.") } : {}),
    };
  },
  run: (a, ctx) => remove(a, ctx),
};

export default { ids: ["agent.create", "agent.archive"], byId: { "agent.create": create, "agent.archive": archive } };
