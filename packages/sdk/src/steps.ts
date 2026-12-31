// "Do it" for authors (the steps standard, format 0.3): what a step can ask, run and prove, as data an author or a tool can read, and
// small builders that write a valid step. Pure, like the rest of the SDK.
//
//   executorParams(id)   the arguments an executor takes from `run.args` (name, kind, closed list, bounds, required)
//   EXECUTOR_GUIDE       one line per executor: what it does on the owner's machine, in words
//   CHECK_TYPES          every check type: its fields, when it passes, who answers it, since which version (the
//                        protocol's, then an app's, added by registerCheckInfo when its entry is imported)
//   STEP_KIND_INFO       every step kind and what the owner sees for it (the protocol's, then an app's, added by
//                        registerStepKindInfo when its entry is imported)
//   HUMAN_INFO           the six reasons a step stays with the owner
//   fromInput, fromAnswer, actionStep, humanStep, stepProblems
//
// The closed lists themselves stay in core/ (EXECUTORS, HUMAN_REASONS, INPUT_KINDS): these tables only describe them,
// and tests/sdk.test.ts keeps both in step (every executor and every check type described, nothing more).

import { EXECUTORS, executorInfo, paramKind, paramRequired, paramValues, type ExecutorInfo, type ParamSpec } from "../../../core/runs/executors";
import { SIGNIN_TOOL_IDS } from "../../../core/runs/signin";
import type { Text } from "../../../core/steps/text";
import { registerCheckType as registerAppCheck, type AppCheckType, type Check, type CheckAnsweredBy } from "../../../core/steps/checks";
import type { Space } from "./rules";
import { checkStep, stepKindProblem, registerStepKind as registerAppKind, HUMAN_REASONS, type AppStepKind, type HumanReason, type RunSpec, type Step } from "../../../core/steps/step";
import type { ArgValue, Input, InputKind } from "../../../core/runs/inputs";
import { explain, type Problem } from "./explain";

// ---------------------------------------------------------------- executors

/** One argument an executor takes, flattened for a table or a form. */
export interface ParamInfo {
  name: string;
  /** The kind of value (a closed list is a `choice`). */
  kind: InputKind;
  /** The closed list of values, when there is one. */
  values?: readonly string[];
  required: boolean;
  max?: number;
  min?: number;
  pattern?: string;
}

/** The arguments an executor takes from a step's `run.args`, in order. Undefined for an unknown executor. */
export function executorParams(id: string): ParamInfo[] | undefined {
  const e = executorInfo(id);
  if (!e) return undefined;
  return Object.entries(e.args ?? {}).map(([name, s]: [string, ParamSpec]) => {
    const o = Array.isArray(s) ? {} : (s as { max?: number; min?: number; pattern?: string });
    return {
      name, kind: paramKind(s), required: paramRequired(s),
      ...(paramValues(s) ? { values: paramValues(s) } : {}),
      ...(o.max !== undefined ? { max: o.max } : {}), ...(o.min !== undefined ? { min: o.min } : {}), ...(o.pattern !== undefined ? { pattern: o.pattern } : {}),
    };
  });
}

