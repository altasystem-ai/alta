// Executor pkg.install { pkg }: installs one program Alta needs, with Homebrew, with the maker's own installer, from the
// maker's release file, or from the npm registry.
// Capability `install` (--allow-install), a plan card and the player's agreement. The package is a key of the closed
// table below, never a name from the page or a quest file; the argv is built from that table only (`brew install
// [--cask] <token>`, spawn, no shell). Undo: the card shows the command that removes it (Alta does not run it).
// The proof is the `bin { name }` check of the program the package puts on the PATH.
//
// Claude Code comes from Anthropic's own installer, not from Homebrew. Homebrew's cask `claude-code` marks the binary
// it installs with com.apple.quarantine, and on a blank macOS 27 the first run of that binary was refused by
// Gatekeeper ("“claude” Not Opened", spctl: "rejected, source=Unnotarized Developer ID"): a player is stuck at
// the sign-in. Anthropic's recommended install (code.claude.com/docs/en/setup, December 2026) is
// `curl -fsSL https://claude.ai/install.sh | bash`: the script (bootstrap.sh) downloads the binary with curl, checks
// its SHA-256 against the release manifest and runs `claude install`, which puts it in ~/.local/share/claude/versions
// with the launcher ~/.local/bin/claude. curl sets no quarantine, so Gatekeeper has nothing to stop; no Homebrew, no
// admin password, and it keeps itself up to date. Here, as AGENTS.md §2 wants: /usr/bin/curl writes the script to a
// private temporary folder (HTTPS only, redirects too), then /bin/bash runs that file, both with a constant argv; no
// shell string. ~/.local/bin is on the server's own search path (lib/bins.mjs), so the proof finds `claude` even when
// the PATH the server was started with does not have it. In the test sandbox `curl` and `bash` are the fakes of
// tests/fakes/bin. The xattr is never stripped: nothing is quarantined to begin with.
//
// The Homebrew names were read with `brew info --json=v2 <name>` on macOS 27.2 with Homebrew 7.0.19 (December 2026):
//   claude       script https://claude.ai/install.sh → claude (~/.local/bin); the cask claude-code is not used (above)
//   codex        script https://chatgpt.com/codex/install.sh → codex (~/.local/bin); it asks nothing with
//                CODEX_NON_INTERACTIVE=1, checks the SHA-256 of what it downloads, and keeps it in ~/.codex/packages
//   antigravity  script https://antigravity.google/cli/install.sh → agy (~/.local/bin): Google's Antigravity CLI. The
//                script reads the version, address and SHA-512 from Google's manifest, checks the download, then runs
//                `agy install` (adds ~/.local/bin to the shell's PATH); the CLI updates itself afterwards
//   ollama       formula ollama             → ollama
//   whisper-cpp  formula whisper.cpp        → whisper-cli   (`whisper-cpp` is only its old name)
//   gogcli       formula gogcli             → gog           (homebrew/core, the same gogcli sources as the tap; the
//                                                            tap openclaw/tap needs `brew trust` since Homebrew 7)
//   ffmpeg       formula ffmpeg             → ffmpeg
//   restic       formula restic             → restic        (the backup module's engine; 0.20.0)
//   wacli        formula openclaw/tap/wacli → wacli         (WhatsApp CLI for people-digest; 0.26.1; only in that tap,
//                                                            which Homebrew 7 loads once trusted: the run says
//                                                            `brew trust --formula openclaw/tap/wacli` first, and the
//                                                            card shows it; people-digest finds it with WACLI_BIN or
//                                                            ~/.local/bin)
//   rmapi        release ddvk/rmapi v0.0.35 → rmapi (~/.local/bin): no Homebrew package. The maker's macOS zip of the
//                GitHub release (arm64 or intel, by this Mac's processor) with its SHA-256 pinned here (read from the
//                release's own digests, December 2026): /usr/bin/curl writes it to a private temporary folder (HTTPS
//                only), Node checks the SHA-256, /usr/bin/ditto unpacks it there, and the one program it holds is
//                copied to ~/.local/bin/rmapi (mode 755). A file that does not match is never unpacked. No Homebrew,
//                no Mac password; curl sets no quarantine. The binary carries the Go linker's own ad hoc signature.
//   plaud        npm @plaud-ai/cli 0.3.21 → plaud (npm's own global folder): Plaud's own command line, published by
//                Plaud on the npm registry only (no Homebrew package, no installer script; read from the registry,
//                December 2026: its `bin` is `plaud`, it has no install script and its eight dependencies are plain
//                JavaScript). `npm install -g --ignore-scripts --no-audit --no-fund @plaud-ai/cli@0.3.21`, the
//                version pinned here: the `npm` found on the server's search path, constant argv, no shell. npm checks
//                each file against the integrity the registry gives; `--ignore-scripts` runs no script of the package
//                or of what it depends on. Needs Node.js with npm already there (the card is blocked without it).
//                RFC 0075. In the test sandbox `npm` is the fake of tests/fakes/npm.
// A cask exists on macOS only: on another system (a hosted machine runs Linux) the plan answers 409 before the card.
// Linux for the formulas is not tried yet (Homebrew on Linux).
//
// The run streams Homebrew's own step lines (`==> …`) into the run's log and turns them into a rough percentage.
// Nothing else of the output is kept. In the test sandbox `brew` is the fake of tests/fakes/bin.

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { accessSync, chmodSync, constants, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bin, childEnv } from "../lib/bins.mjs";
import { onEnded, stopChild } from "../lib/child.mjs";
import { HOME } from "../lib/paths.mjs";
import { SANDBOX, assertSandbox } from "../lib/sandbox.mjs";
import { programPath } from "./terminal.mjs";
import { run as read } from "../checks/run.mjs";

