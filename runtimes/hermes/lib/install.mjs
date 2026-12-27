// `detect`, `runtime.install` and the check `runtime { id, state }` of the adapter hermes (alta-runtime §3, §8).
// Seen on Hermes Agent v1.0.8 in a test VM (runtimes/hermes/README.md):
//
//   detect    read from the install, never a command that looks for updates (`hermes --version` asks git whether an
//             update exists): the version is `displayVersion` of ~/.hermes/hermes-agent/install-stamp.json (written by
//             the installer and by `hermes update`); healthy: ~/.hermes/gateway_state.json says `gateway_state:
//             "running"` and its `pid` is a live process. No program is run, no network, no model call. One host
//             gateway serves every profile (agent): it runs their cron jobs and their channels.
//   install   nothing to do when detect says present, in range and healthy. Otherwise, after the plan card:
//             0. on a Mac with no git (Apple's Command Line Tools are not there), Apple's own window installs them: the
//                card says so, the job waits for them (lib/apple-tools.mjs).
//             1. the official installer, pinned: scripts/install.sh of tag v1.0.8, its sha256 checked, run with
//                bash and a constant argv: --non-interactive --skip-computer-use --commit <v1.0.8> (no setup wizard, no
//                login, no model; the desktop-control driver left out; that version and no later one). It clones Hermes into ~/.hermes/hermes-agent, gets uv and
//                Python, and writes ~/.local/bin/hermes and a PATH line in the shell's rc files. 3 to 4 minutes.
//             2. the main agent's own folder, ~/.hermes/workspace, as its working folder (`terminal.cwd`); `hermes gateway install --start-now`: the launchd (macOS) or systemd --user (Linux) service.
//             3. Alta's plugin in Hermes' default profile (lib/link.mjs).
//             The installer takes minutes: `apply` answers at once with a job (server/lib/jobs.mjs) and goes on in
//             the background; the job's file says how it ended. Only the gateway missing: done in the turn.
//   check     `runtime { state: "installed" }`: present and in range; `{ state: "alive" }`: and the gateway runs.
//
// Undo: Hermes' own `hermes uninstall` (shown on the card); the game deletes nothing.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { core } from "../../../server/lib/core.mjs";
import { HOME } from "../../../server/lib/paths.mjs";
import { assertSandbox, SANDBOX } from "../../../server/lib/sandbox.mjs";
import { childEnv } from "../../../server/lib/bins.mjs";
import { startJob } from "../../../server/lib/jobs.mjs";
import { hermesHome, hm, program, say, why } from "./hm.mjs";
import { workOf } from "./agent.mjs";
import { cfgOf } from "./config.mjs";
import { appleTools } from "./apple-tools.mjs";
import { link } from "./link.mjs";

const SV = await core("charts/semver.ts");
export const INSTALLER = {
  url: "https://raw.githubusercontent.com/NousResearch/hermes-agent/v1.0.8/scripts/install.sh",
  sha256: "4ce214a9ab9b862c1c950f2fa7fc5cb7d8da4e62fae82e3f775e82ce8ed0265c",
  // the commit of v1.0.8: without it the script takes the latest release, whatever it is that day
  argv: ["--non-interactive", "--skip-computer-use", "--commit", "a6a705983d77be85fa50121eb5f7768f4f6c321d"],
};
/** The version that installer brings. */
export const PINNED = "1.0.8";
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

const readJson = async f => { try { return JSON.parse(await readFile(f, "utf8")); } catch { return null; } };
const alivePid = pid => { if (!Number.isInteger(pid) || pid <= 1) return false; try { process.kill(pid, 0); return true; } catch (e) { return e?.code === "EPERM"; } };

/** The version of the installed checkout, from its install stamp (no program run), or null. */
export async function installedVersion() {
  const st = await readJson(join(hermesHome(), "hermes-agent", "install-stamp.json"));
  const v = String(st?.displayVersion ?? st?.baseVersion ?? "");
  return SEMVER.test(v) ? v : null;
}

/**
 * The host gateway, from its state file: `known` the file is there, `alive` its pid is a live process (whatever state it
 * says: starting, degraded, draining…), `running` alive and serving its agents. Reads two files; runs nothing.
 */
