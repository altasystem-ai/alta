// The base of the machine (engine/install-alta-os.sh), shared by the executors setup.brew, setup.alta-os and
// setup.machine (setup.base, the Mac app's way with macOS's own password dialog, is server/exec/setup-base.mjs). The script installs only what the eight parts need to run, in this order, and is re-runnable:
//
//   0 preflight   Apple silicon, an admin user, not root, 20 GB free, sudo once
//   1 packages    Apple's Command Line Tools, Homebrew, git, python@3.13, node; the PATH block in ~/.zprofile
//   2 Alta OS     the checkout it runs from (the Mac app's copy of Alta OS, never the app itself), else a clone, then `alta-step list`
//
// It needs the Mac's password (sudo: Homebrew and the Command Line Tools). Two ways, the card offers both:
//
// - `page` (no Terminal, nothing technical): the password is typed in the card (a `secret` input, `password`). It
//   reaches this executor as the run's one-time Buffer (`ctx.secret("password")`), and goes to sudo through
//   engine/scripts/install/alta-askpass, which reads it from a named pipe this server serves during the run
//   (askpass.mjs: never argv, never the environment, never a file). The script runs here, without a window:
//   `SUDO_ASKPASS=<helper> ALTA_ASKPASS_FIFO=<pipe> NONINTERACTIVE=1 install-alta-os.sh`, every sudo is `sudo -A`, the
//   Command Line Tools come from `softwareupdate -i` (no GUI prompt). Its report streams into the run's journal as it
//   comes, with its progress as the phases of the table (core/runs/phases.ts BASE_PHASES): preflight, packages, Alta OS. The Buffer is zeroed when the run ends, whatever happens.
// - `terminal` (the fallback): a Terminal window runs the same script and sudo asks the password there; Alta
//   never sees it.
//
// Each of the four executors runs the same script: it does what is missing and skips the rest. Their cards differ
// only by what they promise. Proof: `bin { name: "brew" }`, `bin { name: "python3.13" }`, `part`… (the step's check).
//
// Not an executor: the engine only loads the files its table names.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { assertSandbox } from "../lib/sandbox.mjs";
import { altaStep, baseScript } from "./alta.mjs";
import { passwordLine, servePassword } from "./askpass.mjs";
import { runProgram } from "./proc.mjs";
import { engineEnv, engineRoot, insideApp } from "../lib/alta-os.mjs";
import { openInTerminal } from "./terminal.mjs";

const t = (en, fr) => ({ en, fr });
const found = name => bin(name).includes("/");
const BASE_TIMEOUT_MS = 90 * 60 * 1000;   // the Command Line Tools and Homebrew: up to an hour on a slow link

export const PROMISES = {
  "setup.brew": t("Homebrew, the package manager of the Mac (with Apple's command line tools)", "Homebrew, le gestionnaire de paquets du Mac (avec les outils en ligne de commande d'Apple)"),
  "setup.alta-os": t("Alta OS itself, the engine that installs the rest", "Alta OS lui-même, le moteur qui installe le reste"),
  "setup.machine": t("the checks of the machine (Apple silicon, an admin account, 20 GB free) and the base of the install", "les vérifications de la machine (Apple silicon, un compte admin, 20 Go libres) et la base de l'installation"),
};

/** The base script: a fake of the tests first (on the search path), else the one of the engine commands run from (baseScript). */
export function basePath() {
  const p = bin("install-alta-os.sh");
  if (p.includes("/") && !insideApp(p)) return p;
  const shipped = baseScript();
  if (shipped) assertSandbox({ home: HOME, programs: [shipped] });
  return shipped;
}

/** The SUDO_ASKPASS helper shipped with the engine (run by sudo, never by the server). */
export function askpassPath() {
  const p = join(engineRoot(), "engine", "scripts", "install", "alta-askpass");
  return existsSync(p) ? p : null;
}

/** Can a Terminal window open here? A local machine with a terminal and a screen. */
const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));

export function probeBase(env) {
  return { script: !!basePath(), askpass: !!askpassPath(), terminal: terminalHere(env), brew: found("brew"), git: found("git"), python: found("python3.13"), engine: !!altaStep()?.cmd };
}

/** The run's password, once: a Buffer, or null. */
function takePassword(ctx) {
  const s = typeof ctx?.secret === "function" ? ctx.secret("password") : null;
  if (s === null || s === undefined) return null;
  return Buffer.isBuffer(s) ? s : Buffer.from(String(s), "utf8");
}

// The script's own step lines ("==> [02] Packages") start a phase; Apple's Command Line Tools and Homebrew's lines move
// the packages phase along (the share of it done when one is seen).
/** @type {[RegExp, string, number][]} */
const STEPS = [[/==> \[01\] Preflight/, "preflight", 0], [/==> \[02\] Packages/, "packages", 0], [/Command Line Tools/, "packages", 30],
  [/Homebrew|==> (Downloading|Installing|Pouring)/, "packages", 60], [/==> \[03\] Alta OS/, "engine", 0]];
const ORDER = ["preflight", "packages", "engine"];
/** The phase and its share a line moves the run to, never back: { phase, within }. */
export function basePhaseOf(line, at = { phase: null, within: 0 }) {
  let out = at;
  // The download of the Command Line Tools fills the share between them and Homebrew.
  const pct = Number(/downloading the Command Line Tools: (\d{1,3})%/.exec(line)?.[1] ?? 0);
  for (const [re, phase, from] of STEPS) {
    if (!re.test(line)) continue;
    const within = from === 30 ? from + Math.floor(pct * 0.3) : from;
    const later = ORDER.indexOf(phase) > ORDER.indexOf(out.phase ?? "");
    if (later || (phase === out.phase && within > out.within)) out = { phase, within };
  }
  return out;
}

