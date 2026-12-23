// An Alta chart agent as a Hermes profile (docs/standards/alta-runtime-0.1.md §3: `agent.render` takes a `RenderInput`,
// `agent.remove`, `locate`). Everything comes in the input: the adapter never reads Alta's charts or releases, so it
// could run in another process. Seen on Hermes Agent v1.0.8 (runtimes/hermes/README.md):
//
//   an agent       a profile: ~/.hermes/profiles/<agent>/ (config.yaml, .env, SOUL.md, memories/, skills/, cron/).
//                  `hermes profile create <agent> --no-alias [--description <name>]`; --no-alias, or Hermes writes
//                  ~/.local/bin/<agent>, a command named after the agent.
//   its files      two folders (§3 `locate`): SOUL.md goes to the profile's home (Hermes' persona file); every other file
//                  to its working folder, <profile>/workspace/, which `terminal.cwd` and each cron job's --workdir point
//                  at, so Hermes reads AGENTS.md there as a context file. IDENTITY.md and other names are only files.
//                  The list of what was written is kept in <profile>/alta-files.json, for `locate`, with the
//                  model the chart gives, for a mind bound after the agent was made (bind).
//   its model      `model` → `hermes -p <agent> config set model.default <id>`; absent, the profile keeps the default
//                  profile's (bind mind).
//   its tools      Alta tools → Hermes toolsets (runtime.json `tools.map`) with translateTools (runtimes/lib/tools.mjs):
//                  every toolset that is not on goes in `agent.disabled_toolsets`, which Hermes subtracts last, in the
//                  CLI, the gateway and cron alike (a denial always wins). Toolsets no Alta tool maps to are always off.
//                  An allowed tool whose toolset is off is left out (narrowed), never widened. An MCP tool that is off
//                  goes to `mcp_servers.<server>.tools.exclude` when the profile has that server.
//   its skills     each `{ id, dir }` is copied to <profile>/skills/<id>/ (the CLI installs only hub ids and URLs); a
//                  skill already there goes to the archive first.
//   automations    `hermes -p <agent> cron create <schedule> <text> --name alta:<chart>:<key> --deliver local --paused
//                  --workdir <work> [--timezone <tz>]`: created off, as Alta's rule says. A job of that name already in
//                  the profile is edited, never doubled. <profile>/alta-jobs.json maps `<chart>:<key>` to the job id.
//                  The text is argv: Hermes has no prompt file for a job (it is the chart's text, never a secret).
//   remove         the profile's folder moves to ~/.local/share/archive/<date>/hermes/ (its jobs with it); the host
//                  gateway rescans the profiles and drops it. Never `hermes profile delete`.
//   its team       <profile>/alta-peers.json, the other agents of its instance (`instanceAgents`): the only ones the tool
//                  `agent_send` of Alta's plugin (lib/link.mjs) writes to. No other tool reaches another agent.
//   its label      the RenderInput's `owner` { chart, revision } → <profile>/alta-owner.json, for the agent, the jobs of
//                  its automations and its skills (lib/observe.mjs: Hermes has no field for it). A skill install with
//                  no `owner` labels nothing.

import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, readdir, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";
import { archiveSlot, CHART_ID, inside } from "../../../server/lib/charts.mjs";
import { holdsFolder } from "../../lib/folder.mjs";
import { altaUnits, translateTools } from "../../lib/tools.mjs";
import { agentHome, hermesHome, hm, pflag, profileHome, say, shown, why } from "./hm.mjs";
import { link, linkOf, peersDiffer, setPeers, skillAt } from "./link.mjs";
import { labelsDiffer, ownerOf, ownerProblem, writeLabels } from "./observe.mjs";

export const AGENT = /^[a-z][a-z0-9-]{0,31}$/;
const KEY = /^[a-z][a-z0-9-]{0,63}$/;
const SKILL = /^[a-z0-9][a-z0-9._-]{0,63}$/;
/** A skill of Hermes' own hub (`owner/repo/skill`), fetched by `hermes skills install`. */
const HUB = /^[A-Za-z0-9][\w.-]*(?:\/[\w.-]+){0,4}$/;
const hubName = id => id.split("/").pop();