/** What each executor does on the owner's machine, in one sentence (English; the docs show it as is). */
export const EXECUTOR_GUIDE: Readonly<Record<string, string>> = {
  "agent.message": "Sends a prepared message to one of the owner's agents, through the bound runtime.",
  "workflow.install": "Installs a workflow of the module index (`alta-step modules apply --with <id>`).",
  "module.download": "Downloads the files a module needs with its own `download` script, and nothing else: no program and no setting changes, so it goes on beside an install.",
  "workflow.remove": "Takes a module off the machine when its chart is removed: the commands it linked in `~/.local/bin` and the skills it copied go to the archive. What it requires stays.",
  "automation.enable": "Turns an automation on, through the runtime; undone by turning it off. In a project instance, makes it, on; undone by removing it.",
  "automation.disable": "Turns an automation off, through the runtime; undone by turning it on. In a project instance, removes it; undone by making it again.",
  "flow.add": "Adds a flow the chart ships (`flows/<id>/`) to the flows of the machine and keeps the owner's approval of its files; the card lists them, and what starts the flow. Undone by removing the flow; its runs stay.",
  "mcp.add": "Connects an MCP server the chart declares (`mcp`) to the runtime, under its name: a pinned npm or PyPI package the runtime starts, or an online address. The secrets it asks are typed at the step and go to the runtime's secret store. Undone by putting back what was there and taking those secrets away.",
  "flow.secret": "Keeps a password or a key a flow needs: typed in the card, written in the flows' own secrets file on the machine (mode 600), given only to the scripts of the flows that name it.",
  "flow.remove": "Takes a flow the chart added off the flows of the machine when the chart is removed. Its runs stay.",
  "mcp.remove": "Takes an MCP server the chart connected away from the runtime, with the secrets it wrote, when the chart is removed. A server the chart did not register stays.",
  "alta.connect": "Connects Alta's own MCP server for one installed chart (the generated part `alta`, for a chart whose agents allow `mcp.alta.<tool>` or an Alta tool it serves): a token made for the chart in its space, kept in the runtime's secret store (the owner's server keeps only its hash), and the server registered under the instance's own name, on this machine only. Undone by taking the server and the token away.",
  "alta.disconnect": "Takes Alta's own MCP server of an installed chart away from the runtime when the chart is removed; its token stops working at once.",
  "skill.install": "Installs a skill by its `@owner/name` from the runtime's skill registry, through the runtime.",
  "skill.give": "Gives an agent a skill made on this machine (a flow's `skills`), by its name and a revision, through the runtime.",
  "project.kit": "Installs a kit of the engine's list into a project's folder (a project chart's part): fetches its pinned source once, runs its installer (it never replaces a file the project changed and deletes nothing), sets the repository's hooks path to the kit's, writes the tools of the bound minds into its tool list once, then runs its generate and its check. Undone `none`: the kit's files stay, they are the project's history.",
  "phone.link": "Links a phone of the runtime to adb on this machine (capability `phone-files`, `--allow-phone-files`): the serial adb lists for it (`adb devices`, paired and allowed) is kept in the machine's state, mode 600, never in the machine's document. A flow's step may then put files in that phone's gallery (`phone.files`). Undone by putting back the link before.",
  "phone.push": "Puts one video or picture of the home folder in the gallery of a linked phone (capability `phone-files`): `adb -s <serial> push <file> /sdcard/Movies/Alta/<name>`, then the media scan, so the phone's apps can pick it. Nothing is posted. Undone by removing the file from the phone.",
  "project.run": "Starts a project's development team once on a request (capability `projects`, `--allow-projects`): runs the kit's coding tool in the project's folder as the owner, the request on its standard input, at most 60 minutes. It may change the project's code and run its commands, and spends the model of the owner's subscription. Its result: the team's answer, whether it ends on a question, and the git state after. Only Claude Code is verified.",
  "setup.brew": "Installs Homebrew, in a Terminal window the owner watches (it asks for the Mac's password once).",
  "setup.base": "Installs the base programs of the machine, in a Terminal window the owner watches.",
  "setup.fresh-start": "Sets a previous Alta OS install and its runtime aside before a clean install: stops its services, backs up and renames its database, moves its folders to `~/Alta Backups/<time>/`. Deletes nothing; undone by `alta-fresh-start restore`.",
  "setup.alta-os": "Runs the Alta OS installer, in a Terminal window the owner watches.",
  "setup.machine": "Prepares the whole machine, in a Terminal window the owner watches.",
  "setup.other-signin": "Gives the runtime an API key for another provider: typed in the card (sent on standard input) or in a Terminal window.",
  "agent.render-main": "Gives the main agent its name, through the runtime; the old name comes back on undo.",
  "setup.alta-plan": "Reads what an install part would do (`alta-step <part> plan`); changes nothing.",
  "setup.alta-apply": "Applies an install part (`alta-step <part> apply`), with progress.",
  "setup.alta-check": "Checks an install part (`alta-step <part> check`); changes nothing.",
  "llm.signin": "The same run as `signin.cli` for `claude` or `codex` (kept for packs written before it): the sign-in link shows in the page; a Terminal window is the other way on a Mac with a screen.",
  "signin.cli": "Signs the owner in with a tool's own command line (claude, codex, gh…), from the browser they are looking at: the link (and a device code) shows in the page, a code is pasted in the page, a token typed in the card, or the tool's own flow in a Terminal window.",
  "pkg.install": "Installs a program of a closed list with Homebrew (`brew install`), with progress.",
  "runtime.bind": "Binds a provider into the runtime: today a mind (`{ kind: \"mind\", provider: \"claude\" | \"codex\" | \"gemini\" | \"antigravity\" | \"local\", primary? }`), which the runtime can then think with (Claude: the runtime's own login, run by the server, nothing to type; ChatGPT: its own login in a Terminal window, also the fallback; Gemini: the runtime reads the key its sign-in kept; Antigravity: the runtime runs the Antigravity CLI its sign-in connected; local: a model on this machine, downloaded first when it is missing). `primary: true` makes it the runtime's default model: only the bind a system chart generates passes it; another chart's agents are each given their own model. A chart generates it for each mind need, proven by `model { mind: \"need:<id>\" }` (with `primary` on a system chart): a new provider makes it a step to do again. A channel (`{ kind: \"channel\", provider: \"telegram\" | \"whatsapp\" | \"slack\" | \"discord\", primary: true }`, RFC 0041): the runtime sends the messages no conversation asked for (automations, alerts) to the person paired on that channel, whose address Alta kept at the pairing (WhatsApp: to the linked number's chat with itself); a system chart generates it for its channel need, after the pairing, proven by `channel { id: \"need:<id>\", state: \"default\" }`; with nobody paired yet it is refused with the step to do first.",
  "account.add": "Signs one more account of a mind in, kept by the runtime beside the others (a Terminal window; the secret is typed in the runtime's own prompt); with `account`, signs that account in again.",
  "account.order": "Sets the order the runtime uses a mind's accounts in: at a limit, the next one takes over the same task.",
  "account.remove": "Signs one account of a mind out of the runtime and forgets it (a sign-in of another program: that program signs out); the other accounts stay.",
  "runtime.config-set": "Changes one setting of the runtime, from the closed list of its manifest; the old value comes back on undo.",
  "mac.open-pane": "Opens a pane of System Settings (microphone, accessibility…). Changes nothing: no card.",
  "mac.updates": "Whether macOS installs its new versions by itself (`versions: auto`), or they wait for a person (`versions: held`), so that the Mac never restarts alone for one. Security fixes stay automatic. The password of an administrator is typed in macOS's own window.",
  "devices.access": "Whether the devices paired with this Mac can reach it (`state: on`, `off`): an HTTPS address in the owner's Tailscale network that leads to Alta OS. Nothing is open to the internet; an address that already serves something else is refused.",
  "app.open": "Opens an app (the runtime's, Alta). Changes nothing: no card.",
  "alert.connect": "Sets the owner's alert channel (`~/.config/alta/alert.json`, mode 600) from the provider a need is bound to (`provider`, any provider id, such as `need:alert`): the guard then tells the owner there by itself, even when the runtime is down. For Telegram: the owner's group the install recorded, and a reference to where Alta keeps the bot token, never the token. A provider with no alert form: the card says so and the step is Unsupported, not a failure. Undone by putting the file before back.",
  "transcription.connect": "Lets the runtime transcribe voice notes and the words of a video on this machine, with whisper-cli and the voice model the module `local-transcription` installs. Keeps an audio or video model or a Talk voice already set; undone by putting the settings before back.",
  "channel.connect": "Connects a chat channel (Telegram, WhatsApp, Slack, Discord) through the bound runtime: the bot token typed in the card (Slack: its bot token, its app-level token and the person who talks with the agents), or the channel's own login (WhatsApp: a QR code).",
  "channel.pair-approve": "Approves the pairing code a chat channel sent, through the runtime.",
  "channel.group": "Routes a space's chat group to one agent, on the bot already connected: the whole group, one forum topic, or a topic the bot makes for the agent (`topic: \"new\"`, named `name`). The owner creates the group and adds the bot (a bot cannot create one); the run waits for it, no id to copy, and lets the person paired on the bot write there. Undone by putting the routes and senders before back.",
  "channel.rooms": "Makes a private channel for each agent on the owner's own Discord server or in the owner's Slack workspace, by the bot already connected: open to the person known there alone, each agent answering in its own. On Discord, the card gives the page where the bot is added to a server until it is on one. A second run makes only what is missing. Undone by putting the routes back; the channels made stay.",
  "browser.signin": "Opens a window of the agent's own browser on a site of a browser need: the owner signs in there and quits the window; the password goes to the site only. The session the browser keeps is read afterwards (RFC 0038).",
  "connector.connect": "Connects a Google account: Google's page opens in the browser, the token goes to the Keychain.",
  "automation.run": "Runs an automation once and waits for it (may send a message, may cost a model call).",
  "agent.create": "Creates an agent of an installed Agent Chart: its text files go into its own workspace, then the runtime adds it with the tools the chart allows; undone by moving it to the archive.",
  "agent.archive": "Puts an agent of a chart away: its workspace is copied into the archive of the removed instance, then the runtime deletes the agent (its workspace and state included) and no longer lists it.",
  "knowledge.meaning": "Turns the search by meaning of one space on (`alta-knowledge-meaning on <space> <provider>`: the space's own database with `vector` in the owner's Postgres, then every document indexed by the provider) or off (`off <space>`: that database dropped). A cloud provider (openai, voyage) receives the texts of the space's documents and of each search: the card says so.",
  "database.create": "Creates the chart's own database in the Postgres the owner's need `database` is bound to (`alta-database create <name>`), with the extension `vector` when `feature` asks for it. A second run keeps what is there; an undo never drops a database.",
  "service.restart": "Restarts a service an installed chart owns, by its registered label (`launchctl kickstart -k` or `systemctl --user restart`). A repair a grant may run.",
  "model.pull": "Downloads a local model with Ollama (`ollama pull`), as a job that goes on in the background. A repair a grant may run.",
  "signin.refresh": "Renews a tool's session with its own refresh command: same account, nothing typed. Only tools that have one. A repair a grant may run.",
  "channel.topics": "Gives each agent its own topic in the owner's group, on the bot already connected: a message in an agent's topic goes to that agent, General to the main agent. The card's `todo` says what the owner does in the service first (create the group, add the bot, turn Topics on, let it manage them), each seen done by itself. On WhatsApp the place is a group of a community, which the runtime makes itself; `agents` names the agents that get one (all of them when absent). Run again, it makes the topics missing. Undone by putting the group's routes before back; the topics stay.",
  "channel.read": "Gives the main agent access to the owner's own messages on a channel, kept on this machine as they arrive (`state: on`), or takes it back and deletes what was kept (`state: off`). It only reads: nobody gets an answer. `except` leaves discussions aside, by the marks the plan gives them. On before the phone is linked, the recent past comes too.",
  "channel.reconnect": "Starts a chat channel again when it gave up after an outage, with the account it already holds: nothing to scan or to type. A channel somebody stopped or signed out is left as it is. A repair a grant may run.",
  "runtime.recover": "Recovers the runtime when it is stuck (its adapter's own safety checks, else it changes nothing). A repair a grant may run; a runtime chart or the system chart only.",
  "runtime.link": "Puts the engine's own plugin in the runtime, or its current version (its adapter does it, the runtime keeps running): the runtime then tells the engine what happens in it and holds the cap of messages between agents. A repair a grant may run; the system chart only.",
  "runtime.rollback": "Puts the runtime back to the last version that worked, when it stopped answering after a new version (its adapter does it; data that version cannot read is replaced by the copy made while it worked, and kept aside). A repair a grant may run; the system chart or a runtime chart only.",
  "runtime.settings": "Puts back the last settings of the runtime that worked, when it can no longer read its own (its adapter does it; the broken file is kept aside, and nothing is done while the settings are read). A repair a grant may run; the system chart or a runtime chart only.",
  "disk.clean": "Frees disk space now, as the engine does at night: old temporary files, package caches, build products and old logs, each path vetted first. Never a document, a backup, a model or a memory. A repair a grant may run; the system chart only.",
  "automations.follow": "Gives the engine's own automations the text of its templates after an update: only those nobody changed, on or off as they were. One whose agent would need a command it is not allowed waits for the owner. A repair a grant may run; the system chart only.",
  "instructions.restore": "Puts the engine's rules back in the main agent's instructions file: a missing or differing block of the engine's templates, the file from the runtime's own template when absent; the previous text is copied first; a hand-written section or broken markers are left to a person. A repair a grant may run; the system chart only.",
  "runtime.install": "Installs the runtime agents run on, with its adapter (alta-runtime), with progress; nothing to do when it is already there and healthy.",
  "runtime.update": "Updates the runtime to a version in the range its chart asks, with its adapter, with progress.",
  "prefs.set": "Sets a preference of a tool of a closed list (`alta-prefs set`); undone by unsetting it.",
  "backup.init": "Prepares backups to a disk or a bucket, then turns on the backup of every night; the password is made in the Keychain, never shown.",
  "backup.run": "Makes a backup now, with progress.",
  "backup.restore-test": "Restores the last backup to a temporary place to prove it can be restored.",
  "backup.schedule": "Turns the backup of every night on or off (`state`): 1 am, and each Friday a restore is tested.",
  "tablet.pair": "Pairs a tablet (reMarkable: a one-time code typed in the card or in a Terminal window; iPad: a workflow).",
  "voice.hear": "Records a few seconds in the card and says what it heard; keeps nothing.",
  "voice.make": "Makes the agent's local voice (a preset, a description, or a recording of the owner), with progress.",
  "owner-voice.learn": "Records the owner for up to 30 seconds in the card and adds that take to the voiceprint kept on this machine; the recording is deleted.",
  "owner-voice.forget": "Erases the voiceprint of the owner from this machine.",
  "voice.say": "Plays a line of a closed list in the agent's voice. Changes nothing: no card.",
  "memory.import": "Imports notes into the agent's memory (an Obsidian vault, read only).",
  "runtime.read": "Shows a summary read from the runtime (updates, memory). Changes nothing: no card.",
};