export async function gatewayState() {
  const st = await readJson(join(hermesHome(), "gateway_state.json"));
  const alive = alivePid(st?.pid);
  // `degraded` serves its agents, one of its channels aside; with an `exit_reason`, it is Hermes' watchdog stopping it.
  const running = alive && (st?.gateway_state === "running" || (st?.gateway_state === "degraded" && !st.exit_reason));
  // What Hermes says of each channel it serves, by `<platform>`, or `<profile>:<platform>` for a profile of an agent. A
  // line of a gateway that ended stays in the file with its `writer_pid`: it says nothing of this one.
  const platforms = Object.fromEntries(Object.entries(st?.platforms && typeof st.platforms === "object" ? st.platforms : {})
    .filter(([, p]) => p && typeof p === "object" && (p.writer_pid === undefined || p.writer_pid === st.pid)));
  return { known: !!st, alive, running, platforms, profiles: Array.isArray(st?.served_profiles) ? st.served_profiles.map(String) : [] };
}

/** What is on this machine: { present, version?, inRange?, healthy?, detail }. Never throws, never runs a program. */
export async function detect(manifest) {
  const p = program();
  if (!p.includes("/")) return { present: false, detail: "hermes is not on this machine" };
  const version = await installedVersion();
  if (!version) return { present: false, detail: "Hermes' install says no version" };
  let inRange = false;
  try { inRange = SV.satisfies(version, String(manifest?.runtime ?? "*")); } catch { /* not a version the range reads: out of range */ }
  const healthy = (await gatewayState()).running;
  return { present: true, version, inRange, healthy,
    detail: `Hermes Agent ${version}${inRange ? "" : `, outside ${manifest?.runtime}`}${healthy ? ", its gateway runs" : ", its gateway does not run"}` };
}

export const ready = d => !!(d?.present && d.inRange && d.healthy);

/**
 * A file from the network. GitHub answers 429 for a minute now and then, and a network blinks: those are asked again, for
 * about two minutes; any other refusal (404) is said at once.
 * @param {string} url @param {{ waits?: number[], log?: (line: string) => void }} [opts]
 */
