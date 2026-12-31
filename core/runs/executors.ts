// The closed list of executors, as the core knows it: steps (`run.do`) and a chart's parts
// (`do`, and their undo) may only name these. The server's table (server/runs/registry.mjs) is the authority on what is
// active; tests/runs.test.ts checks that both lists hold the same rows (everything but the file and the lot).
//
// Version 0.3 of the steps format widens what a row says: the arguments a step may give (`args`, a closed list of values or the kind of
// a value), whether the executor shows a plan card (`card`), how it is undone (`undo`), how a secret reaches it
// (`secret`), whether its card records sound (`capture`), what installs its missing program (`installs`) and whether
// it reports progress, with its phases (`phases`, core/runs/phases.ts). `executorTableProblems()` keeps those promises
// coherent (tested on the whole table).

import type { Need, OS } from "../platform/platform";
import type { CardPhase } from "./card";
import { type TablePhase, ALTA_PART_PHASES, BACKUP_PHASES, BIND_PHASES, BASE_MAC_PHASES, BASE_PHASES, FRESH_START_PHASES, MODEL_PULL_PHASES, MODULE_DOWNLOAD_PHASES, MODULE_INSTALL_PHASES, PKG_PHASES, RUNTIME_PHASES, VOICE_PHASES, WHATSAPP_PHASES } from "./phases";
import type { InputKind } from "./inputs";
import { HOSTS_PATTERN, SIGNIN_FLOWS, SIGNIN_TOOL_IDS } from "./signin";
import type { Resources } from "../platform/resources";
import { RUNTIME_IDS, runtimeById, runtimeInstallHosts, runtimeSettings } from "../runtimes/registry";
import { RUNTIME_BOUND_CHANNELS, RUNTIME_BOUND_MINDS } from "../charts/needs";
import { REPAIR_CLASSES, REPAIR_KINDS, type RepairKindInfo } from "../charts/repairs";

export type Capability = "ask" | "setup" | "install" | "forge" | "pay" | "repair" | "projects" | "phone-files";
/**
 * The server capabilities (`--allow-<name>`). `repair` is a machine switch, not an executor's: with it on, the guard
 * loop may run a repair the owner granted (docs/standards/alta-chart-extensions-0.2.md §13); without it, every repair is asked.
 */
export const CAPABILITIES: readonly Capability[] = ["ask", "setup", "install", "forge", "pay", "repair", "projects", "phone-files"];

/**
 * One argument an executor takes from a step's `run.args`:
 * - a closed list of values (the 0.2 form): the step gives one of them, or a `choice` input whose choices are all in it;
 * - the kind of a value (0.3): the step gives a literal of that kind, an input of that kind, or an answer
 *   (never for `secret`: a secret only comes from a `secret` input, and never lands in `args`).
 */
export type ParamSpec = readonly string[] | {
  kind: InputKind;
  /** text: a closed list of words (then it behaves like the list form). */
  values?: readonly string[];
  /** text: longest length (default 200); number: highest value. */
  max?: number;
  /** text: shortest length (default 1); number: lowest value. */
  min?: number;
  /** text: an anchored pattern (`^…$`), 200 characters at most. */
  pattern?: string;
  /** Default true. */
  required?: boolean;
  /**
   * text: free text a person wrote for a program (the request of `project.run`): up to 4000 characters (`PROSE_CAP`),
   * lines allowed, and only a value shaped like a credential is refused, not a word about one.
   */
  prose?: boolean;
};

/** How a secret reaches the program (AGENTS.md §2), in the order the card offers them. */
export type SecretVia = "tool" | "page" | "terminal";
export const SECRET_VIAS: readonly SecretVia[] = ["tool", "page", "terminal"];

/**
 * What `connector.connect` adds to the Google connection beside mail and calendar: Search Console, or Search Console
 * and Google Analytics, read only (`alta-google connect --search-console [--analytics]`), or `send`, sending mail from
 * the account (`--send`, the scope gmail.send). Absent: mail and calendar.
 */
export const CONNECTOR_SERVICES = ["search-console", "search-console-analytics", "send"] as const;

/** Who transcribes voice notes for `transcription.connect`: a program of this machine (the only one today). */
export const TRANSCRIPTION_PROVIDERS = ["local"] as const;

/** What installs the program an executor needs when the probe says it is missing (the card's "Install it first"). */
export type Installs =
  | { pkg: string }        // a package of `pkg.install`
  | { pkgArg: string }     // the package named by one of the executor's arguments (each of its values is a package)
  | { workflow: string };  // a workflow of `workflow.install`

/** The phases of an executor: one list, or one per value of one of its closed arguments. */
export type Phases = readonly TablePhase[] | { by: string; lists: Readonly<Record<string, readonly TablePhase[]>> };

/** What a run may hold while it goes (`lock`). */
export const LOCKS = ["all", "machine", "runtime", "programs", "project", "none"] as const;

export interface ExecutorInfo {
  id: string;
  cap: Capability | null;
  os: OS[];
  hosted: boolean;
  needs?: Need[];
  /** It only brings files on the machine: a line of a guide's install may start it before its turn (`ahead`, RFC 0072). */
  ahead?: true;
  /** Writes to the runtime or Alta (false: only the engine's own folder, or nothing). */
  writes: boolean;
  /**
   * The arguments a step may give in `run.args`. Absent: the executor's own validation decides at run time
   * (and a step may not feed it a secret). A step that gives another argument or value is refused by `checkGame`.
   */
  args?: Record<string, ParamSpec>;
  /**
   * "plan" (default): a plan card and the owner's agreement. "none": one click, only for an executor that writes
   * nothing (`executorTableProblems` refuses it on a writer).
   */
  card?: "plan" | "none";
  /**
   * How it is undone: by the engine ("auto"), by a command the card shows ("command"), by moving what it created to
   * ~/.local/share/archive/<date>/ ("archive"), or not at all ("none").
   */
  undo?: "auto" | "command" | "archive" | "none";
  /** The ways a secret may reach it. "page" requires an argument of kind `secret`, and only then. */
  secret?: { via: SecretVia[]; last4?: boolean };
  /** The card records sound (local only: needs audio, never hosted). */
  capture?: "audio";
  installs?: Installs;
  /** The executor reports where it is while it runs: one of its `phases`, and how much of it is done. */
  progress?: boolean;
  /**
   * The milestones of its run, in order (core/runs/phases.ts), which the server puts on the plan card: one list, or
   * one per value of a closed argument (`{ by: "part", lists: { machine: […], … } }`). Exactly the executors with
   * `progress` declare them.
   */
  phases?: Phases;
  /**
   * The run asks the owner for something while it goes (POST /api/runs/input): "code", the code a sign-in page
   * shows, typed in the page and handed to the program's standard input as a secret (AGENTS.md §2).
   */
  asks?: "code";
  /**
   * What it needs of the machine (core/platform/resources.ts): a step that runs it shows the reason instead of its
   * "Do it" where the server measured less. Kept equal to the program's own preflight.
   */
  resources?: Resources;
  /**
   * Its work goes on after the run has answered: the result names a job by a random id, whose state (running, done,
   * failed, unknown) is kept on disk (server/lib/jobs.mjs). Needs `progress`.
   */
  job?: boolean;
  /**
   * "auto": it may run under the owner's standing grant, without a plan card each time (a repair of a chart), and, as
   * the part of a missing object, be applied again by the guard (`part.reapply`, `reapplyClass` in
   * core/charts/repairs.ts). Never with a secret, a `sudo` need, or the capabilities `pay` and `forge`; never one that
   * undoes by archiving.
   */
  repair?: "auto";
  /**
   * Whether it reaches the network beyond 127.0.0.1 (docs/standards/alta-chart-extensions-0.2.md §8, "External services and
   * locality"): "install" when it only downloads once, "run" when it talks to an online service each time it is used
   * or so that what it connects works. Absent: it stays on the machine.
   */
  net?: "install" | "run";
  /**
   * The hosts it reaches, the widest list (https implied; one leading "*." allowed). Absent with `net`: the code does
   * not know them (they depend on the agent's model, the module, the provider). Refined by its arguments in
   * core/charts/external.ts (NET_BY_ARG).
   */
  hosts?: readonly string[];
  /**
   * "model": each run spends calls of the model the owner's subscription or key pays for (a coding tool's team started
   * on a request, `project.run`). The card says so; such an executor is never a repair.
   */
  spends?: "model";
  /**
   * What its run holds while it goes (RFC 0033, docs/standards/runs-routes-checks.md "Locks"): only what it changes, so
   * the app does several things at once. Absent ("machine"): the runtime's setup and the machine's programs, and, when
   * its `where` names a space or a project, that target too. "runtime": the runtime's own setup (a channel, an agent, a
   * skill). "programs": the machine's package manager. `{ only: "tool" }`: one thing of its own, the value of that
   * argument (the sign-in of one tool), or that name when no argument has it (the voice). "project": only the project its
   * `where` names (a project's team in its own folder); needs a `project` argument. "all": everything (a clean start).
   * "none": nothing, for an action that writes nothing. A wait for a person never holds any of these (`ctx.person`).
   */
  lock?: (typeof LOCKS)[number] | { only: string };
}