/** The executors as a table: each executor of the closed list, with what it does in one sentence and its arguments. */
export function executorTable(): (ExecutorInfo & { does: string; params: ParamInfo[] })[] {
  return EXECUTORS.map(e => ({ ...e, does: EXECUTOR_GUIDE[e.id] ?? "", params: executorParams(e.id) ?? [] }));
}

// ---------------------------------------------------------------- checks

/** Who answers a check: the renderer from what it already holds, or the owner's server by reading the machine. */
export type CheckAnswer = CheckAnsweredBy;

export interface CheckTypeInfo {
  type: string;
  /** The fields after `type`, as written in a step: `{ "type": "bin", "name": "codex" }` → `name`. */
  fields: { name: string; required: boolean; is: string }[];
  /** When the check passes (read only), in one sentence. */
  passes: string;
  answeredBy: CheckAnswer;
  /** The space of the docs that lists it: the protocol's, or the app's that registered it. */
  space: Space;
  /** The first version of the format that has it. */
  since: "0.1" | "0.2" | "0.3";
  /** A step may declare it (false: the engine generates it, e.g. `probe` and `task` in generated steps). */
  declarable: boolean;
  example: Check;
}

export const f = (name: string, is: string, required = true) => ({ name, required, is });

/** Every check type of the standard: what `check` can say in a step. A check only reads; it never returns a secret. The
 *  protocol's, then those an app described (`registerCheckInfo`). */