const MAC = ["macos"], MAC_LINUX = ["macos", "linux"];

/** pkg → how it is installed (`kind`: formula, cask, script, release, npm). The keys are the `pkg` values of the executor table (server/runs/registry.mjs). */
export const PACKAGES = {
  claude: { what: { en: "the Claude command line", fr: "la ligne de commande de Claude" }, label: "Claude Code", kind: "script", bin: "claude", os: MAC,
    script: { url: "https://claude.ai/install.sh", maker: "Anthropic", dest: ".local/bin", files: "~/.local/share/claude", updates: true, undo: "rm -f ~/.local/bin/claude && rm -rf ~/.local/share/claude" } },
  codex: { what: { en: "the ChatGPT command line", fr: "la ligne de commande de ChatGPT" }, label: "Codex", kind: "script", bin: "codex", os: MAC,
    script: { url: "https://chatgpt.com/codex/install.sh", maker: "OpenAI", dest: ".local/bin", files: "~/.codex/packages", env: { CODEX_NON_INTERACTIVE: "1" },
      undo: "rm -f ~/.local/bin/codex && rm -rf ~/.codex/packages" } },
  antigravity: { what: { en: "the Antigravity command line", fr: "la ligne de commande d'Antigravity" }, label: "Antigravity CLI", kind: "script", bin: "agy", os: MAC,
    script: { url: "https://antigravity.google/cli/install.sh", maker: "Google", dest: ".local/bin", files: "~/.gemini/antigravity-cli", updates: true,
      undo: "rm -f ~/.local/bin/agy && rm -rf ~/.gemini/antigravity-cli" } },
  ollama: { what: { en: "runs models on this machine", fr: "fait tourner des modèles ici" }, label: "Ollama", kind: "formula", token: "ollama", bin: "ollama", os: MAC_LINUX },
  "whisper-cpp": { what: { en: "turns speech into text", fr: "transforme la voix en texte" }, label: "whisper.cpp", kind: "formula", token: "whisper.cpp", bin: "whisper-cli", os: MAC_LINUX },
  gogcli: { what: { en: "reaches a Google account", fr: "accède à un compte Google" }, label: "gog (Google command line)", kind: "formula", token: "gogcli", bin: "gog", os: MAC },
  ffmpeg: { what: { en: "converts sound and video", fr: "convertit le son et la vidéo" }, label: "FFmpeg", kind: "formula", token: "ffmpeg", bin: "ffmpeg", os: MAC_LINUX },
  restic: { what: { en: "makes the backups", fr: "fait les sauvegardes" }, label: "restic (backups)", kind: "formula", token: "restic", bin: "restic", os: MAC_LINUX },
  wacli: { what: { en: "reads WhatsApp", fr: "lit WhatsApp" }, label: "wacli (WhatsApp command line)", kind: "formula", token: "openclaw/tap/wacli", trust: true, bin: "wacli", os: MAC },
  rmapi: { what: { en: "reaches a reMarkable", fr: "accède à une reMarkable" }, label: "rmapi (reMarkable cloud)", kind: "release", bin: "rmapi", os: MAC,
    release: { repo: "ddvk/rmapi", tag: "v0.0.35", dest: ".local/bin", assets: {
      arm64: { name: "rmapi-macos-arm64.zip", sha256: "fb55b6c782b83dc0ccbb236359d738727c4c600378feae920fcab505862f624a" },
      x64: { name: "rmapi-macos-intel.zip", sha256: "1afc2c4d73ddde60e22e0ff8d2bc737450dfcaeaa723eb6a3b863ac96cb2102c" } } } },
  plaud: { what: { en: "reads a Plaud account", fr: "lit un compte Plaud" }, label: "Plaud CLI", kind: "npm", bin: "plaud", os: MAC,
    npm: { name: "@plaud-ai/cli", version: "0.3.21", maker: "Plaud" } },
};