const MAC_LINUX: OS[] = ["macos", "linux"];
const setup = (id: string, hosted = false, os: OS[] = ["macos"]): ExecutorInfo => ({ id, cap: "setup", os, hosted, writes: true });

/** Packages `pkg.install` knows (the formula of each lives in its file, server/exec/pkg-install.mjs). */
export const PKGS = ["claude", "codex", "antigravity", "ollama", "whisper-cpp", "gogcli", "rmapi", "ffmpeg", "restic", "wacli", "plaud"] as const;
/** The modules a step may install: the module charts of modules/ (modules/<id>/chart.json, kind module; tests/charts.test.ts keeps the two equal). */
export const WORKFLOWS = ["ipad", "remarkable", "briefing", "external-drive-ingest", "people-digest", "google", "rhythms", "local-voice", "local-transcription", "owner-voice", "remarkable-channel", "flows-inngest", "library", "email"] as const;
/** The name of the runtime's main agent: letters, digits, spaces and . ' _ - only, 40 characters at most, never starting
 *  with "-" (an argument of the runtime's command, never read as an option). */
export const MAIN_NAME_PATTERN = "^[\\p{L}\\p{N}][\\p{L}\\p{N} .'_-]{0,39}$";
/** The eight parts of the Alta install (engine/STEPS.md). */
export const ALTA_PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"] as const;
/** Runtime settings a step may change (`runtime.config-set`): the `settings` of the runtimes' manifests; never a path that holds a credential. */
export const CONFIG_PATHS: readonly string[] = runtimeSettings();
/** System Settings panes `mac.open-pane` opens. */
export const PANES = ["microphone", "speech", "accessibility", "screen", "notifications", "full-disk", "filevault", "users", "energy", "login-items"] as const;
/** Chat channels a step may connect (through the bound runtime). */
export const CHANNELS = ["telegram", "whatsapp", "slack", "discord"] as const;
/** The minds whose logins the runtime keeps several of (RFC 0039 §4). */
export const ACCOUNT_PROVIDERS = ["claude", "codex", "gemini"] as const;
/** An account's id, the runtime's login (core/system/accounts.ts ACCOUNT_ID), and an order of them. */
export const ACCOUNT_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$";
export const ACCOUNT_ORDER_PATTERN = "^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}(,[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}){0,7}$";

const KEY = "^[a-z0-9][a-z0-9._-]{0,63}$";

/** Homebrew's own hosts (the installer script, the formulae API, the bottles). */
const BREW_HOSTS = ["brew.sh", "formulae.brew.sh", "ghcr.io", "github.com", "raw.githubusercontent.com", "*.githubusercontent.com"] as const;
/** What the base installer reaches (engine/install-alta-os.sh: Homebrew, the repositories, Apple's command line tools). */
const BASE_HOSTS = [...BREW_HOSTS, "swscan.apple.com"] as const;
/** What `alta-step <part> apply` may download (engine/scripts/install/alta-bootstrap, engine/lib/alta_machine.py); the runtime itself is installed by its runtime chart (`runtime.install`, the hosts of its manifest). Claude, ChatGPT and Telegram are reached with the model or channel argument (NET_BY_ARG, core/charts/external.ts). */
const ALTA_APPLY_HOSTS = [...BASE_HOSTS, "api.github.com", "bun.sh", "astral.sh", "ollama.com", "registry.ollama.ai",
  "huggingface.co", "*.huggingface.co"] as const;
const CLAUDE_SIGNIN_HOSTS = ["claude.ai", "claude.com", "platform.claude.com", "console.anthropic.com", "api.anthropic.com"] as const;
const OPENAI_SIGNIN_HOSTS = ["auth.openai.com", "api.openai.com", "chatgpt.com"] as const;
/** Google's sign-in and the Antigravity service the Antigravity CLI reaches (its backends are Google APIs). */
const ANTIGRAVITY_HOSTS = ["accounts.google.com", "oauth2.googleapis.com", "*.googleapis.com"] as const;
/** Where Google's Antigravity CLI installer reads its manifest and downloads the CLI. */
const ANTIGRAVITY_INSTALL_HOSTS = ["antigravity.google", "*.run.app", "*.googleapis.com"] as const;
// Telegram, WhatsApp, Slack and Discord, and where their runtime plugin comes from the first time (core/charts/external.ts).
const CHANNEL_NET_HOSTS = ["api.telegram.org", "web.whatsapp.com", "*.whatsapp.net", "slack.com", "*.slack.com", "discord.com", "gateway.discord.gg", "cdn.discordapp.com", "clawhub.ai", "registry.npmjs.org"] as const;
/** A channel group of a space (RFC 0020 §8): the space and the group's id; the adapter keeps it as `<space>--<talk id>`. */
const TALK_ARGS = {
  space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false },
  talk: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$", required: false },
} as const;

