// Executor project.run { space, project, request, tool? } (RFC 0029 §6): the development team a kit installed in a
// project's folder, started once on the owner's request. Capability `projects` (--allow-projects), always a plan card.
//
//   1. ready     the project is in its space, its folder still a git work tree, and a kit of one of its project
//                instances is in place there: its marker, the file only its generation writes, its own check (what
//                the check `project-kit` reads). Else the card is blocked and the run refuses, saying why.
//   2. tool      the tool asked, else the first tool of the project's own tool list whose headless run is verified
//                (core/projects/kits.ts `runTool`); a tool with no verified run is `unsupported` (the engine refuses).
//   3. run       the kit's constant argv for that tool (`run.<tool>.argv`), with the project's folder as working
//                directory, the request on standard input, never on the argv and never in a file; at most 60 minutes,
//                cancelled through the run's signal. Claude Code: `claude -p --output-format json --permission-mode
//                acceptEdits --append-system-prompt <note>`: it changes files in the folder, and runs a command only
//                when the team's own .claude/settings.json allows it (a headless run cannot ask, so the rest is
//                refused, never skipped).
//   4. result    { ok, project, title, tool, text, question, git: { branch, changed, commit, committed }, turns?,
//                denied?, session? }: the tool's final text (8 KB at most, the folder's path taken out, the home
//                written ~, a line shaped like a credential dropped), whether it ends on a question for the owner (a
//                team that waits for its launch interview does: a normal end, not a failure), and the git state after
//                the run. Kept in ~/.local/state/alta/spaces/<space>/projects/<project>/runs/<run>.json (mode 600,
//                never the request); the engine's journal keeps the run with its space and project (`where`).
//
// Nothing to undo (`undo: none`): what the team changed is in the project's own git history. The folder is named on
// the card by the project's title, never by its path.

import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";
import { randomBytes } from "node:crypto";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { projectOf } from "../spaces/store.mjs";
import { projectState } from "../spaces/paths.mjs";
import { core } from "../lib/core.mjs";
import { kitCheck, kitGenerated, kitMarker, kitOf, K, projectFile } from "../projects/kits.mjs";
import { lastJson, runProgram } from "./proc.mjs";
import { readGit } from "../sessions/git.mjs";
import { releaseChart } from "../lib/release-folder.mjs";

/**
 * The variables a coding tool's own session sets for its children (Claude Code: CLAUDECODE, CLAUDE_CODE_*): a team
 * started from a server that itself runs under such a session would take them and refuse every change. The run gets
 * the owner's environment without them, as a fresh terminal would.
 */
/**
 * The permissions the team gives itself (`permissions.allow` and `permissions.deny` of its settings file in the
 * project), as the tool's own flags: a headless run in a folder the tool was never told to trust ignores the folder's
 * settings. Each rule is one argument, checked (a tool name, a pattern of plain words). A permission that is not is left
 * out and said in the run's log; a prohibition that is not is in `refused`, and the run does not start: the team would
 * do what its own settings forbid. No file: no flag, the tool's own defaults; one that does not read is refused too.
 */
export function teamPermissions(run, path) {
  const out = { args: [], dropped: [], refused: [] };
  if (!run?.permissions) return out;
  const file = projectFile(path, run.permissions.file);
  if (!file || !existsSync(file)) return out;
  let doc;
  try { doc = JSON.parse(readFileSync(file, "utf8")); } catch { out.refused.push(`${run.permissions.file} is not JSON`); return out; }
  for (const [list, flag] of [["allow", run.permissions.allow], ["deny", run.permissions.deny]]) {
    const all = Array.isArray(doc?.permissions?.[list]) ? doc.permissions[list] : [];
    const kept = [];
    for (const r of all) {
      const why = K.permissionRuleProblem(r);
      if (why || kept.length >= K.RUN_RULES_MAX) (list === "deny" ? out.refused : out.dropped).push(`${list}: ${String(r).slice(0, 60)}${why ? `: ${why}` : ": too many"}`);
      else kept.push(r);
    }
    if (kept.length) out.args.push(flag, ...kept);
  }
  return out;
}