/** Hermes' toolsets that give tools and that no Alta tool maps to: always off (toolsets.py of v1.0.8). */
export const UNMAPPED_TOOLSETS = ["connections", "discord", "discord_admin", "context_engine", "project", "desktop_ui", "catalog", "onboarding", "bot_room"];

/** The work folder of an agent (its AGENTS.md, its other files; the cwd of its terminal and its jobs). */
export const workOf = agent => join(agentHome(agent), "workspace");

/**
 * Alta tools → what the profile's config says. `disabled`: `agent.disabled_toolsets`; `mcpOff`: { server: [tool] }
 * to exclude; `narrowed`, `unenforceable` as translateTools says. `alta`: the instance's own Alta server
 * (RenderInput.alta): a unit of the server `alta` names it (altaUnits). Hermes keeps its MCP servers in each profile's
 * own config, so an agent reaches only the servers of its own profile, never another instance's.
 */
export function toolsFor(tools, manifest, alta) {
  const raw = translateTools(tools ?? { allow: [], deny: [] }, manifest);
  const t = { ...raw, on: altaUnits(raw.on, manifest, alta), off: altaUnits(raw.off, manifest, alta) };
  const mcp = String(manifest?.tools?.mcp ?? "");
  const isMcp = u => mcp && u.startsWith(mcp.split("{server}")[0]);
  const disabled = [...new Set([...t.off.filter(u => !isMcp(u)), ...UNMAPPED_TOOLSETS])];
  const mcpOff = {};
  for (const u of t.off.filter(isMcp)) {
    const m = /^mcp__(.+?)__(.+)$/.exec(u);
    if (m) (mcpOff[m[1]] ??= []).push(m[2]);
  }
  return { on: t.on, disabled, mcpOff, narrowed: t.narrowed, unenforceable: t.unenforceable };
}

/** An automation's `when` → Hermes' schedule words and time zone, or null. */
export function scheduleOf(when) {
  if (typeof when?.cron === "string" && /^[0-9*,/\- ]+$/.test(when.cron) && when.cron.trim().split(/\s+/).length === 5) {
    return { when: when.cron.trim(), tz: typeof when.tz === "string" && /^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/.test(when.tz) ? when.tz : undefined };
  }
  if (typeof when?.every === "string" && /^\d+[mhd]$/.test(when.every)) return { when: `every ${when.every}` };
  return null;
}

/** The automations Hermes can schedule (a cron of five fields, or every N m/h/d); the others are left out, said in the log. */
const schedulable = i => (i.automations ?? []).filter(a => scheduleOf(a?.when));
export const jobName = (chart, key) => `alta:${chart ?? "chart"}:${key}`;
const createArgs = (agent, name) => ["profile", "create", agent, "--no-alias", ...(name ? ["--description", name] : [])];
const cronArgs = (agent, job, work) => [...pflag(agent), "cron", "create", job.when, job.text, "--name", job.name, "--deliver", "local", "--paused",
  "--workdir", work, ...(job.tz ? ["--timezone", job.tz] : [])];
const editArgs = (agent, id, job, work) => [...pflag(agent), "cron", "edit", id, "--schedule", job.when, "--prompt", job.text, "--workdir", work,
  "--timezone", job.tz ?? ""];
const set = (agent, path, value) => [...pflag(agent), "config", "set", path, typeof value === "string" ? value : JSON.stringify(value)];

/** The jobs of a profile, read from its cron/jobs.json (Hermes prints no JSON list). */
export function jobsOf(agent) {
  try { const j = JSON.parse(readFileSync(join(agentHome(agent), "cron", "jobs.json"), "utf8")); return Array.isArray(j?.jobs) ? j.jobs : []; } catch { return []; }
}
const readJ = (f, d) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return d; } };
/** The adapter's own map `<chart>:<key>` → Hermes job id, kept in the profile. */
export const jobMap = agent => readJ(join(agentHome(agent), "alta-jobs.json"), {});
/** The job of an automation: by the map, else by its name; null when there is none. */
export function jobOf(agent, chart, key) {
  const jobs = jobsOf(agent);
  const id = jobMap(agent)[`${chart}:${key}`];
  return jobs.find(j => j?.id === id) ?? jobs.find(j => j?.name === jobName(chart, key)) ?? null;
}

