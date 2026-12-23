// Executor setup.base: the base of Alta OS on this Mac, engine/install-alta-os.sh from the copy of Alta OS the app
// carries (lib/alta-os.mjs): Homebrew (it brings Apple's Command Line Tools), git, python@3.13, node, the PATH block
// in ~/.zprofile, then a check that the Alta OS steps answer (`alta-step list`). It runs no step of Alta OS itself.
//
// The Mac password. Without a terminal window, sudo runs the program named by SUDO_ASKPASS: here
// server/exec/askpass.sh, which shows macOS's own password dialog. The password goes from that dialog to sudo; the
// game, its server, its logs and its files never see it (AGENTS.md §2: the tool's own prompt is the first way).
//
// Asked once. sudo remembers a password per terminal, and with no terminal per parent process: the script's sudo and
// Homebrew's installer's sudo would each ask again. So the script runs on a pseudo-terminal of its own
// (`/usr/bin/script -q /dev/null …`, no window, nothing typed into it: its input is /dev/null): every sudo of the
// install shares that terminal's timestamp, which the script keeps alive while it runs (engine/install-alta-os.sh).
// Nothing holds the password: not a file, not a variable, not this server.
//
// Never behind Alta. macOS does not let a background program take the front (osascript's `activate` is only a
// request): the dialog can open behind Alta's window, or on the desktop while Alta is in full screen. The
// helper drops an empty file in a private folder while its dialog is open (ALTA_ASKPASS_DIR, ../lib/sysdialog.mjs);
// the server sees it, the Mac app steps aside (hides its window, leaving full screen first) so the dialog is in front,
// and comes back when it closes; the page says "macOS is asking for your password in its own window" with a button
// that steps aside again.
//
// Long: 5 minutes to an hour on a blank Mac (Apple's Command Line Tools alone can take an hour on a slow network). The
// run answers once the installer is past its first checks (or has stopped), at most 25 s after the agreement; the
// install goes on in the background as a job (../lib/jobs.mjs): the result names it (`job`), every view of the run says
// whether it still runs and, once it ended, how. The page checks the step's proof (`bin`) the moment it ends, or shows
// its failure. One install at a time: a second plan while one runs is blocked. Quitting the app stops it (the server's
// process group); the next run picks up where it was (every action of the script checks first).
//
// Capability `setup`, macOS only, not hosted. Argv constant: /bin/bash <the script>, no argument. In the test sandbox
// (ALTA_SANDBOX=1) the script is the fake `install-alta-os` of tests/fakes/bin: the real one never runs in a test.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bin, childEnv } from "../lib/bins.mjs";
import { onEnded } from "../lib/child.mjs";
import { altaOsDir, engineEnv } from "../lib/alta-os.mjs";
import { HOME } from "../lib/paths.mjs";
import { SANDBOX, assertSandbox } from "../lib/sandbox.mjs";
import { watchAskpass } from "../lib/sysdialog.mjs";
import { startJob } from "../lib/jobs.mjs";
import { milestones, orDownload } from "../runs/milestones.mjs";

export const ASKPASS = join(dirname(fileURLToPath(import.meta.url)), "askpass.sh");
const PROGRAMS = ["brew", "git", "python3.13", "node"];
const SETTLE_MS = Number(process.env.ALTA_SETUP_SETTLE_MS ?? 25000);

let current = null; // { child, lines, code } while the install runs, and after (its result)

// The installer's lines that start a phase of the run (core/runs/phases.ts BASE_MAC_PHASES), never going back: its
// step lines, then Homebrew's own once Apple's Command Line Tools are behind.
/** @type {[RegExp, string][]} */
const PHASES = [[/==> \[01\]/, "preflight"], [/==> \[02\]/, "clt"], [/Homebrew/, "brew"], [/==> \[03\]/, "engine"]];
const ORDER = PHASES.map(([, p]) => p);
/** The phase a line of the installer moves the run to (never back), or the one it was in. */
export function phaseOfLine(line, at = null) {
  let out = at;
  for (const [re, p] of PHASES) if (re.test(line) && ORDER.indexOf(p) > ORDER.indexOf(out ?? "")) out = p;
  return out;
}

const found = name => { const p = bin(name); return p.includes("/") && !p.startsWith("/usr/bin/") ? p : null; };

/** The script to run: the fake in tests, else the copy's install-alta-os.sh. */
export function installer() {
  if (SANDBOX) {
    const p = bin("install-alta-os");
    if (!p.includes("/")) throw new Error("the fake install-alta-os is missing");
    assertSandbox({ home: HOME, programs: [p] });
    return { file: p, argv: [] };
  }
  const file = join(altaOsDir(), "engine", "install-alta-os.sh");
  return { file: "/bin/bash", argv: [file], script: file };
}

