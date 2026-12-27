// The `alta` command, in a package manager's words: a chart (a folder with chart.json), the values its owner chooses, a release (a
// chart installed on a machine) and its revisions, a repo (where charts come from).
//
//   alta chart new <dir>       a chart from a skeleton
//   alta lint [path…]          validates charts and content (alias: check)
//   alta package <dir>         a deterministic archive and its digest (alias: pack)
//   alta template <dir>        what installing the chart does on a machine, and on which runtime (read only; alias: chart plan)
//   alta install <chart>       through the machine's server: the plan, then each change with --yes; a chart folder
//                              (./my-agent) is linted and copied to ~/.local/share/alta/charts/local/<id>/ first
//   alta upgrade <chart>       a new revision of an installed release (skipped when pinned, never to a lower version)
//   alta rollback <chart> [n]  a new revision with an earlier one's version, values and kept files
//   alta uninstall <chart>     each part's undo, then the release record goes to the archive
//   alta status [<chart>]      this machine's state document (alta.system/1) from its server; --todo; --history <chart>: its revisions
//   alta chart inspect <x>     reads a chart without installing it (read only); chart pin|unpin <chart>: keep a version
//   alta repo list|add|remove|update   where this machine installs charts from: its folders and the repositories added
//   alta search [<words>]      the charts of those repositories, from their cached indexes (never the network)
//   alta pull <id>[@<v>]       downloads a chart from a repository, checks its digest, keeps it for `alta install`
//   alta verify <dir|archive>  checks who signed these exact files (offline), and shows the chart's risk level
//   alta attest <dir> --key …  signs a statement about a chart (for publishers; the key is read from a file)
//   alta repairs policy|list…  the machine's repair policy and the repairs you allow in advance (through its server)
//   alta flow list|start|status|answer…   the flows of this machine and their runs: start, follow, answer (through its server)
//   alta alerts [mode|brief]     the owner's alert modes: which one holds, and why each message alerted or not
//   alta decisions [later|notify]  the owner's queue of decisions, every space together, and the budget of messages
//   alta agreements list|give…  standing agreements: a yes with limits to one review of one flow (through its server)
//   alta runtime list|new|test the runtimes agents run on: the registry's adapters, a skeleton adapter, the conformance charts
//   alta telemetry on|off|status   anonymous usage counts: off until you answer (docs/oss/TELEMETRY.md)
//
// An app adds its own command group with `registerGroup` (and options of `alta lint` with `registerLintOption`):
// The World app's `alta world new|dev|template` is in world/, registered by the `alta` command as published
// (world/cli.ts, the build's entry). This file never imports an app.
//
// No verb writes to the machine outside the folders the author names and alta's own files (~/.config/alta/repos.json,
// ~/.config/alta/telemetry.json, the cached indexes, the pulled charts); install, upgrade and uninstall change nothing themselves: they ask the server
// the owner started, which shows its plan cards and keeps its run journal. Only `alta repo update` and `alta pull`
// reach the network (tools/cli/src/net.ts), and only when the owner types them; the opt-in telemetry is the only other
// request (core/telemetry/telemetry.ts), and the CLI itself sends none: installs are counted by the server.
//
// Exit codes: 0 ok, 1 problems found, 2 bad usage, 3 not in this version.

import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import {
  chartScaffold, ID_RE, SCHEMAS, SDK_VERSION, KINDS, DOCS_URL, CHART_SCAFFOLD_KINDS, guideUrl, type ChartScaffoldKind, type ScaffoldFile, type Space,
} from "../../../packages/sdk/src/index";
import { packDir, readChart } from "../../../packages/sdk/src/node";
import { REF_HOST_IDS } from "../../../core/platform/platform";
import { check, formatCheck } from "./check";
import { publish, formatPublish } from "./publish";
import { dropLocal } from "./local";
import { install, pinRelease, repo, rollback, status, template, uninstall } from "./release";
import { inspect } from "./inspect";
import { pull } from "./pull";
import { attest, repoSign } from "./attest";
import { verify } from "./verify";
import { search } from "./search";
import { repairs } from "./repairs";
import { alerts } from "./alerts";
import { agreements, decisions } from "./decisions";
import { space as spaceCommand } from "./spaces";
import { systemCommand } from "./system";
import { project as projectCommand } from "./projects";
import { flow } from "./flow";
import { knowledge } from "./knowledge";
import { repoRoot } from "./repo";
import { telemetryCommand } from "./telemetry";
import { runtimeList, runtimeNew, runtimeTest } from "./runtime";
import { RUNTIME_IDS } from "../../../core/runtimes/registry";
export { askOnce } from "./telemetry";

export interface IO { out: (s: string) => void; err: (s: string) => void; cwd: string }
export const EXIT = { ok: 0, problems: 1, usage: 2, notYet: 3 } as const;
/** The content folders of the repository that `alta lint --repo` covers. */
export const REPO_CONTENT = ["content", "universes", "examples", "modules", "agents", "engine/chart.json", "announced", "apps"];

/** The verbs of `alta`; ALIASES name the same command. */
export const VERBS = ["chart", "lint", "package", "template", "install", "upgrade", "rollback", "uninstall", "status", "repo", "search", "pull", "verify", "attest", "repairs", "flow", "space", "system", "project", "knowledge", "decisions", "alerts", "agreements", "runtime", "publish", "schemas", "telemetry", "help", "version"] as const;
export const ALIASES: Readonly<Record<string, string>> = { check: "lint", pack: "package" };
/** Verbs kept for later, each with what is missing. Disjoint from VERBS. */
export const RESERVED_VERBS: Readonly<Record<string, string>> = {
  mcp: "`alta mcp --author --root <dir>` runs the author MCP server (see https://docs.altasystem.ai/reference/mcp/); `alta mcp --world` is not available yet.",
};

/** One command of `alta`, as `alta help --json` prints it; the help text is derived from the same structure. */
export interface CommandSpec {
  verb: string; usage: string; summary: string;
  /** Other names of the same command. */
  aliases?: string[];
  args: { name: string; required: boolean; description: string }[];
  options: { name: string; type: "string" | "number" | "flag"; default?: string; description: string; space?: Space }[];
  /** Commands as an author types them, each with what it shows (the docs replay them and print the real output;
   *  `server`: it needs a machine's server (`"read"`: it only reads it), `network`: it needs a repository, or files the
   *  docs do not have, so the docs do not replay them). */
  examples: { title: string; command: string; server?: boolean | "read"; network?: boolean }[];
  /** The page of the docs for this command. */
  docs: string;
  /** The space of the docs that describes it (an app's group, or an option an app adds: its own). Absent: the protocol's. */
  space?: Space;
}

/** An app's command group (`alta <verb> <command> …`): its commands, each a spec whose verb is `<group> <command>`, and
 *  what runs them. */
export interface CommandGroup {
  verb: string; summary: string; space: Space;
  commands: CommandSpec[];
  run: (spec: CommandSpec, pos: string[], opt: Record<string, string | true>, io: IO) => Promise<number> | number;
}
const GROUPS: CommandGroup[] = [];
/** Adds an app's command group. */
export function registerGroup(g: CommandGroup): void {
  if (GROUPS.some(x => x.verb === g.verb) || (VERBS as readonly string[]).includes(g.verb)) return;
  GROUPS.push(g);
  HELP.commands.push(...g.commands);
}
export const groups = (): readonly CommandGroup[] => GROUPS;

const JSON_OPT = (what: string) => ({ name: "json", type: "flag" as const, description: `Print ${what} as JSON.` });
const SERVER_OPTS = [
  { name: "server", type: "string" as const, description: "The machine's server. By default the one this Mac runs, found by itself; for another, its token comes from the ALTA_TOKEN environment variable, never from an argument." },
  { name: "timeout", type: "number" as const, default: "600", description: "Seconds to wait for each change." },
];
const REPLACE_EDITED = { name: "replace-edited", type: "flag" as const, description: "Go on when files of its agents were edited since they were installed: they go to the archive, then this version's files are written." };

const PROJECT_OPT = { name: "project", type: "string" as const, description: "The project of the space the chart is installed in (its id; alta project list --space <id>), for a chart installed once per project. Such a chart without it is refused (ProjectMissing)." };
const SPACE_OPT = { name: "space", type: "string" as const, description: "The space the chart is installed in (its id; alta space list). A chart installed once per machine ignores it. With two spaces or more, a chart installed per space needs it: the server refuses the install otherwise (SpaceMissing)." };