const kindFlag = p => (p.kind === "cask" ? ["--cask"] : ["--formula"]);
/** The constant argv of each command, from the table only. */
export const argv = {
  install: p => ["install", ...kindFlag(p), p.token],
  uninstall: p => ["uninstall", ...kindFlag(p), p.token],
  info: p => ["info", "--json=v2", ...kindFlag(p), p.token],
  // A formula of a tap Homebrew 7 does not load until it is trusted (only that formula, never the whole tap).
  trust: p => ["trust", ...kindFlag(p), p.token],
  // A maker's installer: curl writes it to `file` (a private temporary path made by the server), bash runs that file.
  download: (p, file) => ["-fsSL", "--proto", "=https", "--proto-redir", "=https", "--tlsv1.2", "--max-time", "300", "-o", file, p.script.url],
  script: (_p, file) => [file],
  // A maker's release file: curl writes it to `file`; ditto unpacks the zip into `dir`.
  fetch: (url, file) => ["-fsSL", "--proto", "=https", "--proto-redir", "=https", "--tlsv1.2", "--max-time", "300", "-o", file, url],
  unzip: (file, dir) => ["-x", "-k", file, dir],
  // A package of the npm registry, at the version pinned in the table; no script of it or of what it depends on runs.
  npmInstall: p => ["install", "-g", "--ignore-scripts", "--no-audit", "--no-fund", `${p.npm.name}@${p.npm.version}`],
  npmUninstall: p => ["uninstall", "-g", p.npm.name],
};
const shown = a => ["brew", ...a].join(" ");
/** What a person would type for the same install, as the maker's page says it. */
const shownScript = p => `curl -fsSL ${p.script.url} | bash`;
const shownNpm = a => ["npm", ...a].join(" ");
/** Where npm takes its packages from. */
export const NPM_HOST = "registry.npmjs.org";
const viaBrew = p => p.kind === "cask" || p.kind === "formula";

/** curl and bash: the system's own ones (not Homebrew's, which may not be there yet); the fakes in the test sandbox. */
export function scriptPrograms() {
  if (!SANDBOX) return { curl: "/usr/bin/curl", bash: "/bin/bash" };
  const curl = bin("curl"), bash = bin("bash");
  if (!curl.includes("/") || !bash.includes("/")) throw new Error("the fake curl or bash is missing");
  assertSandbox({ home: HOME, programs: [curl, bash] });
  return { curl, bash };
}
/** curl and ditto for a release file: the system's own; the fakes in the test sandbox. */
export function releasePrograms() {
  if (!SANDBOX) return { curl: "/usr/bin/curl", ditto: "/usr/bin/ditto" };
  const curl = bin("curl"), ditto = bin("ditto");
  if (!curl.includes("/") || !ditto.includes("/")) throw new Error("the fake curl or ditto is missing");
  assertSandbox({ home: HOME, programs: [curl, ditto] });
  return { curl, ditto };
}
/** The release file for this machine's processor (process.arch), or null. */
export const releaseAsset = (p, arch = process.arch) => {
  const a = p.release.assets[arch];
  return a ? { ...a, url: `https://github.com/${p.release.repo}/releases/download/${p.release.tag}/${a.name}` } : null;
};
export const releaseTarget = p => join(HOME, p.release.dest, p.bin);
const executable = f => { try { accessSync(f, constants.X_OK); return statSync(f).isFile(); } catch { return false; } };
/** Where the maker's installer puts the program (~/.local/bin/claude), looked at directly. */
export const scriptTarget = p => join(HOME, p.script.dest, p.bin);