export const CHECK_TYPES: CheckTypeInfo[] = [
  { type: "answer", fields: [f("key", "the answer's key, `answers.<key>`")], passes: "the owner has answered this question (the renderer keeps the answer).", answeredBy: "renderer", space: "protocol", since: "0.1", declarable: true, example: { type: "answer", key: "answers.brief.pick-the-time" } },
  { type: "host", fields: [f("mode", "`local` or `hosted`")], passes: "the owner's server runs in this mode (on the owner's own machine, or hosted).", answeredBy: "renderer-or-server", space: "protocol", since: "0.3", declarable: true, example: { type: "host", mode: "hosted" } },
  { type: "identity", fields: [], passes: "the main agent has a name.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "identity" } },
  { type: "module", fields: [f("id", "a module of the system map")], passes: "that module runs.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "module", id: "briefing" } },
  { type: "automation", fields: [f("key", "the automation's key in the runtime (its declaration key, else its id), or a word of it"), f("enabled", "`true` or `false`", false), f("ranWithinHours", "it ran within this many hours", false)], passes: "an automation matching the key exists in the runtime (and is on or off, and ran recently, when asked); unverifiable when the runtime cannot tell.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "automation", key: "morning-brief", enabled: true } },
  { type: "config", fields: [f("path", "a setting of the runtime, e.g. `talk.provider`"), f("equals", "the value it must have", false)], passes: "that setting of the runtime is set (to this value, when asked). The value is never sent back.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "config", path: "talk.provider", equals: "local" } },
  { type: "file", fields: [f("path", "a path under `~/`, or a file of an agent of the chart, `agent:<id>/<path>`")], passes: "that file exists, under the owner's home folder or where the runtime keeps that agent's files.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "file", path: "~/.local/share/alta/voice/voice.json" } },
  { type: "skill", fields: [f("name", "a skill name"), f("agent", "an agent of the chart, e.g. `writer`: the skill is read among that agent's own skills (default: the main agent's)", false)], passes: "that skill is installed on the runtime, for that agent when one is named.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "skill", name: "weather" } },
  { type: "service", fields: [f("url", "an `http://127.0.0.1:<port>` address (or `id`)", false), f("id", "a service of an installed chart (or `url`)", false)], passes: "a local service answers on that address (127.0.0.1 only), or the chart service `id` is registered and answers on its port.", answeredBy: "server", space: "protocol", since: "0.1", declarable: true, example: { type: "service", url: "http://127.0.0.1:18789/" } },
  { type: "agent", fields: [f("id", "an agent id, e.g. `writer`"), f("server", "the runtime name of an MCP server: the agent's tools also reach a tool of it", false)], passes: "that agent is in the runtime's list of agents (and, with `server`, reaches that server).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "agent", id: "writer" } },
  { type: "mcp", fields: [f("server", "the name the runtime knows the server by, e.g. `linear`"), f("url", "the address the server must be saved at (https, or http on 127.0.0.1); a server saved at another one fails", false)], passes: "that MCP server is registered in the runtime and on, and saved at `url` when given. It reads the runtime's config only: it never starts the server.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "mcp", server: "linear" } },
  { type: "alta-mcp", fields: [f("chart", "the installed chart, when the proof is not that chart's own", false), f("space", "the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default`", false)], passes: "the runtime holds the chart's own Alta server (its tools: events, knowledge, threads) and the owner's server holds a token for it. It reads the runtime's config and the token's record only: never the token.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "alta-mcp" } },
  { type: "project", fields: [f("space", "the space of the project instance; set by the engine", false), f("project", "the project of the instance; set by the engine", false)], passes: "the project's folder still exists and is the top of a git work tree. Generated first for every project instance; it never reads a file of the project.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "project" } },
  { type: "project-kit", fields: [f("kit", "a kit of the engine's list, e.g. `alta-architecture`"), f("space", "the space of the project instance; set by the engine", false), f("project", "the project of the instance; set by the engine", false)], passes: "the kit's marker is in the project's folder and names a version, and the kit's own read-only check exits 0.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "project-kit", kit: "alta-architecture" } },
  { type: "flow", fields: [f("id", "a flow id, e.g. `voice-tasks`")], passes: "that flow is among the flows of the machine, valid, and approved as its files are now.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "flow", id: "voice-tasks" } },
  { type: "chart", fields: [f("id", "a chart id"), f("version", "a version range, e.g. `^1.2.0`", false), f("space", "the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default`", false)], passes: "that Agent Chart is installed on this machine (at a version in the range, when given).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "chart", id: "writing-desk" } },
  { type: "need", fields: [f("id", "the id of a need of the chart (`mind`, `channel`)"), f("chart", "the chart that declares it, when the proof is not that chart's own", false), f("space", "the space of the instance read (a space id); the engine sets it on the steps of an instance outside `default`", false)], passes: "the provider the need is bound to answers its own proof (signed in, paired, the local model there); a provider with no proof, such as the local inbox (`inbox`), always passes.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "need", id: "mind" } },
  { type: "runtime", fields: [f("id", "a runtime of the registry, e.g. the id its chart names"), f("state", "`installed` (default), `alive` or `linked`", false)], passes: "that runtime is installed in a version its adapter speaks to (`installed`), answers its own status (`alive`), and tells the engine what happens in it (`linked`: the engine's plugin is loaded in it).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "runtime", id: "example", state: "alive" } },
  { type: "signin", fields: [f("tool", `a sign-in tool: ${SIGNIN_TOOL_IDS.map(t => `\`${t}\``).join(", ")} (or, in its place, \`mind\`: \`claude\` or \`codex\`)`), f("live", "`true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read", false)], passes: "the owner is signed in to that tool on this machine (its own status command, such as `claude auth status`, `codex login status` or `gh auth status`; with `live`, the account answers too).", answeredBy: "server", space: "protocol", since: "0.2", declarable: true, example: { type: "signin", tool: "gh" } },
  { type: "transcription", fields: [f("local", "`true`: the only form today")], passes: "voice notes and videos are transcribed on this machine by the runtime, and no online service would get them first.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "transcription", local: true } },
  { type: "browser", fields: [f("site", "one host name, e.g. `www.instagram.com`: a site of a browser need")], passes: "the agent's own browser keeps a session for the site: at least one persistent cookie of the site (or a parent domain) not yet expired. It reads their expiry only, never a cookie's name or value, and says until when the session is kept; it cannot tell whether the site still accepts it. Answered by the runtime that owns the agent's browser (RFC 0038).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "browser", site: "www.instagram.com" } },
  { type: "embeddings", fields: [f("provider", "the provider of the need `embeddings`: `ollama`, `openai` or `voyage`")], passes: "the memory can index with that provider: with `ollama`, its embeddings model is on this machine (`ollama list`); with `openai` or `voyage`, the memory is set to a model of that provider and its key is set (never read or returned). Not the runtime's mind: see `model`.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "embeddings", provider: "ollama" } },
  { type: "flow-secret", fields: [f("name", "the name of the secret, as the flow's service writes it: `SMTP_PASSWORD`"), f("space", "the space whose flows use it (a space id); the engine sets it on the steps of an instance outside `default`", false)], passes: "that secret is in the secrets file of the flows of its space. Its value is never read out, and the service is not asked whether it accepts it.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "flow-secret", name: "SMTP_PASSWORD" } },
  { type: "rerank", fields: [f("provider", "the provider of the need `rerank`: `voyage-rerank` (Voyage AI) or `memory-order` (the memory's own order)")], passes: "the memory's search is ranked by that provider: with `voyage-rerank`, the ranking is turned on and a Voyage AI key is set; with `memory-order`, it is turned off and nothing of a search is sent. Read only; the key is never read or returned, and the service is not called.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "rerank", provider: "voyage-rerank" } },
  { type: "memory", fields: [f("provider", "the provider it must index with, one of the need `embeddings`: `ollama`, `openai` or `voyage`; in a chart's proof, `need:<id>`; absent: any", false), f("upkeep", "`true`: the model of its upkeep is there too", false)], passes: "the memory is there and can work: its program is installed, it holds a brain, its embeddings model is set, and each of its models that runs on this machine is there. Read only; no model is called.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "memory", provider: "ollama" } },
  { type: "database", fields: [f("provider", "the provider of the need `database`: `postgres-own` (Alta's own Postgres) or `postgres-existing` (the one already on the machine)"), f("feature", "what it must offer: `vector`", false), f("name", "a database it must hold", false), f("answers", "`true`, alone: only whether that Postgres answers, whatever it lets Alta do", false)], passes: "that Postgres answers and lets Alta in (Alta's own: on the loopback only), holds the database when one is named, and can create the extension when a feature is given. Read only; the password is never read or returned.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "database", provider: "postgres-own", feature: "vector" } },
  { type: "alert", fields: [f("provider", "the provider the alert channel goes with: `telegram`; absent: any", false)], passes: "the owner's alert channel (`~/.config/alta/alert.json`, mode 600) is set and usable, names that provider when one is given, and holds no token: only a reference to where the token is kept. Read only: the file's channel, never its destination.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "alert", provider: "telegram" } },
  { type: "model", fields: [f("mind", "`claude`, `codex`, `gemini`, `antigravity` or `local`; in a chart's proof, `need:<id>`: the provider that need is bound to"), f("primary", "`true`: the runtime's default model is that mind (the bind of a system chart); absent or `false`: the runtime can think with it, its default unchanged", false)], passes: "the runtime can think with that mind (with `primary`: its default model thinks with it).", answeredBy: "server", space: "protocol", since: "0.2", declarable: true, example: { type: "model", mind: "claude" } },
  { type: "bin", fields: [f("name", "a program name, e.g. `codex`")], passes: "the program is installed (and, for a known one, its version command answers).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "bin", name: "codex" } },
  { type: "permission", fields: [f("name", "microphone, speech, accessibility, screen, notifications, camera or location")], passes: "the runtime's app on this Mac has that permission.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "permission", name: "microphone" } },
  { type: "channel", fields: [f("id", "a chat channel, e.g. `telegram`"), f("state", "`configured` (default), `paired` or `default` (RFC 0041)", false), f("group", "a channel group of a space, by its runtime name (`<space>--<talk id>`; set by the engine)", false), f("agent", "an agent's runtime name (set by the engine): with `group`, its route in that group; alone, its own place on the channel (a topic, a group, a channel)", false), f("live", "`true`: the channel answers now (a bot's token accepted, a WhatsApp session connected); absent: only what the runtime holds is read", false)], passes: "the channel has an account (`configured`), and someone was paired through Alta while no pairing request waits (`paired`); the runtime sends its automatic messages (automations, alerts) to the person paired on it (`default`); with `group`, that group of the space is found; with `agent`, that agent's route in it (its topic, or the whole group) is in place; `agent` alone, a place of the channel goes to that agent.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "channel", id: "telegram" } },
  { type: "account", fields: [f("service", "`google`"), f("scope", "`gmail`, `calendar`, `search_console`, `analytics` or `gmail_send`", false), f("live", "`true`: the account answers now, asked to its provider; absent: only what is kept on the machine is read", false)], passes: "the account is connected (with that scope).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "account", service: "google", scope: "gmail" } },
  { type: "backup", fields: [f("maxAgeHours", "the newest backup is younger than this", false), f("restoreTested", "`true`: its restore test passed", false)], passes: "a backup younger than `maxAgeHours` exists (and its restore test passed).", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "backup", maxAgeHours: 26 } },
  { type: "disk", fields: [f("minFreeGb", "how many gigabytes must be free, e.g. `5`")], passes: "the disk of the owner's home folder has at least that much room left.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "disk", minFreeGb: 5 } },
  { type: "automations", fields: [f("state", "`current` or `allowed`")], passes: "`current`: each automation of the engine that nobody changed has the text of the engine's templates; `allowed`: each of the engine's agents may run every command its chart names. A failure says `outdated`: an update is due, nothing is broken. Read by the engine's `alta-bootstrap automations check`.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "automations", state: "current" } },
  { type: "part", fields: [f("id", "a part of the Alta install: machine, mind, tools, memory, agents, map, modules or upkeep"), f("inputs", "what the part must have been applied with: `{ \"channel\": \"need:channel\" }` in a chart (the need's provider), `model`, `channel`, `embeddings`, `rerank` or `database`", false)], passes: "the install engine says that part is done (its marker), applied with these `inputs` when given: a part applied with another provider is to apply again.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "part", id: "memory" } },
  { type: "instructions", fields: [], passes: "every block of the engine's templates (memory, system base, task board) is in the main agent's instructions file (the runtime's main workspace AGENTS.md), as the template says; read by the engine's `alta-instructions check`. Fails on a missing block, a block that differs, an older hand-written section or broken markers; its repair is `instructions.restore`.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "instructions" } },
  { type: "fresh", fields: [], passes: "this machine has the fresh start's marker: written by `setup.fresh-start` after a previous Alta OS install was set aside, or the clean-start note the first part of the install writes on a machine that had none. Unmarked, it fails over a previous install (the fresh start comes first) and is unverifiable on a clean machine. Files only, nothing run.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "fresh" } },
  { type: "all", fields: [f("of", "1 to 16 checks the server reads, none of them `all`")], passes: "every check of the list passes; it fails with the first that fails (named `of[<i>]`, with its reason and message). The engine builds one for the step of a chart's part: its first proof and each proof that names a need.", answeredBy: "server", space: "protocol", since: "0.3", declarable: true, example: { type: "all", of: [{ type: "bin", name: "ollama" }, { type: "model", mind: "local" }] } },
  { type: "task", fields: [f("id", "a task of the owner's task file")], passes: "that task is ticked in the owner's task file.", answeredBy: "server", space: "protocol", since: "0.2", declarable: false, example: { type: "task", id: "f-0123456789" } },
  { type: "probe", fields: [f("id", "a probe of the system")], passes: "that measure of the system is healthy.", answeredBy: "server", space: "protocol", since: "0.2", declarable: false, example: { type: "probe", id: "disk-space" } },
];

/** Adds an app's check types to CHECK_TYPES (its entry does, with the types it registered in core/steps/checks.ts). */
export function registerCheckInfo(list: readonly CheckTypeInfo[]): void {
  for (const c of list) if (!CHECK_TYPES.some(x => x.type === c.type)) CHECK_TYPES.push(c);
}

/** Registers an app's check type, in code: the step rules accept it, `answeredBy` says who answers it, and its `info`
 *  (optional) describes it in CHECK_TYPES. A protocol type, a type another app holds, or an app id that is not dotted
 *  (`example.app`) is refused. Nothing from a file adds a check type, and a chart's proof never uses one. */
export function registerCheckType(def: AppCheckType, info?: CheckTypeInfo): void {
  registerAppCheck(def);
  if (info) registerCheckInfo([info]);
}

// ---------------------------------------------------------------- step kinds and input kinds

/** A step kind, described: what the owner sees for it, the space whose docs list it, the field it carries (an app's). */
export interface StepKindInfo { kind: string; means: string; space: Space; field?: string }

/** The kinds of step a file may write, and what the owner sees for each: the protocol's, then those an app registered. */
export const STEP_KIND_INFO: StepKindInfo[] = [
  { kind: "action", means: "The engine does it: a Do it button, a plan card, the executor of `run`, then the `check` proves it.", space: "protocol" },
  { kind: "check", means: "Proven by the machine alone: the step completes when its `check` passes.", space: "protocol" },
  { kind: "choice", means: "The owner picks one of `choices`; the answer is kept (`saves`) and can feed later steps.", space: "protocol" },
  { kind: "manual", means: "Only the owner can do it, and the step says why (`human`); a helper `run` and a `check` may still help.", space: "protocol" },
  { kind: "command", means: "A command the owner copies into their own terminal (`cmd`, per system), proven by a `check`.", space: "protocol" },
  { kind: "link", means: "Opens an https page (`open`), for reading or for an action on another site.", space: "protocol" },
];

/** Adds an app's step kinds to STEP_KIND_INFO (its entry does, with the kinds it registered in core/steps/step.ts). */
export function registerStepKindInfo(list: readonly StepKindInfo[]): void {
  for (const k of list) if (!STEP_KIND_INFO.some(x => x.kind === k.kind)) STEP_KIND_INFO.push(k);
}

/** Registers an app's step kind, in code (RFC 0009): `alta lint` accepts it, the step rules check its field, its proof
 *  proves a step of it, and its `info` (optional) describes it in STEP_KIND_INFO. A protocol kind, a kind another app
 *  holds, or an app id that is not dotted (`example.app`) is refused. Nothing from a file adds a step kind. */
export function registerStepKind(def: AppStepKind, info?: StepKindInfo): void {
  registerAppKind(def);
  if (info) registerStepKindInfo([info]);
}

/** The kinds of input a step may ask for, and the field the card draws. */
export const INPUT_KIND_INFO: Readonly<Record<InputKind, string>> = {
  text: "A text field: 1 to `max` characters (default 200, at most 2000), no control character, an optional anchored `pattern`.",
  choice: "Buttons or a list: one of `choices` (the same shape as a choice step's).",
  email: "An e-mail field: a plain address, 254 characters at most.",
  path: "A path that starts with `~/` or `/Volumes/`, without `..`; `must` says if it must exist, be a folder or a file.",
  time: "An hour picker: `HH:MM` on 24 hours, read in the owner's time zone.",
  number: "A number field: a finite number between `min` and `max`.",
  boolean: "A box: true or false.",
  secret: "A password field: never prefilled, never kept, never shown again; it only feeds an argument the executor declares secret.",
};

// ---------------------------------------------------------------- human steps

/** The reasons a step stays with the owner (`human`), with an example of each. */
export const HUMAN_INFO: Readonly<Record<HumanReason, { means: string; example: string }>> = {
  speak: { means: "The owner must speak or record themselves.", example: "Say hello out loud." },
  approve: { means: "A window of the system or of a provider asks for the owner's agreement.", example: "Allow the microphone; accept Google's consent page." },
  device: { means: "Another device, or a physical gesture.", example: "Send a message from your phone." },
  external: { means: "An action on a third-party site or app.", example: "Create a bot with BotFather." },
  judge: { means: "The owner's opinion, agreement or listening.", example: "This voice suits me; I agree to voice cloning." },
  before: { means: "It happens before the app exists.", example: "Download and open Alta." },
};
export { HUMAN_REASONS };

// ---------------------------------------------------------------- builders

/** `{ "input": id }`: the value of one of the step's inputs. */
export const fromInput = (id: string): { input: string } => ({ input: id });
/** `{ "answer": "answers.<key>" }`: an answer already given (the prefix is added when missing). */
export const fromAnswer = (key: string): { answer: string } => ({ answer: key.startsWith("answers.") ? key : `answers.${key}` });

export interface ActionStepOptions {
  id: string;
  title: Text;
  hint?: Text;
  /** An executor of the closed list. */
  run: string;
  args?: Record<string, ArgValue>;
  inputs?: Input[];
  /** The read-only proof; the step passes when it passes, never when the run ends. */
  check: Check;
  optional?: boolean;
  /** When the owner must still do a part of it (an action that needs them to speak, for example). */
  human?: HumanReason;
}

/** A step the engine does: inputs (a form in the plan card) → `run` → a read-only `check`. */
export function actionStep(o: ActionStepOptions): Step {
  return {
    id: o.id, kind: "action", title: o.title, ...(o.hint ? { hint: o.hint } : {}), ...(o.optional ? { optional: true } : {}),
    ...(o.inputs?.length ? { inputs: o.inputs } : {}),
    run: { do: o.run, ...(o.args ? { args: o.args } : {}) } as RunSpec,
    check: o.check, ...(o.human ? { human: o.human } : {}),
  };
}

export interface HumanStepOptions {
  id: string;
  title: Text;
  hint?: Text;
  human: HumanReason;
  /** A helper that changes nothing (`mac.open-pane`, `app.open`…): one click, no card. */
  helper?: RunSpec;
  /** A read-only proof: with it, "I did it" disappears and the proof decides. */
  check?: Check;
  /** Or: the step of the same list whose proof proves this one too. */
  provenBy?: string;
}

/** A step only the owner can do, with why (`human`), and how the engine still helps (a helper, a proof). */
export function humanStep(o: HumanStepOptions): Step {
  if (o.check && o.provenBy) throw new Error("humanStep: give check or provenBy, not both");
  return {
    id: o.id, kind: "manual", title: o.title, ...(o.hint ? { hint: o.hint } : {}), human: o.human,
    ...(o.helper ? { run: o.helper } : {}), ...(o.check ? { check: o.check } : {}), ...(o.provenBy ? { provenBy: o.provenBy } : {}),
  };
}

/**
 * The problems of steps on their own, with the rules of the steps standard (the same as `alta lint` on any file that holds
 * steps), and a step kind that is neither the protocol's nor a registered app's. `provenBy` may name any of the steps given; the fields are
 * `steps[<i>]…`.
 */
export function stepProblems(steps: Step | Step[]): Problem[] {
  const list = Array.isArray(steps) ? steps : [steps];
  const owner = { uid: "steps", steps: list };
  const messages: string[] = [];
  for (const s of list) {
    checkStep(owner, s, messages, 0.3);
    const why = typeof s?.kind === "string" && /^[a-z][a-z0-9-]{1,31}$/.test(s.kind) ? stepKindProblem(s.kind) : "";
    if (why) messages.push(`steps/${s.id}: ${why}`);
  }
  return explain("steps", messages, { steps: list });
}