export const PARENT_SESSION = /^(CLAUDECODE|CLAUDE_CODE_[A-Z0-9_]*)$/;

const IN = await core("runs/inputs.ts");
const say = (en, fr) => ({ en, fr });
const ARGS = ["space", "project", "request", "tool"];
export const RUN_TIMEOUT_MS = 60 * 60 * 1000;
export const TEXT_MAX = 8 * 1024;
const TOOL_NAMES = { "claude-code": "Claude Code", codex: "Codex", "gemini-cli": "Gemini CLI", "qwen-code": "Qwen Code", opencode: "OpenCode" };
const toolName = t => TOOL_NAMES[t] ?? t;
const spaceOf = a => a?.space ?? "default";
const projectOfArgs = a => projectOf(spaceOf(a), a?.project);
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The kits of a project's instances: each instance's chart (its release's folder) names its kit in a part `project.kit`. */
export function projectKits(space, project, home = HOME) {
  const dir = join(projectState(space, project, home), "charts");
  let charts;
  try { charts = readdirSync(dir).sort(); } catch { return []; }
  const kits = [];
  for (const chart of charts) {
    const r = readJson(join(dir, chart, "release.json"));
    if (r?.chart !== chart || r.removing) continue;
    const c = releaseChart(r);
    for (const p of Array.isArray(c?.parts) ? c.parts : []) if (p?.do === "project.kit" && kitOf(p?.args?.kit) && !kits.includes(p.args.kit)) kits.push(p.args.kit);
  }
  return kits;
}

/** The tools the project's own tool list names (the kit's `toolList`), [] when it has none. */
function listedTools(kit, path) {
  const f = kit.toolList ? projectFile(path, kit.toolList.file) : null;
  const doc = f ? readJson(f) : null;
  return Array.isArray(doc?.tools) ? doc.tools.filter(t => typeof t === "string") : [];
}

/**
 * Whether the team is ready in the project: `{ ok: true, kit }` or `{ ok: false, why: { en, fr } }`. `check`: run the
 * kit's own check too (read only); the probe of a plan and the start of a run both do.
 * @param {any} a
 * @param {{ check?: boolean, signal?: AbortSignal }} [opts]
 */
export async function teamReady(a, { check = true, signal } = {}) {
  const proj = projectOfArgs(a);
  if (!proj) return { ok: false, why: say(`There is no project ${a?.project} in the space ${spaceOf(a)}.`, `Il n'y a pas de projet ${a?.project} dans l'espace ${spaceOf(a)}.`) };
  const t = proj.title;
  if (!existsSync(join(proj.path, ".git"))) return { ok: false, proj, why: say(`The folder of ${t} is no longer a git work tree.`, `Le dossier de ${t} n'est plus un dépôt git.`) };
  const ids = projectKits(spaceOf(a), proj.id);
  if (!ids.length) return { ok: false, proj, why: say(`No development team is installed in ${t}: install the chart "Development team" in it first.`, `Aucune équipe de développement n'est installée dans ${t} : y installer d'abord la chart « Équipe de développement ».`) };
  for (const id of ids) {
    const kit = kitOf(id);
    if (!kitMarker(proj.path, kit)) continue;
    if (!kitGenerated(proj.path, kit)) return { ok: false, proj, kit, why: say(`The development team is in ${t} but its files are not generated yet: run its install again (alta upgrade).`, `L'équipe de développement est dans ${t} mais ses fichiers ne sont pas encore générés : relancer son installation (alta upgrade).`) };
    if (check && (await kitCheck(proj.path, kit, { signal })) !== true) return { ok: false, proj, kit, why: say(`The check of the development team does not pass in ${t}: run its install again (alta upgrade).`, `La vérification de l'équipe de développement ne passe pas dans ${t} : relancer son installation (alta upgrade).`) };
    return { ok: true, proj, kit };
  }
  return { ok: false, proj, why: say(`The development team's files are not in the folder of ${t}: run its install again (alta upgrade).`, `Les fichiers de l'équipe de développement ne sont pas dans le dossier de ${t} : relancer son installation (alta upgrade).`) };
}

const CTRL = /\u001b\[[0-9;?]*[A-Za-z]|[\u0000-\u0008\u000b-\u001f\u007f]/g;
/** A text of the tool's, as the owner may read it: the folder's path out, the home written ~, no control character, no line shaped like a credential. */
export function shownText(text, path, home = HOME) {
  let s = String(text ?? "").replace(/\r\n?/g, "\n").replace(CTRL, "");
  if (path) s = s.split(path + sep).join("").split(path).join(".");
  // The home as the server knows it and as it is on the disk (on macOS a temporary home goes through a link).
  let real = home;
  try { real = home ? realpathSync(home) : home; } catch { /* the home is not on the disk: its name as given */ }
  for (const h of new Set([real, home].filter(Boolean))) s = s.split(h + sep).join("~/").split(h).join("~");
  return s.split("\n").filter(l => !IN.looksCredential(l)).join("\n").trim();
}
/** At most TEXT_MAX characters: its start and its end (where a question is), with "…" between. */
export function bounded(s) {
  if (s.length <= TEXT_MAX) return s;
  return `${s.slice(0, 2000)}\n…\n${s.slice(s.length - (TEXT_MAX - 2003))}`;
}

/** The git state of the folder: branch, how many files changed (not committed), the last commit's title, and HEAD. */
async function gitState(path, signal) {
  const run = args => readGit(path, args, { signal, timeoutMs: 30000 });
  const [b, s, l, h] = [await run(["rev-parse", "--abbrev-ref", "HEAD"]), await run(["status", "--porcelain"]), await run(["log", "-1", "--format=%s"]), await run(["rev-parse", "HEAD"])];
  return {
    branch: b.code === 0 ? b.stdout.trim().split("\n")[0] || null : null,
    changed: s.code === 0 ? s.stdout.split("\n").filter(x => x.trim()).length : null,
    commit: l.code === 0 ? shownText(l.stdout.split("\n").find(x => x.trim()) ?? "", path).slice(0, 200) || null : null,
    head: h.code === 0 ? h.stdout.trim() : null,
  };
}

/** What the tool's standard output says: Claude Code's one JSON object (`claude -p --output-format json`). */
export function readOutput(stdout) {
  const j = lastJson(stdout);
  if (!j || typeof j !== "object") return null;
  return {
    error: j.is_error === true || (typeof j.subtype === "string" && j.subtype !== "success"),
    subtype: typeof j.subtype === "string" ? j.subtype.slice(0, 40) : undefined,
    text: typeof j.result === "string" ? j.result : "",
    turns: Number.isInteger(j.num_turns) ? j.num_turns : undefined,
    denied: Array.isArray(j.permission_denials) ? j.permission_denials.length : undefined,
    session: typeof j.session_id === "string" && /^[A-Za-z0-9-]{8,64}$/.test(j.session_id) ? j.session_id : undefined,
  };
}

/** The tool the run uses and how it starts, from the probe's facts. */
function toolOf(kit, listed, a) {
  const tool = K.runTool(kit, listed, a?.tool);
  return { tool, ...K.kitRun(kit, tool) };
}

export default {
  id: "project.run",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !ARGS.includes(k)).map(k => `unknown argument ${k}`);
    if (typeof a?.project !== "string") p.push("project: the project whose team is asked");
    else if (!projectOfArgs(a)) p.push(`project: no project ${a.project} in the space ${spaceOf(a)}`);
    const r = K.requestProblem(a?.request);
    if (r) p.push(r);
    return p;
  },
  where: a => ({ space: spaceOf(a), project: a?.project }),
  async probe(a) {
    const ready = await teamReady(a);
    const kit = ready.kit ?? null;
    const listed = kit && ready.proj ? listedTools(kit, ready.proj.path) : [];
    return { ready: ready.ok, ...(ready.ok ? {} : { why: ready.why }), ...(kit ? { kit: kit.id, ...toolOf(kit, listed, a) } : {}) };
  },
  plan(a, probe) {
    const proj = projectOfArgs(a);
    const t = proj?.title ?? a.project;
    const first = K.requestTitle(String(a.request ?? ""));
    const kit = probe?.kit ? kitOf(probe.kit) : kitOf(K.KIT_IDS[0]);
    const tool = probe?.tool ?? K.runTool(kit, [], a.tool);
    const name = toolName(tool);
    const argv = probe?.run?.argv ?? kit.run[tool]?.argv ?? [];
    const card = {
      summary: `Ask the development team of ${t}: ${first}`,
      title: say(`Ask the development team of ${t}: ${first}`, `Demander à l'équipe de développement de ${t} : ${first}`),
      body: say(
        `Runs ${name} in the folder of ${t}, as the owner, with the team installed there, on this request. The team may change the project's code and run its commands, as its own settings allow. It spends the model of the owner's subscription. The run ends with the team's answer, or the question it stops on, at most 60 minutes later.`,
        `Lance ${name} dans le dossier de ${t}, au nom du propriétaire, avec l'équipe qui y est installée, sur cette demande. L'équipe peut changer le code du projet et lancer ses commandes, comme ses propres réglages le permettent. Elle consomme le modèle de l'abonnement du propriétaire. La séance se termine sur la réponse de l'équipe, ou la question où elle s'arrête, au plus tard 60 minutes après.`),
      notice: say(`Risk: high. ${name} runs as the owner in ${t}: it may change its code and run its commands.`, `Risque : élevé. ${name} tourne au nom du propriétaire dans ${t} : il peut changer son code et lancer ses commandes.`),
      cta: say("Ask the team", "Demander à l'équipe"),
      duration: say("up to 60 min", "jusqu'à 60 min"),
      command: `${argv.map(w => (/\s/.test(w) ? JSON.stringify(w) : w)).join(" ")} < (the request), in the folder of ${t}`,
      items: [
        { name: say("The request", "La demande"), what: first },
        { name: name, what: say(`in the folder of ${t}`, `dans le dossier de ${t}`) },
      ],
      writes: [
        say(`the files of ${t}, as the team decides (its own git history keeps them)`, `les fichiers de ${t}, comme l'équipe le décide (son propre historique git les garde)`),
        say("the run's record, in Alta's own folder (never the request)", "le compte rendu de la séance, dans le dossier d'Alta (jamais la demande)"),
      ],
    };
    if (probe && !probe.ready && probe.why) card.blocked = probe.why;
    else if (probe?.unsupported) card.unsupported = say(`The team cannot be started in ${name} yet: ${probe.unsupported}. Only Claude Code is verified.`, `L'équipe ne peut pas encore être lancée dans ${name} : ${probe.unsupported}. Seul Claude Code est vérifié.`);
    return card;
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log, run: runId } = {}) {
    const ready = await teamReady(a, { signal });
    if (!ready.ok) return { ok: false, error: ready.why.en, message: ready.why };
    const { proj, kit } = ready;
    const t = proj.title;
    const how = toolOf(kit, listedTools(kit, proj.path), a);
    if (!how.run) return { ok: false, error: `unsupported: ${how.unsupported}`, message: say(`The team cannot be started in ${toolName(how.tool)} yet: ${how.unsupported}.`, `L'équipe ne peut pas encore être lancée dans ${toolName(how.tool)} : ${how.unsupported}.`) };
    const before = await gitState(proj.path, signal);
    const [prog, ...words] = how.run.argv;
    const rules = teamPermissions(how.run, proj.path);
    for (const x of rules.dropped) log?.(`a permission of the team is not passed on (${x})`);
    if (rules.refused.length) return { ok: false, error: `a prohibition of the team cannot be passed on (${rules.refused[0]})`.slice(0, 300),
      message: say(`The team of ${t} was not started: a prohibition of its settings cannot be passed to ${toolName(how.tool)} (${rules.refused[0]}).`, `L'équipe de ${t} n'a pas été lancée : une interdiction de ses réglages ne peut pas être transmise à ${toolName(how.tool)} (${rules.refused[0]}).`) };
    const args = [...words, ...rules.args];
    log?.(`asking the team of ${proj.id} with ${how.tool}`);
    const startedAt = new Date().toISOString();
    const request = Buffer.from(String(a.request), "utf8");
    const r = await runProgram(bin(prog), args, { cwd: proj.path, stdin: request, unset: PARENT_SESSION, signal, timeoutMs: RUN_TIMEOUT_MS, onLine: l => { const s = shownText(l, proj.path); if (s) log?.(s.slice(0, 300)); } });
    request.fill(0);
    const out = readOutput(r.stdout);
    const after = await gitState(proj.path);
    const git = { branch: after.branch, changed: after.changed, commit: after.commit, committed: !!after.head && after.head !== before.head };
    const text = bounded(shownText(out?.text ?? "", proj.path));
    let result;
    if (r.aborted) result = { ok: false, error: "cancelled", message: say(`The run of the team of ${t} was stopped.`, `La séance de l'équipe de ${t} a été arrêtée.`) };
    else if (r.timedOut) result = { ok: false, error: "took longer than 60 minutes", message: say(`The team of ${t} took longer than 60 minutes: the run was stopped.`, `L'équipe de ${t} a pris plus de 60 minutes : la séance a été arrêtée.`) };
    else if (!out) {
      const why = shownText(r.stderrTail.at(-1) ?? "", proj.path) || `ended with ${r.code}`;
      result = { ok: false, error: `${how.tool}: ${why}`.slice(0, 300), message: say(`${toolName(how.tool)} did not answer in ${t}: ${why}`.slice(0, 500), `${toolName(how.tool)} n'a pas répondu dans ${t} : ${why}`.slice(0, 500)) };
    } else if (out.error) result = { ok: false, error: `${how.tool}: ${out.subtype ?? "error"}${text ? `: ${text.split("\n")[0]}` : ""}`.slice(0, 300), message: say(`The team of ${t} stopped on an error (${out.subtype ?? "error"}).`, `L'équipe de ${t} s'est arrêtée sur une erreur (${out.subtype ?? "error"}).`) };
    else {
      const question = K.endsOnQuestion(text);
      result = { ok: true, message: question ? say(`The team of ${t} asks a question before it goes on.`, `L'équipe de ${t} pose une question avant de continuer.`) : say(`The team of ${t} answered.`, `L'équipe de ${t} a répondu.`), question };
    }
    result = { ...result, project: proj.id, title: t, tool: how.tool, text, git, ...(out?.turns !== undefined ? { turns: out.turns } : {}), ...(out?.denied !== undefined ? { denied: out.denied } : {}), ...(out?.session ? { session: out.session } : {}) };
    // The run's record, beside the project's instances: what came back, never the request.
    try {
      const dir = join(projectState(spaceOf(a), proj.id), "runs");
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      const id = typeof runId === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(runId) ? runId : randomBytes(12).toString("base64url");
      writeFileSync(join(dir, `${id}.json`), JSON.stringify({ run: id, space: spaceOf(a), project: proj.id, startedAt, endedAt: new Date().toISOString(), ...result }, null, 2) + "\n", { mode: 0o600 });
    } catch (e) { log?.(`the run's record could not be written (${e?.code ?? "error"})`); }
    return result;
  },
};