// Homebrew's step lines and the share of the work done when one is seen.
// Homebrew's own lines and the phase they move the run to (core/runs/phases.ts PKG_PHASES), with the share of it done.
/** @type {[RegExp, string, number][]} */
const STAGES = [[/^==> (Fetching|Downloading)/, "download", 0], [/^==> (Pouring|Installing|Linking|Moving|Artifacts)/, "install", 0], [/^==> (Caveats|Summary)/, "install", 70], [/^🍺/, "install", 90]];
/** The rank of a stage (phase, share): a later one moves the run, an earlier one never. */
const rank = (phase, within) => (phase === "install" ? 100 : 0) + within;
const SHOWN_LINE = /^(==> |🍺|Error:|Warning:)/;
const clean = l => l.replace(/\x1b\[[0-9;]*m/g, "").replace(/[^\x20-\x7e\u00a0-\uffff]/g, "").slice(0, 200);

/** The card of a maker's installer (Claude Code, Codex): no Homebrew, nothing in /opt/homebrew, no admin password. */
function planScript(p, probe) {
  const command = shownScript(p), where = `~/${p.script.dest}/${p.bin}`, host = new URL(p.script.url).host;
  return {
    summary: `Run ${p.script.maker}'s installer: ${command}`,
    title: { en: `Install ${p.label}`, fr: `Installer ${p.label}` },
    body: {
      en: `${p.script.maker}'s own installer (${host}) downloads ${p.label}, checks it, and puts it in the home folder (${where}). No Homebrew, no Mac password${p.script.updates ? ", and it keeps itself up to date" : ""}. It adds the ${p.bin} command.`,
      fr: `L'installeur ${/^[AEIOUH]/i.test(p.script.maker) ? "d'" : "de "}${p.script.maker} lui-même (${host}) télécharge ${p.label}, le vérifie et le range dans le dossier personnel (${where}). Ni Homebrew, ni mot de passe du Mac${p.script.updates ? ", et il se met à jour tout seul" : ""}. Ça ajoute la commande ${p.bin}.`,
    },
    command,
    writes: [`${p.label} in ~/.local/bin and ${p.script.files}, by ${p.script.maker}'s installer`],
    reversible: true,
    undo: { how: "command", command: p.script.undo, text: { en: `To remove it later: ${p.script.undo}`, fr: `Pour l'enlever plus tard : ${p.script.undo}` } },
    items: [{ name: p.label, what: p.what, ...(probe?.installed ? { done: true } : {}) }],
    duration: { en: "1 to 5 min", fr: "1 à 5 min" },
    ...(probe?.installed ? { already: { en: `${p.label} is already installed: the ${p.bin} command was found.`, fr: `${p.label} est déjà installé : la commande ${p.bin} est là.` } } : {}),
    ...(probe && !probe.tools ? {
      blocked: { en: "This machine has no curl or bash, which the installer needs.", fr: "Cette machine n'a pas curl ou bash, dont l'installeur a besoin." },
    } : {}),
  };
}

/** The card of a maker's release file (rmapi): downloaded from GitHub, checked against its pinned SHA-256. */
function planRelease(p, probe) {
  const asset = releaseAsset(p), where = `~/${p.release.dest}/${p.bin}`;
  const undo = `rm -f ${where}`;
  const page = `github.com/${p.release.repo}`;
  return {
    summary: `Download ${p.label} ${p.release.tag} from ${page} into ${where}`,
    title: { en: `Install ${p.label}`, fr: `Installer ${p.label}` },
    body: {
      en: `Downloads ${p.label} ${p.release.tag} from its maker's page (${page}), checks the file against the fingerprint Alta knows, and puts the program in the home folder (${where}). No Homebrew, no Mac password. It adds the ${p.bin} command.`,
      fr: `Télécharge ${p.label} ${p.release.tag} depuis la page de son auteur (${page}), vérifie le fichier avec l'empreinte qu'Alta connaît et range le programme dans le dossier personnel (${where}). Ni Homebrew, ni mot de passe du Mac. Ça ajoute la commande ${p.bin}.`,
    },
    command: asset ? `curl -fsSLo ${asset.name} ${asset.url} && unzip ${asset.name} && mv ${p.bin} ${where}` : "",
    writes: [`${where}, ${p.label} ${p.release.tag}`],
    reversible: true,
    undo: { how: "command", command: undo, text: { en: `To remove it later: ${undo}`, fr: `Pour l'enlever plus tard : ${undo}` } },
    items: [{ name: `${p.label} ${p.release.tag}`, what: p.what, ...(probe?.installed ? { done: true } : {}) }],
    duration: { en: "under a minute", fr: "moins d'une minute" },
    ...(probe?.installed ? { already: { en: `${p.label} is already installed: the ${p.bin} command was found.`, fr: `${p.label} est déjà installé : la commande ${p.bin} est là.` } } : {}),
    ...(!asset ? { blocked: { en: `${p.label} has no file for this Mac's processor.`, fr: `${p.label} n'a pas de fichier pour le processeur de ce Mac.` } }
      : probe && !probe.tools ? { blocked: { en: "This machine has no curl or ditto, which the download needs.", fr: "Cette machine n'a pas curl ou ditto, dont le téléchargement a besoin." } } : {}),
  };
}

/** The card of a package of the npm registry (Plaud's command line): a pinned version, installed by npm itself. */
function planNpm(p, probe) {
  const command = shownNpm(argv.npmInstall(p)), undo = shownNpm(argv.npmUninstall(p));
  return {
    summary: `Run ${command}`,
    title: { en: `Install ${p.label}`, fr: `Installer ${p.label}` },
    body: {
      en: `npm downloads ${p.label} ${p.npm.version} (the package ${p.npm.name}, published by ${p.npm.maker}) from ${NPM_HOST}, checks it, and installs it with the programs of Node.js (${command}). No script of the package runs during the install. No Homebrew, no Mac password. It adds the ${p.bin} command.`,
      fr: `npm télécharge ${p.label} ${p.npm.version} (le paquet ${p.npm.name}, publié par ${p.npm.maker}) depuis ${NPM_HOST}, le vérifie et l'installe avec les programmes de Node.js (${command}). Aucun script du paquet n'est lancé pendant l'installation. Ni Homebrew, ni mot de passe du Mac. Ça ajoute la commande ${p.bin}.`,
    },
    command,
    writes: [`${p.label} ${p.npm.version}, installed by npm in its global folder`],
    reversible: true,
    undo: { how: "command", command: undo, text: { en: `To remove it later: ${undo}`, fr: `Pour l'enlever plus tard : ${undo}` } },
    items: [{ name: `${p.label} ${p.npm.version}`, what: p.what, ...(probe?.installed ? { done: true } : {}) }],
    duration: { en: "under a minute", fr: "moins d'une minute" },
    ...(probe?.installed ? { already: { en: `${p.label} is already installed: the ${p.bin} command was found.`, fr: `${p.label} est déjà installé : la commande ${p.bin} est là.` } } : {}),
    ...(probe && !probe.npm ? {
      blocked: { en: "Node.js is not installed on this machine (the npm command was not found). Needs Node.js installed first.",
        fr: "Node.js n'est pas installé sur cette machine (la commande npm est introuvable). Demande d'abord Node.js installé." },
    } : {}),
  };
}

/**
 * Runs a program, its lines (cleaned) to `line`; resolves with its exit code (-1 when it could not start).
 * @param {string} file
 * @param {string[]} args
 * @param {{ env: NodeJS.ProcessEnv, cwd?: string, signal?: AbortSignal, timeoutMs: number, line: (l: string) => void }} opts
 * @returns {Promise<number>}
 */
function spawnLines(file, args, { env, cwd, signal, timeoutMs, line }) {
  return new Promise(resolve => {
    let tail = "", child;
    try { child = spawn(file, args, { stdio: ["ignore", "pipe", "pipe"], env, cwd }); } catch { resolve(-1); return; }
    const timer = setTimeout(() => stopChild(child), timeoutMs);
    const onAbort = () => stopChild(child);
    signal?.addEventListener("abort", onAbort, { once: true });
    const take = chunk => {
      const lines = (tail + chunk).split(/\r?\n/);
      tail = lines.pop() ?? "";
      for (const raw of lines) { const l = clean(raw.trim()); if (l) line(l); }
    };
    child.stdout.setEncoding("utf8").on("data", take);
    child.stderr.setEncoding("utf8").on("data", take);
    child.on("error", () => { clearTimeout(timer); resolve(-1); });
    onEnded(child, c => { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); take("\n"); resolve(c); });
  });
}