export async function download(url, { waits = [5000, 15000, 30000, 60000], log } = {}) {
  for (let i = 0; ; i++) {
    let said;
    try {
      const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(60000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      said = r.status === 429 ? "GitHub limits downloads for now (429), try again in a few minutes" : `the answer was ${r.status}`;
      if (r.status !== 429 && r.status < 500) i = waits.length;   // not a matter of time
    } catch { said = "no answer from the network"; }
    if (i >= waits.length) throw new Error(`the installer did not download: ${said}`);
    log?.(`the installer did not download yet: ${said}; asked again in ${waits[i] / 1000} s`);
    await new Promise(r => setTimeout(r, waits[i]));
  }
}

/** The installer to run: the fake one in the test sandbox (ALTA_HERMES_INSTALLER), else the pinned script, checked. */
async function installer(log) {
  if (SANDBOX) {
    const f = process.env.ALTA_HERMES_INSTALLER;
    if (!f) throw new Error("sandbox: no ALTA_HERMES_INSTALLER");
    assertSandbox({ home: HOME, programs: [f] });
    return { file: f, argv: INSTALLER.argv };
  }
  const body = await download(INSTALLER.url, { log });
  if (createHash("sha256").update(body).digest("hex") !== INSTALLER.sha256) throw new Error("the installer is not the one this adapter was checked with");
  const dir = await mkdtemp(join(tmpdir(), "alta-hermes-"));
  const file = join(dir, "install.sh");
  await writeFile(file, body, { mode: 0o700 });
  return { file: "/bin/bash", argv: [file, ...INSTALLER.argv] };
}

/**
 * @param {string} file
 * @param {string[]} argv
 * @param {{ signal?: AbortSignal, log?: (line: string) => void, timeout?: number }} [opts]
 */
function run(file, argv, { signal, log, timeout = 30 * 60000 } = {}) {
  return new Promise(resolve => {
    const child = execFile(file, argv, { env: childEnv({ NO_COLOR: "1", HOME }), timeout, maxBuffer: 32 * 1024 * 1024, signal, encoding: "utf8" },
      (e, out, err) => resolve({ ok: !e, code: e ? (typeof e.code === "number" ? e.code : 1) : 0, out: String(out ?? ""), err: String(err ?? "").slice(-2000) }));
    child.stdin?.end();
    child.stdout?.on("data", d => String(d).split("\n").filter(l => /^\s*[✓→✗]/.test(l)).forEach(l => log?.(l.trim().slice(0, 200))));
  });
}

/** The main agent works in its own folder, as `locate` says: a channel's conversations start there, and read its AGENTS.md. */
async function mainFolder() {
  const work = workOf("main");
  await mkdir(work, { recursive: true, mode: 0o700 });
  // A folder the owner chose stays; "." is Hermes' own default.
  const now = cfgOf("main")?.terminal?.cwd;
  if (now && now !== ".") return null;
  const r = await hm(["config", "set", "terminal.cwd", work], { timeout: 60000 });
  return r.ok ? null : why(r, "hermes config set terminal.cwd failed");
}

/**
 * runtime.install, and runtime.update (`update`): Hermes brought to the version this adapter was checked with, by the same
 * pinned installer (`hermes update` takes the latest release, whatever it is that day), then a gateway that runs it. A
 * version of the range that is newer stays: an update never goes back.
 */
export const make = (manifest, update) => {
  const id = update ? "runtime.update" : "runtime.install";
  const behind = d => d.present && (!d.inRange || SV.compare(d.version, PINNED) < 0);
  /** Nothing for the installer to bring. */
  const has = d => d.present && d.inRange && !(update && behind(d));
  return {
    id,
    validate(a) {
      const p = Object.keys(a ?? {}).filter(k => k !== "runtime").map(k => `unknown argument ${k}`);
      if (a?.runtime !== undefined && a.runtime !== manifest.id) p.push(`runtime: ${manifest.id}`);
      return p;
    },
    async probe() { return { detect: await detect(manifest), tools: await appleTools.missing() }; },
    async plan(a, probe) {
      const d = probe?.detect ?? await detect(manifest);
      const base = {
        summary: update ? "Update Hermes Agent" : "Install Hermes Agent",
        title: update ? say("Update Hermes Agent", "Mettre à jour Hermes Agent") : say("Install Hermes Agent", "Installer Hermes Agent"),
        command: `bash install.sh ${INSTALLER.argv.join(" ")} (Hermes' own installer, v1.0.8, sha256 checked); hermes gateway install --start-now; hermes plugins enable alta-link`,
        writes: ["~/.hermes/", "~/.local/bin/hermes", "~/.zshrc, ~/.zprofile (a PATH line)", "the gateway's login service"],
        undo: { how: "command", command: "hermes uninstall", text: say("Hermes' own uninstaller removes what its installer added; the game never deletes anything.", "Le désinstalleur de Hermes retire ce que son installeur a ajouté ; le jeu n'efface jamais rien.") },
      };
      if (update && !d.present) return { ...base, blocked: say("Hermes Agent is not on this machine: it is installed first.", "Hermes Agent n'est pas sur cette machine : il s'installe d'abord.") };
      if (update && !has(d)) return { ...base, command: `${base.command.split(";")[0]}; hermes gateway restart --yes`,
        body: say(`Hermes Agent ${d.version} goes to ${PINNED}, by its own installer; its agents, conversations and settings stay. Its gateway restarts at the end: a turn that runs then is cut.`, `Hermes Agent ${d.version} passe à ${PINNED}, par son propre installeur ; ses agents, ses conversations et ses réglages restent. Sa gateway redémarre à la fin : un tour en cours à ce moment-là est coupé.`) };
      if (update || ready(d)) return { ...base, already: true, writes: [],
        body: update ? say(`Nothing to do: Hermes Agent ${d.version} is here.`, `Rien à faire : Hermes Agent ${d.version} est là.`) : say(`Nothing to do: Hermes Agent ${d.version} is here and its gateway runs.`, `Rien à faire : Hermes Agent ${d.version} est là et sa gateway tourne.`) };
      if (d.present && d.inRange) return { ...base, command: "hermes gateway install --start-now", writes: ["the gateway's login service"],
        body: say(`Hermes Agent ${d.version} is here; its gateway is installed as a login service and started.`, `Hermes Agent ${d.version} est là ; sa gateway est installée comme service de session et démarrée.`) };
      const tools = probe?.tools ?? await appleTools.missing();
      const first = tools ? say(" First, macOS opens its own window to install Apple's command line tools (git), which Hermes needs: the button Install there, then everything goes on alone. The window may open behind another one: its icon is in the Dock.", " D'abord, macOS ouvre sa propre fenêtre pour installer les outils en ligne de commande d'Apple (git), dont Hermes a besoin : le bouton Installer de cette fenêtre, puis tout continue seul. La fenêtre peut s'ouvrir derrière une autre : son icône est dans le Dock.") : say("", "");
      const body = d.present
          ? say(`Hermes Agent ${d.version} is outside ${manifest.runtime}: its installer brings it to the version this adapter knows.`, `Hermes Agent ${d.version} est hors de ${manifest.runtime} : son installeur l'amène à la version que cet adaptateur connaît.`)
          : say("Hermes Agent is not on this machine: its own installer puts it in ~/.hermes, with no account and no model, then its gateway starts.", "Hermes Agent n'est pas sur cette machine : son propre installeur le met dans ~/.hermes, sans compte ni modèle, puis sa gateway démarre.");
      return { ...base, ...(tools ? { command: `xcode-select --install; ${base.command}`, writes: ["Apple's command line tools", ...base.writes] } : {}),
        body: say(body.en + first.en, body.fr + first.fr) };
    },
    /** @param {any} a @param {import("../../lib/home.mjs").RunCtx} [ctx] */
    async run(a, { log, host, progress } = {}) {
      const start = host?.jobs?.start ?? startJob;
      const before = await detect(manifest);
      if (update && !before.present) return { ok: false, error: "Hermes Agent is not on this machine" };
      if (update ? has(before) : ready(before)) { log?.("nothing to do"); return { ok: true, changed: false, version: before.version }; }
      // The two phases of runtime.install (core/runs/phases.ts): the program, then its service.
      const gateway = async () => {
        progress?.("service");
        const mid = await detect(manifest);
        if (!mid.present || !mid.inRange) return { ok: false, error: mid.detail };
        const cwd = await mainFolder();
        if (cwd) return { ok: false, error: cwd };
        if (update && mid.healthy) {
          const g = await hm(["gateway", "restart", "--yes"], { timeout: 180000 });
          if (!g.ok) return { ok: false, error: why(g, "hermes gateway restart failed") };
        } else if (!mid.healthy) {
          const g = await hm(["gateway", "install", "--start-now"], { timeout: 120000 });
          if (!g.ok) return { ok: false, error: "hermes gateway install failed" };
        }
        for (let i = 0; i < 30; i++) { const d = await detect(manifest); if (ready(d)) { const l = await link("main", { log }); return l.ok ? { ok: true, changed: true, version: d.version } : l; } await new Promise(r => setTimeout(r, 1000)); }
        return { ok: false, error: (await detect(manifest)).detail };
      };
      if (!update && before.present && before.inRange) return gateway();
      // Minutes of work: a job, so the run answers now and the page follows the job.
      const job = start();
      progress?.("program");
      (async () => {
        const it = await installer(log);
        const t = await appleTools.install({ log });
        if (!t.ok) return job.end(false, t.error);
        const r = await run(it.file, it.argv, { log });
        if (!r.ok) return job.end(false, (r.err.trim().split("\n").pop() || "the installer did not finish").slice(0, 200));
        const g = await gateway();
        job.end(g.ok, g.error);
      })().catch(e => job.end(false, String(e?.message ?? e)));
      log?.("the installer runs in the background");
      return { ok: true, changed: true, job: job.id };
    },
    async verify() { const d = await detect(manifest); return { ok: update ? has(d) : ready(d) }; },
  };
};

/** The check `runtime { id, state }`: installed (present and in range) or alive (and its gateway runs). */
export async function runtimeCheck(k, manifest, via = "") {
  const state = k.state ?? "installed";
  if (state !== "installed" && state !== "alive") return { status: "unverifiable", detail: `runtime: unknown state ${String(state)}` };
  const d = await detect(manifest);
  if (!d.present) return { status: "fail", detail: `Hermes Agent is not installed${via}` };
  if (!d.inRange) return { status: "fail", detail: `Hermes Agent ${d.version} is outside ${manifest.runtime}${via}` };
  if (state === "installed") return { status: "pass", detail: `Hermes Agent ${d.version} is installed${via}` };
  if (!d.healthy && (await gatewayState()).alive) return { status: "fail", detail: `Hermes' gateway is starting or stopping${via}` };
  return d.healthy ? { status: "pass", detail: `Hermes' gateway runs${via}` } : { status: "fail", detail: `Hermes' gateway does not run${via}` };
}
