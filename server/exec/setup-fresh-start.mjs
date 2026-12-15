// Executor setup.fresh-start: a clean start on a Mac that already runs OpenClaw and Alta OS, through the engine's own
// command (engine/STEPS.md §7):
//
//   alta-fresh-start plan --json
//   alta-fresh-start apply --backup <name> --json   (restore <backup>: the undo, a command the card shows)
//
// - The plan card is the engine's `plan` (read only): every service it stops, the brain's database it backs up and
//   renames aside, every folder and LaunchAgent file it moves, with sizes, the backup folder (~/Alta Backups/<UTC
//   time>/: its exact name, chosen by the plan), what stays untouched (`kept`), and the undo command with that
//   folder. The run passes the same name back (`--backup`, from the card the player agreed to): the folder it makes
//   is the one the card named. Nothing found: the card says so (no `already`: the
//   step is not proven yet), and the run only writes the marker the proof reads. A new machine seldom gets here: the
//   first part of its install notes it clean itself (`alta-fresh-start mark`, engine/STEPS.md §7).
// - apply streams the engine's report (its standard error) line by line into the run's journal; its stage (F1 to F5,
//   and "n/m" while it moves) is the phase of the run (core/runs/phases.ts FRESH_START_PHASES). Lines are cleaned (proc.mjs); the engine prints no secret (it opens no
//   secret file: ~/.gbrain/config.json and ~/.openclaw/.env are moved, never read).
// - Nothing is ever deleted: moved on the same disk, the database renamed (never dropped). Undo: `alta-fresh-start
//   restore <backup>` (undo "command"), which first sets aside whatever a newer install made.
// - The proof is the check `fresh` (server/checks/fresh.mjs): the marker of this run, or no previous install active.
//
// Capability `setup`, macOS only, never hosted. Argv constant: the program and `plan`/`apply` `--json`, no argument
// from the page. In the test sandbox (ALTA_SANDBOX=1) the program is tests/fakes/bin/alta-fresh-start: the real
// engine script run against the fake launchctl, openclaw, osascript and Postgres, in the temporary home only.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { assertSandbox } from "../lib/sandbox.mjs";
import { argsProblems } from "./args.mjs";
import { lastJson, runProgram } from "./proc.mjs";
import { engineEnv, engineRoots, insideApp } from "../lib/alta-os.mjs";

const ID = "setup.fresh-start";
const t = (en, fr) => ({ en, fr });
const PLAN_TIMEOUT_MS = 2 * 60 * 1000;
const APPLY_TIMEOUT_MS = 3 * 60 * 60 * 1000;   // a large brain's pg_dump
export const RESTORE = "engine/scripts/install/alta-fresh-start restore";

/** The engine command: on PATH (the fake in the tests), else the engine this server runs engine commands from (never inside the Mac app), else the base's clone. */
export function freshStart() {
  const onPath = bin("alta-fresh-start");
  if (onPath.includes("/") && !insideApp(onPath)) return { cmd: onPath, pre: [] };
  for (const root of engineRoots()) {
    const script = join(root, "engine", "scripts", "install", "alta-fresh-start");
    if (!existsSync(script)) continue;
    assertSandbox({ home: HOME, programs: [script] });
    const py = bin("python3.13");
    if (py.includes("/")) return { cmd: py, pre: ["-I", script] };
    return { cmd: null, missing: "python3.13" };
  }
  return null;
}

/** Runs the engine once and gives its alta.step/1 answer (or a made-up `engine` one when it said nothing). */
/**
 * @param {string} mode
 * @param {{ signal?: AbortSignal, onLine?: (line: string) => void, timeoutMs?: number, backup?: string | null }} [opts]
 */
async function engine(mode, { signal, onLine, timeoutMs, backup = null } = {}) {
  const s = freshStart();
  if (!s?.cmd) return { status: "engine", steps: [], error: s?.missing ? `${s.missing} is missing` : "alta-fresh-start was not found" };
  const r = await runProgram(s.cmd, [...s.pre, mode, ...(backup ? ["--backup", backup] : []), "--json"], { signal, onLine, timeoutMs, env: await engineEnv() });
  const j = lastJson(r.stdout);
  if (!j || j.schema !== "alta.step/1" || j.part !== "fresh-start") {
    return { status: "engine", steps: [], error: r.timedOut ? "it took too long" : r.aborted ? "cancelled" : (r.stderrTail.at(-1) ?? `alta-fresh-start exited ${r.code}`) };
  }
  return j;
}

const clean = l => ({ kind: String(l?.kind ?? "NOTE").slice(0, 8), where: String(l?.where ?? "").slice(0, 12), text: String(l?.text ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 300) });
const str = (x, n = 200) => String(x ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, n);