export const EXECUTORS: readonly ExecutorInfo[] = [
  { id: "agent.message", cap: "ask", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "agent" }, net: "run" },
  { id: "workflow.install", cap: "install", os: MAC_LINUX, hosted: true, writes: true, net: "install", undo: "command", progress: true, phases: MODULE_INSTALL_PHASES, args: { id: WORKFLOWS } },
  // module.download: the files a module needs, brought on the machine by its own `download` script and nothing else (RFC
  // 0071): no program and no setting changes, so it goes on beside an install.
  { id: "module.download", cap: "install", os: MAC_LINUX, hosted: true, writes: true, ahead: true, lock: { only: "id" }, net: "install", undo: "none", progress: true, phases: MODULE_DOWNLOAD_PHASES, args: { id: WORKFLOWS } },
  { id: "workflow.remove", cap: "install", os: MAC_LINUX, hosted: true, writes: true, undo: "command", args: { id: WORKFLOWS } },
  // `chart`, `space`, `project`: the instance an automation of a project (RFC 0047) or of the main agent is made for, or
  // taken away from, filled by the install plan; absent for any other automation.
  { id: "automation.enable", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto", repair: "auto", args: { key: { kind: "text", pattern: KEY }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "automation.disable", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto", args: { key: { kind: "text", pattern: KEY }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "skill.install", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", net: "install", undo: "none", repair: "auto", args: { ref: { kind: "text", pattern: "^@[a-z0-9][a-z0-9-]{0,38}/[a-z0-9][a-z0-9-]{0,63}$" }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "skill.give", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none", args: { skill: { kind: "text", pattern: "^[a-z0-9][a-z0-9-]{0,62}$" }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$" }, revision: { kind: "text", pattern: "^[1-9][0-9]{0,5}$", required: false } } },
  // A project's kit (RFC 0029 §4): the kit's pinned source fetched once (git, its host only), its installer run in the
  // project's folder, the folder's hooks path set to the kit's, the tools of the bound minds seeded once, then its
  // generate and check. `minds`: the providers of the needs the part names, filled by the install plan; `chart`,
  // `space` and `project`: the instance's, filled by the install plan too. Undone `none`: the team's files stay.
  { id: "project.kit", cap: "install", os: MAC_LINUX, hosted: false, writes: true, net: "install", hosts: ["github.com"], undo: "none", args: { kit: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" }, minds: { kind: "text", pattern: "^(claude|codex|gemini)(,(claude|codex|gemini)){0,3}$", required: false }, chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // A project's team started on the owner's request (RFC 0029 §6): the kit's coding tool run once, headless, in the
  // project's folder, with a constant argv and the request on its standard input. Capability `projects`
  // (--allow-projects); it talks to the tool's model online each time (the hosts are the tool's). `request` is free
  // text a person wrote (`prose`); `tool` is a tool word of the kit, absent: the project's own tool list says.
  // Files put on a phone (RFC 0036 §7), capability `phone-files`: phone.link keeps which adb serial is which phone of
  // the runtime (~/.local/state/alta/phones/links.json, mode 600); phone.push puts one video or picture of the home in
  // the gallery of a linked phone (`adb -s <serial> push`, then the media scan). A flow's step does the same with
  // `phone.files` (alta-flow §4.1), under the owner's agreement of its run.
  { id: "phone.link", cap: "phone-files", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "phone" }, undo: "auto",
    args: { phone: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$" }, serial: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$" } } },
  { id: "phone.push", cap: "phone-files", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "phone" }, undo: "auto",
    args: { phone: { kind: "text", pattern: "^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$" }, file: { kind: "path" } } },
  { id: "project.run", cap: "projects", os: MAC_LINUX, hosted: false, writes: true, net: "run", spends: "model", undo: "none", lock: "project", args: { space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, project: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, request: { kind: "text", max: 4000, prose: true }, tool: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // The machine's base (engine/install-alta-os.sh). setup.base runs it from the Mac app (server/exec/setup-base.mjs):
  // the Mac password is typed in macOS's own dialog (sudo's askpass), never in the page. The other three, with no
  // screen needed (no GUI session, as over SSH): the Mac password typed in the card (sudo -A through a private
  // pipe, never argv, the environment or a file), or asked by sudo in a Terminal window the owner watches.
  // Its preflight wants 20 GB free on the home's volume (MIN_FREE_GB of engine/install-alta-os.sh).
  { ...setup("setup.base", false, ["macos"]), net: "install" as const, hosts: BASE_HOSTS, needs: ["gui", "sudo"] as Need[], undo: "none" as const, progress: true, phases: BASE_MAC_PHASES, secret: { via: ["tool"] as SecretVia[] }, resources: { disk: "20Gi" } },
  ...["setup.brew", "setup.alta-os", "setup.machine"].map(id => ({
    ...setup(id, false, id === "setup.alta-os" ? MAC_LINUX : ["macos"]), net: "install" as const, hosts: BASE_HOSTS, needs: ["sudo"] as Need[], undo: "none" as const, progress: true, phases: BASE_PHASES,
    secret: { via: ["page", "terminal"] as SecretVia[] }, args: { password: { kind: "secret" as const, required: false } },
  })),
  // A clean start on a Mac that already has an install (server/exec/setup-fresh-start.mjs, engine/STEPS.md §7): its
  // services stopped, its database dumped and renamed aside, its folders moved to ~/Alta Backups/<time>/; undone by a
  // command (`alta-fresh-start restore <backup>`). Never deletes. Proof: `fresh`.
  { ...setup("setup.fresh-start", false, ["macos"]), lock: "all", undo: "command" as const, progress: true, phases: FRESH_START_PHASES, args: {} },
  // A provider bound into the runtime (alta-runtime §3 `bind`, routed to the bound runtime's adapter): a mind the
  // owner signed in to (Claude, ChatGPT), which the runtime then thinks with; or, with `primary` (RFC 0041), the channel
  // the runtime sends automatic messages to, to the person paired there, whose address Alta kept at the pairing. The runtime's own login may ask in a
  // Terminal window the owner watches. Generated by a chart for each mind need bound to such a provider
  // (core/charts/bindings.ts); the provider's hosts refine `hosts` (NET_BY_ARG, core/charts/external.ts).
  { ...setup("runtime.bind", true, MAC_LINUX), net: "run", progress: true, phases: BIND_PHASES, hosts: [...CLAUDE_SIGNIN_HOSTS, ...OPENAI_SIGNIN_HOSTS, "generativelanguage.googleapis.com", ...ANTIGRAVITY_HOSTS, "registry.npmjs.org", "clawhub.ai"], needs: ["terminal", "gui"], undo: "command", secret: { via: ["tool"] },
    args: { kind: ["mind", "channel"], provider: [...RUNTIME_BOUND_MINDS, ...RUNTIME_BOUND_CHANNELS], primary: { kind: "boolean" as const, required: false } } },
  // The runtime's own command that takes an API key for a provider: the key on standard input, or typed in a Terminal window.
  { ...setup("setup.other-signin", true, MAC_LINUX), net: "run", undo: "command", secret: { via: ["page", "terminal"] },
    args: { provider: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, key: { kind: "secret", required: false } } },
  // The bound runtime's agent.render for its own main agent, with its name only (alta-chart §9, "The main agent"): the
  // part a system chart's `main` generates. The name before is read first and put back on undo.
  { ...setup("agent.render-main", true, MAC_LINUX), undo: "auto", args: { name: { kind: "text", max: 40, pattern: MAIN_NAME_PATTERN } } },
  // `alta-step <part> plan|apply|check` (engine/STEPS.md); plan and check only read.
  ...(["setup.alta-plan", "setup.alta-apply", "setup.alta-check"] as const).map(id => ({
    ...setup(id, true, MAC_LINUX), writes: id === "setup.alta-apply",
    ...(id === "setup.alta-apply" ? { net: "install" as const, hosts: ALTA_APPLY_HOSTS, undo: "command" as const, progress: true, phases: { by: "part", lists: ALTA_PART_PHASES }, secret: { via: ["page"] as SecretVia[] } } : {}),
    args: {
      part: ALTA_PARTS,
      steps: { kind: "text" as const, pattern: "^[A-Z][0-9]{0,2}(,[A-Z][0-9]{0,2}){0,31}$", required: false },
      model: { kind: "choice" as const, values: ["local", "claude", "codex"], required: false },
      // Mind part, the model of this machine: kept though it is slow here (the need `local_slow`).
      slow: { kind: "choice" as const, values: ["keep"], required: false },
      channel: { kind: "choice" as const, values: ["telegram", "none"], required: false },
      embeddings: { kind: "choice" as const, values: ["ollama", "openai", "voyage"], required: false },
      rerank: { kind: "choice" as const, values: ["none", "voyage"], required: false },
      // The word of the provider the need `database` is bound to (RFC 0015): Alta's own Postgres, or the one already there.
      database: { kind: "choice" as const, values: ["own", "existing"], required: false },
      // Tools part: Chrome and Obsidian (default yes), Tailscale (default yes); a no leaves them out.
      apps: { kind: "boolean" as const, required: false },
      remote: { kind: "boolean" as const, required: false },
      // The answers of the engine's answers file (never a secret), and the modules or the add-on of --with.
      with: { kind: "text" as const, pattern: "^[a-z][a-z0-9-]{1,31}(,[a-z][a-z0-9-]{1,31}){0,15}$", required: false },
      slug: { kind: "text" as const, pattern: "^[a-z][a-z0-9]{0,31}$", required: false },
      group: { kind: "text" as const, pattern: "^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$", required: false },
      company: { kind: "boolean" as const, required: false },
      display_name: { kind: "text" as const, max: 80, required: false },
      language: { kind: "text" as const, max: 40, required: false },
      timezone: { kind: "text" as const, pattern: "^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$", required: false },
      telegram: { kind: "text" as const, pattern: "^(-100[0-9]{5,20}|skip)$", required: false },
      default_model: { kind: "text" as const, pattern: "^[a-z0-9][a-z0-9-]*/[A-Za-z0-9._:-]+$", required: false },
      // apply only: the secrets a part may need, handed to the engine on its standard input (alta-step --secrets-stdin).
      ...(id === "setup.alta-apply" ? {
        telegram_token: { kind: "secret" as const, required: false },
      } : {}),
    },
  })),
  // Kept for packs written before `signin.cli`: the same run as `signin.cli { tool: mind }` with the tool's default
  // flow (a link shown in the page), a Terminal window as the other way on a Mac with a screen.
  { id: "llm.signin", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "mind" }, net: "run", args: { mind: ["claude", "codex"] },
    undo: "command", secret: { via: ["tool", "page", "terminal"] }, asks: "code", installs: { pkgArg: "mind" } },
  // Sign in with a tool's own command line (core/runs/signin.ts): a tool of the closed table, one of its flows, the
  // hosts its link may point at. A code asked while it runs, or the token of the `secret` flow, is typed in the page.
  { id: "signin.cli", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, net: "run", undo: "command", secret: { via: ["tool", "page", "terminal"] }, asks: "code",
    installs: { pkgArg: "tool" },
    args: { tool: SIGNIN_TOOL_IDS, flow: { kind: "choice", values: SIGNIN_FLOWS, required: false }, hosts: { kind: "text", pattern: HOSTS_PATTERN, max: 2000, required: false },
      token: { kind: "secret", required: false } } },
  // `brew install <formula>`, the formula from a closed table of the executor's file.
  // A package of kind `npm` comes from the npm registry instead (a pinned version, RFC 0075).
  { id: "pkg.install", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "programs", net: "install", hosts: [...BREW_HOSTS, "claude.ai", ...ANTIGRAVITY_INSTALL_HOSTS, "registry.npmjs.org"], undo: "command", progress: true, phases: PKG_PHASES, args: { pkg: PKGS } },
  // Changes one setting of the bound runtime (its manifest's `settings`), after a dry run in the plan.
  { id: "runtime.config-set", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto",
    args: { path: CONFIG_PATHS, value: { kind: "text", max: 500 } } },
  // The logins of a mind kept by the runtime (RFC 0039 §4): one more (signed in in a Terminal window, the secret typed in
  // the runtime's own prompt), their order of use, one less.
  { id: "account.add", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, net: "run", hosts: [...CLAUDE_SIGNIN_HOSTS, ...OPENAI_SIGNIN_HOSTS, "generativelanguage.googleapis.com", "aistudio.google.com"], needs: ["terminal", "gui"], undo: "none", secret: { via: ["terminal"] },
    args: { provider: ACCOUNT_PROVIDERS, account: { kind: "text", max: 120, pattern: ACCOUNT_PATTERN, required: false } } },
  { id: "account.order", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none",
    args: { provider: ACCOUNT_PROVIDERS, order: { kind: "text", max: 800, pattern: ACCOUNT_ORDER_PATTERN } } },
  { id: "account.remove", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none",
    args: { provider: ACCOUNT_PROVIDERS, account: { kind: "text", max: 120, pattern: ACCOUNT_PATTERN } } },
  // Opens a pane of System Settings, or an app: changes nothing, so no card.
  { id: "mac.open-pane", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", needs: ["gui"], card: "none", args: { pane: PANES } },
  // Whether macOS installs its new versions by itself (RFC 0089): the administrator's password is typed in macOS's own window.
  { id: "mac.updates", cap: "setup", os: ["macos"], hosted: false, writes: true, needs: ["gui", "sudo"], undo: "command", secret: { via: ["tool"] }, args: { versions: ["auto", "held"] } },
  // Whether paired devices reach this server (RFC 0098): one entry of Tailscale's own table, never another.
  { id: "devices.access", cap: "setup", os: ["macos"], hosted: false, writes: true, needs: ["gui"], undo: "command", args: { state: ["on", "off"] } },
  { id: "app.open", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", needs: ["gui"], card: "none", args: { app: ["runtime", "chat", "alta"] } },
  // Telegram and Discord: the bot token typed in the card (standard input), or for Telegram in a Terminal window; Slack:
  // the bot token and the app-level token (`app_token`, Socket Mode) typed in the card; WhatsApp: the channel's own
  // login (a QR code shown in the page). Slack also takes `owner`, the one person who talks with the agents, chosen in
  // the page among those of the workspace: everybody else gets no answer. `--token <value>` is never used (argv).
  { id: "channel.connect", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", net: "run", hosts: CHANNEL_NET_HOSTS, undo: "command", progress: true, phases: WHATSAPP_PHASES, secret: { via: ["tool", "page", "terminal"] },
    args: { channel: CHANNELS, token: { kind: "secret", required: false }, app_token: { kind: "secret", required: false }, owner: { kind: "text", max: 24, pattern: "^[UW][A-Z0-9]{5,20}$", required: false }, ...TALK_ARGS } },
  { id: "channel.pair-approve", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { channel: CHANNELS, code: { kind: "text", max: 16, pattern: "^[A-Za-z0-9][A-Za-z0-9-]{0,15}$" }, ...TALK_ARGS } },
  // A space's channel group (alta-spaces-0.1 §3 `talk`) on the bot already connected: the group the owner created,
  // added the bot to (a bot cannot create one), named by its runtime name `<space>--<talk id>`
  // (`group`), routed to one agent's runtime name (`agent`): the whole group, one forum topic (`topic`), or a topic the
  // bot makes once, named `name` (`topic: "new"`). `chat`: the group's chat id; without it (and none kept), the run
  // waits for the owner's new group, found by the runtime itself, holding nothing meanwhile. The person paired on the bot
  // may write in the group. The undo puts back the routes and senders before; a topic made stays.
  { id: "channel.group", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", net: "run", hosts: CHANNEL_NET_HOSTS, undo: "auto",
    args: { channel: ["telegram"], group: { kind: "text", max: 64, pattern: "^[a-z][a-z0-9-]{0,63}$" }, agent: { kind: "text", max: 64, pattern: "^[a-z][a-z0-9-]{0,63}$" },
      chat: { kind: "text", max: 24, pattern: "^-[1-9][0-9]{4,20}$", required: false }, topic: { kind: "text", max: 10, pattern: "^(new|[1-9][0-9]{0,9})$", required: false },
      name: { kind: "text", max: 64, required: false } } },
  // The owner's own group on the bot already connected, one topic per agent, General to the main agent. What the owner
  // does in the service (create the group, add the bot, its rights) is the card's `todo`, read at each plan: the run
  // never waits for it. Run again, it makes only the topics missing (an agent added later). A topic made stays.
  // On WhatsApp, a community with one group per agent, made by the runtime on the link it holds: nothing to do first.
  // `agents`: the agents that get a place (their runtime names, by commas); absent, every agent.
  { id: "channel.topics", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", net: "run", hosts: CHANNEL_NET_HOSTS, undo: "auto",
    args: { channel: ["telegram", "whatsapp"], agents: { kind: "text", max: 2000, pattern: "^[a-z][a-z0-9-]{0,63}(,[a-z][a-z0-9-]{0,63})*$", required: false } } },
  // One channel per agent on the owner's own server (Discord), made by the bot already connected, seen by the person
  // paired only. The plan is `blocked` until the bot is on a server and says where that is done (`waits`), or which
  // servers there are (`choices`); nothing waits for a person in a run. The channels stay after an undo.
  // Slack: private channels of the workspace the app is in, `server` not used.
  { id: "channel.rooms", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, net: "run", hosts: CHANNEL_NET_HOSTS, undo: "auto", lock: "runtime",
    args: { channel: ["discord", "slack"], server: { kind: "text", max: 22, pattern: "^[0-9]{15,22}$", required: false }, lang: { kind: "choice", values: ["en", "fr"], required: false } } },
  // The owner's own messages on a channel, kept on this machine for their main agent: given (`on`) or taken back (`off`, which
  // deletes what was kept). It only reads: who the agents may write to does not change. `except`: the discussions left aside.
  { id: "channel.read", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { channel: ["whatsapp"], state: ["on", "off"], except: { kind: "text", max: 3400, pattern: "^(none|[0-9a-f]{16}(,[0-9a-f]{16}){0,199})$", required: false } } },
  // The owner's alert channel (alta-chart §13, "Telling"): ~/.config/alta/alert.json written from the provider a need
  // is bound to (the chart alta-os, its need `alert`), the destination the engine recorded, the token a reference to
  // where Alta keeps it. Nothing sent, nothing typed; the undo puts back the file before. `provider` is any provider id
  // (an open list): one with no alert form (ALERT_PROVIDERS) makes the card unsupported, never a failure.
  { id: "alert.connect", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "auto", args: { provider: { kind: "text", max: 32, pattern: "^[a-z][a-z0-9-]{0,31}$" } } },
  // The bound runtime transcribes voice notes with a program of this machine (its verb `bind { kind: "transcription" }`):
  // whisper-cli and the model the module local-transcription downloaded. Nothing downloaded here; the undo puts back
  // the runtime's settings before.
  { id: "transcription.connect", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, lock: "runtime", undo: "auto",
    installs: { workflow: "local-transcription" }, args: { provider: TRANSCRIPTION_PROVIDERS } },
  // A site signed in to in the agent's own browser (RFC 0038 §2; the bound runtime's verb `bind { kind: "browser" }`):
  // the browser opens on the site in a window of its own profile, the owner signs in there and quits the window; the
  // password goes to the site only. `space`: the space whose sites keep the record. Nothing to undo (sign out on the site).
  { id: "browser.signin", cap: "setup", os: ["macos"], hosted: false, writes: true, needs: ["gui"], undo: "none", secret: { via: ["tool"] },
    args: { site: { kind: "text", max: 253, pattern: "^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$" }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // `alta-google connect --email <address>`: Google's page opens in the browser, the token goes to the Keychain. With
  // `services`, the same connection also asks Search Console (and Analytics), read only; the address may then be left
  // out: the account already connected is used.
  { id: "connector.connect", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "google" }, net: "run", hosts: ["accounts.google.com", "oauth2.googleapis.com", "*.googleapis.com", "os.altasystem.ai"], needs: ["gui", "keychain"], undo: "command",
    secret: { via: ["tool"] }, installs: { workflow: "google" }, args: { id: ["google"], email: { kind: "email", required: false }, services: { kind: "text", values: CONNECTOR_SERVICES, required: false } } },
  // The runtime runs the automation once and waits: may send a brief, may cost a model call.
  { id: "automation.run", cap: "ask", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "key" }, net: "run", undo: "none", args: { key: { kind: "text", pattern: KEY } } },
  // `alta-prefs set <tool>.<key> <json>`.
  { id: "prefs.set", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "prefs" }, undo: "auto",
    args: { tool: ["briefing", "profile"], key: { kind: "text", pattern: "^[a-z][a-z0-9_-]{0,47}$" }, value: { kind: "text", max: 2000 } } },
  // Then `alta-backup schedule on`: a target prepared is written every night.
  // `alta-backup password-init | init <c> | backup <c> | restore-test <c>`: the password is made in the Keychain, never shown.
  { id: "backup.init", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, net: "run", hosts: ["*.r2.cloudflarestorage.com"], needs: ["keychain"], undo: "none", secret: { via: ["page"] }, installs: { pkg: "restic" },
    args: { connector: ["local-disk", "r2"], target: { kind: "path", required: false },
      endpoint: { kind: "text", pattern: "^https://[a-z0-9.-]{3,200}(:[0-9]{2,5})?/?$", required: false },
      bucket: { kind: "text", pattern: "^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$", required: false },
      key_id: { kind: "secret", required: false }, key: { kind: "secret", required: false } } },
  { id: "backup.run", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, net: "run", hosts: ["*.r2.cloudflarestorage.com"], needs: ["keychain"], undo: "none", progress: true, phases: BACKUP_PHASES, installs: { pkg: "restic" }, args: { connector: ["local-disk", "r2"] } },
  { id: "backup.restore-test", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, net: "run", hosts: ["*.r2.cloudflarestorage.com"], needs: ["keychain"], undo: "none", installs: { pkg: "restic" }, args: { connector: ["local-disk", "r2"] } },
  // `alta-backup schedule on|off`: the job of the night (01:00, a restore tested each Friday), put in place or taken away.
  { id: "backup.schedule", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "backup" }, needs: ["gui"], undo: "command", args: { state: ["on", "off"] } },
  // reMarkable: `rmapi` asks a one-time code of my.remarkable.com (typed in the card or in a Terminal window); iPad: a workflow.
  { id: "tablet.pair", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "tablet" }, net: "run", hosts: ["my.remarkable.com", "*.cloud.remarkable.com", "*.cloud.remarkable.engineering"], undo: "command", secret: { via: ["page", "terminal"] },
    installs: { pkg: "rmapi" }, args: { device: ["remarkable", "ipad"], code: { kind: "secret", required: false } } },
  // The card records a few seconds; the runtime's transcription says what it heard, kept nowhere.
  { id: "voice.hear", cap: "ask", os: ["macos"], hosted: false, writes: false, lock: { only: "voice" }, needs: ["audio"], capture: "audio", args: {} },
  { id: "voice.make", cap: "install", os: ["macos"], hosted: false, writes: true, lock: { only: "voice" }, net: "install", hosts: ["huggingface.co", "*.huggingface.co"], needs: ["audio"], capture: "audio", undo: "auto", progress: true, phases: VOICE_PHASES,
    installs: { workflow: "local-voice" },
    args: { mode: ["preset", "design", "clone"], preset: { kind: "text", pattern: KEY, required: false }, description: { kind: "text", max: 300, required: false } } },
  // The owner's own voice (module owner-voice): one take of the card's recorder is learnt, or the voiceprint is erased.
  { id: "owner-voice.learn", cap: "ask", os: ["macos"], hosted: false, writes: true, lock: { only: "owner-voice" }, needs: ["audio"], capture: "audio", undo: "command", installs: { workflow: "owner-voice" }, args: {} },
  { id: "owner-voice.forget", cap: "ask", os: ["macos"], hosted: false, writes: true, lock: { only: "owner-voice" }, undo: "none", args: {} },
  { id: "voice.say", cap: null, os: ["macos"], hosted: false, writes: false, lock: "none", needs: ["audio"], card: "none", args: { line: ["hello"] } },
  { id: "memory.import", cap: "setup", os: ["macos"], hosted: false, writes: true, lock: { only: "memory" }, undo: "none", args: { source: ["obsidian"], path: { kind: "path" } } },
  // Agent Charts (docs/standards/alta-chart-extensions-0.2.md §19). agent.create renders the agent's text files of an installed
  // chart into its workspace and adds the agent to the bound runtime; agent.archive moves the workspace to the archive
  // and removes the agent from the runtime's list. `chart` is filled by the install plan of the chart.
  { id: "agent.create", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "archive",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$" }, main: { kind: "boolean" as const, required: false }, host: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$", required: false } } },
  { id: "agent.archive", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, agent: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,31}$" }, main: { kind: "boolean" as const, required: false }, host: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,63}$", required: false } } },
  // `main: true` on agent.create and agent.archive (RFC 0032): the agent is the machine's main agent in its space (the
  // chart's `space.main`); the plan adds it, never a chart. The runtime gives the main agent the agent's skills and
  // automations, and takes back exactly those; it creates, renames and removes no agent. `host`: the same for another
  // agent of the machine, by its name in the runtime, the one chosen for a plugin installed alone (alta-plugin-0.1 §8).
  // `space` on the executors of an instance's parts (agent.create, agent.archive, skill.install, flow.add, flow.remove,
  // mcp.add, mcp.remove; RFC 0020 §5): the instance's space, given by the install plan of an instance of a space other than
  // `default`; the server resolves the runtime names from it (`<space>--<id>`). Absent: the machine scope, else `default`.
  // A chart's flow (alta-chart-extensions-0.2 §9, `flows`; alta-flow-0.1 §7): flow.add copies the folder `flows/<flow>` of an
  // installed chart into the flows of the machine and keeps the owner's approval of its files as they are (the plan
  // card lists them with their sha256, and the events and times the flow starts on). Its undo removes the flow; its
  // runs stay. `chart` is filled by the install plan of the chart.
  { id: "flow.add", cap: "install", os: MAC_LINUX, hosted: true, writes: true, undo: "auto", args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, flow: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" } } },
  // The inverse of flow.add in a chart's removal: the flow leaves the flows of the machine; its runs
  // stay, each with its own copy.
  // A secret a flow's service names, typed in the card and kept in the flows' own secrets file (RFC 0071).
  { id: "flow.secret", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, undo: "command", secret: { via: ["page"] },
    args: { name: { kind: "text", pattern: "^[A-Z][A-Z0-9_]{1,63}$", prose: true }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, label: { kind: "text", max: 60, prose: true }, key: { kind: "secret", required: false } } },
  { id: "flow.remove", cap: "install", os: MAC_LINUX, hosted: true, writes: true, undo: "none", args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, flow: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$" } } },
  // An MCP server a chart declares (alta-chart-extensions-0.2 §10a, `mcp`): mcp.add registers it in the bound runtime under its
  // name, from the installed chart and its release (server/runtimes/mcp-input.mjs); the secrets the server asks are
  // typed in the page (secret1 … secret4, in the order of its `secrets`) and go to the runtime's own secret store, never
  // its config. The undo puts back what was there before and takes the secrets it wrote away. `chart` is filled by the
  // install plan.
  { id: "mcp.add", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto", secret: { via: ["page"] },
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, server: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,27}$" },
      secret1: { kind: "secret", required: false }, secret2: { kind: "secret", required: false }, secret3: { kind: "secret", required: false }, secret4: { kind: "secret", required: false } } },
  // The inverse of mcp.add in a chart's removal: the server leaves the runtime with the secrets it wrote (only a server
  // the chart registered itself).
  { id: "mcp.remove", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false }, server: { kind: "text", pattern: "^[a-z][a-z0-9-]{0,27}$" } } },
  // Alta's own MCP server for one instance (RFC 0020 §6): alta.connect makes a token for the instance (32 random bytes;
  // the server keeps only its hash, alta-token.json) and registers the server in the bound runtime under the instance's
  // runtime name (`alta-<10 hex>`), over HTTP on the loopback, the token in the runtime's secret store. Its undo, and
  // alta.disconnect in a removal, take the server and the token away. `chart` is filled by the install plan; `space`
  // names the instance's space (absent: the chart's scope, `default` for a chart of space scope).
  { id: "alta.connect", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "auto",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  { id: "alta.disconnect", cap: "install", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", undo: "none",
    args: { chart: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,40}$", required: false }, space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$", required: false } } },
  // The repairs a grant may run (core/charts/repairs.ts): each restarts or renews what is already there, never widens.
  // service.restart: `launchctl kickstart -k gui/<uid>/<label>` or `systemctl --user restart <unit>`, the label read
  // from the services registry (only the owner chart's service). model.pull: `ollama pull <model>`, as a job.
  // runtime.recover: the runtime's own dead-lock recovery, through its adapter (alta-runtime §4).
  { id: "service.restart", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto",
    args: { id: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" } } },
  // database.create: the chart's own database in the Postgres the owner's need `database` is bound to (RFC 0015):
  // `alta-database create <name> [--feature vector]`. `database` is the word of that provider (`need:database`).
  // A database is never dropped by an undo.
  { id: "database.create", cap: "setup", os: MAC_LINUX, hosted: false, writes: true, undo: "none",
    args: { name: { kind: "text", pattern: "^[a-z][a-z0-9_]{0,30}$" }, database: { kind: "choice" as const, values: ["own", "existing"] },
      feature: { kind: "choice" as const, values: ["vector"], required: false } } },
  // knowledge.meaning: the owner turns a space's search by meaning on or off (alta-knowledge-0.1 §4):
  // `alta-knowledge-meaning on <space> <provider>` | `off <space>`. A cloud provider receives the texts: its card says so.
  { id: "knowledge.meaning", cap: "install", os: MAC_LINUX, hosted: false, writes: true, lock: { only: "knowledge" }, net: "run", hosts: ["api.openai.com", "api.voyageai.com"], undo: "none",
    args: { space: { kind: "text", pattern: "^[a-z][a-z0-9-]{1,31}$" }, state: { kind: "choice" as const, values: ["on", "off"] }, provider: { kind: "choice" as const, values: ["ollama", "openai", "voyage"], required: false } } },
  { id: "model.pull", cap: "install", os: MAC_LINUX, hosted: true, writes: true, ahead: true, lock: { only: "model" }, net: "install", hosts: ["registry.ollama.ai", "ollama.com"], undo: "none", progress: true, phases: MODEL_PULL_PHASES, job: true, repair: "auto", installs: { pkg: "ollama" },
    args: { model: { kind: "text", pattern: "^[a-z0-9][a-z0-9._/-]{0,80}(:[A-Za-z0-9._-]{1,40})?$" } } },
  // signin.refresh: the tool's own `refresh` command (core/runs/signin.ts), for tools that have one; no secret typed.
  { id: "signin.refresh", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "tool" }, net: "run", undo: "none", repair: "auto", args: { tool: SIGNIN_TOOL_IDS } },
  // channel.reconnect: a channel that gave up after an outage, started again by the runtime's adapter (alta-runtime §3.9).
  { id: "channel.reconnect", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: "runtime", net: "run", hosts: CHANNEL_NET_HOSTS, undo: "none", repair: "auto", args: { channel: CHANNELS } },
  { id: "runtime.recover", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto", args: {} },
  // instructions.restore: the engine's rules put back in the main agent's instructions file (`alta-instructions
  // repair`): a missing or differing block of the engine's templates, the file from the runtime's own template when
  // absent; the previous text copied first; never a hand-written section or broken markers.
  { id: "instructions.restore", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto", args: {} },
  // runtime.link: the engine's own plugin put in the runtime, or its current version (alta-runtime §3.7).
  { id: "runtime.link", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto", args: {} },
  // runtime.rollback: the last version of the runtime that worked, with data it can read (alta-runtime §3.9). No hosts
  // here: they are the bound runtime's, which the chart's own service names.
  { id: "runtime.rollback", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, net: "install", undo: "none", repair: "auto", args: {} },
  // runtime.settings: the runtime's last settings that worked, when its own no longer read (alta-runtime §3.9).
  { id: "runtime.settings", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto", args: {} },
  // disk.clean: the engine's nightly cleanup, now: old temporary files, caches and logs, each path vetted.
  { id: "disk.clean", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, lock: { only: "disk" }, undo: "none", repair: "auto", args: {} },
  // automations.follow: the engine's own automations nobody changed take the text of its templates (RFC 0078).
  { id: "automations.follow", cap: "setup", os: MAC_LINUX, hosted: true, writes: true, undo: "none", repair: "auto", args: {} },
  // The runtime's update status, or a search of its memory with a fixed query: shows a summary, changes nothing.
  // The runtime itself (alta-runtime §3): installed or updated by its adapter, from the runtime's own installer.
  ...(["runtime.install", "runtime.update"] as const).map(id => ({ id, cap: "install" as const, os: MAC_LINUX, hosted: true, writes: true, net: "install" as const,
    ...(runtimeInstallHosts().length ? { hosts: runtimeInstallHosts() } : {}), undo: "command" as const, progress: true, phases: RUNTIME_PHASES, job: true, args: { runtime: [...RUNTIME_IDS].sort() } })),
  { id: "runtime.read", cap: null, os: MAC_LINUX, hosted: true, writes: false, lock: "none", net: "run", hosts: ["registry.npmjs.org"], card: "none", args: { what: ["update", "memory"] } },
];

export const EXECUTOR_IDS: readonly string[] = EXECUTORS.map(e => e.id);
export const executorInfo = (id: string) => EXECUTORS.find(e => e.id === id);
export const executorAccepts = (id: string, os: OS) => !!executorInfo(id)?.os.includes(os);

/**
 * The phases of an executor's run for these arguments (the card's `phases`): its list, or the list of the value its
 * `by` argument has; a phase about the runtime says the name of `runtime` (its manifest's `title`), else its neutral
 * title. Undefined for an executor without phases or an argument value without a list.
 */
export function executorPhases(id: string, args: Record<string, unknown> = {}, list: readonly ExecutorInfo[] = EXECUTORS, runtime?: string): CardPhase[] | undefined {
  const ph = list.find(e => e.id === id)?.phases;
  if (!ph) return undefined;
  const l = Array.isArray(ph) ? ph : (ph as { by: string; lists: Record<string, readonly TablePhase[]> }).lists[String(args[(ph as { by: string }).by])];
  const name = runtimeById(runtime)?.title as { en: string; fr: string } | undefined;
  // A phase for another value of its argument is left out (its weight with it); the argument absent, it stays.
  const applies = (w: TablePhase["when"]) => !w || args[w.arg] == null || w.is.includes(String(args[w.arg]));
  return l ? (l as readonly TablePhase[]).filter(p => applies(p.when)).map(({ named, when: _w, ...p }) => (named && name ? { ...p, title: named(name) } : { ...p })) : undefined;
}

const PHASE_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** The problems of one list of phases (`at` names it). */
function phaseListProblems(at: string, l: unknown, args: ExecutorInfo["args"] = {}): string[] {
  const p: string[] = [];
  if (!Array.isArray(l) || !l.length) return [`${at}: phases are a list of one or more`];
  const ids = new Set<string>();
  for (const x of l as CardPhase[]) {
    const id = String(x?.id ?? "");
    if (!PHASE_ID.test(id)) p.push(`${at}: phase id ${JSON.stringify(x?.id)} is a short word (a-z, 0-9, -)`);
    else if (ids.has(id)) p.push(`${at}: phase ${id} is listed twice`);
    ids.add(id);
    const ti = x?.title as unknown;
    if (!ti || typeof ti !== "object" || !["en", "fr"].every(k => typeof (ti as Record<string, unknown>)[k] === "string" && ((ti as Record<string, string>)[k]).trim()))
      p.push(`${at}: phase ${id} has a title in English and French`);
    const named = (x as TablePhase)?.named;
    if (named !== undefined) {
      const n = typeof named === "function" ? named({ en: "Runtime", fr: "Runtime" }) : null;
      if (!n || !["en", "fr"].every(k => typeof (n as Record<string, unknown>)[k] === "string" && ((n as Record<string, string>)[k]).includes("Runtime")))
        p.push(`${at}: phase ${id}: its title with the runtime's name says that name, in English and French`);
    }
    const w = (x as TablePhase)?.when;
    if (w !== undefined) {
      const vs = w && typeof w.arg === "string" && args?.[w.arg] ? paramValues(args[w.arg]) : undefined;
      if (!vs) p.push(`${at}: phase ${id}: when names a closed argument of the executor`);
      else if (!Array.isArray(w.is) || !w.is.length || w.is.some(v => !vs.includes(v))) p.push(`${at}: phase ${id}: when.is lists values of ${w.arg}`);
    }
    if (x?.weight !== undefined && !(typeof x.weight === "number" && Number.isFinite(x.weight) && x.weight > 0)) p.push(`${at}: phase ${id}: weight is a positive number`);
  }
  return p;
}

/** The closed list of a parameter, if it has one. */
export const paramValues = (s: ParamSpec): readonly string[] | undefined => (Array.isArray(s) ? s : (s as { values?: readonly string[] }).values);
/** The kind of a parameter (a closed list is a `choice`). */
export const paramKind = (s: ParamSpec): InputKind => (Array.isArray(s) ? "choice" : (s as { kind: InputKind }).kind);
export const paramRequired = (s: ParamSpec) => (Array.isArray(s) ? true : (s as { required?: boolean }).required !== false);

/**
 * Coherence of the table itself (tested on EXECUTORS; a row that breaks it never ships): a card-less executor writes
 * nothing; a sound recorder runs only where there is audio, never hosted; the "page" way of a secret exists exactly
 * when an argument is a `secret`; `installs` names a known package, workflow or argument; an executor that reports
 * progress declares its phases (and only it), each list with unique ids and a title in English and French. And the
 * rule `repair.class` on the repair kinds (core/charts/repairs.ts): every kind has a class; a `safe` kind runs an
 * executor of this table marked `repair: "auto"` that takes no secret, never pays or widens (`pay`, `forge`) and never
 * removes (`undo: "archive"`); only a `safe` kind may be granted. The kinds are checked against the whole table by
 * default, and against a partial list only when given.
 */
export function executorTableProblems(list: readonly ExecutorInfo[] = EXECUTORS, kinds: readonly RepairKindInfo[] = list === EXECUTORS ? REPAIR_KINDS : []): string[] {
  const p: string[] = [];
  const ids = new Set<string>();
  for (const e of list) {
    if (ids.has(e.id)) p.push(`${e.id}: listed twice`);
    ids.add(e.id);
    if (e.card === "none" && e.writes) p.push(`${e.id}: card "none" is only for an executor that writes nothing`);
    if (e.capture && (!e.needs?.includes("audio") || e.hosted)) p.push(`${e.id}: capture needs audio and is never hosted`);
    const secretArgs = Object.entries(e.args ?? {}).filter(([, s]) => paramKind(s) === "secret");
    const page = !!e.secret?.via.includes("page");
    if (secretArgs.length && !page) p.push(`${e.id}: a secret argument needs secret.via "page"`);
    if (page && !secretArgs.length && !e.asks) p.push(`${e.id}: secret.via "page" needs an argument of kind secret, or a run that asks`);
    if (e.asks && !page) p.push(`${e.id}: a run that asks a code needs secret.via "page"`);
    for (const [k, s] of secretArgs) if (paramValues(s)) p.push(`${e.id}: secret argument ${k} cannot have values`);
    if (e.secret && (!e.secret.via.length || e.secret.via.some(v => !SECRET_VIAS.includes(v)))) p.push(`${e.id}: secret.via unknown`);
    if (e.secret?.via.includes("terminal") && !e.needs?.includes("terminal") && !page) p.push(`${e.id}: secret.via "terminal" alone needs a terminal`);
    // A secret can be typed in the page in a hosted server too (HTTPS ends on the
    // owner's own machine). A hosted executor never relies on a Terminal alone for its secret.
    if (e.hosted && e.secret && !e.secret.via.some(v => v === "page" || v === "tool")) p.push(`${e.id}: a hosted executor takes its secret in the page or through the tool's own sign-in`);
    const i = e.installs;
    if (i && "pkg" in i && !(PKGS as readonly string[]).includes(i.pkg)) p.push(`${e.id}: installs an unknown package ${i.pkg}`);
    if (i && "workflow" in i && !(WORKFLOWS as readonly string[]).includes(i.workflow)) p.push(`${e.id}: installs an unknown workflow ${i.workflow}`);
    if (i && "pkgArg" in i) {
      const vs = e.args?.[i.pkgArg] ? paramValues(e.args[i.pkgArg]) : undefined;
      // A value that is no package of pkg.install gets the card's plain "not installed" sentence.
      if (!vs || !vs.some(v => (PKGS as readonly string[]).includes(v))) p.push(`${e.id}: installs.pkgArg ${i.pkgArg} must be an argument whose values are packages`);
    }
    if (e.job && !e.progress) p.push(`${e.id}: a job reports progress`);
    // Never a wait without saying what is happening: a run that reports progress names its milestones.
    if (e.progress && !e.phases) p.push(`${e.id}: an executor that reports progress declares its phases`);
    if (e.phases && !e.progress) p.push(`${e.id}: phases belong to an executor that reports progress`);
    if (e.phases && Array.isArray(e.phases)) p.push(...phaseListProblems(e.id, e.phases, e.args));
    else if (e.phases) {
      const { by, lists } = e.phases as { by: string; lists: Record<string, readonly CardPhase[]> };
      const vs = e.args?.[by] ? paramValues(e.args[by]) : undefined;
      if (!vs) p.push(`${e.id}: phases by ${by}: an argument with a closed list of values`);
      else {
        for (const v of vs) if (!lists?.[v]) p.push(`${e.id}: phases by ${by}: no list for ${v}`);
        for (const k of Object.keys(lists ?? {})) if (!vs.includes(k)) p.push(`${e.id}: phases by ${by}: ${k} is not one of its values`);
        for (const v of vs) if (lists?.[v]) p.push(...phaseListProblems(`${e.id} (${by} ${v})`, lists[v], e.args));
      }
    }
    if (e.net !== undefined && e.net !== "install" && e.net !== "run") p.push(`${e.id}: net is "install", "run" or absent`);
    if (e.hosts !== undefined && !e.net) p.push(`${e.id}: hosts without net`);
    for (const h of e.hosts ?? []) if (!/^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(h)) p.push(`${e.id}: ${h} is not a host name`);
    if (e.repair !== undefined) {
      if (e.repair !== "auto") p.push(`${e.id}: repair is "auto" or absent`);
      if (e.secret || secretArgs.length) p.push(`${e.id}: a repair never takes a secret`);
      if (e.needs?.includes("sudo")) p.push(`${e.id}: a repair never needs sudo`);
      if (e.cap === "pay" || e.cap === "forge") p.push(`${e.id}: a repair never pays or forges`);
      if (e.undo === "archive") p.push(`${e.id}: a repair never archives`);
      if (e.spends) p.push(`${e.id}: a repair never spends a model`);
    }
    if (e.spends !== undefined && e.spends !== "model") p.push(`${e.id}: spends is "model" or absent`);
    if (e.lock !== undefined && typeof e.lock === "string" && !LOCKS.includes(e.lock)) p.push(`${e.id}: lock is ${LOCKS.map(l => `"${l}"`).join(", ")}, { only } or absent`);
    if (typeof e.lock === "object" && !/^[a-z][a-z-]{0,31}$/.test(e.lock?.only ?? "")) p.push(`${e.id}: lock { only } names one thing, lower case`);
    if (e.lock === "none" && (e.writes || e.repair)) p.push(`${e.id}: lock "none" is for an action that writes nothing`);
    if (e.lock === "project" && !e.args?.project) p.push(`${e.id}: lock "project" needs a project argument`);
    if (e.lock === "project" && e.repair) p.push(`${e.id}: a repair holds the machine`);
    for (const [k, s] of Object.entries(e.args ?? {})) {
      if (Array.isArray(s)) continue;
      const o = s as Exclude<ParamSpec, readonly string[]>;
      if (o.pattern !== undefined && (o.pattern.length > 200 || !o.pattern.startsWith("^") || !o.pattern.endsWith("$"))) p.push(`${e.id}: ${k}: pattern must be anchored, 200 characters at most`);
    }
  }
  for (const k of kinds) {
    const at = `${k.kind}: repair.class`;
    if (!REPAIR_CLASSES.includes(k.class)) { p.push(`${at}: a repair kind has a class (${REPAIR_CLASSES.join(", ")})`); continue; }
    if (k.grant === "yes" && k.class !== "safe") p.push(`${at}: only a safe repair may be granted`);
    if (k.class !== "safe") continue;
    const e = list.find(x => x.id === k.executor);
    if (!e || e.repair !== "auto") { p.push(`${at}: a safe repair runs an executor marked repair "auto"`); continue; }
    if (e.secret || Object.values(e.args ?? {}).some(s => paramKind(s) === "secret")) p.push(`${at}: a safe repair needs no secret`);
    if (e.cap === "pay" || e.cap === "forge") p.push(`${at}: a safe repair never pays or widens`);
    if (e.undo === "archive") p.push(`${at}: a safe repair never removes`);
  }
  return p;
}

/** The 0.2 name of `paramProblems` (core/runs/inputs.ts), kept as an alias. */
export { paramProblems as runArgsProblems } from "./inputs";