/**
 * Runs the script here, sudo fed through the askpass pipe.
 * @param {Buffer} buf
 * @param {import("./proc.mjs").RunCtx} ctx
 */
async function runFromPage(buf, { signal, log, progress }) {
  const path = basePath(), helper = askpassPath();
  if (!path) return { ok: false, error: "install-alta-os.sh is not here" };
  if (!helper) return { ok: false, error: "the password helper of the engine is missing" };
  const line = passwordLine(buf);
  if (!line) return { ok: false, error: "the password is empty or holds a line break" };
  const served = await servePassword(line);
  let at = { phase: null, within: 0 };
  try {
    const r = await runProgram(path, [], {
      signal, timeoutMs: BASE_TIMEOUT_MS, lines: "both",
      env: { ...(await engineEnv()), SUDO_ASKPASS: helper, ALTA_ASKPASS_FIFO: served.fifo, NONINTERACTIVE: "1", HOMEBREW_NO_ANALYTICS: "1" },
      onLine: l => {
        log?.(l);
        const next = basePhaseOf(l, at);
        if (next !== at) { at = next; progress?.(at.phase, at.within); }
      },
    });
    const asked = served.reads();
    log?.("base install ended", { exit: r.code, passwordAsked: asked });
    if (r.code === 0) return { ok: true, way: "page" };
    // Stopped in the preflight after sudo asked: the password was refused (the script's own line about it never
    // reaches the journal: a line naming a password is dropped by the cleaner).
    const refused = (at.phase ?? "preflight") === "preflight" && asked > 0;
    return {
      ok: false, way: "page",
      error: r.timedOut ? "the base install took too long" : r.aborted ? "cancelled"
        : refused ? "the Mac refused this password"
        : (r.stderrTail.filter(l => /FAIL/.test(l)).at(-1) ?? r.stderrTail.at(-1) ?? `install-alta-os.sh exited ${r.code}`),
    };
  } finally {
    await served.stop();
  }
}

export const make = id => ({
  id,
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) p.push(k === "password" ? "password is a secret: it is never given in args" : `unknown argument ${k}`);
    return p;
  },
  probe(a, env) { return probeBase(env); },
  plan(a, probe, env) {
    const term = probe?.terminal ?? terminalHere(env);
    const have = [probe.brew && "Homebrew", probe.git && "git", probe.python && "Python 3.13", probe.engine && "Alta OS"].filter(Boolean);
    const already = { en: `Already here: ${have.join(", ") || "nothing yet"}.`, fr: `Déjà là : ${have.join(", ") || "rien pour l'instant"}.` };
    /** @type {import("./proc.mjs").PlanCard} */
    const card = {
      summary: "Run the base install of Alta OS (install-alta-os.sh), the Mac password given once",
      title: t("Prepare the ground", "Préparer le terrain"),
      body: {
        en: `It installs ${PROMISES[id].en}. The Mac's password goes here: from this page to the owner's own server, then to the Mac's sudo through a private pipe, never into a file or a log, and is erased when the install ends. ${term ? "A Terminal window can ask for it instead. " : ""}${already.en}`,
        fr: `Elle installe ${PROMISES[id].fr}. Le mot de passe du Mac se tape ici : il va de cette page au serveur du propriétaire, puis au sudo du Mac par un tuyau privé, jamais dans un fichier ni un journal, et il est effacé à la fin de l'installation. ${term ? "Une fenêtre Terminal peut aussi le demander. " : ""}${already.fr}`,
      },
      ways: term ? ["page", "terminal"] : ["page"],
      secret: { input: "password", via: "askpass" },
      command: "SUDO_ASKPASS=engine/scripts/install/alta-askpass NONINTERACTIVE=1 engine/install-alta-os.sh",
      ...(term ? { terminalCommand: "engine/install-alta-os.sh" } : {}),
      writes: ["Apple's Command Line Tools, Homebrew in /opt/homebrew, git, python@3.13, node, the PATH block of ~/.zprofile, and Alta OS"],
      hosts: ["brew.sh", "github.com", "swscan.apple.com"],
      reversible: false,
      undo: { how: "none", text: t("Nothing is removed by Alta; Homebrew and its packages stay.", "Alta ne retire rien ; Homebrew et ses paquets restent.") },
    };
    if (!probe.script) card.blocked = t("The base install script is not shipped with this copy of Alta.", "Le script d'installation de base n'est pas fourni avec cette copie d'Alta.");
    else if (!probe.askpass && !term) card.blocked = t("The password helper of the engine is missing from this copy of Alta.", "L'aide au mot de passe du moteur manque dans cette copie d'Alta.");
    return card;
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, ctx = {}) {
    const { log, env } = ctx;
    const pw = takePassword(ctx);
    try {
      if (pw) return await runFromPage(pw, ctx);
      if (!terminalHere(env) && env) return { ok: false, error: "the Mac's password goes in the card: there is no Terminal window here" };
      const path = basePath();
      if (!path) return { ok: false, error: "install-alta-os.sh is not here" };
      const r = await openInTerminal({ name: "install-alta-os.sh", path, args: [], banner: "Alta: the base install. The Mac password is asked once here. This window can be closed when it is done.", log });
      return { ...r, way: "terminal" };
    } finally {
      pw?.fill(0);
    }
  },
});