const text = x => typeof x === "string";
/** The agent's name (a Text in the RenderInput, or a plain string): its English words, for Hermes' description. */
const nameOf = n => (text(n) ? n : text(n?.en) ? n.en : undefined);
export function validate(i) {
  const p = [];
  // The server could not build the input (the chart is not installed, has no such agent): say it, change nothing.
  if (text(i?.error)) return [i.error];
  const op = ownerProblem(i?.owner);
  if (op) p.push(op);
  if (!text(i?.agent) || !AGENT.test(i.agent)) p.push("agent: a lowercase id");
  if (i?.chart !== undefined && (!text(i.chart) || !CHART_ID.test(i.chart))) p.push("chart: a chart id");
  const skillsOnly = i?.files === undefined && Array.isArray(i?.skills);
  if (!skillsOnly) {
    if (i?.agent === "main") p.push("agent: main is the runtime's own main agent, not rendered on Hermes (its skills only; Hermes keeps no name for it)");
    if (!Array.isArray(i?.files) || i.files.some(f => !text(f?.path) || !text(f?.text) || isAbsolute(f.path) || f.path.split("/").includes(".."))) p.push("files: [{ path, text }], paths inside the workspace");
    if (i?.tools !== undefined && (!Array.isArray(i.tools?.allow) || !Array.isArray(i.tools?.deny))) p.push("tools: { allow, deny }");
    if (i?.model !== undefined && (!text(i.model) || !/^[\w.:/@+-]{1,200}$/.test(i.model))) p.push("model: a model id");
    if (i?.exec !== undefined && i.exec?.mode === "allowlist") p.push("exec: Hermes cannot hold an agent to a list of programs");
    for (const a of i?.automations ?? []) if (!text(a?.key) || !KEY.test(a.key) || !text(a?.text)) { p.push(`automations: ${String(a?.key)} needs a key and a text`); break; }
  }
  for (const s of i?.skills ?? []) {
    const ok = text(s?.dir) ? text(s?.id) && SKILL.test(s.id) && isAbsolute(s.dir) : text(s?.id) && HUB.test(s.id) && s.dir === undefined;
    if (!ok) { p.push("skills: [{ id, dir? }], dir an absolute folder, or a hub id"); break; }
  }
  return p;
}

async function archive(path, what) {
  const slot = archiveSlot("hermes");
  await mkdir(slot.dir, { recursive: true, mode: 0o700 });
  const to = join(slot.dir, `${what}.${slot.stamp}`);
  try { await rename(path, to); } catch { await cp(path, to, { recursive: true, errorOnExist: true }); await rename(path, `${to}.moved`); }
  return to;
}

const sameText = (file, t) => { try { return readFileSync(file, "utf8") === t; } catch { return false; } };
const where = (agent, path) => (path === "SOUL.md" ? join(agentHome(agent), "SOUL.md") : inside(workOf(agent), path));

/** The names of a chart's models (`anthropic/claude-…`) that Hermes' own providers write without the maker. */
const MAKER = { anthropic: "anthropic/", "openai-codex": "openai/" };
/**
 * A model as Hermes' provider writes it. With the maker in front, Hermes corrects the name at each turn and says so at the
 * head of the agent's answer; an aggregator (`auto`, `openrouter`) wants it with the maker.
 */
export const modelFor = (provider, model) => (MAKER[provider] && model.startsWith(MAKER[provider]) ? model.slice(MAKER[provider].length) : model);
/** The model the chart gives this agent, when it is one of that provider's; null when it gives none, or another maker's. */
export const chartModel = (agent, provider) => {
  const m = readJ(join(agentHome(agent), "alta-files.json"), {})?.model;
  return typeof m === "string" && MAKER[provider] && m.startsWith(MAKER[provider]) ? m : null;
};
/** The model an input asks for, as the agent's profile names it (a profile not made yet starts as a copy of main's). */
const wantedModel = i => i.model && modelFor(cfgOf(existsSync(join(agentHome(i.agent), "config.yaml")) ? i.agent : "main")?.model?.provider, i.model);