/** What the page sees of the engine's inventory: paths under ~ (never a value read from a file), sizes in words. */
export function foundOf(j) {
  const f = j?.found ?? {};
  return {
    services: (Array.isArray(f.services) ? f.services : []).slice(0, 40).map(s => ({ label: str(s.label, 120), file: s.plist ? str(s.plist) : null, running: !!s.loaded })),
    folders: (Array.isArray(f.folders) ? f.folders : []).slice(0, 60).map(x => ({ path: str(x.path), what: str(x.what), size: str(x.size_text, 40) })),
    databases: (Array.isArray(f.databases) ? f.databases : []).slice(0, 8).map(d => ({ name: str(d.name, 63), size: str(d.size_text, 40) })),
    ownerPaths: (Array.isArray(f.owner_paths) ? f.owner_paths : []).slice(0, 8).map(o => ({ key: str(o.key, 20), path: str(o.path), present: !!o.exists })),
    appRunning: !!f.app_running,
    postgres: { installed: f.postgres?.installed ?? null, ready: f.postgres?.ready ?? null },
  };
}

/**
 * What stays as it is (the card's `kept`), the engine's KEPT list (engine/scripts/install/alta-fresh-start) in the
 * card's words, in its order: the engine's `kept` answer must have as many lines (tests/exec-fresh-start.test.ts).
 */
export const KEPT = [
  { name: "Homebrew", what: t("and its programs; a Postgres already on the machine keeps running", "et ses programmes ; un Postgres déjà sur la machine reste lancé") },
  { name: "OpenClaw", what: t("the program and the app", "le programme et l'app") },
  { name: "Ollama", what: t("and its models", "et ses modèles") },
  { name: "Claude Code", what: t("and its sign-in", "et sa connexion") },
  { name: t("The Keychain", "Le Trousseau") },
  { name: "~/alta_system", what: t("the repositories, never moved", "les dépôts, jamais déplacés") },
  { name: "~/.local/bin", what: t("and the PATH block of ~/.zprofile", "et le bloc PATH de ~/.zprofile") },
];

/** The name of a backup folder (<UTC time>, maybe -n), as the engine makes it. */
export const BACKUP_NAME = /^\d{8}T\d{6}Z(-\d{1,2})?$/;

/** The plan card from the engine's plan. */
export function cardOf(j) {
  const found = foundOf(j);
  // The exact folder the run makes: named by the plan, passed back to the run (`--backup`).
  const named = j?.backup ? str(j.backup) : null;
  const backup = named && BACKUP_NAME.test(named.split("/").pop()) ? named : null;
  const restore = `${RESTORE} "${backup ?? "~/Alta Backups/<folder>"}"`;
  const card = {
    summary: "Set the previous OpenClaw and Alta install aside, for a clean install",
    title: t("Start clean", "Repartir de zéro"),
    cta: t("Start clean", "Repartir de zéro"),
    lead: t("The current install is backed up and set aside; nothing is deleted.", "L'installation actuelle est sauvegardée et mise de côté ; rien n'est effacé."),
    command: "alta-fresh-start apply --json",
    duration: t("1 to 5 min", "1 à 5 min"),
    reversible: true,
    kept: KEPT,
    found, backup,
    steps: (Array.isArray(j?.steps) ? j.steps : []).slice(0, 120).map(clean),
    undo: { how: "command", command: restore, text: t(
      `Everything comes back with: ${restore}. What a newer install made is set aside first, never deleted.`,
      `Tout revient avec : ${restore}. Ce qu'une installation plus récente a fait est d'abord mis de côté, jamais effacé.`) },
  };
  if (j?.status === "ok") {
    return { ...card,
      body: t("No previous install was found: nothing to move. The run only notes that this machine starts clean, so a later install is never taken for an old one.",
        "Aucune installation précédente n'a été trouvée : rien à déplacer. Le lancement note seulement que cette machine part de zéro, pour qu'une installation faite ensuite ne soit jamais prise pour une ancienne."),
      items: [{ name: t("Nothing to move", "Rien à déplacer"), what: t("this machine is already clean", "cette machine est déjà propre"), done: true }],
      writes: ["~/.local/state/alta/fresh-start.json (the note that this machine starts clean)"] };
  }
  if (j?.status !== "diff") {
    return { ...card, body: t("It sets the previous install aside.", "Elle met l'installation précédente de côté."),
      blocked: t(`The fresh start cannot read this machine: ${str(j?.error ?? j?.steps?.find?.(s => s.kind === "FAIL")?.text ?? j?.status, 240)}`,
        `Le nouveau départ ne peut pas lire cette machine : ${str(j?.error ?? j?.steps?.find?.(s => s.kind === "FAIL")?.text ?? j?.status, 240)}`) };
  }
  const n = found.services.length;
  const items = [
    ...(n ? [{ name: t("Services", "Services"), what: t(`${n} stopped${found.appRunning ? ", the OpenClaw app closed" : ""}`, `${n} arrêté(s)${found.appRunning ? ", l'app OpenClaw fermée" : ""}`) }] : []),
    ...found.databases.map(d => ({ name: t(`Database ${d.name}`, `Base ${d.name}`), what: t(`${d.size}, backed up then renamed aside`, `${d.size}, sauvegardée puis renommée à part`) })),
    ...found.folders.map(f => ({ name: f.path, what: t(`${f.size}, moved`, `${f.size}, déplacé`) })),
  ];
  const writes = [
    ...found.services.map(s => `stop ${s.label}${s.file ? `, move ${s.file} to ${backup}/home/Library/LaunchAgents/` : ""}`),
    ...found.databases.map(d => `back up the database ${d.name} (pg_dump) to ${backup}/databases/${d.name}.dump, then rename it aside (never dropped)`),
    ...found.folders.map(f => `move ${f.path} to ${backup}/home/${f.path.replace(/^~\//, "")}`),
    `${backup}/manifest.json and README.txt (what came from where)`,
    "~/.local/state/alta/fresh-start.json (the note that this machine was set aside)",
  ];
  const owners = found.ownerPaths.map(o => `${o.path}`).join(", ");
  /** @type {import("./proc.mjs").PlanCard} */
  const out = {
    ...card, items, writes,
    body: t(
      `The previous OpenClaw and Alta install is set aside, not deleted: its services stop, its brain's database is backed up and renamed aside, and its folders move to ${backup}, with a list of what came from where.${owners ? ` The owner's own folders named by the old settings stay where they are: ${owners}.` : ""}`,
      `L'installation précédente d'OpenClaw et d'Alta est mise de côté, pas effacée : ses services s'arrêtent, la base de données de son cerveau est sauvegardée et renommée à part, et ses dossiers partent dans ${backup}, avec la liste de ce qui vient d'où.${owners ? ` Les dossiers du propriétaire nommés par les anciens réglages restent où ils sont : ${owners}.` : ""}`),
  };
  if (found.postgres.installed && !found.postgres.ready) {
    out.blocked = t("Postgres does not answer, so the brain's database cannot be backed up: it needs starting first.",
      "Postgres ne répond pas, la base de données du cerveau ne peut donc pas être sauvegardée : il demande d'abord à être démarré.");
  }
  return out;
}

