#!/usr/bin/env node
// The CLI reference (DOCS-V2 §4.6): reference/cli/index.md and one page per command, from `alta help --json` (the same
// structure prints `alta help`). The protocol's commands are in the global space; an app's command group (`alta world
// …`, `space: "world"`) and the options it adds to `alta lint` are in its own space (docs-world/reference/cli/). Each example is replayed with the real `alta`, in order, in a temporary folder, and
// the page prints its real output (paths of that folder written relative). English text, French frame. The French
// frame of the global space addresses nobody (no "tu", no "vous": instructions in the infinitive), as its tone says
// (sites.mjs); only a sentence written for the World space alone (noOut) keeps the game's "tu".
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { front, shortDescription, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL } from "./sites.mjs";
import { alta } from "./gen-quickstart.mjs";

const T = {
  en: {
    lead: "Every command of `alta`, as `alta help --json` describes it.", usage: "Usage", args: "Arguments", options: "Options", examples: "Examples",
    exit: "Exit codes", see: "See also", name: "Name", type: "Type", def: "Default", desc: "Description", req: "required", opt: "optional", out: "Output",
    install: "[Install it](/start/install), then run `alta help`. `alta help <command>` (or `alta <command> --help`) prints one command with its arguments, options and examples; `alta help --json` prints them all, for an agent or a script.",
    cmd: "Command", what: "What it does", reserved: "Reserved for a later version (they exit with code 3):", standards: "Standards it reads", kind: "Kind", current: "Current", all: "Accepted",
    noOut: "Starts a server and prints the address to open; stop it with Ctrl+C. The [quickstart](/quickstart) shows it.",
    noServer: "Talks to the machine's server and prints what it answers.",
    noServerPlan: "Talks to the machine's server: it prints the plan and changes nothing without `--yes`; with it, the changes are run and printed.",
    noServerRead: "Reads the machine's state document from its server (GET /api/system), with the time it was computed; it changes nothing.",
    noServerFlow: "Talks to the machine's server (its flows API, /api/flows/…): it prints what the server answers.",
    noNet: "Reaches the repository's address: it prints what it fetched and checked.",
    noFiles: "Reads the files and the keys named, on this machine; nothing is sent.",
    noRepoAdd: "Records the address and the key on this machine; `alta repo update` then fetches the index.",
    noRecords: "Reads this machine's records of the release, without the server.",
    noDrop: "Needs a chart installed from a folder: it moves the copy to the archive and prints where.",
    noTelemetry: "Reads or writes the choice kept on this machine; nothing is sent.",
    sdk: f => `The same from TypeScript, with <code>${f}</code> from <code>@altasystem/sdk</code>; run it with <code>node example.mjs</code>.`,
    codes: { 0: "ok", 1: "problems found", 2: "bad usage", 3: "not in this version" }, mcp: "The author MCP server: [MCP setup](/reference/mcp/setup).", note: "",
    group: links => `An app's commands, in its own docs: ${links}.`,
    worldLead: "The commands of `alta` that author and preview Alta World content: `alta world new`, `alta world dev` and `alta world template`. The other commands, and `alta lint` itself, are in the [CLI reference](" + DOCS_URL + "/reference/cli/).",
    lintOpts: "Options World adds to `alta lint`", lintLead: "`alta lint` checks Alta World's files too (it dispatches by `schema`), with these options:",
  },
  fr: {
    lead: "Chaque commande de `alta`, telle que `alta help --json` la décrit.", usage: "Usage", args: "Arguments", options: "Options", examples: "Exemples",
    exit: "Codes de sortie", see: "Voir aussi", name: "Nom", type: "Type", def: "Défaut", desc: "Description", req: "requis", opt: "facultatif", out: "Sortie",
    install: "[L'installer](/fr/start/install), puis lancer `alta help`. `alta help <commande>` (ou `alta <commande> --help`) affiche une commande avec ses arguments, ses options et ses exemples ; `alta help --json` les affiche toutes, pour un agent ou un script.",
    cmd: "Commande", what: "Ce qu'elle fait", reserved: "Réservées pour une version suivante (elles sortent avec le code 3) :", standards: "Standards lus", kind: "Sorte", current: "Actuel", all: "Acceptés",
    noOut: "Démarre un serveur et affiche l'adresse à ouvrir ; arrête-le avec Ctrl+C. Le [démarrage rapide](/fr/quickstart) le montre.",
    noServer: "Parle au serveur de la machine et affiche ce qu'il répond.",
    noServerPlan: "Parle au serveur de la machine : affiche le plan et ne change rien sans `--yes` ; avec, les changements sont lancés et affichés.",
    noServerRead: "Lit le document d'état de la machine sur son serveur (GET /api/system), avec l'heure où il a été calculé ; ne change rien.",
    noServerFlow: "Parle au serveur de la machine (son API des flows, /api/flows/…) : affiche ce que le serveur répond.",
    noNet: "Contacte l'adresse du dépôt : affiche ce qui a été récupéré et vérifié.",
    noFiles: "Lit les fichiers et les clés nommés, sur cette machine ; rien n'est envoyé.",
    noRepoAdd: "Note l'adresse et la clé sur cette machine ; `alta repo update` récupère ensuite l'index.",
    noRecords: "Lit les traces de la release gardées sur cette machine, sans le serveur.",
    noDrop: "Demande un chart installé depuis un dossier : déplace la copie dans l'archive et affiche où.",
    noTelemetry: "Lit ou écrit le choix gardé sur cette machine ; rien n'est envoyé.",
    sdk: f => `La même chose en TypeScript, avec <code>${f}</code> de <code>@altasystem/sdk</code> ; à lancer avec <code>node example.mjs</code>.`,
    codes: { 0: "ok", 1: "problèmes trouvés", 2: "mauvais usage", 3: "pas dans cette version" }, mcp: "Le serveur MCP auteur : [installation du MCP](/fr/reference/mcp/setup).",
    note: "Les descriptions et les sorties sont en anglais, comme la CLI.",
    group: links => `Les commandes d'une app, dans sa propre doc : ${links}.`,
    worldLead: "Les commandes de `alta` qui écrivent et prévisualisent du contenu d'Alta World : `alta world new`, `alta world dev` et `alta world template`. Les autres commandes, et `alta lint` lui-même, sont dans la [référence de la CLI](" + DOCS_URL + "/fr/reference/cli/).",
    lintOpts: "Options qu'ajoute World à `alta lint`", lintLead: "`alta lint` vérifie aussi les fichiers d'Alta World (il choisit par `schema`), avec ces options :",
  },
};