/** The live state the card is drawn from: what is there and what would change. Read only. */
export function probe(i, manifest) {
  const home = agentHome(i.agent);
  const present = existsSync(join(home, "config.yaml"));
  const files = (i.files ?? []).filter(f => !(present && sameText(where(i.agent, f.path), f.text))).map(f => f.path);
  const t = i.tools ? toolsFor(i.tools, manifest, i.alta) : null;
  const cfg = present ? cfgOf(i.agent) : {};
  const toolsChange = !!t && JSON.stringify([...(cfg?.agent?.disabled_toolsets ?? [])].sort()) !== JSON.stringify([...t.disabled].sort());
  const modelChange = !!i.model && cfg?.model?.default !== wantedModel(i);
  const cwdChange = !!i.files && cfg?.terminal?.cwd !== workOf(i.agent);
  const jobs = schedulable(i).map(a => {
    const s = scheduleOf(a.when), j = jobOf(i.agent, i.chart, a.key);
    const same = !!j && j.prompt === a.text && (j.schedule?.display === s?.when || j.schedule?.expr === s?.when) && (j.timezone ?? undefined) === (s?.tz ?? undefined);
    return { key: a.key, state: !j ? "new" : same && j.workdir === workOf(i.agent) ? "same" : "edit" };
  });
  const skills = (i.skills ?? []).filter(s => (s.dir ? !holdsFolder(s.dir, placeOf(i.agent, s.id)) : !skillAt(i.agent, hubName(s.id)))).map(s => s.id);
  const ownerChange = present && labelsDiffer(i.agent, labelsFor(i));
  // Alta's plugin (lib/link.mjs): absent, of another version, or with other agents to write to.
  const linkChange = !!i.files && (["none", "absent", "old"].includes(linkOf(i.agent)) || peersDiffer(i.agent, i.instanceAgents));
  return { present, files, toolsChange, modelChange, cwdChange, jobs, skills, ownerChange, linkChange, ...(t ? { narrowed: t.narrowed, unenforceable: t.unenforceable } : {}) };
}

/**
 * The owner labels a RenderInput asks for (lib/observe.mjs): the agent (a full render), the jobs of its automations
 * that are there, its skills by folder name. None when the input has no `owner`.
 */
export function labelsFor(i) {
  const o = ownerOf(i?.owner);
  if (!o) return {};
  const jobs = {}, skills = {};
  for (const a of schedulable(i)) { const j = jobOf(i.agent, i.chart, a.key); if (typeof j?.id === "string") jobs[j.id] = o; }
  for (const s of i.skills ?? []) skills[s.dir ? s.id : hubName(s.id)] = o;
  return { ...(i.files !== undefined ? { agent: o } : {}), jobs, skills };
}