// The installer's own lines (Anthropic's: "Setting up Claude Code...", "✔ Claude Code successfully installed!",
// "Version: …", "Location: …") and the share of the work done when one is seen.
// (OpenAI's: "==> Installing Codex CLI", "==> Downloading Codex CLI", "Codex CLI … installed successfully.")
/** @type {[RegExp, number][]} */
const SCRIPT_STAGES = [[/setting up|installing|downloading/i, 30], [/successfully installed|installed successfully|installation complete/i, 90]];

/** The maker's installer: download the script to a private file, then bash runs that file. */
async function runScript(a, p, { signal, log, progress }) {
  let tools;
  try { tools = scriptPrograms(); } catch (e) { return { ok: false, error: e.message, pkg: a.pkg }; }
  const dir = mkdtempSync(join(tmpdir(), "alta-install-"));
  const file = join(dir, "install.sh");
  // HOME is the server's home (ALTA_USER_HOME in tests): the installer writes only under it.
  const env = childEnv({ HOME, NO_COLOR: "1", ...p.script.env });
  delete env.ELECTRON_RUN_AS_NODE;
  try {
    log(`downloading ${p.script.url}`);
    progress("download");
    const got = await spawnLines(tools.curl, argv.download(p, file), { env, cwd: dir, signal, timeoutMs: 6 * 60 * 1000, line: l => log(l) });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    let text = "";
    try { if (statSync(file).size <= 1024 * 1024) text = readFileSync(file, "utf8"); } catch { /* unreadable: not a script, refused below */ }
    if (got !== 0 || !text.startsWith("#!")) return { ok: false, error: `the installer of ${p.label} could not be downloaded from ${new URL(p.script.url).host}`, pkg: a.pkg };
    progress("install");
    log(`running ${p.script.maker}'s installer`);
    let pct = 0;
    const code = await spawnLines(tools.bash, argv.script(p, file), { env, cwd: dir, signal, timeoutMs: 20 * 60 * 1000,
      line: l => { log(l); for (const [re, n] of SCRIPT_STAGES) if (re.test(l) && n > pct) { pct = n; progress("install", n); } } });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (code !== 0) return { ok: false, error: `the installer of ${p.label} stopped (exit ${code})`, pkg: a.pkg };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const found = executable(scriptTarget(p)) || !!programPath(p.bin);
  log(found ? `${p.bin} is installed` : `${p.bin} was not found after the install`);
  return { ok: found, pkg: a.pkg, installed: found, ...(found ? {} : { error: `${p.bin} was not found after the install` }) };
}

/** The maker's release file: download to a private folder, check its SHA-256, unpack, copy the program to ~/.local/bin. */
async function runRelease(a, p, { signal, log, progress }) {
  const asset = releaseAsset(p);
  if (!asset) return { ok: false, error: `${p.label} has no file for this Mac's processor`, pkg: a.pkg };
  let tools;
  try { tools = releasePrograms(); } catch (e) { return { ok: false, error: e.message, pkg: a.pkg }; }
  const dir = mkdtempSync(join(tmpdir(), "alta-install-"));
  const file = join(dir, asset.name), out = join(dir, "x");
  const env = childEnv({ HOME, NO_COLOR: "1" });
  delete env.ELECTRON_RUN_AS_NODE;
  try {
    log(`downloading ${asset.url}`);
    progress("download");
    const got = await spawnLines(tools.curl, argv.fetch(asset.url, file), { env, cwd: dir, signal, timeoutMs: 6 * 60 * 1000, line: l => log(l) });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (got !== 0) return { ok: false, error: `${p.label} could not be downloaded from github.com`, pkg: a.pkg };
    let sum = "";
    try { sum = createHash("sha256").update(readFileSync(file)).digest("hex"); } catch { /* unreadable: the check below refuses it */ }
    if (sum !== asset.sha256) {
      log(`the file's SHA-256 is ${sum || "unreadable"}, not ${asset.sha256}`);
      return { ok: false, error: `the downloaded ${asset.name} is not the expected file: nothing was installed`, pkg: a.pkg };
    }
    log(`SHA-256 checked: ${sum}`);
    progress("install");
    mkdirSync(out);
    const code = await spawnLines(tools.ditto, argv.unzip(file, out), { env, cwd: dir, signal, timeoutMs: 60_000, line: l => log(l) });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    const got2 = join(out, p.bin);
    let names = [];
    try { names = readdirSync(out); } catch { /* nothing unpacked: refused below */ }
    if (code !== 0 || !names.includes(p.bin) || !statSync(got2).isFile()) return { ok: false, error: `${asset.name} could not be unpacked`, pkg: a.pkg };
    mkdirSync(join(HOME, p.release.dest), { recursive: true });
    // Beside, then renamed: a link at that name is replaced, never written through, and a program that runs keeps its file.
    const beside = `${releaseTarget(p)}.alta-new`;
    rmSync(beside, { force: true });
    copyFileSync(got2, beside);
    chmodSync(beside, 0o755);
    renameSync(beside, releaseTarget(p));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const found = executable(releaseTarget(p));
  log(found ? `${p.bin} is installed in ~/${p.release.dest}` : `${p.bin} was not found after the install`);
  return { ok: found, pkg: a.pkg, installed: found, ...(found ? {} : { error: `${p.bin} was not found after the install` }) };
}

// npm's own last line ("added 61 packages in 3s", "changed 61 packages in 2s", "up to date in 1s").
const NPM_DONE = /^(added|changed|removed) \d+ packages?|^up to date/;

/** A package of the npm registry: `npm install -g` of the pinned version, by the npm of the server's search path. */
async function runNpm(a, p, { signal, log, progress }) {
  const npm = programPath("npm");
  if (!npm) return { ok: false, error: "Node.js is not installed on this machine (no npm command)", pkg: a.pkg };
  const env = childEnv({ NO_COLOR: "1", NPM_CONFIG_UPDATE_NOTIFIER: "false" });
  delete env.ELECTRON_RUN_AS_NODE;
  log(`running ${shownNpm(argv.npmInstall(p))}`);
  progress("download");
  const code = await spawnLines(npm, argv.npmInstall(p), { env, cwd: HOME, signal, timeoutMs: 10 * 60 * 1000,
    line: l => { log(l); if (NPM_DONE.test(l)) progress("install", 90); } });
  if (signal?.aborted) return { ok: false, error: "cancelled" };
  if (code !== 0) return { ok: false, error: `npm could not install ${p.label}`, pkg: a.pkg };
  const found = !!programPath(p.bin);
  log(found ? `${p.bin} is installed` : `${p.bin} was not found after the install`);
  return { ok: found, pkg: a.pkg, installed: found, ...(found ? {} : { error: `${p.bin} was not found after the install` }) };
}

const err = (status, error, extra) => Object.assign(new Error(error), { status, body: { error, ...extra } });

export default {
  id: "pkg.install",
  validate(a) {
    const keys = Object.keys(a ?? {});
    if (keys.length !== 1 || keys[0] !== "pkg") return ["pkg is the only argument"];
    return Object.hasOwn(PACKAGES, a.pkg) ? [] : [`pkg must be one of ${Object.keys(PACKAGES).join(", ")}`];
  },

  /** Read only: is Homebrew (or curl, or npm) there, is the program already there, and which version would be installed. */
  async probe(a, env) {
    const p = PACKAGES[a.pkg];
    const os = env?.host?.os;
    if (os && !p.os.includes(os)) throw err(409, "unsupported", { reason: "os", detail: `${p.label} installs only on ${p.os.join(", ")} here` });
    if (p.kind === "script") {
      // Nothing downloaded to plan: only whether curl and bash are there, and whether the program already is.
      let tools = false;
      try { const t = scriptPrograms(); tools = executable(t.curl) && executable(t.bash); } catch { /* a program is missing: the card says so */ }
      return { brew: !!programPath("brew"), tools, installed: !!programPath(p.bin) || executable(scriptTarget(p)), version: null };
    }
    if (p.kind === "release") {
      let tools = false;
      try { const t = releasePrograms(); tools = executable(t.curl) && executable(t.ditto); } catch { /* a program is missing: the card says so */ }
      return { brew: !!programPath("brew"), tools, installed: !!programPath(p.bin) || executable(releaseTarget(p)), version: p.release.tag };
    }
    // Nothing asked to the registry to plan: the version is the one pinned in the table.
    if (p.kind === "npm") return { brew: !!programPath("brew"), npm: !!programPath("npm"), installed: !!programPath(p.bin), version: p.npm.version };
    const brew = programPath("brew");
    const installed = !!programPath(p.bin);
    let version = null;
    if (brew && viaBrew(p)) {
      const r = await read(brew, argv.info(p), 20000);
      try { const d = JSON.parse(r.out); version = (p.kind === "cask" ? d.casks?.[0]?.version : d.formulae?.[0]?.versions?.stable) ?? null; } catch { /* not JSON: the version stays unknown */ }
      if (typeof version !== "string" || !/^[0-9A-Za-z.,_+-]{1,40}$/.test(version)) version = null;
    }
    return { brew: !!brew, installed, version };
  },

  plan(a, probe) {
    const p = PACKAGES[a.pkg];
    if (p.kind === "script") return planScript(p, probe);
    if (p.kind === "release") return planRelease(p, probe);
    if (p.kind === "npm") return planNpm(p, probe);
    if (!viaBrew(p)) {
      return { summary: `${p.label} cannot be installed by Alta`, title: { en: `Install ${p.label}`, fr: `Installer ${p.label}` },
        body: p.how, writes: [], reversible: false, blocked: p.how };
    }
    const command = [...(p.trust ? [shown(argv.trust(p))] : []), shown(argv.install(p))].join(" && "), undo = shown(argv.uninstall(p));
    const v = probe?.version ? ` ${probe.version}` : "";
    return {
      summary: `Run ${command}`,
      title: { en: `Install ${p.label}`, fr: `Installer ${p.label}` },
      body: {
        en: `Homebrew downloads and installs ${p.label}${v} on this machine (${command}). It adds the ${p.bin} command. It can take a few minutes; it shows here as it goes.`,
        fr: `Homebrew télécharge et installe ${p.label}${v} sur cette machine (${command}). Ça ajoute la commande ${p.bin}. Ça peut prendre quelques minutes ; ça se suit ici.`,
      },
      command,
      writes: [`${p.label}${v}, installed by Homebrew`],
      reversible: true,
      undo: { how: "command", command: undo, text: { en: `To remove it later: ${undo}`, fr: `Pour l'enlever plus tard : ${undo}` } },
        items: [{ name: `${p.label}${v}`, what: p.what, ...(probe?.installed ? { done: true } : {}) }],
      duration: { en: "1 to 5 min", fr: "1 à 5 min" },
      ...(probe?.installed ? { already: { en: `${p.label} is already installed: the ${p.bin} command was found.`, fr: `${p.label} est déjà installé : la commande ${p.bin} est là.` } } : {}),
      ...(probe && !probe.brew ? {
        blocked: { en: "Homebrew is not installed on this machine (the brew command was not found). Needs Homebrew installed first.",
          fr: "Homebrew n'est pas installé sur cette machine (la commande brew est introuvable). Demande d'abord Homebrew installé." },
      } : {}),
    };
  },

  async run(a, ctx) {
    const { signal, log } = ctx;
    const progress = typeof ctx.progress === "function" ? ctx.progress : () => {};
    const p = PACKAGES[a.pkg];
    if (p.kind === "script") return runScript(a, p, { signal, log, progress });
    if (p.kind === "release") return runRelease(a, p, { signal, log, progress });
    if (p.kind === "npm") return runNpm(a, p, { signal, log, progress });
    if (!viaBrew(p)) return { ok: false, error: `${p.label} has no Homebrew package` };
    const brew = programPath("brew");
    if (!brew) return { ok: false, error: "Homebrew is not installed on this machine" };
    if (p.trust) {
      // Homebrew before 7 has no `trust` command and loads any tap: its refusal is not an error here, the install says.
      log(`running ${shown(argv.trust(p))}`);
      await spawnLines(brew, argv.trust(p), { env: childEnv({ NONINTERACTIVE: "1", HOMEBREW_NO_COLOR: "1", HOMEBREW_NO_ENV_HINTS: "1" }), signal, timeoutMs: 60_000, line: l => log(l) });
      if (signal?.aborted) return { ok: false, error: "cancelled" };
    }
    log(`running ${shown(argv.install(p))}`);
    progress("download");
    let at = 0, tail = "";
    const code = await new Promise(resolve => {
      const child = spawn(brew, argv.install(p), {
        stdio: ["ignore", "pipe", "pipe"],
        env: childEnv({ NONINTERACTIVE: "1", HOMEBREW_NO_COLOR: "1", HOMEBREW_NO_ENV_HINTS: "1" }),
      });
      const timer = setTimeout(() => stopChild(child), 30 * 60 * 1000);
      const onAbort = () => stopChild(child);
      signal?.addEventListener("abort", onAbort, { once: true });
      const take = chunk => {
        const lines = (tail + chunk).split(/\r?\n/);
        tail = lines.pop() ?? "";
        for (const raw of lines) {
          const l = clean(raw.trim());
          if (!SHOWN_LINE.test(l)) continue;
          log(l);
          for (const [re, phase, n] of STAGES) if (re.test(l) && rank(phase, n) > at) { at = rank(phase, n); progress(phase, n); }
        }
      };
      child.stdout.setEncoding("utf8").on("data", take);
      child.stderr.setEncoding("utf8").on("data", take);
      child.on("error", () => { clearTimeout(timer); resolve(-1); });
      onEnded(child, c => { clearTimeout(timer); signal?.removeEventListener("abort", onAbort); take("\n"); resolve(c); });
    });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (code !== 0) return { ok: false, error: `Homebrew could not install ${p.label}`, pkg: a.pkg };
    const found = !!programPath(p.bin);
    log(found ? `${p.bin} is installed` : `${p.bin} was not found after the install`);
    return { ok: found, pkg: a.pkg, installed: found, ...(found ? {} : { error: `${p.bin} was not found after the install` }) };
  },
};