const SCRIPT = "/usr/bin/script";
/** The installer on a pseudo-terminal of its own (macOS's `script`: -q quiet, /dev/null keeps no typescript file). */
export function onTerminal({ file, argv }) {
  return process.platform === "darwin" && existsSync(SCRIPT) ? { file: SCRIPT, argv: ["-q", "/dev/null", file, ...argv] } : { file, argv };
}

/** A line of the pseudo-terminal: no carriage return, nor the echo of the end of its (empty) input ("^D"). */
const clean = l => l.replace(/\r/g, "").replace(/^\^D\x08*/, "");

/** Last lines of the installer, for the card and the result: its own words, never a secret (it reads none). */
const tail = (lines, n = 3) => lines.slice(-n).map(l => l.replace(/\x1b\[[0-9;]*m/g, "").trim()).filter(Boolean);

/** Why it stopped: the installer's last FAIL line, else its last lines, else a plain sentence. */
const failure = lines => {
  const fail = lines.filter(l => /FAIL/.test(l)).map(l => l.replace(/\x1b\[[0-9;]*m/g, "").trim());
  return (fail.at(-1) ?? (tail(lines).join(" · ") || "the install stopped")).slice(0, 300);
};

/**
 * How far the install is within its phase, from its own lines (5 minutes to an hour): the installer prints no
 * percentage, so each known milestone moves the phase's share, and each package Homebrew installs a little more.
 */
const WITHIN = {
  preflight: milestones([[/Disk: .* free/, 60]]),
  clt: orDownload(milestones([[/Installing Apple's Command Line Tools/, 5], [/ok\s+Command Line Tools/, 100]])),
  brew: milestones([
    [/Downloading and installing Homebrew|Installing Homebrew/i, 2], [/Homebrew already installed|Installation successful/, 30],
    [/PATH block written/, 35], [/\bok\s+git\b/, 50], [/\bok\s+python@3\.13\b/, 70], [/\bok\s+node\b/, 95],
  ], { match: /Pouring|Bottle .*\(|Fetching/, from: 30, to: 93, step: 0.5 }), // a package Homebrew installs: a small step
};

export default {
  id: "setup.base",
  validate(a) { return a && Object.keys(a).length ? ["setup.base takes no argument"] : []; },
  probe() {
    const have = Object.fromEntries(PROGRAMS.map(n => [n, !!found(n)]));
    const i = installer();
    return { have, running: !!current && current.code === undefined, script: i.script ?? i.file, scriptThere: existsSync(i.script ?? i.file) };
  },
  plan(_a, probe) {
    const missing = PROGRAMS.filter(n => !probe.have[n]);
    const card = {
      summary: "Install the base of this Mac: Homebrew, git, Python 3.13 and Node",
      title: { en: "Prepare the Mac", fr: "Préparer le Mac" },
      body: {
        en: `Alta installs the base tools the Mac needs: Homebrew (with Apple's Command Line Tools), git, Python 3.13 and Node. ${missing.length ? `Missing now: ${missing.join(", ")}.` : "They look installed: this only checks them."} macOS asks for the Mac password once, in its own window: it is typed there, Alta never sees it (Alta steps aside so that window shows). It takes 5 minutes to an hour (Apple's Command Line Tools can be slow to download) and downloads about 1 GB from brew.sh and github.com. Alta goes on meanwhile.`,
        fr: `Alta installe les outils de base du Mac : Homebrew (avec les Command Line Tools d'Apple), git, Python 3.13 et Node. ${missing.length ? `Il manque : ${missing.join(", ")}.` : "Ils ont l'air installés : ça ne fait que les vérifier."} macOS demande le mot de passe du Mac une fois, dans sa propre fenêtre : il se tape là, Alta ne le voit jamais (Alta s'écarte pour que cette fenêtre se voie). Ça prend de 5 minutes à une heure (les Command Line Tools d'Apple peuvent être lents à télécharger) et télécharge environ 1 Go depuis brew.sh et github.com. Alta continue pendant ce temps.`,
      },
      command: "bash ~/alta_system/alta-os/engine/install-alta-os.sh",
      writes: ["Homebrew in /opt/homebrew (and Apple's Command Line Tools)", "git, python@3.13, node (Homebrew)", "a PATH block in ~/.zprofile"],
      reversible: false,
      // The short list the card shows first (core/runs/card.ts); the body above is folded under Details.
      items: [
        { name: "Homebrew", what: { en: "installs the other tools", fr: "installe les autres outils" }, ...(probe.have.brew ? { done: true } : {}) },
        { name: "git", what: { en: "keeps versions of files", fr: "garde les versions des fichiers" }, ...(probe.have.git ? { done: true } : {}) },
        { name: "Python 3.13", what: { en: "runs Alta's install", fr: "fait tourner l'installation d'Alta" }, ...(probe.have["python3.13"] ? { done: true } : {}) },
        { name: "Node", what: { en: "runs the agents' runtime", fr: "fait tourner le runtime des agents" }, ...(probe.have.node ? { done: true } : {}) },
      ],
      duration: { en: "5 to 60 min", fr: "5 à 60 min" },
      size: { en: "about 1 GB", fr: "environ 1 Go" },
    };
    if (probe.running) card.blocked = { en: "The install is already running: it proves itself when it is done.", fr: "L'installation tourne déjà : l'étape se valide seule quand elle est finie." };
    else if (!probe.scriptThere) card.blocked = { en: "The app's copy of Alta OS is missing (~/alta_system/alta-os): the app brings it back when it opens again.", fr: "La copie d'Alta OS de l'app manque (~/alta_system/alta-os) : l'app la remet quand elle s'ouvre à nouveau." };
    return card;
  },
  async run(_a, { signal, log, progress }) {
    if (current && current.code === undefined) return { ok: false, error: "the install is already running" };
    const { file, argv } = onTerminal(installer());
    // No terminal window: sudo uses SUDO_ASKPASS. Homebrew's installer uses it too (sudo -A). The helper's folder
    // (private, empty) says when its dialog is open; in the sandbox its dialog is the fake osascript.
    const dir = mkdtempSync(join(tmpdir(), "alta-dialog-"));
    /** @type {Record<string, string>} */
    const extra = { ...(await engineEnv()), SUDO_ASKPASS: ASKPASS, ALTA_ASKPASS_DIR: dir, NO_COLOR: "1", HOMEBREW_NO_ANALYTICS: "1", ALTA_OS_DIR: altaOsDir() };
    if (SANDBOX) { const osa = bin("osascript"); assertSandbox({ home: HOME, programs: [osa] }); extra.ALTA_FAKE_OSASCRIPT = osa; }
    const env = childEnv(extra);
    delete env.ELECTRON_RUN_AS_NODE;
    let child;
    try { child = spawn(file, argv, { env, stdio: ["ignore", "pipe", "pipe"], signal }); }
    catch (e) { rmSync(dir, { recursive: true, force: true }); throw e; }
    const run = current = { child, lines: [], code: undefined };
    const job = startJob();
    const unwatch = watchAskpass(dir, "setup.base");
    const done = () => { unwatch(); rmSync(dir, { recursive: true, force: true }); };
    log("base install started");
    let phase = null, within = 0;
    // Whole lines: one cut between two reads would hide a step, or half of why it stopped.
    const onData = () => {
      let rest = "";
      return c => {
        const parts = (rest + c).split("\n");
        rest = parts.pop() ?? "";
        onLines(parts);
      };
    };
    const onLines = list => {
      for (const raw of list) {
        const l = clean(raw);
        if (!l.trim()) continue;
        run.lines.push(l); if (run.lines.length > 400) run.lines.shift();
        process.stdout.write(`[base] ${l}\n`); // the app's log (its own log is ~/Library/Logs/alta-os-install-*.log)
        // Never a silent wait: a step line starts its phase; a milestone moves the share of it done.
        const next = phaseOfLine(l, phase);
        if (next !== phase) { phase = next; within = 0; progress?.(phase, 0); }
        const w = phase ? WITHIN[phase]?.(l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").trim(), within) : undefined;
        if (w !== undefined && w !== within) { within = w; progress?.(phase, within); }
        const step = /==> \[(\d+)\] (.+?)\s+\(/.exec(l);
        if (step) log(`step ${step[1]}: ${step[2]}`);
        // Why it stopped, in the installer's own words ("FAIL Only 17 GB free on the disk, …"): the page says it.
        else if (/\bFAIL\b/.test(l)) log(l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").trim());
      }
    };
    const reads = [child.stdout, child.stderr].map(s => { const read = onData(); s.setEncoding("utf8").on("data", read); return read; });
    const ended = new Promise(resolve => {
      child.on("error", e => { run.code = -1; run.lines.push(String(e.message)); done(); job.end(false, failure(run.lines)); resolve(); });
      // Its last lines read first: the reason it stopped is among them.
      onEnded(child, code => { for (const read of reads) read("\n"); run.code = code; done(); log(`base install ended (${run.code})`); job.end(run.code === 0, failure(run.lines)); resolve(); });
    });
    // Answer once the preflight (and its password) is behind, or the install stopped, or SETTLE_MS passed.
    const past = new Promise(resolve => { const t = setInterval(() => { if (run.lines.some(l => /==> \[0[2-9]\]/.test(l))) { clearInterval(t); resolve(); } }, 250); ended.then(() => clearInterval(t)); });
    await Promise.race([ended, past, new Promise(r => setTimeout(r, SETTLE_MS))]);
    if (run.code !== undefined && run.code !== 0) return { ok: false, error: failure(run.lines) };
    // No window is opened (no `opened`): the install goes on as a job, followed by the page until it ends.
    return { ok: true, job: job.id, running: run.code === undefined, last: tail(run.lines) };
  },
};