export const COMMANDS: readonly CommandSpec[] = [
  { verb: "chart", usage: "alta chart new <dir> [--kind <kind>] [--id <id>] [--force] | inspect <id|dir> [--files] [--file <path>] [--versions] [--json] | plan <dir> [--runtime <id>] [the options of alta template, without --consent] | pin <chart> --reason <text> | unpin <chart> | drop <id>",
    summary: `creates a chart from a skeleton (kinds: ${CHART_SCAFFOLD_KINDS.join(", ")}), reads one without installing it, plans its install on a runtime, pins a release at its version, or puts away the copy of a folder installed`,
    args: [
      { name: "new|inspect|plan|pin|unpin|drop", required: true, description: "new: create a chart. inspect: read a chart without installing it: what it asks for, its risk level, its files, its versions (read only, no network). plan: the same plan as alta template, with the runtime it runs on, what it asks of that runtime and what is left out (read only). pin: keep an installed release at its version, with a reason: upgrades and rollbacks are skipped (through the machine's server). unpin: take the pin back. drop: put away the copy `alta install <folder>` made: the chart of Alta or of its repository is read again (nothing installed changes)." },
      { name: "dir|id|chart", required: true, description: "new: the folder to write the chart into (created if missing); its name is the chart's id. inspect: a chart folder, or the id of a chart of this machine's folders, of a pulled chart or of a cached index. plan: a chart folder. pin, unpin: an installed chart. drop: the id of a chart installed from a folder." },
    ],
    options: [
      { name: "kind", type: "string", default: "agent", description: `new: the chart's kind, one of ${CHART_SCAFFOLD_KINDS.join(", ")}.` },
      { name: "id", type: "string", default: "the folder's name", description: "new: the chart's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter." },
      { name: "force", type: "flag", description: "new: overwrite files that already exist." },
      { name: "files", type: "flag", description: "inspect: list every file with its size and sha256, and the tree digest." },
      { name: "file", type: "string", description: "inspect: print one text file of the chart (a path inside it)." },
      { name: "versions", type: "flag", description: "inspect: the versions in the cached indexes, the ones kept here for a rollback, and the installed one." },
      { name: "reason", type: "string", description: "pin: why this version stays, one line; shown each time an upgrade is skipped." },
      { name: "runtime", type: "string", description: `plan: the runtime to plan on, one of ${RUNTIME_IDS.join(", ")} (alta runtime list). Absent: the one the rules choose.` },
      { name: "values", type: "string", description: "plan: a JSON file with the values the owner chooses." },
      { name: "bind", type: "string", description: "plan: the provider of each need, need=provider, comma separated." },
      { name: "local-only", type: "flag", description: "plan: only providers that keep everything on the machine." },
      { name: "host", type: "string", default: "local", description: `plan: the machine, one of ${REF_HOST_IDS.join(", ")}.` },
      JSON_OPT("the result (alta.inspect/1; plan: alta.template/1)"),
      SERVER_OPTS[0],
    ],
    examples: [
      { title: "An agent: its files, its sign-in, its proof", command: "alta chart new my-agent" },
      { title: "A team of agents", command: "alta chart new my-team --kind team" },
      { title: "Read a chart before installing it", command: "alta chart inspect my-agent" },
      { title: "Its files and their digests", command: "alta chart inspect my-agent --files" },
      { title: "Plan its install on a runtime", command: `alta chart plan my-agent --runtime ${RUNTIME_IDS[0]}` },
      { title: "Go back to Alta's chart after working on it from a folder", command: "alta chart drop morning-brief" },
      { title: "Keep a release at its version", command: "alta chart pin morning-brief --reason \"waiting for my review of 1.2\"", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/chart` },
  { verb: "lint", aliases: ["check"], usage: "alta lint [path…] [--repo] [--json] [--strict]",
    summary: "validates every chart and content file (a chart folder, a .json with a \"schema\", a folder an app recognises); exit 1 on a problem",
    args: [{ name: "path…", required: false, description: "Files or folders to lint; folders are searched for charts and content files." }],
    options: [
      { name: "repo", type: "flag", description: "Lint all the content of the Alta OS repository." },
      { name: "json", type: "flag", description: "Print the report as JSON (alta.check/1)." },
      { name: "strict", type: "flag", description: "Treat warnings as errors." },
    ],
    examples: [{ title: "Lint a chart", command: "alta lint my-agent" }, { title: "JSON for a CI or an editor", command: "alta lint my-agent --json" }, { title: "Warnings fail too", command: "alta lint my-agent --strict" }],
    docs: `${DOCS_URL}/reference/cli/lint` },
  { verb: "package", aliases: ["pack"], usage: "alta package <dir> [--out <file.alta.tar>] [--public] [--json]",
    summary: "lints, then writes a deterministic archive; prints its sha256 and the digest of the folder",
    args: [{ name: "dir", required: true, description: "The folder to package." }],
    options: [
      { name: "out", type: "string", default: "<dir>.alta.tar", description: "Where to write the archive." },
      { name: "public", type: "flag", description: "The archive is for a public repository: refused unless the chart says \"privacy\": \"shareable\"." },
      JSON_OPT("the result (alta.pack/1)"),
    ],
    examples: [{ title: "Package a chart", command: "alta package my-agent" }, { title: "JSON, to fill a chart's source", command: "alta package my-agent --json" }, { title: "For a public repository (a shareable chart only)", command: "alta package my-agent --public" }],
    docs: `${DOCS_URL}/reference/cli/package` },
  { verb: "template", usage: "alta template <dir> [--values <file>] [--bind <need=provider,…>] [--local-only] [--host <host>] [--runtime <id>] [--consent] [--json]",
    summary: "what installing the chart does on a machine: the runtime it runs on, its values, the charts it requires, its sign-ins, parts and proofs, what it repairs by itself and what it always asks (read only; alias: chart plan)",
    args: [{ name: "dir", required: true, description: "The chart folder." }],
    options: [
      { name: "values", type: "string", description: "A JSON file with the values the owner chooses." },
      { name: "bind", type: "string", description: "The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the owner's \"change\". Absent: the owner's own choice." },
      { name: "local-only", type: "flag", description: "100% local: only providers that keep everything on the machine." },
      { name: "host", type: "string", default: "local", description: `The machine, one of ${REF_HOST_IDS.join(", ")}.` },
      { name: "runtime", type: "string", description: `The runtime to plan on, one of ${RUNTIME_IDS.join(", ")} (alta runtime list). Absent: the one the rules choose (the machine's own, else the chart's preference, else the registry's order).` },
      { name: "consent", type: "flag", description: "Only the consent step: what the owner agrees to before anything runs (what the chart asks for, each need and its provider, the risk level and its reasons, what it uses online, what repairs itself), as the step says it. With --json, the result always carries it (`consent`)." },
      JSON_OPT("the result (alta.template/1)"),
    ],
    examples: [{ title: "What installing it does", command: "alta template my-agent" }, { title: "What the owner agrees to", command: "alta template my-agent --consent" }, { title: "On a hosted machine", command: "alta template my-agent --host hosted-free" }, { title: "For a script", command: "alta template my-agent --json" }],
    docs: `${DOCS_URL}/reference/cli/template` },
  { verb: "install", usage: "alta install <chart|folder|address> [--agent <name>] [--space <id>] [--project <id>] [--values <file>] [--bind <need=provider,…>] [--local-only] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]",
    summary: "installs a chart through the machine's server: prints the plan; with --yes, runs each change in order and shows its proofs. A chart folder is linted, then copied to ~/.local/share/alta/charts/local/<id>/ where the server reads it. An Agent Plugin (a folder with plugin.json, or the https address of its Git repository) is installed as a chart made for it",
    args: [{ name: "chart|folder", required: true, description: "The id of a chart of the machine's repos (`alta repo search`), or an Agent Plugin (its folder, or the https address of its Git repository, with #<folder> when the repository holds several), or a chart folder (a path: ./my-agent, ~/charts/my-agent): it is linted like alta lint (an error stops, a warning does not), then its files (the ones alta package takes) are copied to ~/.local/share/alta/charts/local/<id>/, replacing an earlier copy. The copy is read in place of any other chart of that id, one Alta OS carries included, until `alta chart drop <id>`. Refused for Alta OS itself, and for a module when the server runs from a checkout." }],
    options: [
      { name: "agent", type: "string", description: "For an Agent Plugin: the agent that gets it, by its name in the runtime: the id its chart gives it, with `<space>--` before it outside the space default. Absent: the main agent." },
      { name: "values", type: "string", description: "A JSON file with the values the owner chooses." },
      { name: "bind", type: "string", description: "The provider of each need, need=provider, comma separated (such as mind=local,channel=inbox): the owner's \"change\". Absent: the owner's own choice." },
      { name: "local-only", type: "flag", description: "100% local: only providers that keep everything on the machine." },
      SPACE_OPT,
      PROJECT_OPT,
      { name: "yes", type: "flag", description: "The owner's yes: run the changes planned. Without it, nothing changes." },
      REPLACE_EDITED,
      ...SERVER_OPTS,
    ],
    examples: [{ title: "The plan, nothing changed", command: "alta install morning-brief --values values.json", server: true }, { title: "Install it", command: "alta install morning-brief --values values.json --yes", server: true }, { title: "Install a chart from its folder", command: "alta install ./morning-brief --yes", server: true }, { title: "Install an Agent Plugin", command: "alta install https://git.example.org/someone/people --yes", server: true }, { title: "Install it in one space", command: "alta install social-posts --space atelier-nord --yes", server: true }, { title: "Install it in one project of a space", command: "alta install alta-architecture --space atelier-nord --project site --yes", server: true }],
    docs: `${DOCS_URL}/reference/cli/install` },
  { verb: "upgrade", usage: "alta upgrade <chart|folder> [--space <id>] [--project <id>] [--values <file>] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]",
    summary: "a new revision of an installed release: the chart's current version, its values kept unless --values changes them; parts already there are kept, an agent whose files change is written again. Skipped when pinned; a lower version is refused (that is a rollback); stops when its agent files were edited by hand",
    args: [{ name: "chart|folder", required: true, description: "The id of an installed chart, or its folder: linted and copied again to ~/.local/share/alta/charts/local/<id>/ (the copy before goes to the archive), then upgraded." }],
    options: [
      { name: "values", type: "string", description: "A JSON file with the values to change; the others stay as the release has them." },
      { ...SPACE_OPT, description: "The space of the release to upgrade (its id). Absent: the chart installed once per machine, else the one of default." },
      { ...PROJECT_OPT, description: "The project of the release to upgrade, for a chart installed once per project." },
      { name: "yes", type: "flag", description: "The owner's yes: run the changes planned. Without it, nothing changes." },
      REPLACE_EDITED,
      ...SERVER_OPTS,
    ],
    examples: [{ title: "Upgrade a release", command: "alta upgrade morning-brief --yes", server: true }, { title: "Upgrade from the chart's folder, after an edit", command: "alta upgrade ./morning-brief --yes", server: true }, { title: "Upgrade it in one project of a space", command: "alta upgrade alta-architecture --space atelier-nord --project site --yes", server: true }],
    docs: `${DOCS_URL}/reference/cli/upgrade` },
  { verb: "rollback", usage: "alta rollback <chart> [<revision>] [--space <id>] [--project <id>] [--yes] [--replace-edited] [--server <url>] [--timeout <s>]",
    summary: "goes back to an earlier revision of a release (the one before by default): a new revision with its version, values and files, kept on this machine when it was installed; prints the plan, runs it with --yes",
    args: [
      { name: "chart", required: true, description: "The id of an installed chart." },
      { name: "revision", required: false, description: "The revision to go back to (alta status --history <chart>); default: the one before the current." },
    ],
    options: [
      { ...SPACE_OPT, description: "The space of the release to roll back (its id). Absent: the chart installed once per machine, else the one of default." },
      { ...PROJECT_OPT, description: "The project of the release to roll back, for a chart installed once per project." },
      { name: "yes", type: "flag", description: "The owner's yes: run the changes planned. Without it, nothing changes." },
      REPLACE_EDITED,
      ...SERVER_OPTS,
    ],
    examples: [
      { title: "The plan, nothing changed", command: "alta rollback morning-brief", server: true },
      { title: "Go back to revision 1", command: "alta rollback morning-brief 1 --yes", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/rollback` },
  { verb: "uninstall", usage: "alta uninstall <chart|folder> [--space <id>] [--project <id>] [--yes] [--server <url>] [--timeout <s>]",
    summary: "runs each part's undo in reverse order (an agent's workspace is copied to the archive before the runtime deletes the agent), then moves the release record to the archive",
    args: [{ name: "chart|folder", required: true, description: "The id of an installed chart, or its folder (the id its chart.json says)." }],
    options: [{ ...SPACE_OPT, description: "The space of the release to remove (its id). Absent: the chart installed once per machine, else the one of default. Refused while another chart of the space requires the role it holds (RoleNeeded)." }, { ...PROJECT_OPT, description: "The project of the release to remove, for a chart installed once per project." }, { name: "yes", type: "flag", description: "The owner's yes. Without it, nothing changes." }, ...SERVER_OPTS],
    examples: [{ title: "Uninstall a release", command: "alta uninstall morning-brief --yes", server: true }, { title: "Uninstall it from one space", command: "alta uninstall social-posts --space atelier-nord --yes", server: true }],
    docs: `${DOCS_URL}/reference/cli/uninstall` },
  { verb: "status", usage: "alta status [<chart|folder>] [--space <id>] [--todo] [--json] [--server <url>] | --history <chart> [--space <id>] [--json]",
    summary: "this machine's state from its server: per release, then per object with what differs, sync (as installed?) and health (does it work?), with the time it was read; --todo: what is left to do; --history: each revision of one release (read only)",
    args: [{ name: "chart|folder", required: false, description: "One release: one line per object, with what differs. A chart folder: the release of the id its chart.json says." }],
    options: [
      { name: "space", type: "string", description: "One space only (its id, or machine for what is installed once per machine). With two spaces or more, the releases are grouped by space." },
      { name: "todo", type: "flag", description: "What is left to do: each todo's title, its reason and why it is not done by itself." },
      { name: "history", type: "string", description: "Each revision of this release: its version, date, why it was made (install, upgrade, rollback), its digest, and whether its files are kept for a rollback. Read from this machine's records, not from the server." },
      JSON_OPT("the state document as the server serves it (alta.system/1), or the history (alta.history/1)"),
      SERVER_OPTS[0],
    ],
    examples: [
      { title: "The releases here", command: "alta status", server: "read" },
      { title: "One release, object by object", command: "alta status morning-brief", server: "read" },
      { title: "What is left to do", command: "alta status --todo", server: "read" },
      { title: "For a script", command: "alta status --json", server: "read" },
      { title: "The revisions of one release", command: "alta status --history morning-brief", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/status` },
  { verb: "repo", usage: "alta repo list | add <name> <url> [--key <file>] [--insecure-unsigned] | remove <name> | update [<name>] | index <folder> [--out <file>] [--archives <url>] [--checkouts <dir>] [--commit <sha>] [--previous <file>] | sign <index.json> --key <private key file> [--out <file>] | search [<words>] [the options of alta search]",
    summary: "where this machine installs charts from: its folders and the repositories you add; update fetches their indexes (the only network use, with pull)",
    args: [
      { name: "list|add|remove|update|index|sign|search", required: true, description: "list: the local folders and the repositories added, with the date of their last update. add: record a repository (fetches nothing). remove: forget it (its cache goes to the archive). update: fetch the index of one repository or all, and check its signature with the key given to add. index: build the index of a charts repository folder (for its maintainers). sign: write index.json.sig with the repository's private key (for its maintainers). search: the same as alta search." },
      { name: "name", required: false, description: "add, remove, update: the repository's name, lower-case letters, digits and dashes." },
      { name: "url", required: false, description: "add: the https address of its index.json (no user name or password in it)." },
    ],
    options: [
      { name: "key", type: "string", description: "add: a file holding the repository's Ed25519 public key; every index is checked against it. sign: the file of the private key (or ALTA_SIGNING_KEY_FILE), readable by its owner only." },
      { name: "insecure-unsigned", type: "flag", description: "add: accept its index without a signature; a warning is printed at every use." },
      { name: "out", type: "string", default: "<folder>/index.json", description: "index: where to write the index. sign: where to write the signature (default <index.json>.sig)." },
      { name: "archives", type: "string", description: "index: the https address the archives will be served from; writes them next to the index." },
      { name: "checkouts", type: "string", description: "index: a folder holding, per chart of sources/, its content at the pointed commit." },
      { name: "commit", type: "string", description: "index: the full commit of the repository, for the charts kept in it." },
      { name: "previous", type: "string", description: "index: an earlier index whose older versions are kept." },
      { name: "locality", type: "string", description: "search: local, local-first or cloud." },
      { name: "kind", type: "string", description: "search: one kind of chart." },
      { name: "tier", type: "string", description: "search: official, verified or community." },
      { name: "free", type: "flag", description: "search: free charts only." },
      { name: "fits", type: "flag", description: "search: charts that support this machine only." },
      { name: "repo", type: "string", description: "search: one repository only." },
      JSON_OPT("the result"),
    ],
    examples: [
      { title: "Where charts come from", command: "alta repo list" },
      { title: "Add a repository, with its public key", command: "alta repo add community https://charts.example.org/index.json --key community.pub", network: true },
      { title: "Fetch its index", command: "alta repo update community", network: true },
      { title: "Find a chart", command: "alta repo search brief" },
    ],
    docs: `${DOCS_URL}/reference/cli/repo` },
  { verb: "search", usage: "alta search [<words>] [--locality local|local-first|cloud] [--kind <kind>] [--tier official|verified|community] [--free] [--fits] [--repo <name>] [--json]",
    summary: "the charts of this machine's folders and of the repositories added, from their cached indexes; reads nothing from the network",
    aliases: ["repo search"],
    args: [{ name: "words", required: false, description: "Words found in the id, the title, the summary or the keywords." }],
    options: [
      { name: "locality", type: "string", description: "local: works with the network off (also a chart that can be local, shown as \"local possible\"); local-first; cloud. A chart that does not say is never listed by this filter." },
      { name: "kind", type: "string", description: "One kind of chart (agent, team, module, package, skill, content…)." },
      { name: "tier", type: "string", description: "official, verified or community: the publisher's." },
      { name: "free", type: "flag", description: "Free charts only." },
      { name: "fits", type: "flag", description: "Charts that support this machine only." },
      { name: "repo", type: "string", description: "One repository only (a name of alta repo list)." },
      JSON_OPT("the result (alta.search/1)"),
    ],
    examples: [
      { title: "Find a chart", command: "alta search brief" },
      { title: "Charts that run with the network off", command: "alta search --locality local" },
      { title: "For a script", command: "alta search --kind agent --json" },
    ],
    docs: `${DOCS_URL}/reference/cli/search` },
  { verb: "pull", usage: "alta pull <id>[@<version>] [--repo <name>] [--json]",
    summary: "downloads a chart from a repository added here, checks its sha256 and its tree digest against the index, lints it and keeps it for alta install",
    args: [{ name: "id[@version]", required: true, description: "The chart's id, and a version of the index (default: the newest installable one)." }],
    options: [
      { name: "repo", type: "string", description: "The repository, when two list the same id." },
      JSON_OPT("the result (alta.pull/1)"),
    ],
    examples: [
      { title: "Download a chart, then install it", command: "alta pull reading-log", network: true },
      { title: "One version of one repository", command: "alta pull reading-log@0.2.0 --repo community", network: true },
    ],
    docs: `${DOCS_URL}/reference/cli/pull` },
  { verb: "verify", usage: "alta verify <chart folder | archive | index.json> [--attestation <file>] [--key <public key file> | --repo <name>] [--json]",
    summary: "recomputes the tree digest, checks it is the one an attestation signed and who signed it (offline); prints the chart's risk level; exit 1 if not verified",
    args: [{ name: "path", required: true, description: "A chart folder, an archive of alta package, or an index.json (then its index.json.sig is checked)." }],
    options: [
      { name: "attestation", type: "string", default: "<id>-<version>.publish.intoto.json next to it, or here", description: "The attestation file (a DSSE envelope)." },
      { name: "key", type: "string", description: "A file holding the Ed25519 public key to trust (32 bytes in base64, or a PEM \"PUBLIC KEY\")." },
      { name: "repo", type: "string", description: "Trust the keys a repository added here gives: its publishers' keys (a revoked key is refused) and the key given to alta repo add." },
      JSON_OPT("the result (alta.verify/1)"),
    ],
    examples: [
      { title: "Check a chart against its publisher's key", command: "alta verify reading-log --key quiet-lab.pub", network: true },
      { title: "Against the keys of a repository added here", command: "alta verify reading-log-0.2.0.alta.tar --repo community", network: true },
    ],
    docs: `${DOCS_URL}/reference/cli/verify` },
  { verb: "attest", usage: "alta attest <dir|archive> --key <private key file> [--type publish|review] [--audit <status>] [--tier <tier>] [--out <file>] [--json]",
    summary: "for publishers and reviewers: signs a statement that names the chart's id, version and tree digest; writes <id>-<version>.<type>.intoto.json",
    args: [{ name: "dir|archive", required: true, description: "The chart folder (it must pass alta lint) or its archive." }],
    options: [
      { name: "key", type: "string", default: "ALTA_SIGNING_KEY_FILE", description: "The file of your Ed25519 private key (PEM), readable by you only. Never the key itself." },
      { name: "type", type: "string", default: "publish", description: "publish: you publish these files. review: you reviewed them (needs --audit and --tier)." },
      { name: "audit", type: "string", description: "review: the audit status, pass, review, warn, malicious, pending or error." },
      { name: "tier", type: "string", description: "review: official, verified or community." },
      { name: "out", type: "string", default: "<id>-<version>.<type>.intoto.json", description: "Where to write the attestation (never inside the chart folder: it would change the digest)." },
      JSON_OPT("the result (alta.attest/1)"),
    ],
    examples: [{ title: "Sign what you publish", command: "alta attest my-agent --key ~/.config/alta/keys/publisher.key", network: true }],
    docs: `${DOCS_URL}/reference/cli/attest` },
  { verb: "repairs", usage: "alta repairs policy [auto|ask] | list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | again <chart> <repair> | pause | resume | log [--json] [--server <url>]",
    summary: "what is repaired when a release's proof fails: the machine's policy (auto: a safe repair runs by itself and is reported; ask: every repair is asked), and the repairs you allow under ask",
    args: [
      { name: "policy|list|grant|revoke|again|pause|resume|log", required: true, description: "policy: the machine's repair policy, auto (the default) or ask, and what is wrong with the value in ~/.config/alta/system.toml if it is neither (then every repair is asked, exit 1); with auto or ask, set it (only that line of system.toml changes). It also shows the machine switch, allow_repair = true in system.toml, without which every repair is asked. list: each repair of the installed releases, its class (safe, person, money, data), the policy that applies to it (ask under a part that says so) and its state. grant: under ask, allow one repair of one release until you revoke it (only a safe one: a service restart, a model download or a gateway recovery). revoke: take it back. pause and resume: stop every automatic repair at once, or let them run again. log: what was repaired, asked or given up." },
      { name: "auto|ask", required: false, description: "policy: the policy to set." },
      { name: "chart", required: false, description: "list: one release only. grant, revoke: the release." },
      { name: "repair", required: false, description: "grant, revoke, again: the repair's id (from alta repairs list)." },
    ],
    options: [JSON_OPT("the answer"), SERVER_OPTS[0]],
    examples: [
      { title: "The machine's repair policy", command: "alta repairs policy", server: true },
      { title: "Ask before every repair", command: "alta repairs policy ask", server: true },
      { title: "What may be repaired here", command: "alta repairs list", server: true },
      { title: "Allow Ollama to be restarted when it stops", command: "alta repairs grant alta-os restart-ollama", server: true },
      { title: "Take it back", command: "alta repairs revoke alta-os restart-ollama", server: true },
      { title: "Try again a repair that stopped", command: "alta repairs again alta-os restart-ollama", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/repairs` },
  { verb: "flow", usage: "alta flow list | show <flow> | start <flow> [name=value…] [--title <words>] [--engine local|inngest] | runs [<flow>] | status <run> [--watch] | answer <run> <step[@item]> yes | no \"<comment>\" | --text \"<text>\" | --files <path>… | --pick <id,id> [\"<comment>\"] | retry <run> | cancel <run> | approve <flow> [--yes] [--space <id>] [--json] [--server <url>]",
    summary: "the flows of this machine and their runs, through its server: start a run, follow it step by step, answer the step that waits for a person, take a failed run up again, cancel it",
    args: [
      { name: "list|show|start|runs|status|answer|retry|cancel|approve", required: true, description: "list: the flows of this machine (key, space, version, steps, runs, problems or files to approve), its engines, then every step that waits for a person. show: one flow: its inputs (name, kind, required, choices), its steps (who does each: agent, script or person; each, after), its problems, warnings and files to approve. start: start a run with its inputs; a file input is a local path, sent to the server first (read as it is sent, whatever its size). runs: the runs, newest first. status: one run step by step (○ waiting, ✱ running, ? asking, ✓ done, – skipped, ✗ failed), with what a waiting step asks, of whom, and the exact command that answers it. answer: answer a step that waits for a person: a review (yes, or no with what to change), a text, files, or the items kept among those proposed (--pick). Who answered is set by the server: the command line. retry: a failed run goes on from the step that failed; what was done stays done. cancel: stop a run. approve: the files of a flow and their sha256 as the server reads them now; with --yes, approve these exact files (a flow a chart ships is approved when the chart is installed: this is for a flow whose files changed since)." },
      { name: "flow|run", required: false, description: "show, start, approve: a flow's key as alta flow list shows it (its id, or <space>--<id> for the flow of a space other than default; or its id with --space); runs: one flow only. status, answer, retry, cancel: a run id (alta flow runs)." },
      { name: "name=value…", required: false, description: "start: the inputs. choices and files take a,b. file and files take local paths. answer: the step (step@item for a step run per item), then yes, or no \"<comment>\" (what to change), or the paths after --files." },
    ],
    options: [
      { name: "title", type: "string", description: "start: a few words that name the run." },
      { name: "engine", type: "string", description: "start: local (inside the machine's server) or inngest. Absent: the engine the server marks as default (Inngest where its module is installed and answers, else local)." },
      { name: "watch", type: "flag", description: "status: print the run again each time it changes, until it ends (exit 0 done, 1 failed or cancelled) or waits for a person (exit 0)." },
      { name: "text", type: "string", description: "answer: the text a step asks for." },
      { name: "files", type: "flag", description: "answer: the files a step asks for: the local paths that follow, each sent to the server first." },
      { name: "pick", type: "string", description: "answer: a step that asks to choose among items: the ids kept, a,b (none: an empty string). A comment may follow, in quotes." },
      { name: "yes", type: "flag", description: "approve: approve the files shown. Without it, nothing changes." },
      { name: "space", type: "string", description: "show, start, runs, approve: the space of the flow given by its id (alta space list): the same flow as its key <space>--<id>. default, or absent: the flow of the machine." },
      JSON_OPT("the server's document"),
      SERVER_OPTS[0],
    ],
    examples: [
      { title: "The flows of this machine, and what waits for a person", command: "alta flow list", server: "read" },
      { title: "One flow: its inputs and its steps", command: "alta flow show translate-review", server: "read" },
      { title: "Start a run: the file is sent to the server first", command: "alta flow start translate-review source=./notes.md languages=en,nl --title \"Release notes\"", server: true },
      { title: "Follow it until it ends or asks a person", command: "alta flow status 20261212-k3f9q2 --watch", server: "read" },
      { title: "Approve one language", command: "alta flow answer 20261212-k3f9q2 approve@en yes", server: true },
      { title: "Send the other back with a comment", command: "alta flow answer 20261212-k3f9q2 approve@nl no \"keep the product names in English\"", server: true },
      { title: "The runs, for a script", command: "alta flow runs --json", server: "read" },
      { title: "A flow of a space: by its key, or by its id and its space", command: "alta flow start atelier--weekly-report --title \"Week 51\"", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/flow` },
  { verb: "space", usage: "alta space list [--json] | add <id> --title \"<title>\" | rename <id> \"<title>\" | talk <id> <group> --title \"<title>\" --provider <id> --for lead|members|all | remove <id> [--yes] [--server <url>]",
    summary: "the spaces of this machine, through its server: each keeps its charts, its knowledge, its connections and its place to talk apart from the others; list them, add one, rename one, remove one once its charts are removed (its folders go to the archive, nothing is deleted)",
    args: [
      { name: "list|add|rename|talk|remove", required: true, description: "list: each space with its title, its number of charts, its state, its lead and the roles it misses, from the machine's document. add: a new space (the server refuses an id that exists, a 17th space, a reserved id). rename: its title only; an id never changes. talk: a channel group of the space, for its lead, its members or all (the server refuses an id the space has, a 5th group, and a second group of a provider the machine's runtime keeps one group of); an instance installed from then on goes to it. remove: the plan (its charts to remove first, members then the lead, then its folders to the archive); with --yes, the space's own steps, refused while one of its charts is installed (InstancesLeft) and for default (DefaultSpace). Its standing agreements end and its open decisions close." },
      { name: "id", required: false, description: "add, rename, talk, remove: the space's id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (default, machine, all, any, member, spaces and charts are reserved)." },
      { name: "title|group", required: false, description: "rename: the new title, one line, 1 to 60 characters. talk: the group's id, 1 to 32 lower-case letters, digits and dashes, starting with a letter." },
    ],
    options: [
      { name: "title", type: "string", description: "add: the space's title; talk: the group's title. One line, 1 to 60 characters, shown as written." },
      { name: "provider", type: "string", description: "talk: the group's channel provider (telegram, inbox, …)." },
      { name: "for", type: "string", description: "talk: who the group is for: lead, members or all." },
      { name: "yes", type: "flag", description: "remove: the owner's yes. Without it, nothing changes." },
      JSON_OPT("the server's answer"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "The spaces here", command: "alta space list", server: "read" },
      { title: "Add a space", command: "alta space add atelier-nord --title \"Atelier Nord\"", server: true },
      { title: "Rename it", command: "alta space rename atelier-nord \"Atelier du Nord\"", server: true },
      { title: "Give it a group for everyone", command: "alta space talk atelier-nord main --title \"Atelier Nord\" --provider telegram --for all", server: true },
      { title: "What removing it does, nothing changed", command: "alta space remove atelier-nord", server: true },
      { title: "Remove it", command: "alta space remove atelier-nord --yes", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/space` },
  { verb: "system", usage: "alta system bind <kind> <provider> [--yes] [--json] [--server <url>]",
    summary: "the machine's settings, through its server: which provider each kind of account goes to by default (what the agents think, speak, listen and search with); the plan of a change first, then, with --yes, the change for every agent that follows the default",
    args: [
      { name: "bind", required: true, description: "bind: the machine's default provider of a kind. The plan says the agents that follow the default and change with it (each a new revision, its steps listed), those that keep their own and why, what leaves the machine through the new provider, and its sign-in when it is not connected yet. With --yes, the default is written and each of those agents changed; a failure on one is said and leaves the others changed. The server must be started with --allow-install." },
      { name: "kind", required: true, description: "The kind of account: mind, browser, embeddings, database, speech or transcription (a channel is set on the channel's own page)." },
      { name: "provider", required: true, description: "A provider of that kind (claude, codex, gemini, antigravity, local; ollama, openai, voyage; qwen3-tts, openai-speech; whisper, openai-transcription; …)." },
    ],
    options: [
      { name: "yes", type: "flag", description: "The owner's yes to the plan. Without it, nothing changes." },
      JSON_OPT("the plan, or the server's answer"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "What thinking with Gemini by default changes, nothing changed", command: "alta system bind mind gemini", server: "read" },
      { title: "Change it", command: "alta system bind mind gemini --yes", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/system` },
  { verb: "project", usage: "alta project list --space <id> [--json] | add <id> --space <id> --title \"<title>\" --path <dir> | rename <id> --space <id> \"<title>\" | remove <id> --space <id> [--yes] | ask <id> --space <id> \"<request>\" | --file <path> [--tool <tool>] [--yes] [--server <url>]",
    summary: "the projects of a space, through its server: the folders of the owner's, under git, that the space works on; a chart installed once per project (a development team) goes into one. Add one, rename one, remove one once its charts are removed (its folder is never moved or deleted), ask its development team to do something",
    args: [
      { name: "list|add|rename|remove|ask", required: true, description: "list: each project of the space with its title, its folder and its charts. add: a new project (the server refuses an id the space has, a 33rd project, a folder that is not a git work tree, a link, the home folder or a hidden folder of it, one outside the home, and a folder inside or around another project's). rename: its title only; an id and a folder never change. remove: the plan (its charts to remove first); with --yes, it leaves the spaces file, refused while one of its charts is installed (InstancesLeft). Its folder stays as it is. ask: the plan card of the project's development team started on a request (the executor project.run: its coding tool runs in the project's folder as the owner, may change its code and run its commands, and spends the model of the owner's subscription), the owner's yes typed on a terminal or --yes, then the run followed to its end: the team's answer, whether it ends on a question, the git state after. The server must be started with --allow-projects; the team must be installed and generated in the project." },
      { name: "id", required: false, description: "add, rename, remove, ask: the project's id, 2 to 32 lower-case letters, digits and dashes, starting with a letter, with no -- (the reserved words of a space id are refused)." },
      { name: "title|request", required: false, description: "rename: the new title, one line, 1 to 60 characters. ask: the request, 1 to 4000 characters of plain text (or --file)." },
    ],
    options: [
      { name: "space", type: "string", description: "The space of the project (its id; alta space list)." },
      { name: "title", type: "string", description: "add: the project's title, one line, 1 to 60 characters, shown as written." },
      { name: "path", type: "string", description: "add: the project's folder, the top of a git work tree inside the home folder (a relative path is read from the current folder)." },
      { name: "file", type: "string", description: "ask: a text file holding the request, read by the command and sent in the body of the plan." },
      { name: "tool", type: "string", description: "ask: the coding tool of the team (claude-code, the only one verified). By default, the project's own tool list says." },
      { name: "yes", type: "flag", description: "remove, ask: the owner's yes. Without it, nothing changes (ask asks it on a terminal)." },
      JSON_OPT("the server's answer"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "The projects of a space", command: "alta project list --space atelier-nord", server: "read" },
      { title: "Add a project", command: "alta project add site --space atelier-nord --title \"Site\" --path ~/code/atelier-site", server: true },
      { title: "Rename it", command: "alta project rename site --space atelier-nord \"Site vitrine\"", server: true },
      { title: "What removing it does, nothing changed", command: "alta project remove site --space atelier-nord", server: true },
      { title: "Remove it", command: "alta project remove site --space atelier-nord --yes", server: true },
      { title: "Ask its development team", command: "alta project ask site --space atelier-nord \"Add a contact page\"", server: true },
      { title: "A longer request, from a file", command: "alta project ask site --space atelier-nord --file request.md --yes", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/project` },
  { verb: "knowledge", usage: "alta knowledge show <space> | search <space> <words…> [--from <n>] | confirm <space> <block> | reindex <space> [--json] [--server <url>]",
    summary: "what a space knows, through the machine's server: the blocks of its profile and their states, its documents, a search by words, the owner's confirmation of a proposed block",
    args: [
      { name: "show|search|confirm|reindex", required: true, description: "show: each block of the space's profile (empty, proposed, confirmed, a change proposed), its confirmed text and its proposal, then the newest documents (who wrote each, and out of date, replaced or contradicting a confirmed fact). search: the documents that hold the words, confirmed first, with an excerpt, 20 at a time (it says how many there are, and the command for the next 20). confirm: show the proposal of a block, then confirm it once yes is typed on a terminal (refused without one: only the owner confirms). reindex: rebuild the index and the word index of the space from the documents' headers; a document whose header is not valid is left out and said (exit 1)." },
      { name: "space", required: true, description: "The space's id (default, when the machine has one space)." },
      { name: "words…|block", required: false, description: "search: the words. confirm: the block's key: its id, or <chart id>/<id> for a chart's own block." },
    ],
    options: [{ name: "from", type: "string", description: "search: the rank of the first document shown, from 0 (the next page: what the last line says)." }, JSON_OPT("the server's answer"), SERVER_OPTS[0]],
    examples: [
      { title: "What the space knows", command: "alta knowledge show default", server: "read" },
      { title: "Search its documents", command: "alta knowledge search default brunch box", server: "read" },
      { title: "The next 20", command: "alta knowledge search default brunch box --from 20", server: "read" },
      { title: "Confirm what an agent proposed", command: "alta knowledge confirm default offer", server: true },
      { title: "Rebuild the index", command: "alta knowledge reindex default", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/knowledge` },
  { verb: "decisions", usage: "alta decisions [--space <id>] [--json] | later <id> <1d…7d> | notify [--per-day n] [--interval 2h] [--server <url>]",
    summary: "what waits for the owner, every space together (a person's step of a flow, a step of an install to do again, a profile block to confirm), as the machine's server wrote it; put an item aside; the budget of messages outside the apps",
    args: [
      { name: "later|notify", required: false, description: "Absent: the open items, oldest first, grouped by space, then what closed in the last 7 days and the budget. later: put one item aside (its id from the list) for 1d to 7d: no reminder before. notify: the budget of messages outside the apps, or set it with its options (only [notify] of ~/.config/alta/system.toml changes)." },
      { name: "id", required: false, description: "later: the item's id, as the list shows it (step:<run>:<key>, todo:<instance>:<step>, block:<space>:<key>)." },
    ],
    options: [
      { name: "space", type: "string", description: "Only the items of one space." },
      { name: "per-day", type: "string", description: "notify: messages a day about decisions, 0 to 12 (0: the apps only)." },
      { name: "interval", type: "string", description: "notify: at least this long between two messages, 1m to 24h (30m, 2h)." },
      JSON_OPT("the queue (alta.decisions/0.1)"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "What waits", command: "alta decisions", server: true },
      { title: "One space only", command: "alta decisions --space acme", server: true },
      { title: "At most two messages a day", command: "alta decisions notify --per-day 2", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/decisions` },
  { verb: "alerts", usage: "alta alerts [--json] | mode <id> [--until <date>] | mode week | brief [--server <url>]",
    summary: "the owner's alert modes: agents always write in their channels; the mode of now says what alerts at once, what waits for the next brief, and what is there to be read",
    args: [
      { name: "mode|brief", required: false, description: "Absent: the mode of now, the next brief, and each message that left without a sound since the last one, with why. mode: choose a mode by hand. brief: receive now, in one message, what waits." },
      { name: "id", required: false, description: "mode: the mode's id, as `alta alerts` lists them (normal, deep-focus, holidays, offline, and those of ~/.config/alta/alerts.json); week: back to what the week says." },
    ],
    options: [
      { name: "until", type: "string", description: "mode: when it ends, a date and time to come (2027-01-10T08:00). Absent: until another one is chosen." },
      JSON_OPT("what the server says (alta-alerts-0.1 §6)"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "The mode of now, and what waits", command: "alta alerts", server: true },
      { title: "Deep focus, until changed", command: "alta alerts mode deep-focus", server: true },
      { title: "Back to the week", command: "alta alerts mode week", server: true },
      { title: "The brief now", command: "alta alerts brief", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/alerts` },
  { verb: "agreements", usage: "alta agreements list | give <space>/<chart> <flow> <step> --uses n --per 1d|7d|30d --until <date> | revoke <id> | pause | resume [--json] [--server <url>]",
    summary: "standing agreements: the owner's yes, given once, to one review of one flow of one instance, at most so many times per window and until a date; never past a payment, a sign-in or a new destination of data",
    args: [
      { name: "list|give|revoke|pause|resume", required: true, description: "list: each agreement, its space, its limits, how many times it answered in its window, when it ends, and whether the flow changed since (void). give: answer yes from now on to one review the flow's author marked agreeable (the server checks the flow as it is now). revoke: take one back. pause and resume: stop them all at once, or let them answer again." },
      { name: "space/chart", required: false, description: "give: the instance, <space>/<chart> (machine/<chart> for the machine scope)." },
      { name: "flow", required: false, description: "give: the flow's id." },
      { name: "step", required: false, description: "give: the review's step id." },
      { name: "id", required: false, description: "revoke: the agreement's id (alta agreements list)." },
    ],
    options: [
      { name: "uses", type: "string", description: "give: how many answers at most in a window, 1 to 20." },
      { name: "per", type: "string", description: "give: the window, 1d, 7d or 30d." },
      { name: "until", type: "string", description: "give: the end, a date (YYYY-MM-DD) or an ISO time, 90 days ahead at most." },
      JSON_OPT("the answer"), SERVER_OPTS[0],
    ],
    examples: [
      { title: "The agreements of this machine", command: "alta agreements list", server: true },
      { title: "Let the review of drafts go, three times a week, until the end of January", command: "alta agreements give acme/social-posts weekly-posts review-drafts --uses 3 --per 7d --until 2027-01-31", server: true },
      { title: "Stop them all", command: "alta agreements pause", server: true },
    ],
    docs: `${DOCS_URL}/reference/cli/agreements` },
  { verb: "runtime", usage: "alta runtime list [--json] | new <id> | test <id> [--live] [--json]",
    summary: "the runtimes agents run on: the adapters of the registry and what each can do, a skeleton adapter, the conformance charts against an adapter",
    args: [
      { name: "list|new|test", required: true, description: "list: the adapters of the registry, the level of each capability (native, assisted, none), what they provide, and whether each runtime's chart is installed on this machine (read from its release records, offline). new: write a skeleton adapter in runtimes/<id>/ of the current folder: its manifest with every capability none, adapter.mjs whose verbs answer \"not yet\" (describe and detect excepted), a test and its runtime chart; an id already taken is refused. test: run the conformance charts (hello, clock, drill) against an adapter: lint, required capabilities, degradation and binding on its manifest, and the expected result of each; with ALTA_SANDBOX=1, a temporary ALTA_USER_HOME and the fakes, its code too." },
      { name: "id", required: false, description: "new, test: the adapter's id, 2 to 32 lower-case letters, digits and dashes." },
    ],
    options: [JSON_OPT("the result (alta.runtimes/1, alta.runtime-test/1)"),
      { name: "live", type: "flag", description: "test: also drive the verbs on the runtime itself, through the server's dispatcher, in the home ALTA_USER_HOME names (required): each conformance chart's agents rendered, checked, located, their automations turned on and off, then removed. It writes to that runtime: a test machine, or the sandbox with the fakes." }],
    examples: [
      { title: "The runtimes this version knows", command: "alta runtime list" },
      { title: "For a script", command: "alta runtime list --json" },
      { title: "The conformance charts on an adapter", command: `alta runtime test ${RUNTIME_IDS[0]}` },
      { title: "A skeleton adapter", command: "alta runtime new my-runtime" },
      { title: "The skeleton is honest: every chart is blocked", command: "alta runtime test my-runtime" },
    ],
    docs: `${DOCS_URL}/reference/cli/runtime` },
  { verb: "publish", usage: "alta publish <dir> [--json]",
    summary: "dry run: checks the folder is committed and pushed, prints the pointer a charts repository keeps; sends nothing",
    args: [{ name: "dir", required: true, description: "A folder inside a git repository." }],
    options: [JSON_OPT("the result")],
    examples: [{ title: "What a folder still needs before it can be published", command: "alta publish my-agent" }],
    docs: `${DOCS_URL}/reference/cli/publish` },
  { verb: "schemas", usage: "alta schemas [--out <dir>] [--check]",
    summary: "writes the JSON Schemas (default docs/standards/schemas/)",
    args: [],
    options: [
      { name: "out", type: "string", default: "docs/standards/schemas/", description: "Where to write the schemas." },
      { name: "check", type: "flag", description: "Write nothing; exit 1 if a schema on disk is out of date." },
    ],
    examples: [{ title: "Write the schemas for your editor", command: "alta schemas --out schemas" }],
    docs: `${DOCS_URL}/reference/cli/schemas` },
  { verb: "telemetry", usage: "alta telemetry [on|off|status] [--json]",
    summary: "turns the anonymous usage counts on or off, or says whether they are sent; off until you answer, DO_NOT_TRACK=1 wins",
    args: [{ name: "action", required: false, description: "on, off or status (the default)." }],
    options: [JSON_OPT("the status (alta.telemetry-status/0.1)")],
    examples: [
      { title: "See whether anything is sent", command: "alta telemetry status", network: true },
      { title: "Turn it off", command: "alta telemetry off", network: true },
    ],
    docs: `${DOCS_URL}/reference/cli/telemetry` },
];

/** `alta mcp --author`: handled by the launcher (bin/alta.mjs) before this file; listed here for help and the docs. */
export const MCP_COMMAND: CommandSpec = {
  verb: "mcp", usage: "alta mcp --author --root <dir>",
  summary: "runs the author MCP server on stdio: an agent scaffolds, writes and lints content inside <dir>, nothing else",
  args: [],
  options: [
    { name: "author", type: "flag", description: "The author profile (the only one in this version)." },
    { name: "root", type: "string", description: "The only folder the agent can read and write (required; `.` for the current one)." },
  ],
  examples: [{ title: "Add it to Claude Code", command: "claude mcp add alta-author -- alta mcp --author --root ." }],
  docs: `${DOCS_URL}/reference/mcp/`,
};

/** `alta help --json`: the commands, the standards they read, the reserved verbs and the exit codes in one structure. */
export const HELP = {
  schema: "alta.help/1", version: SDK_VERSION, docs: DOCS_URL, commands: [...COMMANDS, MCP_COMMAND] as CommandSpec[],
  // The versions `alta lint` reads (an app's kinds too, once registered); the last of each list is the current one.
  get standards() { return KINDS.filter(k => k.schemas.length).map(k => ({ kind: k.kind, schemas: k.schemas, current: k.schemas[k.schemas.length - 1], ...(k.space && k.space !== "protocol" ? { space: k.space } : {}) })); },
  reserved: Object.keys(RESERVED_VERBS).filter(v => v !== "mcp"),
  exitCodes: [{ code: 0, meaning: "ok" }, { code: 1, meaning: "problems found" }, { code: 2, meaning: "bad usage" }, { code: 3, meaning: "not in this version" }],
};

const usageText = () => `alta ${SDK_VERSION}: package an agent once; it runs anywhere, and keeps running

${HELP.commands.filter(c => !c.space || c.space === "protocol").map(c => `  ${c.usage}${c.aliases ? `   (alias: ${c.aliases.join(", ")})` : ""}\n        ${c.summary}`).join("\n")}
${GROUPS.map(g => `  alta ${g.verb} <${g.commands.map(c => c.verb.split(" ")[1]).join("|")}> …\n        an app's commands (alta ${g.verb} help lists them)`).join("\n")}

A chart: a folder with chart.json (alta.chart/0.2). Values: what its owner chooses. A release: a chart installed here.
${HELP.reserved.length ? `Not in this version: ${HELP.reserved.join(", ")}. ` : ""}Exit codes: 0 ok, 1 problems, 2 usage, 3 not in this version.
One command, with its arguments, options and examples: alta help <command>.
Docs: ${DOCS_URL}`;

/** The help of one command (`alta help <command>`, `alta <command> --help`): its usage, arguments, options and examples. */
function commandHelp(spec: CommandSpec): string {
  const own = spec.options.filter(o => !o.space || o.space === "protocol" || o.space === spec.space);
  const lines = (title: string, rows: [string, string][]) => (rows.length ? [`\n${title}:`, ...rows.map(([name, text]) => `  ${name}\n        ${text}`)] : []);
  return [
    `${spec.usage}${spec.aliases ? `   (alias: ${spec.aliases.join(", ")})` : ""}`, `  ${spec.summary}`,
    ...lines("Arguments", spec.args.map(a => [a.name, a.description])),
    ...lines("Options", own.map(o => [`--${o.name}${o.type === "flag" ? "" : ` <${o.type}>`}`, `${o.description}${o.default ? ` Default: ${o.default}.` : ""}`])),
    ...lines("Examples", spec.examples.map(e => [e.command, e.title])),
    `\nDocs: ${spec.docs}`,
  ].join("\n");
}
const asksHelp = (argv: string[]) => argv.includes("--help") || argv.includes("-h");

/** Adds an app's option to `alta lint` (its scope reads it: `CheckOptions.options`). */
export function registerLintOption(o: CommandSpec["options"][number] & { space: Space }): void {
  const lint = COMMANDS.find(c => c.verb === "lint")!;
  if (lint.options.some(x => x.name === o.name)) return;
  lint.options.push(o);
}

/** The options an app adds to `alta lint`, as a usage fragment: shown by the app's own help, not by `alta help`. */
const lintOptionsOf = (space: Space): string => COMMANDS.find(c => c.verb === "lint")!.options.filter(o => o.space === space)
  .map(o => ` [--${o.name}${o.type === "flag" ? "" : ` <${o.type === "number" ? "n" : "file"}>`}]`).join("");

/** argv → positional arguments and options (`--name value`, `--name=value`, `--flag`). */
export function parseArgs(argv: string[], flags: string[]): { pos: string[]; opt: Record<string, string | true> } {
  const pos: string[] = [], opt: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { pos.push(a); continue; }
    // Split on the first `=` only: a value may hold `=` (`--bind=mind=claude`).
    const eq = a.indexOf("=");
    const k = eq < 0 ? a.slice(2) : a.slice(2, eq), v = eq < 0 ? undefined : a.slice(eq + 1);
    if (v !== undefined) opt[k] = v;
    else if (flags.includes(k)) opt[k] = true;
    else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) opt[k] = argv[++i];
    else opt[k] = true;
  }
  return { pos, opt };
}

/** The options of a command, from its spec: an unknown option, a value given to a flag or a missing value is an error. */
export function parseFor(spec: CommandSpec, argv: string[]): { pos: string[]; opt: Record<string, string | true> } | string {
  const flags = spec.options.filter(o => o.type === "flag").map(o => o.name);
  const r = parseArgs(argv, flags);
  for (const [k, v] of Object.entries(r.opt)) {
    const o = spec.options.find(x => x.name === k);
    if (!o) return `unknown option --${k} for alta ${spec.verb}${spec.options.length ? `; its options: ${spec.options.map(x => `--${x.name}`).join(", ")}` : ""}`;
    if (o.type === "flag" && v !== true) return `--${k} takes no value`;
    if (o.type !== "flag" && v === true) return `--${k} needs a value`;
  }
  return r;
}

const str = (v: string | true | undefined) => (typeof v === "string" ? v : undefined);

export async function main(argv: string[], io: IO = { out: s => process.stdout.write(s + "\n"), err: s => process.stderr.write(s + "\n"), cwd: process.cwd() }): Promise<number> {
  const [first, ...rest] = argv;
  // `alta help <command>`: the same as `alta <command> --help`.
  if (first === "help" && rest[0] === MCP_COMMAND.verb) { io.out(commandHelp(MCP_COMMAND)); return EXIT.ok; }   // the launcher runs it
  if (first === "help" && rest[0] && !rest[0].startsWith("-")) return main([rest[0], ...rest.slice(1).filter(a => !a.startsWith("-")), "--help"], io);
  if (!first || first === "help" || first === "--help" || first === "-h") { io.out(rest.includes("--json") ? JSON.stringify(HELP, null, 2) : usageText()); return EXIT.ok; }
  if (first === "version" || first === "--version") { io.out(SDK_VERSION); return EXIT.ok; }
  if (first === MCP_COMMAND.verb && asksHelp(rest)) { io.out(commandHelp(MCP_COMMAND)); return EXIT.ok; }
  if (RESERVED_VERBS[first]) { io.err(`alta ${first}: not in this version. ${RESERVED_VERBS[first]}`); return EXIT.notYet; }
  const verb = ALIASES[first] ?? first;
  const group = GROUPS.find(g => g.verb === verb);
  if (group) return runGroup(group, rest, io);
  const spec = COMMANDS.find(c => c.verb === verb);
  if (!spec) { io.err(`unknown command ${first}\n\n${usageText()}`); return EXIT.usage; }
  if (asksHelp(rest)) { io.out(commandHelp(spec)); return EXIT.ok; }
  const parsed = parseFor(spec, rest);
  if (typeof parsed === "string") { io.err(`${parsed}\nusage: ${spec.usage}`); return EXIT.usage; }
  const { pos, opt } = parsed;
  const at = (p: string) => resolve(io.cwd, p);
  const usage = () => { io.err(`usage: ${spec.usage}`); return EXIT.usage; };
  const timeout = str(opt.timeout) !== undefined ? Number(opt.timeout) : undefined;
  if (timeout !== undefined && !(Number.isFinite(timeout) && timeout > 0)) { io.err("--timeout: a number of seconds"); return EXIT.usage; }

  if (verb === "chart") {
    const [sub, dir] = pos;
    if (!dir || pos.length > 2) return usage();
    const only = (allowed: string[]) => { const bad = Object.keys(opt).filter(k => !allowed.includes(k)); if (bad.length) io.err(`alta chart ${sub}: --${bad[0]} is not one of its options (${allowed.map(a => `--${a}`).join(", ") || "none"})`); return !bad.length; };
    if (sub === "new") {
      if (!only(["kind", "id", "force"])) return EXIT.usage;
      const kind = str(opt.kind) ?? "agent";
      if (!(CHART_SCAFFOLD_KINDS as readonly string[]).includes(kind)) { io.err(`unknown chart kind ${kind}: ${CHART_SCAFFOLD_KINDS.join(", ")}`); return EXIT.usage; }
      return writeSkeleton(dir, str(opt.id), !!opt.force, io, id => chartScaffold(id, kind as ChartScaffoldKind), (d, id) => `(chart, id ${id})\nnext: edit the texts, then \`alta lint ${asFolder(d)}\`, then \`alta install ${asFolder(d)}\``);
    }
    if (sub === "inspect") { if (!only(["files", "file", "versions", "json"])) return EXIT.usage; return inspect(dir, { files: !!opt.files, file: str(opt.file), versions: !!opt.versions, json: !!opt.json }, io); }
    if (sub === "plan") { if (!only(["runtime", "values", "bind", "local-only", "host", "json"])) return EXIT.usage; return template(dir, { host: str(opt.host), values: str(opt.values), json: !!opt.json, bind: str(opt.bind), localOnly: !!opt["local-only"], runtime: str(opt.runtime) }, io); }
    if (sub === "drop") { if (!only([])) return EXIT.usage; return dropLocal(dir, io); }
    if (sub === "pin" || sub === "unpin") { if (!only(sub === "pin" ? ["reason", "server", "json"] : ["server", "json"])) return EXIT.usage; return pinRelease(dir, { pin: sub === "pin", reason: str(opt.reason), server: str(opt.server), json: !!opt.json }, io); }
    return usage();
  }

  if (verb === "lint") {
    // --repo: all the content of this repository (what `npm run check:content` runs in the build).
    const root = opt.repo ? repoRoot() : undefined;
    if (opt.repo && !root) { io.err("--repo: not in the Alta OS repository (set ALTA_ROOT)"); return EXIT.usage; }
    const paths = root ? REPO_CONTENT.map(d => join(root, d)).filter(p => existsSync(p)) : pos;
    const extra = Object.fromEntries(spec.options.filter(o => o.space && o.space !== "protocol").map(o => [o.name, str(opt[o.name])]));
    const r = await check(paths, { cwd: io.cwd, strict: !!opt.strict, options: extra });
    // --json is read by people's tools: each problem's guide is the page of its standard on the docs site.
    const pub = { ...r, files: r.files.map(f => ({ ...f, problems: f.problems.map(p => ({ ...p, guide: guideUrl(p.guide) })), warnings: f.warnings.map(p => ({ ...p, guide: guideUrl(p.guide) })) })) };
    io.out(opt.json ? JSON.stringify(pub, null, 2) : formatCheck(r));
    return r.ok ? EXIT.ok : EXIT.problems;
  }

  if (verb === "package") {
    const [dir] = pos;
    if (!dir) return usage();
    if (opt.public) {
      let doc: { privacy?: unknown } | undefined;
      doc = readChart(at(dir));
      if (doc && doc.privacy !== "shareable") {
        io.err(`not packaged: this chart is personal (privacy: "personal"${doc.privacy === undefined ? ", the default" : ""}); write "privacy": "shareable" in extensions["ai.altasystem.store"] of chart.json to package it for a public repository — see ${DOCS_URL}/charts/guides/share`);
        return EXIT.problems;
      }
    }
    const r = await check([dir], { cwd: io.cwd });
    if (!r.ok || !r.files.length) { io.err(r.files.length ? formatCheck(r) : `no chart or content file in ${dir}`); io.err("not packaged: fix the problems first"); return EXIT.problems; }
    let p;
    try { p = packDir(at(dir)); } catch (e) { io.err((e as Error).message); return EXIT.problems; }
    const out = at(str(opt.out) ?? `${basename(at(dir))}.alta.tar`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, p.archive);
    const result = { schema: "alta.pack/1", archive: out, bytes: p.archive.length, sha256: p.sha256, tree: p.tree, files: p.files, source: { git: "https://<your repository>", commit: "<full commit of the push>", sha256: p.tree } };
    io.out(opt.json ? JSON.stringify(result, null, 2) : [
      `packaged ${p.files.length} file${p.files.length === 1 ? "" : "s"} into ${out} (${p.archive.length} bytes)`,
      `  archive sha256: ${p.sha256}`,
      `  tree digest (the sha256 of the chart's pointer): ${p.tree}`,
      "  pointer, sources/<name>.json in a charts repository (the commit and the address come from `alta publish`):",
      ...JSON.stringify(result.source, null, 2).split("\n").map(l => `    ${l}`),
    ].join("\n"));
    return EXIT.ok;
  }

  if (verb === "template") {
    const [dir] = pos;
    if (!dir || pos.length > 1) return usage();
    return template(dir, { host: str(opt.host), values: str(opt.values), json: !!opt.json, bind: str(opt.bind), localOnly: !!opt["local-only"], runtime: str(opt.runtime), consent: !!opt.consent }, io);
  }

  if (verb === "runtime") {
    const [sub, id, ...more] = pos;
    if (more.length || (opt.live && sub !== "test")) return usage();
    if (sub === "list" && !id) return runtimeList({ json: !!opt.json }, io);
    if (sub === "new") { if (opt.json) return usage(); return runtimeNew(id, io); }
    if (sub === "test") return runtimeTest(id, { json: !!opt.json, live: !!opt.live }, io);
    return usage();
  }

  if (verb === "telemetry") {
    if (pos.length > 1) return usage();
    return telemetryCommand(pos[0], { json: !!opt.json }, io);
  }

  if (verb === "install" || verb === "upgrade" || verb === "uninstall") {
    const [id] = pos;
    if (!id || pos.length > 1) return usage();
    const o = { values: str(opt.values), yes: !!opt.yes, server: str(opt.server), timeout, space: str(opt.space), project: str(opt.project) };
    return verb === "uninstall" ? uninstall(id, o, io) : install(id, { ...o, upgrade: verb === "upgrade", replaceEdited: !!opt["replace-edited"], bind: str(opt.bind), localOnly: !!opt["local-only"], ...(verb === "install" ? { agent: str(opt.agent) } : {}) }, io);
  }

  if (verb === "rollback") {
    const [id, rev] = pos;
    if (!id || pos.length > 2) return usage();
    if (rev !== undefined && !/^[1-9]\d{0,5}$/.test(rev)) { io.err("revision: a whole number from 1 (alta status --history <chart>)"); return EXIT.usage; }
    return rollback(id, rev === undefined ? undefined : Number(rev), { yes: !!opt.yes, server: str(opt.server), timeout, replaceEdited: !!opt["replace-edited"], space: str(opt.space), project: str(opt.project) }, io);
  }

  if (verb === "status") {
    if (pos.length > 1) return usage();
    return status(pos[0], { json: !!opt.json, history: str(opt.history), todo: !!opt.todo, server: str(opt.server), space: str(opt.space) }, io);
  }

  if (verb === "repo") {
    const [sub, ...words] = pos;
    if (sub === "sign") { if (words.length !== 1) return usage(); return repoSign(words[0], { key: str(opt.key), out: str(opt.out) }, io); }
    return repo(sub, words, {
      json: !!opt.json, key: str(opt.key), insecureUnsigned: !!opt["insecure-unsigned"],
      out: str(opt.out), archives: str(opt.archives), checkouts: str(opt.checkouts), commit: str(opt.commit), previous: str(opt.previous),
      locality: str(opt.locality), kind: str(opt.kind), tier: str(opt.tier), free: !!opt.free, fits: !!opt.fits, repo: str(opt.repo),
    }, io);
  }

  if (verb === "search") {
    return search(pos, { locality: str(opt.locality), kind: str(opt.kind), tier: str(opt.tier), free: !!opt.free, fits: !!opt.fits, repo: str(opt.repo), json: !!opt.json }, io);
  }

  if (verb === "pull") {
    if (pos.length !== 1) return usage();
    return pull(pos[0], { repo: str(opt.repo), json: !!opt.json }, io);
  }

  if (verb === "verify") {
    if (pos.length !== 1) return usage();
    return verify(pos[0], { attestation: str(opt.attestation), key: str(opt.key), repo: str(opt.repo), json: !!opt.json }, io);
  }

  if (verb === "attest") {
    if (pos.length !== 1) return usage();
    return attest(pos[0], { key: str(opt.key), type: str(opt.type), audit: str(opt.audit), tier: str(opt.tier), out: str(opt.out), json: !!opt.json }, io);
  }

  if (verb === "repairs") {
    const [sub, ...words] = pos;
    return repairs(sub, words, { json: !!opt.json, server: str(opt.server) }, io);
  }

  if (verb === "space") {
    return spaceCommand(pos, { json: !!opt.json, server: str(opt.server), title: str(opt.title), yes: !!opt.yes, provider: str(opt.provider), for: str(opt.for) }, io);
  }

  if (verb === "system") {
    return systemCommand(pos, { json: !!opt.json, server: str(opt.server), yes: !!opt.yes }, io);
  }

  if (verb === "project") {
    // `ask`: the owner's yes is typed on a terminal, or --yes; no terminal, no question.
    const tty = !!process.stdin.isTTY && !!process.stdout.isTTY;
    const ask = tty ? async (q: string) => {
      const { createInterface } = await import("node:readline/promises");
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      try { return await rl.question(q); } catch { return ""; } finally { rl.close(); }
    } : undefined;
    return projectCommand(pos, { json: !!opt.json, server: str(opt.server), space: str(opt.space), title: str(opt.title), path: str(opt.path), yes: !!opt.yes, file: str(opt.file), tool: str(opt.tool), ask }, io);
  }

  if (verb === "alerts") return alerts(pos, { json: !!opt.json, server: str(opt.server), until: str(opt.until) }, io);
  if (verb === "decisions") {
    return decisions(pos, { json: !!opt.json, server: str(opt.server), space: str(opt.space), perDay: str(opt["per-day"]), interval: str(opt.interval) }, io);
  }

  if (verb === "agreements") {
    const [sub, ...words] = pos;
    return agreements(sub, words, { json: !!opt.json, server: str(opt.server), uses: str(opt.uses), per: str(opt.per), until: str(opt.until) }, io);
  }

  if (verb === "flow") {
    const [sub, ...words] = pos;
    return flow(sub, words, { space: str(opt.space), json: !!opt.json, server: str(opt.server), title: str(opt.title), engine: str(opt.engine), watch: !!opt.watch, text: str(opt.text), files: !!opt.files, pick: str(opt.pick), yes: !!opt.yes }, io);
  }

  if (verb === "knowledge") {
    const [sub, ...words] = pos;
    // The owner's confirmation is typed on a terminal: no terminal, no question (a script cannot confirm).
    const tty = !!process.stdin.isTTY && !!process.stdout.isTTY;
    const ask = tty ? async (q: string) => {
      const { createInterface } = await import("node:readline/promises");
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      try { return await rl.question(q); } catch { return ""; } finally { rl.close(); }
    } : undefined;
    return knowledge(sub, words, { json: !!opt.json, server: str(opt.server), from: str(opt.from), ask }, io);
  }

  if (verb === "publish") {
    const [dir] = pos;
    if (!dir) { io.err("usage: alta publish <dir>   (a dry run: nothing is sent)"); return EXIT.usage; }
    const r = await publish(dir, { cwd: io.cwd });
    io.out(opt.json ? JSON.stringify(r, null, 2) : formatPublish(r));
    return r.ok ? EXIT.ok : EXIT.problems;
  }

  // schemas
  const root = repoRoot();
  const out = str(opt.out) ? at(str(opt.out)!) : root ? join(root, "docs", "standards", "schemas") : undefined;
  if (!out) { io.err("give --out <dir>"); return EXIT.usage; }
  const stale: string[] = [];
  for (const [name, s] of Object.entries(SCHEMAS)) {
    const file = join(out, `${name}.schema.json`), body = JSON.stringify(s, null, 2) + "\n";
    if (opt.check) { if (!existsSync(file) || readFileSync(file, "utf8") !== body) stale.push(file); continue; }
    mkdirSync(out, { recursive: true });
    writeFileSync(file, body);
  }
  if (opt.check) { io.out(stale.length ? `stale: ${stale.join(", ")} (run alta schemas)` : "schemas up to date"); return stale.length ? EXIT.problems : EXIT.ok; }
  io.out(`wrote ${Object.keys(SCHEMAS).length} schemas to ${out}`);
  return EXIT.ok;
}

/** `alta <group> <command> …`: an app's command, parsed by its spec. */
async function runGroup(g: CommandGroup, argv: string[], io: IO): Promise<number> {
  const [sub, ...rest] = argv;
  const lintOpts = lintOptionsOf(g.space);
  const usage = `usage: alta ${g.verb} <${g.commands.map(c => c.verb.split(" ")[1]).join("|")}> …\n${g.commands.map(c => `  ${c.usage}\n        ${c.summary}`).join("\n")}${lintOpts ? `\n  alta lint [path…]${lintOpts}\n        the options this app adds to alta lint` : ""}`;
  if (!sub || sub === "help" || sub === "--help") { (sub ? io.out : io.err)(usage); return sub ? EXIT.ok : EXIT.usage; }
  const spec = g.commands.find(c => c.verb === `${g.verb} ${sub}`);
  if (!spec) { io.err(`unknown command alta ${g.verb} ${sub}\n${usage}`); return EXIT.usage; }
  if (asksHelp(rest)) { io.out(commandHelp(spec)); return EXIT.ok; }
  const parsed = parseFor(spec, rest);
  if (typeof parsed === "string") { io.err(`${parsed}\nusage: ${spec.usage}`); return EXIT.usage; }
  return g.run(spec, parsed.pos, parsed.opt, io);
}

/** Writes a skeleton into a folder (alta chart new, and an app's own skeletons): the id is the folder's name unless
 *  given; files already there are kept unless `force`. `said` is what follows the list of files written. */
/** A folder as `alta install` takes it: a bare name gets "./" (a bare name is a chart id there). */
const asFolder = (d: string) => (/^(\/|\.{1,2}(\/|$)|~)/.test(d) ? d : `./${d}`);

export function writeSkeleton(dir: string, given: string | undefined, force: boolean, io: IO, make: (id: string) => ScaffoldFile[], said: (dir: string, id: string) => string): number {
  const at = (p: string) => resolve(io.cwd, p);
  const id = given ?? basename(at(dir)).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^[^a-z]+/, "").slice(0, 32);
  if (!ID_RE.test(id)) { io.err(`the id "${id}" is malformed: give one with --id (lower case letters, digits and dashes, 2 to 32 characters, starting with a letter)`); return EXIT.usage; }
  let files;
  try { files = make(id); } catch (e) { io.err((e as Error).message); return EXIT.usage; }
  const taken = files.filter(f => existsSync(join(at(dir), f.path)));
  if (taken.length && !force) { io.err(`not overwriting ${taken.map(f => join(dir, f.path)).join(", ")} (use --force)`); return EXIT.problems; }
  for (const f of files) { mkdirSync(dirname(join(at(dir), f.path)), { recursive: true }); writeFileSync(join(at(dir), f.path), f.content); }
  io.out(`created ${files.map(f => join(dir, f.path)).join(", ")} ${said(dir, id)}`);
  return EXIT.ok;
}