const SEE = { "world new": ["/quickstart", `${DOCS_URL}/reference/cli/lint`], "world dev": ["/quickstart", `${DOCS_URL}/reference/cli/lint`], "world template": [`${DOCS_URL}/reference/cli/template`, "/concepts/from-chart-to-quests"],
  lint: ["/reference/errors", "/recipes/ci-github-actions"], chart: ["/reference/cli/lint", "/reference/cli/template"], template: ["/reference/cli/install", "/reference/cli/lint"], install: ["/reference/cli/template", "/reference/cli/status"], upgrade: ["/reference/cli/install", "/reference/cli/status"], uninstall: ["/reference/cli/install", "/reference/cli/status"], status: ["/reference/cli/install"], repo: ["/marketplace/add-a-repository", "/marketplace/run-a-repository", "/reference/cli/search", "/reference/cli/pull"],
  search: ["/marketplace/find-and-install", "/reference/cli/pull", "/reference/cli/repo"], pull: ["/marketplace/find-and-install", "/reference/cli/install", "/reference/cli/search"], package: ["/marketplace/publish", "/recipes/chart-digest"],
  flow: ["/charts/guides/ship-flows"],
  publish: ["/marketplace/publish", "/marketplace/review", "/recipes/pin-commit"], schemas: ["/recipes/editor-schemas"], runtime: ["/runtimes/", "/runtimes/write-an-adapter", "/runtimes/reference"] };
const SEE_TEXT = { "/quickstart": ["Quickstart", "Démarrage rapide"], "/reference/cli/lint": ["alta lint", "alta lint"], [`${DOCS_URL}/reference/cli/lint`]: ["alta lint", "alta lint"], [`${DOCS_URL}/reference/cli/template`]: ["alta template", "alta template"], "/concepts/from-chart-to-quests": ["How the game renders a chart", "Comment le jeu montre un chart"], "/reference/cli/template": ["alta template", "alta template"], "/reference/cli/install": ["alta install", "alta install"], "/reference/cli/status": ["alta status", "alta status"], "/reference/cli/search": ["alta search", "alta search"], "/reference/cli/pull": ["alta pull", "alta pull"], "/reference/cli/repo": ["alta repo", "alta repo"], "/reference/errors": ["Errors", "Erreurs"],
  "/recipes/ci-github-actions": ["Check a repository in GitHub Actions", "Vérifier un dépôt dans GitHub Actions"], "/marketplace/publish": ["Publish a chart", "Publier un chart"], "/marketplace/review": ["How charts are reviewed", "Comment les charts sont relus"], "/marketplace/find-and-install": ["Find and install a chart", "Trouver et installer un chart"], "/marketplace/add-a-repository": ["Add a repository", "Ajouter un dépôt"], "/marketplace/run-a-repository": ["Run a charts repository", "Tenir un dépôt de charts"],
  "/recipes/chart-digest": ["Compute a chart's digest", "Calculer l'empreinte d'un chart"], "/recipes/pin-commit": ["Pin a commit and fill source", "Épingler un commit et remplir source"],
  "/recipes/editor-schemas": ["Get autocomplete in an editor", "Autocomplétion dans un éditeur"],
  "/charts/guides/ship-flows": ["Ship flows and triggers", "Livrer des flows et des déclencheurs"],
  "/runtimes/": ["Runtimes", "Runtimes"], "/runtimes/write-an-adapter": ["Write an adapter", "Écrire un adaptateur"], "/runtimes/reference": ["Adapter reference", "La référence alta.runtime/0.1"] };

