// The closed table of executors (PLAN-V2 §3.3): id → file in server/exec/, with its capability, the systems it runs
// on, whether it runs on a hosted machine, what the host must offer, and whether it writes to the runtime or Alta. A file
// not on disk is "not in this version". The core keeps the same list (core/runs/executors.ts): tests compare every
// field of every row but `file` and `lot`.
//
// alta.game/0.3 fields (see the core's file): `args` (what a step may give: a closed list, or the kind of a value),
// `card` ("none": one click, only when the executor writes nothing), `undo`, `secret` (how a secret reaches the
// program: its own login, the game page, or a Terminal window), `capture` (the card records sound), `installs` (what
// installs a missing program) and `progress` (its phases are the core's alone: core/runs/phases.ts, read by the engine). Every row of the plan is declared here once; each later change only adds
// the executor's file.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAC_LINUX = ["macos", "linux"];
// The runtimes of this build and the settings a step may change: read from the manifests (runtimes/<id>/runtime.json),
// as the core does (core/runtimes/registry.ts). Read here, not through server/runtimes/, which loads the adapters' code.
const RUNTIMES_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "runtimes");
const MANIFESTS = (existsSync(RUNTIMES_DIR) ? readdirSync(RUNTIMES_DIR).sort() : []).map(id => {
  try { const m = JSON.parse(readFileSync(join(RUNTIMES_DIR, id, "runtime.json"), "utf8")); return m?.id === id ? m : null; } catch { return null; }
}).filter(Boolean);
const RUNTIME_IDS = MANIFESTS.map(m => m.id);
const setup = (id, hosted = false, os = ["macos"]) => ({ id, file: `${id.replace(".", "-")}.mjs`, cap: "setup", os, hosted, writes: true, lot: "D2" });

const PKGS = ["claude", "codex", "antigravity", "ollama", "whisper-cpp", "gogcli", "rmapi", "ffmpeg", "restic", "wacli", "plaud"];
const WORKFLOWS = ["ipad", "remarkable", "briefing", "external-drive-ingest", "people-digest", "google", "rhythms", "local-voice", "local-transcription", "owner-voice", "remarkable-channel", "flows-inngest", "library", "email"];
/** The name of the runtime's main agent (core/runs/executors.ts MAIN_NAME_PATTERN). */
const MAIN_NAME_PATTERN = "^[\\p{L}\\p{N}][\\p{L}\\p{N} .'_-]{0,39}$";
const ALTA_PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"];
const CONFIG_PATHS = [...new Set(MANIFESTS.flatMap(m => m.settings ?? []))].sort();
const PANES = ["microphone", "speech", "accessibility", "screen", "notifications", "full-disk", "filevault", "users", "energy", "login-items"];
const CHANNELS = ["telegram", "whatsapp", "slack", "discord"];
const ACCOUNT_PROVIDERS = ["claude", "codex", "gemini"];
const ACCOUNT_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$";
const ACCOUNT_ORDER_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}(,[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}){0,7}$";
const KEY = "^[a-z0-9][a-z0-9._-]{0,63}$";
const SIGNIN_TOOLS = ["claude", "codex", "gh", "openai", "voyage", "gemini", "elevenlabs", "antigravity", "postgres", "wacli", "rmapi", "plaud", "practice"];
const SIGNIN_FLOWS = ["link-code", "page-code", "device-code", "email-link", "secret", "tool-browser"];
// The minds a runtime is pointed at by `bind` (bindsRuntime in core/charts/needs.ts): every mind; and with `primary`,
// every channel whose person is paired (RFC 0041).
const RUNTIME_BOUND_MINDS = ["claude", "codex", "gemini", "antigravity", "local"];
const RUNTIME_BOUND_CHANNELS = ["telegram", "whatsapp", "slack", "discord"];

/**
 * A row of the table.
 * @typedef {{
 *   id: string, file: string, cap: string | null, os: string[], hosted: boolean, writes: boolean, lot: string,
 *   undo?: string, progress?: boolean, args?: Record<string, any>, repair?: string, spends?: string, ahead?: true, lock?: string | { only: string },
 *   needs?: string[], secret?: { via: string[] }, resources?: Record<string, string>, asks?: string,
 *   installs?: { pkg?: string, pkgArg?: string, workflow?: string }, card?: string, capture?: string, job?: boolean,
 * }} ExecutorInfo
 */