/** The profile's config as `hermes config` would show it: the fake keeps JSON; the real one YAML, read by Hermes. */
export function cfgOf(agent) {
  const f = join(agentHome(agent), "config.yaml");
  try { return JSON.parse(readFileSync(f, "utf8")); } catch { return yamlLite(f); }
}
/** Just the keys the adapter uses, read from Hermes' YAML without a parser (block style, as Hermes writes it). */
function yamlLite(f) {
  let s = "";
  try { s = readFileSync(f, "utf8"); } catch { return {}; }
  const out = {};
  const block = name => { const m = new RegExp(`^${name}:\\n((?:[ ]{2,}.*\\n?|\\s*\\n)*)`, "m").exec(s); return m ? m[1] : ""; };
  const scalar = (b, k) => { const m = new RegExp(`^  ${k}:[ ]*(.*)$`, "m").exec(b); return m ? m[1].trim().replace(/^['"]|['"]$/g, "") : undefined; };
  const m = block("model"), t = block("terminal"), a = block("agent");
  out.model = { default: scalar(m, "default"), provider: scalar(m, "provider"), base_url: scalar(m, "base_url") };
  out.terminal = { cwd: scalar(t, "cwd") };
  const dl = /^ {2}disabled_toolsets:[ ]*(\[.*\])?\n?((?:[ ]{2,}- .*\n?)*)/m.exec(a);
  const unq = x => x.trim().replace(/^['"]|['"]$/g, "");
  out.agent = { disabled_toolsets: dl ? (dl[1] ? dl[1].slice(1, -1).split(",").map(unq).filter(Boolean) : dl[2].split("\n").map(l => unq(l.replace(/^\s*- /, ""))).filter(Boolean)) : [] };
  // Each MCP server by its name, with `enabled` when it says one.
  let server = null;
  for (const l of block("mcp_servers").split("\n")) {
    const n = /^ {2}(\S.*?):[ ]*$/.exec(l), e = /^ {4}enabled:[ ]*(\S+)/.exec(l);
    if (n) (out.mcp_servers ??= {})[server = unq(n[1])] = {};
    else if (e && server) out.mcp_servers[server].enabled = !/^(false|no|off)$/i.test(unq(e[1]));
  }
  return out;
}

/** Where a skill of the engine goes: over the copy the agent has, wherever it keeps it, else skills/<id>/. */
const placeOf = (agent, id) => skillAt(agent, id) ?? join(agentHome(agent), "skills", id);

export function plan(i, p) {
  const name = nameOf(i.name) ?? i.agent;
  const skillsOnly = i.files === undefined;
  const nothing = p && !p.error && p.present && !p.files.length && !p.toolsChange && !p.modelChange && !p.cwdChange && !p.skills.length && p.jobs.every(j => j.state === "same") && !p.ownerChange && !p.linkChange;
  const writes = skillsOnly ? [...(p?.skills ?? []).map(s => `${shownHome(i.agent)}/skills/${s}/`), ...(p?.ownerChange ? [`${shownHome(i.agent)}/alta-owner.json`] : [])] : [`${shownHome(i.agent)}/`];
  const notes = [];
  if (p?.narrowed?.length) notes.push(`left out (Hermes allows whole toolsets only): ${p.narrowed.join(", ")}`);
  if (p?.error) return { summary: `Create the agent ${i.agent} on Hermes`, title: say(`Create the agent ${name}`, `Créer l'agent ${name}`), command: "", writes: [],
    blocked: say(`Not possible: ${p.error}.`, `Pas possible : ${p.error}.`) };
  const blocked = p?.unenforceable?.length ? say(`Not possible: Hermes gives ${p.unenforceable.join(", ")} to every agent, and the chart denies it.`, `Pas possible : Hermes donne ${p.unenforceable.join(", ")} à chaque agent, et le chart l'interdit.`) : undefined;
  if (skillsOnly) {
    return { summary: `Give skills to ${i.agent} on Hermes`, title: say(`Give skills to ${name}`, `Donner des compétences à ${name}`),
      body: say(`Copies ${p?.skills?.length ?? 0} skill(s) into the agent's skills on Hermes.`, `Copie ${p?.skills?.length ?? 0} compétence(s) dans les compétences de l'agent sur Hermes.`),
      command: `cp -R <skill> ${shownHome(i.agent)}/skills/`, writes: nothing ? [] : writes, reversible: true,
      undo: { how: "archive", text: say("A skill replaced goes to the archive first.", "Une compétence remplacée part d'abord aux archives.") },
      ...((p?.skills?.length ?? 0) === 0 && !p?.ownerChange ? { already: true } : {}) };
  }
  const jobsNew = p?.jobs?.filter(j => j.state !== "same").length ?? 0;
  return {
    summary: `Create the agent ${i.agent} on Hermes`,
    title: say(`Create the agent ${name}`, `Créer l'agent ${name}`),
    body: nothing
      ? say(`The agent ${name} is already there, as its chart says: nothing to do.`, `L'agent ${name} est déjà là, comme son chart le dit : rien à faire.`)
      : say(`Hermes gets a profile ${i.agent}: its SOUL.md, its ${i.files.length} text files in its workspace, the toolsets its chart allows${jobsNew ? `, and ${jobsNew} automation(s), created paused` : ""}.${p?.present ? " The profile is already there: what changed is written again, the old files go to the archive first." : ""}`,
        `Hermes reçoit un profil ${i.agent} : son SOUL.md, ses ${i.files.length} fichiers texte dans son espace de travail, les jeux d'outils que son chart permet${jobsNew ? `, et ${jobsNew} automatisation(s), créée(s) en pause` : ""}.${p?.present ? " Le profil est déjà là : ce qui a changé est réécrit, les anciens fichiers partent d'abord aux archives." : ""}`),
    command: shown(createArgs(i.agent, nameOf(i.name))),
    writes: nothing ? [] : writes,
    reversible: true,
    undo: { how: "archive", text: say("Removing it moves the profile's folder to the archive; Hermes no longer serves it.", "Le retirer déplace le dossier du profil aux archives ; Hermes ne le sert plus.") },
    ...(nothing ? { already: true } : {}),
    ...(notes.length ? { note: say(notes.join("; "), `laissé de côté (Hermes ne permet que des jeux d'outils entiers) : ${p.narrowed.join(", ")}`) } : {}),
    ...(blocked ? { blocked } : {}),
  };
}
const shownHome = agent => (agent === "main" ? "~/.hermes" : `~/.hermes/profiles/${agent}`);

/** @param {string} agent @param {any[]} skills @param {import("../../lib/home.mjs").RunCtx} [ctx] */
async function copySkills(agent, skills, { log, signal } = {}) {
  const dir = join(agentHome(agent), "skills");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  for (const s of skills) {
    if (!s.dir) {
      // A hub skill: Hermes fetches it and scans it itself; a blocked verdict stays blocked (never --force).
      if (skillAt(agent, hubName(s.id))) continue;
      const r = await hm([...pflag(agent), "skills", "install", s.id, "--yes"], { signal, timeout: 300000 });
      if (!r.ok || !skillAt(agent, hubName(s.id))) return { ok: false, error: why(r, `skill ${s.id} was not installed`) };
      log?.(`skill ${s.id} installed from Hermes' hub`);
      continue;
    }
    if (!existsSync(join(s.dir, "SKILL.md"))) return { ok: false, error: `skill ${s.id}: no SKILL.md in its folder` };
    const to = placeOf(agent, s.id);
    if (holdsFolder(s.dir, to)) continue;
    if (existsSync(to)) await archive(to, `${agent}-skill-${s.id}`);
    await cp(s.dir, to, { recursive: true, errorOnExist: true, filter: src => !/(^|\/)\.git(\/|$)/.test(src) });
    log?.(`skill ${s.id} copied`);
  }
  return { ok: true };
}

/**
 * agent.render: the whole RenderInput, or skills only. Idempotent: a second apply changes nothing.
 * @param {any} i
 * @param {any} manifest
 * @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
export async function render(i, manifest, { signal, log, keep } = {}) {
  const p = validate(i);
  if (p.length) return { ok: false, error: p.join("; ") };
  const home = agentHome(i.agent);
  if (i.files === undefined) {
    if (!existsSync(home)) return { ok: false, error: `the agent ${i.agent} is not on Hermes yet` };
    const r = await copySkills(i.agent, i.skills ?? [], { log, signal });
    if (r.ok && writeLabels(i.agent, labelsFor(i))) log?.(`owner label written for ${i.agent}'s skills`);
    return r;
  }
  // No tools in the input: the chart gives the agent no permissions, the profile keeps Hermes' default toolsets.
  const t = i.tools ? toolsFor(i.tools, manifest, i.alta) : { disabled: [], mcpOff: {}, narrowed: [], unenforceable: [] };
  if (t.unenforceable.length) return { ok: false, error: `Hermes gives ${t.unenforceable.join(", ")} to every agent` };
  if (!existsSync(join(home, "config.yaml"))) {
    // A gateway that runs goes on writing the logs of a profile taken away: Hermes makes no profile over that folder.
    if (existsSync(home)) await archive(home, `profile-${i.agent}`);
    const r = await hm(createArgs(i.agent, nameOf(i.name)), { signal, timeout: 120000 });
    if (!r.ok) return { ok: false, error: why(r, "hermes profile create failed") };
  }
  const before = probe(i, manifest);
  // Files: what changed is written; the file it replaces (Hermes' own default SOUL.md included) goes to the archive.
  const work = workOf(i.agent);
  await mkdir(work, { recursive: true, mode: 0o700 });
  const kept = [];
  for (const f of i.files) {
    const to = where(i.agent, f.path);
    if (!to || sameText(to, f.text)) continue;
    if (existsSync(to)) kept.push(await archive(to, `${i.agent}-${f.path.replace(/\//g, "_")}`));
    await mkdir(dirname(to), { recursive: true, mode: 0o700 });
    await writeFile(to, f.text, { mode: 0o600 });
  }
  if (kept.length) keep?.({ archived: kept });
  await writeFile(join(home, "alta-files.json"), JSON.stringify({ chart: i.chart ?? null, files: i.files.map(f => f.path), ...(i.model ? { model: i.model } : {}) }, null, 2), { mode: 0o600 });
  const argvs = [];
  if (before.cwdChange) argvs.push(set(i.agent, "terminal.cwd", work));
  if (before.toolsChange) argvs.push(set(i.agent, "agent.disabled_toolsets", t.disabled));
  if (before.modelChange) argvs.push(set(i.agent, "model.default", wantedModel(i)));
  const servers = cfgOf(i.agent)?.mcp_servers ?? {};
  for (const [s, tools] of Object.entries(t.mcpOff)) if (servers[s]) argvs.push(set(i.agent, `mcp_servers.${s}.tools.exclude`, tools));
  for (const argv of argvs) {
    const r = await hm(argv, { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, `${shown(argv.slice(0, 5))} failed`) };
  }
  if (t.narrowed.length) log?.(`left out (whole toolsets only): ${t.narrowed.join(", ")}`);
  const map = jobMap(i.agent);
  for (const a of i.automations ?? []) if (!scheduleOf(a.when)) log?.(`automation ${a.key}: its schedule is not one Hermes runs, left out`);
  for (const a of schedulable(i)) {
    const s = scheduleOf(a.when);
    const job = { name: jobName(i.chart, a.key), text: a.text, ...s };
    const st = before.jobs.find(j => j.key === a.key)?.state;
    const have = jobOf(i.agent, i.chart, a.key);
    if (st === "same" && have) { map[`${i.chart}:${a.key}`] = have.id; continue; }
    const r = await hm(have ? editArgs(i.agent, have.id, job, work) : cronArgs(i.agent, job, work), { signal, timeout: 60000 });
    if (!r.ok) return { ok: false, error: why(r, `the automation ${a.key} was not ${have ? "changed" : "created"}`) };
    const now = jobOf(i.agent, i.chart, a.key);
    if (now) map[`${i.chart}:${a.key}`] = now.id;
    log?.(`automation ${a.key} ${have ? "changed" : "created, paused"}`);
  }
  await writeFile(join(home, "alta-jobs.json"), JSON.stringify(map, null, 2), { mode: 0o600 });
  if (i.skills?.length) { const r = await copySkills(i.agent, i.skills, { log, signal }); if (!r.ok) return r; }
  const again = await setPeers(i.agent, i.instanceAgents);
  if (again || ["absent", "old"].includes(linkOf(i.agent))) { const r = await link(i.agent, { log, signal }); if (!r.ok) return r; }
  if (writeLabels(i.agent, labelsFor(i))) log?.(`owner label written: ${i.owner.chart} revision ${i.owner.revision}`);
  log?.(`agent ${i.agent} rendered on Hermes`);
  return { ok: true };
}

/** check of agent.render: the profile is there and holds what the input says. */
export function renderCheck(i, manifest) {
  if (validate(i).length) return { ok: false };
  if (i.files === undefined) return { ok: (i.skills ?? []).every(s => (s.dir ? holdsFolder(s.dir, placeOf(i.agent, s.id)) : !!skillAt(i.agent, hubName(s.id)))) && !labelsDiffer(i.agent, labelsFor(i)) };
  const p = probe(i, manifest);
  return { ok: p.present && !p.files.length && !p.toolsChange && !p.modelChange && !p.cwdChange && !p.skills.length && p.jobs.every(j => j.state === "same") && !p.ownerChange && !p.linkChange };
}

/** locate: where Hermes keeps its state (`runtime`) and, with an agent, where its files are (two folders on Hermes). */
export function locate(i) {
  const runtime = { home: hermesHome() };
  if (i?.agent === undefined) return { runtime };
  const agent = String(i.agent);
  if (!AGENT.test(agent)) return { error: "agent: a lowercase id" };
  const home = agentHome(agent), work = workOf(agent);
  const paths = readJ(join(home, "alta-files.json"), {})?.files ?? [];
  return { runtime, home, work, files: (Array.isArray(paths) ? paths : []).filter(text).map(path => ({ path, at: where(agent, path) })).filter(f => f.at && existsSync(f.at)) };
}

/**
 * agent.remove: the profile's folder goes to the archive.
 * @param {any} i
 * @param {import("../../lib/home.mjs").RunCtx} [ctx]
 */
export async function remove(i, { log } = {}) {
  if (!AGENT.test(String(i?.agent ?? "")) || i.agent === "main") return { ok: false, error: "agent: a lowercase id, not main" };
  const home = profileHome(i.agent);
  if (!existsSync(home)) return { ok: true, changed: false };
  const to = await archive(home, `profile-${i.agent}`);
  log?.("profile moved to the archive");
  return { ok: true, archived: to };
}

export const removePlan = (i, present) => ({
  summary: `Archive the agent ${i.agent} on Hermes`,
  title: say(`Put the agent ${i.agent} away`, `Ranger l'agent ${i.agent}`),
  body: say("Its Hermes profile (files, memory, automations) moves to the archive (~/.local/share/archive/); nothing is deleted.",
    "Son profil Hermes (fichiers, mémoire, automatisations) part aux archives (~/.local/share/archive/) ; rien n'est effacé."),
  command: `mv ~/.hermes/profiles/${i.agent} ~/.local/share/archive/<date>/hermes/`,
  writes: present ? [`~/.hermes/profiles/${i.agent}/`] : [],
  reversible: false,
  undo: { how: "none", text: say("The folder stays in the archive: installing the chart again brings the agent back.", "Le dossier reste aux archives : réinstaller le chart ramène l'agent.") },
  ...(!present ? { already: true, note: say("This agent is not here: nothing to do.", "Cet agent n'est pas là : rien à faire.") } : {}),
});

/** check `agent { id }`: the profile exists (its config.yaml). Read only, no program run. */
export function agentCheck(k, via = "") {
  const id = String(k.id ?? "");
  if (!AGENT.test(id)) return { status: "unverifiable", detail: "agent: not an agent id" };
  // server: the agent reaches a tool of that MCP server: the server is in its own profile's `mcp_servers`.
  if (k.server !== undefined) {
    const server = String(k.server);
    if (!/^[a-z][a-z0-9-]{0,29}$/.test(server)) return { status: "unverifiable", detail: "agent: not an MCP server name" };
    if (!existsSync(join(agentHome(id), "config.yaml"))) return { status: "fail", detail: `no Hermes profile ${id}${via}` };
    const s = cfgOf(id)?.mcp_servers?.[server];
    return s && s.enabled !== false ? { status: "pass", detail: `agent ${id} reaches the tools of ${server}${via}` } : { status: "fail", detail: `agent ${id} does not reach the tools of ${server}${via}` };
  }
  return existsSync(join(agentHome(id), "config.yaml")) ? { status: "pass", detail: `agent ${id} is a Hermes profile${via}` } : { status: "fail", detail: `no Hermes profile ${id}${via}` };
}

/** check `skill { name, agent? }`: the skill's SKILL.md is in the agent's skills (default: main, Hermes' default profile). */
export function skillCheck(k, via = "") {
  const id = String(k.name ?? ""), agent = String(k.agent ?? "main");
  if (!SKILL.test(id) || !AGENT.test(agent)) return { status: "unverifiable", detail: "skill: a name (and an agent)" };
  return skillAt(agent, id) ? { status: "pass", detail: `skill ${id} is in ${agent}'s skills${via}` } : { status: "fail", detail: `no skill ${id} in ${agent}'s skills${via}` };
}

/** check `automation { key, chart?, agent?, enabled? }`: the job exists (and is on or off). Reads jobs.json only. */
export async function automationCheck(k, via = "") {
  const key = String(k.key ?? "");
  if (!KEY.test(key)) return { status: "unverifiable", detail: "automation: a key" };
  const agents = k.agent ? [String(k.agent)] : ["main", ...(await readdir(join(agentHome("main"), "profiles")).catch(() => []))].filter(a => AGENT.test(a));
  for (const a of agents) {
    const j = k.chart ? jobOf(a, k.chart, key) : jobsOf(a).find(x => typeof x?.name === "string" && x.name.startsWith("alta:") && x.name.endsWith(`:${key}`));
    if (!j) continue;
    if (k.enabled === undefined || !!j.enabled === !!k.enabled) return { status: "pass", detail: `automation ${key} is ${j.enabled ? "on" : "off"}${via}` };
    return { status: "fail", detail: `automation ${key} is ${j.enabled ? "on" : "off"}${via}` };
  }
  return { status: "fail", detail: `no automation ${key} on Hermes${via}` };
}