/** What an example that is not replayed says in place of its output: the key of a sentence of T. The first line that fits. */
const NOTES = [
  [/^alta chart drop /, "noDrop"], [/^alta status --history /, "noRecords"], [/^alta repo add /, "noRepoAdd"],
  [/^alta (verify|attest) /, "noFiles"], [/^alta telemetry /, "noTelemetry"], [/^alta (repo update|pull) /, "noNet"],
  [/^alta flow /, "noServerFlow"], [/^alta (status|space list)\b/, "noServerRead"],
  [/^alta (install|upgrade|rollback|uninstall|space remove|system bind|project remove) /, "noServerPlan"],
  [/^alta world dev /, "noOut"], [/./, "noServer"],
];
const noteOf = (t, e) => t[NOTES.find(([re]) => re.test(e.command))[1]].replace(/`([^`]+)`/g, "<code>$1</code>");

/** A text in a cell of a table: its pipes escaped; a placeholder (`<id>`), with the path or the name around it, as code. */
const cell = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ").split(/(`[^`]*`)/).map((x, i) => (i % 2 ? x : x.replace(/(?:[\w~./@:-]*<[^>\s][^>]*>)+(?:[\w~./@:-]*[\w/])?/g, m => `\`${m}\``))).join("");
/** A command's page name: `world new` -> `world-new`. */
const slug = c => c.verb.replace(/ /g, "-");
/** The commands whose page is in the CLI reference of the global space (the author MCP has its own section). */
const own = (help, c) => c.docs === `${help.docs}/reference/cli/${c.verb}`;
/** The commands of an app's group, whose page is in that app's space. */
const ofSpace = (help, c, space) => c.space === space && c.docs === `${help.docs}/${space}/reference/cli/${slug(c)}`;
/** A spec as a space shows it: the global space leaves out the options an app adds. */
const inSpace = (c, space) => ({ ...c, options: c.options.filter(o => (o.space ?? c.space ?? "protocol") === space) });