/** @type {ExecutorInfo[]} */
export const EXECUTORS = [
  { id: "agent.message", file: "agent-message.mjs", cap: "ask", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "agent" }, lot: "P0" },
  { id: "workflow.install", file: "workflow-install.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lot: "S2", undo: "command", progress: true, args: { id: WORKFLOWS } },
  { id: "module.download", file: "module-download.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, ahead: true, lock: { only: "id" }, lot: "C", undo: "none", progress: true, args: { id: WORKFLOWS } },
  { id: "workflow.remove", file: "workflow-remove.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lot: "S2", undo: "command", args: { id: WORKFLOWS } },
  // `chart`, `space`, `project`: the instance an automation of a project (RFC 0047) or of the main agent is made for, or
  // taken away from, filled by the install plan; absent for any other automation.
  { id: "automation.enable", file: "automation-toggle.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "S2", undo: "auto", repair: "auto", args: { key: { kind: "text", pattern: KEY }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "automation.disable", file: "automation-toggle.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "S2", undo: "auto", args: { key: { kind: "text", pattern: KEY }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "skill.install", file: "skill-install.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "S2", undo: "none", repair: "auto", args: { ref: { kind: "text", pattern: "^@[a-z0-9][a-z0-9-]{0,38}/[a-z0-9][a-z0-9-]{0,63}$" }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "skill.give", file: "skill-give.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "S2", undo: "none", args: { skill: { kind: "text", pattern: "^[a-z0-9][a-z0-9-]{0,62}$" }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$" }, revision: { kind: "text", pattern: "^[1-9][0-9]{0,5}$", required: false } } },
  // A project's kit (RFC 0029 §4; core/runs/executors.ts).
  { id: "project.kit", file: "project-kit.mjs", cap: "install", os: MAC_LINUX, hosted: false, writes: true, lot: "C", undo: "none", args: { kit: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" }, minds: { kind: "text", pattern: "^(claude|codex|gemini)(,(claude|codex|gemini)){0,3}$", required: false }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // A project's team started on the owner's request (RFC 0029 §6; core/runs/executors.ts): capability projects.
  // Files put on a phone (RFC 0036 §7): the link of a phone to adb, and one file pushed to its gallery.
  { id: "phone.link", file: "phone-link.mjs", cap: "phone-files", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "phone" }, lot: "C", undo: "auto",
    args: { phone: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$" }, serial: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$" } } },
  { id: "phone.push", file: "phone-push.mjs", cap: "phone-files", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "phone" }, lot: "C", undo: "auto",
    args: { phone: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$" }, file: { kind: "path" } } },
  { id: "project.run", file: "project-run.mjs", cap: "projects", os: MAC_LINUX, hosted: false, writes: true, lot: "C", spends: "model", undo: "none", lock: "project", args: { space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, request: { kind: "text", max: 4000, prose: true }, tool: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // The machine's base (engine/install-alta-os.sh). setup.base runs it from the Mac app (server/exec/setup-base.mjs):
  // the Mac password is typed in macOS's own dialog (sudo's askpass), never in the game. The other three, with no
  // screen needed (no GUI session, as over SSH): the Mac password typed in the card (sudo -A through a pipe the
  // server serves, server/exec/askpass.mjs), or asked by sudo in a Terminal window the player watches.
  { ...setup("setup.base", false, ["macos"]), needs: ["gui", "sudo"], undo: "none", progress: true, secret: { via: ["tool"] }, resources: { disk: "20Gi" } },
  ...["setup.brew", "setup.alta-os", "setup.machine"].map(id => ({
    ...setup(id, false, id === "setup.alta-os" ? MAC_LINUX : ["macos"]), needs: ["sudo"], undo: "none", progress: true,
    secret: { via: ["page", "terminal"] }, args: { password: { kind: "secret", required: false } },
  })),
  // A clean start on a Mac that already has an install (engine/scripts/install/alta-fresh-start, engine/STEPS.md §7):
  // its services stopped, its database dumped and renamed aside, its folders moved to ~/Alta Backups/<time>/. Nothing
  // deleted; undone by `alta-fresh-start restore <backup>`.
  { ...setup("setup.fresh-start", false, ["macos"]), lock: "all", lot: "F", undo: "command", progress: true, args: {} },
  // A Terminal window on the owner's machine (server/exec/terminal.mjs): needs a terminal and a screen, so a hosted
  // machine (has: []) answers 409 before any probe.
  { ...setup("runtime.bind", true, MAC_LINUX), needs: ["terminal", "gui"], undo: "command", progress: true, secret: { via: ["tool"] },
    args: { kind: ["mind", "channel"], provider: [...RUNTIME_BOUND_MINDS, ...RUNTIME_BOUND_CHANNELS], primary: { kind: "boolean", required: false } } },
  { ...setup("setup.other-signin", true, MAC_LINUX), lot: "A", undo: "command", secret: { via: ["page", "terminal"] },
    args: { provider: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, key: { kind: "secret", required: false } } },
  { ...setup("agent.render-main", true, MAC_LINUX), lot: "A", undo: "auto", args: { name: { kind: "text", max: 40, pattern: MAIN_NAME_PATTERN } } },
  ...["setup.alta-plan", "setup.alta-apply", "setup.alta-check"].map(id => ({
    ...setup(id, true, MAC_LINUX), file: "setup-alta.mjs", lot: "E", writes: id === "setup.alta-apply",
    ...(id === "setup.alta-apply" ? { undo: "command", progress: true, secret: { via: ["page"] } } : {}),
    args: {
      part: ALTA_PARTS,
      steps: { kind: "text", pattern: "^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$", required: false },
      model: { kind: "choice", values: ["local", "claude", "codex"], required: false },
      channel: { kind: "choice", values: ["telegram", "none"], required: false },
      embeddings: { kind: "choice", values: ["ollama", "openai", "voyage"], required: false },
      rerank: { kind: "choice", values: ["none", "voyage"], required: false },
      slow: { kind: "choice", values: ["keep"], required: false },
      database: { kind: "choice", values: ["own", "existing"], required: false },
      // Tools part: Chrome and Obsidian (default yes), Tailscale (default yes); a no leaves them out.
      apps: { kind: "boolean", required: false },
      remote: { kind: "boolean", required: false },
      // The answers of the engine's answers file (never a secret), and the modules or the add-on of --with.
      with: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$", required: false },
      slug: { kind: "text", pattern: "^[a-z][a-z0-9]{0,31}$", required: false },
      group: { kind: "text", pattern: "^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$", required: false },
      company: { kind: "boolean", required: false },
      display_name: { kind: "text", max: 80, required: false },
      language: { kind: "text", max: 40, required: false },
      timezone: { kind: "text", pattern: "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$", required: false },
      telegram: { kind: "text", pattern: "^(-100[0-9]{5,20}|skip)$", required: false },
      default_model: { kind: "text", pattern: "^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$", required: false },
      // apply only: the secrets a part may need, handed to the engine on its standard input (alta-step --secrets-stdin).
      ...(id === "setup.alta-apply" ? {
        telegram_token: { kind: "secret", required: false },
      } : {}),
    },
  })),
  // Sign-in with a tool's own command line (core/runs/signin.ts holds the closed table of tools, the same ids as
  // SIGNIN_TOOLS here): a link shown in the page, a code asked while it runs (`asks`), a token, or a Terminal window.
  // llm.signin is the same run for packs written before signin.cli.
  { id: "llm.signin", file: "signin-cli.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "mind" }, lot: "D2/H5", args: { mind: ["claude", "codex"] },
    undo: "command", secret: { via: ["tool", "page", "terminal"] }, asks: "code", installs: { pkgArg: "mind" } },
  { id: "signin.cli", file: "signin-cli.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, lot: "L", undo: "command", secret: { via: ["tool", "page", "terminal"] }, asks: "code",
    installs: { pkgArg: "tool" },
    args: { tool: SIGNIN_TOOLS, flow: { kind: "choice", values: SIGNIN_FLOWS, required: false }, hosts: { kind: "text", pattern: "^[a-z0-9.-]{3,253}(,[a-z0-9.-]{3,253}){0,7}$", max: 2000, required: false },
      token: { kind: "secret", required: false } } },
  { id: "pkg.install", file: "pkg-install.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "programs", lot: "B", undo: "command", progress: true, args: { pkg: PKGS } },
  { id: "runtime.config-set", file: "runtime-config-set.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "A", undo: "auto",
    args: { path: CONFIG_PATHS, value: { kind: "text", max: 500 } } },
  { id: "account.add", file: "account-add.mjs", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, lot: "C", needs: ["terminal", "gui"], undo: "none", secret: { via: ["terminal"] },
    args: { provider: ACCOUNT_PROVIDERS, account: { kind: "text", max: 120, pattern: ACCOUNT_PATTERN, required: false } } },
  { id: "account.order", file: "account-order.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none",
    args: { provider: ACCOUNT_PROVIDERS, order: { kind: "text", max: 800, pattern: ACCOUNT_ORDER_PATTERN } } },
  { id: "account.remove", file: "account-remove.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none",
    args: { provider: ACCOUNT_PROVIDERS, account: { kind: "text", max: 120, pattern: ACCOUNT_PATTERN } } },
  { id: "mac.open-pane", file: "mac-open.mjs", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", lot: "B", needs: ["gui"], card: "none", args: { pane: PANES } },
  { id: "mac.updates", file: "mac-updates.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lot: "B", needs: ["gui", "sudo"], undo: "command", secret: { via: ["tool"] }, args: { versions: ["auto", "held"] } },
  { id: "devices.access", file: "devices-access.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lot: "C", needs: ["gui"], undo: "command", args: { state: ["on", "off"] } },
  { id: "app.open", file: "app-open.mjs", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", lot: "B", needs: ["gui"], card: "none", args: { app: ["runtime", "chat", "alta"] } },
  { id: "channel.connect", file: "channel-connect.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "A", undo: "command", progress: true, secret: { via: ["tool", "page", "terminal"] },
    args: { channel: CHANNELS, token: { kind: "secret", required: false }, app_token: { kind: "secret", required: false }, owner: { kind: "text", max: 24, pattern: "^[UW][A-Z0-9]{5,20}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, talk: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$", required: false } } },
  { id: "channel.pair-approve", file: "channel-pair.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "A", undo: "none",
    args: { channel: CHANNELS, code: { kind: "text", max: 16, pattern: "^[A-Za-z0-9][A-Za-z0-9-]{0,15}$" }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, talk: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$", required: false } } },
  { id: "channel.group", file: "channel-group.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "RT", undo: "auto",
    args: { channel: ["telegram"], group: { kind: "text", max: 64, pattern: "^[a-z][a-z0-9-]{0,63}$" }, agent: { kind: "text", max: 64, pattern: "^[a-z][a-z0-9-]{0,63}$" },
      chat: { kind: "text", max: 24, pattern: "^-[1-9][0-9]{4,20}$", required: false }, topic: { kind: "text", max: 10, pattern: "^(new|[1-9][0-9]{0,9})$", required: false },
      name: { kind: "text", max: 64, required: false } } },
  { id: "channel.topics", file: "channel-topics.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "RT", undo: "auto",
    args: { channel: ["telegram", "whatsapp"], agents: { kind: "text", max: 2000, pattern: "^[a-z][a-z0-9-]{0,63}(,[a-z][a-z0-9-]{0,63})*$", required: false } } },
  // One channel per agent on the owner's own server (core/runs/executors.ts).
  { id: "channel.rooms", file: "channel-rooms.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "RT", undo: "auto", lock: "runtime",
    args: { channel: ["discord", "slack"], server: { kind: "text", max: 22, pattern: "^[0-9]{15,22}$", required: false }, lang: { kind: "choice", values: ["en", "fr"], required: false } } },
  { id: "channel.read", file: "channel-read.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "RT", undo: "none",
    args: { channel: ["whatsapp"], state: ["on", "off"], except: { kind: "text", max: 3400, pattern: "^(none|[0-9a-f]{16}(,[0-9a-f]{16}){0,199})$", required: false } } },
  // The owner's alert channel, from the provider a need is bound to: any provider id; the executor's own table says
  // which have an alert form (the others: its card is unsupported, never a failure).
  { id: "alert.connect", file: "alert-connect.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "RT", undo: "auto", args: { provider: { kind: "text", max: 32, pattern: "^[a-z][a-z0-9-]{0,31}$" } } },
  { id: "transcription.connect", file: "transcription-connect.mjs", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, lock: "runtime", lot: "RT", undo: "auto",
    installs: { workflow: "local-transcription" }, args: { provider: ["local"] } },
  // RFC 0038 §2: a site signed in to in the agent's own browser (core/runs/executors.ts).
  { id: "browser.signin", file: "browser-signin.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lot: "RT", needs: ["gui"], undo: "none", secret: { via: ["tool"] },
    args: { site: { kind: "text", max: 253, pattern: "^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$" }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "connector.connect", file: "connector-connect.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "google" }, lot: "E", needs: ["gui", "keychain"], undo: "command",
    secret: { via: ["tool"] }, installs: { workflow: "google" }, args: { id: ["google"], email: { kind: "email", required: false }, services: { kind: "text", values: ["search-console", "search-console-analytics", "send"], required: false } } },
  { id: "automation.run", file: "automation-run.mjs", cap: "ask", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "key" }, lot: "A", undo: "none", args: { key: { kind: "text", pattern: KEY } } },
  { id: "prefs.set", file: "prefs-set.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "prefs" }, lot: "E", undo: "auto",
    args: { tool: ["briefing", "profile"], key: { kind: "text", pattern: "^[a-z][a-z0-9_-]{0,47}$" }, value: { kind: "text", max: 2000 } } },
  { id: "backup.init", file: "backup.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, lot: "E", needs: ["keychain"], undo: "none", secret: { via: ["page"] }, installs: { pkg: "restic" },
    args: { connector: ["local-disk", "r2"], target: { kind: "path", required: false },
      endpoint: { kind: "text", pattern: "^https://[a-z0-9.-]{3,200}(:[0-9]{2,5})?/?$", required: false },
      bucket: { kind: "text", pattern: "^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$", required: false },
      key_id: { kind: "secret", required: false }, key: { kind: "secret", required: false } } },
  { id: "backup.run", file: "backup.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, lot: "E", needs: ["keychain"], undo: "none", progress: true, installs: { pkg: "restic" }, args: { connector: ["local-disk", "r2"] } },
  { id: "backup.restore-test", file: "backup.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, lot: "E", needs: ["keychain"], undo: "none", installs: { pkg: "restic" }, args: { connector: ["local-disk", "r2"] } },
  { id: "backup.schedule", file: "backup.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, lot: "E", needs: ["gui"], undo: "command", args: { state: ["on", "off"] } },
  { id: "tablet.pair", file: "tablet-pair.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "tablet" }, lot: "E", undo: "command", secret: { via: ["page", "terminal"] },
    installs: { pkg: "rmapi" }, args: { device: ["remarkable", "ipad"], code: { kind: "secret", required: false } } },
  { id: "voice.hear", file: "voice-hear.mjs", cap: "ask", os: ["macos"], hosted: false, writes: false, lock: { only: "voice" }, lot: "V", needs: ["audio"], capture: "audio", args: {} },
  { id: "voice.make", file: "voice-make.mjs", cap: "install", os: ["macos"], hosted: false, writes: true, lock: { only: "voice" }, lot: "V", needs: ["audio"], capture: "audio", undo: "auto", progress: true,
    installs: { workflow: "local-voice" },
    args: { mode: ["preset", "design", "clone"], preset: { kind: "text", pattern: KEY, required: false }, description: { kind: "text", max: 300, required: false } } },
  { id: "owner-voice.learn", file: "owner-voice.mjs", cap: "ask", os: ["macos"], hosted: false, writes: true, lock: { only: "owner-voice" }, lot: "V", needs: ["audio"], capture: "audio", undo: "command", installs: { workflow: "owner-voice" }, args: {} },
  { id: "owner-voice.forget", file: "owner-voice.mjs", cap: "ask", os: ["macos"], hosted: false, writes: true, lock: { only: "owner-voice" }, lot: "V", undo: "none", args: {} },
  { id: "voice.say", file: "voice-say.mjs", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", lot: "V", needs: ["audio"], card: "none", args: { line: ["hello"] } },
  { id: "memory.import", file: "memory-import.mjs", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "memory" }, lot: "E", undo: "none", args: { source: ["obsidian"], path: { kind: "path" } } },
  // Agent Charts (docs/standards/alta-chart-extensions-0.2.md §19): agents of a chart, and the repairs a grant may run.
  { id: "agent.create", file: "agent-chart.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "C", undo: "archive",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$" }, main: { kind: "boolean", required: false }, host: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$", required: false } } },
  { id: "agent.archive", file: "agent-chart.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "C", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$" }, main: { kind: "boolean", required: false }, host: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$", required: false } } },
  { id: "flow.add", file: "flow-add.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "auto", args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, flow: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" } } },
  { id: "flow.secret", file: "flow-secret.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, lot: "C", undo: "command", secret: { via: ["page"] },
    args: { name: { kind: "text", pattern: "^[A-Z][A-Z0-9_]{1,63}$", prose: true }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, label: { kind: "text", max: 60, prose: true }, key: { kind: "secret", required: false } } },
  { id: "flow.remove", file: "flow-remove.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, flow: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" } } },
  { id: "mcp.add", file: "mcp-add.mjs", lot: "C", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto", secret: { via: ["page"] },
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, server: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,27}$" },
      secret1: { kind: "secret", required: false }, secret2: { kind: "secret", required: false }, secret3: { kind: "secret", required: false }, secret4: { kind: "secret", required: false } } },
  { id: "mcp.remove", file: "mcp-remove.mjs", lot: "C", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, server: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,27}$" } } },
  // Alta's own MCP server for one instance (RFC 0020 §6): the token, then mcp.set of the bound runtime (server/alta-mcp/).
  { id: "alta.connect", file: "alta-connect.mjs", lot: "C", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "alta.disconnect", file: "alta-disconnect.mjs", lot: "C", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "service.restart", file: "service-restart.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", repair: "auto",
    args: { id: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" } } },
  { id: "database.create", file: "database-create.mjs", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, lot: "C", undo: "none",
    args: { name: { kind: "text", pattern: "^[a-z][a-z0-9_]{0,30}$" }, database: { kind: "choice", values: ["own", "existing"] },
      feature: { kind: "choice", values: ["vector"], required: false } } },
  // knowledge.meaning: the owner turns a space's search by meaning on or off (alta-knowledge-0.1 §4):
  // `alta-knowledge-meaning on <space> <provider>` | `off <space>`. A cloud provider receives the texts: its card says so.
  { id: "knowledge.meaning", file: "knowledge-meaning.mjs", cap: "install", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "knowledge" }, lot: "C", undo: "none",
    args: { space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, state: { kind: "choice", values: ["on", "off"] }, provider: { kind: "choice", values: ["ollama", "openai", "voyage"], required: false } } },
  { id: "model.pull", file: "model-pull.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, ahead: true, lock: { only: "model" }, lot: "C", undo: "none", progress: true, job: true, repair: "auto", installs: { pkg: "ollama" },
    args: { model: { kind: "text", pattern: "^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$" } } },
  { id: "signin.refresh", file: "signin-refresh.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, lot: "C", undo: "none", repair: "auto", args: { tool: SIGNIN_TOOLS } },
  { id: "channel.reconnect", file: "channel-reconnect.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", lot: "C", undo: "none", repair: "auto", args: { channel: CHANNELS } },
  { id: "runtime.recover", file: "runtime-recover.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", repair: "auto", args: {} },
  { id: "instructions.restore", file: "instructions-restore.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", repair: "auto", args: {} },
  { id: "runtime.link", file: "runtime-link.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", repair: "auto", args: {} },
  { id: "runtime.rollback", file: "runtime-rollback.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "RT", undo: "none", repair: "auto", args: {} },
  { id: "runtime.settings", file: "runtime-settings.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "RT", undo: "none", repair: "auto", args: {} },
  { id: "disk.clean", file: "disk-clean.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "disk" }, lot: "C", undo: "none", repair: "auto", args: {} },
  { id: "automations.follow", file: "automations-follow.mjs", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lot: "C", undo: "none", repair: "auto", args: {} },
  // The runtime itself (alta-runtime §3, §8): installed or updated by its adapter (`runtime.install`, `runtime.update`).
  ...["runtime.install", "runtime.update"].map(id => ({ id, file: "runtime-install.mjs", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lot: "RT",
    undo: "command", progress: true, job: true, args: { runtime: RUNTIME_IDS } })),
  { id: "runtime.read", file: "runtime-read.mjs", cap: null, os: MAC_LINUX, hosted: true, writes: false, lock: "none", lot: "A", card: "none", args: { what: ["update", "memory"] } },
];

/** @param {string} id @returns {ExecutorInfo | null} */
export const executorInfo = id => EXECUTORS.find(e => e.id === id) ?? null;

/** Can this executor run on this host? Decided before any probe. */
export function unsupported(info, host) {
  if (!info.os.includes(host.os)) return { reason: "os", detail: `only on ${info.os.join(", ")}` };
  if (host.mode === "hosted" && !info.hosted) return { reason: "hosted", detail: "not available on a hosted machine" };
  const missing = (info.needs ?? []).filter(n => !host.has.includes(n));
  if (missing.length) return { reason: "needs", detail: `needs ${missing.join(", ")}` };
  return null;
}