const STAGES = { F1: "prepare", F2: "services", F3: "database", F4: "folders", F5: "finish" };
/**
 * The phase a report line names (its stage F1 to F5) and the share of it done ("n/m" while F4 moves), or null for
 * another line: { phase, within }.
 */
export function phaseOf(line) {
  const m = /^\s*(?:OK|DIFF|WARN|FAIL|NOTE)\s+(F[1-5])\b(.*)$/.exec(String(line ?? ""));
  if (!m) return null;
  const k = m[1] === "F4" ? /\((\d+)\/(\d+)\)/.exec(m[2]) : null;
  return { phase: STAGES[m[1]], within: k ? Math.round((100 * Number(k[1])) / Math.max(1, Number(k[2]))) : 0 };
}

export default {
  id: ID,
  validate(a) { return argsProblems(ID, a ?? {}); },
  probe() { const s = freshStart(); return { found: !!s?.cmd, missing: s?.missing ?? (s ? null : "alta-fresh-start") }; },
  async plan(_a, probe) {
    if (!probe?.found) {
      return { summary: "Set the previous install aside", title: t("Start clean", "Repartir de zéro"),
        body: t("It sets a previous OpenClaw and Alta install aside, into a backup folder.", "Elle met une installation précédente d'OpenClaw et d'Alta de côté, dans un dossier de sauvegarde."),
        blocked: t("The Alta install engine is not on this machine yet: the machine has to be prepared first.", "Le moteur d'installation d'Alta n'est pas encore sur cette machine : la machine doit d'abord être préparée.") };
    }
    // The engine's plan: read only by its contract (launchctl list, file sizes, pg_isready, two SELECTs).
    return cardOf(await engine("plan", { timeoutMs: PLAN_TIMEOUT_MS }));
  },
  /** @param {any} _a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(_a, { signal, log, progress, card } = {}) {
    const onLine = line => {
      log?.(line);
      const p = phaseOf(line);
      if (p) progress?.(p.phase, p.within);
    };
    // The folder the card named (the plan chose it): the run makes that one, or stops before any change.
    const name = typeof card?.backup === "string" ? card.backup.split("/").pop() : null;
    const j = await engine("apply", { signal, onLine, timeoutMs: APPLY_TIMEOUT_MS, backup: name && BACKUP_NAME.test(name) ? name : null });
    const steps = (Array.isArray(j.steps) ? j.steps : []).slice(-120).map(clean);
    const ok = j.status === "ok";
    const backup = j.backup ? str(j.backup) : null;
    return {
      ok, status: j.status, clean: !!j.clean, backup, steps,
      fails: steps.filter(s => s.kind === "FAIL").slice(0, 12),
      ...(backup && !j.clean ? { restore: `${RESTORE} "${backup}"` } : {}),
      ...(ok ? {} : { error: str(j.error ?? steps.find(s => s.kind === "FAIL")?.text ?? `fresh start: ${j.status}`, 300) }),
    };
  },
};