/** Replays every example of the commands, in order, in one temporary folder; returns their outputs by command line. */
export function replay(help) {
  const dir = mkdtempSync(join(tmpdir(), "alta-cli-"));
  const real = realpathSync(dir);
  // The examples read a home (the releases, the pulled charts): the temporary folder's, empty.
  const home = process.env.ALTA_USER_HOME;
  process.env.ALTA_USER_HOME = dir;
  try {
    const outs = {};
    for (const c of help.commands.filter(c => own(help, c) || ofSpace(help, c, "world"))) for (const e of c.examples) {
      if (e.server || e.network || /^alta (world dev \S+$|chart drop )/.test(e.command)) continue; // a server, a repository or an installed chart: not replayed
      const r = alta(e.command.split(" ").slice(1), dir);
      outs[e.command] = { code: r.code, out: r.out.split(real + "/").join("").split(dir + "/").join("").replace(/\/(private\/)?(var\/folders|tmp)\/[^\s]+/g, "<temporary folder>").replace(/\n+$/, "") };
    }
    return outs;
  } finally {
    if (home === undefined) delete process.env.ALTA_USER_HOME; else process.env.ALTA_USER_HOME = home;
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The SDK function that does what a command does, with its runnable example (examples/sdk) and its real output. */
const SDK = { chart: "scaffold", lint: "validate", package: "pack", schemas: "schemas", "world new": "world/scaffold" };

/** A command's page description: the command and its summary, cut at the end of a clause when the whole is longer
 *  than a description may be (shortDescription, lib.mjs). The page's lead keeps the whole summary. */
export const describe = c => shortDescription(`alta ${c.verb}: ${c.summary.replace(/"/g, "'")}.`, `alta ${c.verb}: `.length + 40);

/** One command, as a reference page in two columns: what it takes on the left (usage, arguments, options, exit codes),
 *  a sticky dark panel on the right with its examples in tabs: CLI, JSON (the --json examples), TypeScript SDK. */
function commandPage(help, c, outs, lang) {
  const t = T[lang], p = lang === "fr" ? "/fr" : "";
  const out = [front({ title: `alta ${c.verb}`, type: "reference", split: true, aside: false, outline: [2, 2], description: describe(c) }),
    `# \`alta ${c.verb}\`\n`, `${cell(c.summary[0].toUpperCase() + c.summary.slice(1))}.\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  out.push('<div class="alta-api">', '<div class="alta-api-text">\n');
  out.push(`## ${t.usage} {#usage}\n`, '<div class="alta-usage">\n', "```text", c.usage, "```\n", "</div>\n");
  if (c.args.length) out.push(`## ${t.args} {#arguments}\n`, '<div class="alta-params">\n', `| ${t.name} | | ${t.desc} |`, "|---|---|---|",
    ...c.args.map(a => `| \`${cell(a.name)}\` | ${a.required ? `**${t.req}**` : `*${t.opt}*`} | ${cell(a.description)} |`), "", "</div>\n");
  if (c.options.length) out.push(`## ${t.options} {#options}\n`, '<div class="alta-params">\n', `| ${t.name} | ${t.type} | ${t.def} | ${t.desc} |`, "|---|---|---|---|",
    ...c.options.map(o => `| \`--${o.name}\` | *${o.type}* | ${o.default !== undefined ? `*${t.def}: ${/[<>]/.test(o.default) ? `\`${o.default}\`` : cell(o.default)}*` : ""} | ${cell(o.description)} |`), "", "</div>\n");
  out.push(`## ${t.exit} {#exit-codes}\n`, '<div class="alta-params is-compact">\n', `| ${t.name} | ${t.desc} |`, "|---|---|", ...help.exitCodes.map(x => `| \`${x.code}\` | ${t.codes[x.code] ?? x.meaning} |`), "", "</div>\n");
  out.push("</div>", '<div class="alta-api-code">\n');
  out.push(`## ${t.examples} {#examples}\n`);
  const example = e => {
    const r = outs[e.command], lines = [`<p class="alta-api-caption">${e.title}</p>\n`, "```sh [Terminal]", e.command, "```\n"];
    if (r) lines.push(`\`\`\`${/^[{[]/.test(r.out) ? "json" : "text"} [${t.out}${r.code ? ` · exit ${r.code}` : ""}]`, r.out || "(nothing)", "```\n");
    else lines.push(`<p class="alta-api-caption is-note">${noteOf(t, e)}</p>\n`);
    return lines;
  };
  const json = c.examples.filter(e => / --json\b/.test(e.command)), cli = c.examples.filter(e => !json.includes(e));
  const sdk = SDK[c.verb], sdkName = sdk?.replace(/^world\//, "");
  out.push("<ToolTabs>", "<template #cli>\n", ...cli.flatMap(example), "</template>");
  if (json.length) out.push("<template #json>\n", ...json.flatMap(example), "</template>");
  if (sdk) out.push("<template #sdk>\n", `<p class="alta-api-caption">${t.sdk(sdkName).replace("@altasystem/sdk<", sdk.startsWith("world/") ? "@altasystem/sdk/world<" : "@altasystem/sdk<")}</p>\n`, `<!-- example: examples/sdk/${sdk}.mjs -->`, "```js [example.mjs]", "(drawn from the example)", "```\n",
    `<!-- example: docs-site/.generated/sdk/${sdk}.txt -->`, `\`\`\`text [${t.out}]`, "(drawn from the run)", "```\n", "</template>");
  out.push("</ToolTabs>\n", "</div>", "</div>\n");
  const see = SEE[c.verb] ?? [];
  const links = see.map(l => `- [${SEE_TEXT[l][lang === "fr" ? 1 : 0]}](${l.startsWith(DOCS_URL) ? `${DOCS_URL}${p}${l.slice(DOCS_URL.length)}` : `${p}${l}`})`);
  if (sdk) links.push(`- [\`${sdkName}\` (SDK)](${p}/reference/sdk/${sdkName})`);
  if (links.length) out.push(`## ${t.see}\n`, ...links, "");
  return out.join("\n");
}

function indexPage(help, lang) {
  const t = T[lang], p = lang === "fr" ? "/fr" : "";
  const out = [front({ title: "CLI", type: "index" }), `# ${lang === "fr" ? "La commande" : "The"} \`alta\`${lang === "fr" ? "" : " command"}\n`, `${t.install}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  out.push(`| ${t.cmd} | ${t.what} |`, "|---|---|");
  for (const c of help.commands.filter(c => !c.space || c.space === "protocol")) out.push(own(help, c) ? `| [\`alta ${c.verb}\`](${p}/reference/cli/${c.verb}) | ${cell(c.summary)} |` : `| \`alta ${c.verb}\` | ${t.mcp} |`);
  // One row for every app's group, which names no product: the group's id links to the app's own docs.
  const groups = [...new Set(help.commands.filter(c => c.space && c.space !== "protocol").map(c => c.verb.split(" ")[0]))];
  if (groups.length) out.push(`| \`alta <app> …\` | ${t.group(groups.map(g => `[/${g}/](/${g}${lang === "fr" ? "/fr" : ""}/reference/cli/)`).join(", "))} |`);
  out.push("", `**${t.exit}:** ${help.exitCodes.map(x => `\`${x.code}\` ${t.codes[x.code] ?? x.meaning}`).join(" · ")}\n`.replace(":**", lang === "fr" ? " :**" : ":**"));
  if (help.reserved.length) out.push(`${t.reserved} ${help.reserved.map(r => `\`alta ${r}\``).join(", ")}.\n`);
  out.push(`## ${t.standards} {#standards}\n`, `| ${t.kind} | ${t.current} | ${t.all} |`, "|---|---|---|", ...help.standards.filter(s => !s.space).map(s => `| ${s.kind} | \`${s.current}\` | ${s.schemas.map(x => `\`${x}\``).join(", ")} |`), "");
  return out.join("\n");
}

/** The index of an app's commands, in its space: the commands, the options it adds to `alta lint`, the standards it reads. */
function spaceIndex(help, space, lang) {
  const t = T[lang], p = lang === "fr" ? "/fr" : "";
  const out = [front({ title: "CLI", type: "index" }), `# ${lang === "fr" ? "Les commandes" : "The commands"} \`alta ${space}\`\n`, `${t.worldLead}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  out.push(`| ${t.cmd} | ${t.what} |`, "|---|---|", ...help.commands.filter(c => ofSpace(help, c, space)).map(c => `| [\`alta ${c.verb}\`](${p}/reference/cli/${slug(c)}) | ${cell(c.summary)} |`), "");
  const lint = help.commands.find(c => c.verb === "lint");
  const opts = lint.options.filter(o => o.space === space);
  if (opts.length) out.push(`## ${t.lintOpts} {#lint}\n`, `${t.lintLead}\n`, '<div class="alta-params">\n', `| ${t.name} | ${t.type} | ${t.def} | ${t.desc} |`, "|---|---|---|---|",
    ...opts.map(o => `| \`--${o.name}\` | *${o.type}* | ${o.default !== undefined ? `*${t.def}: ${cell(o.default)}*` : ""} | ${cell(o.description)} |`), "", "</div>\n");
  out.push(`## ${t.standards} {#standards}\n`, `| ${t.kind} | ${t.current} | ${t.all} |`, "|---|---|---|", ...help.standards.filter(s => s.space === space).map(s => `| ${s.kind} | \`${s.current}\` | ${s.schemas.map(x => `\`${x}\``).join(", ")} |`), "");
  return out.join("\n");
}

export function generate() {
  const r = alta(["help", "--json"], process.cwd());
  if (r.code) throw new Error(r.out);
  const help = JSON.parse(r.out);
  const outs = replay(help);
  const files = {}, world = {};
  for (const lang of ["en", "fr"]) {
    const at = lang === "fr" ? "fr/" : "";
    files[`${at}reference/cli/index.md`] = indexPage(help, lang);
    for (const c of help.commands.filter(c => own(help, c))) files[`${at}reference/cli/${c.verb}.md`] = commandPage(help, inSpace(c, "protocol"), outs, lang);
    world[`${at}reference/cli/index.md`] = spaceIndex(help, "world", lang);
    for (const c of help.commands.filter(c => ofSpace(help, c, "world"))) world[`${at}reference/cli/${slug(c)}.md`] = commandPage(help, inSpace(c, "world"), outs, lang);
  }
  return { files, world };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { files, world } = generate();
  writeOrCheck(files, process.argv.includes("--check"), "cli");
  writeOrCheck(world, process.argv.includes("--check"), "cli (World docs)", WORLD_SITE);
}
