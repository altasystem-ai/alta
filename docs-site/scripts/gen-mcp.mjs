#!/usr/bin/env node
// The tools of the author MCP (DOCS-V2 §4.8), from the server's own tool list (name, title, description, inputSchema,
// annotations, space) as `tools/list` returns it. The server serves both spaces: the protocol's tools on
// reference/mcp/tools.md of the global space, Alta World's (`world_…`) on reference/mcp/tools.md of the World space;
// each page says so. A few calls are replayed against the real tools in a temporary root, and the page prints what
// the agent gets back (the text part). English text, French frame.
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ROOT, front, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL } from "./sites.mjs";
import { bundle } from "./load.mjs";

/** Calls replayed, in order, in one root: each shows the arguments an agent sends and the text it gets back. */
export const CALLS = [
  { tool: "scaffold", args: { id: "my-agent" } },
  { tool: "world_scaffold", args: { genre: "quest-pack", id: "my-pack" } },
  { tool: "executors", args: { id: "channel.connect" } },
  { tool: "step", args: { steps: [{ id: "connect", kind: "action", title: { en: "Connect Telegram", fr: "Branche Telegram" }, inputs: [{ id: "token", kind: "secret", label: { en: "Bot token", fr: "Jeton du bot" } }], run: { do: "channel.connect", args: { channel: "telegram", token: { input: "tokn" } } }, check: { type: "channel", id: "telegram" } }] } },
  { tool: "check", args: { path: "my-agent" } },
];

const T = {
  en: {
    title: "Tools of the author MCP", lead: "Every tool the author server offers, as it lists them to an agent (`tools/list`). The server works inside one folder, its root: it never runs a command, never opens the network and never writes outside the root.",
    note: "", glance: "At a glance", tool: "Tool", what: "What it does", acts: "Effect", ro: "reads only", writes: "writes in the root", args: "Arguments", name: "Name", type: "Type", req: "Required", desc: "Description",
    yes: "yes", no: "no", none: "No argument.", call: "Example", sent: "The agent sends", got: "It gets back", setup: "Set it up: [Setup](/reference/mcp/setup).",
    split: "The server also serves the tools of the app `alta.world` (`world_genres`, `world_scaffold`): they are on [their own page](/world/reference/mcp/tools).",
    worldTitle: "Alta World tools of the author MCP", worldLead: "The tools the author server offers for Alta World's content (`world_…`), as it lists them to an agent (`tools/list`). The same server serves the protocol's tools (scaffold a chart, read, write, check, pack): they are on the [tools page](" + DOCS_URL + "/reference/mcp/tools) of the global docs, with how to set it up.",
  },
  fr: {
    title: "Outils du MCP auteur", lead: "Chaque outil du serveur auteur, tel qu'il les liste à un agent (`tools/list`). Le serveur travaille dans un seul dossier, sa racine : il ne lance jamais de commande, n'ouvre jamais le réseau et n'écrit jamais hors de la racine.",
    note: "Les descriptions et les réponses sont en anglais, comme le serveur.", glance: "En un coup d'œil", tool: "Outil", what: "Ce qu'il fait", acts: "Effet", ro: "lit seulement", writes: "écrit dans la racine",
    args: "Arguments", name: "Nom", type: "Type", req: "Requis", desc: "Description", yes: "oui", no: "non", none: "Aucun argument.", call: "Exemple", sent: "L'agent envoie", got: "Il reçoit",
    setup: "Pour le brancher : [Installation](/fr/reference/mcp/setup).",
    split: "Le serveur sert aussi les outils de l'app `alta.world` (`world_genres`, `world_scaffold`) : ils sont sur [leur propre page](/world/fr/reference/mcp/tools).",
    worldTitle: "Outils Alta World du MCP auteur", worldLead: "Les outils du serveur auteur pour le contenu d'Alta World (`world_…`), tels qu'il les liste à un agent (`tools/list`). Le même serveur sert les outils du protocole (créer un chart, lire, écrire, vérifier, empaqueter) : ils sont sur la [page des outils](" + DOCS_URL + "/fr/reference/mcp/tools) de la doc globale, avec comment le brancher.",
  },
};

const cell = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ").replace(/(?<!`)<[^>\s]+>(?!`)/g, m => `\`${m}\``);
const typeOf = s => s.enum ? (s.enum.length > 8 ? `${s.type} (one of ${s.enum.length})` : s.enum.map(v => `\`${v}\``).join(", ")) : s.type === "array" ? `array${s.maxItems ? ` (≤ ${s.maxItems})` : ""}` : s.type ?? "any";

export async function load() {
  const b = await bundle(join(ROOT, "tools/mcp/author/src/tools.ts"), "tools");
  try { return await import(pathToFileURL(b.file).href); } finally { b.done(); }
}

function page(tools, calls, lang, world = false) {
  const t = T[lang];
  const title = world ? t.worldTitle : t.title;
  const out = [front({ title, type: "reference", outline: [2, 2] }), `# ${title}\n`, `${world ? t.worldLead : t.lead}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  if (!world) out.push(`${t.setup}\n`, `${t.split}\n`);
  out.push(`## ${t.glance}\n`, `| ${t.tool} | ${t.what} | ${t.acts} |`, "|---|---|---|",
    ...tools.map(x => `| [\`${x.name}\`](#${x.name.replace(/_/g, "-")}) | ${cell(x.title)} | ${x.annotations.readOnlyHint ? t.ro : t.writes} |`), "");
  for (const x of tools) {
    out.push(`## \`${x.name}\` {#${x.name.replace(/_/g, "-")}}\n`, `**${cell(x.title)}.** ${cell(x.description)}\n`);
    const props = Object.entries(x.inputSchema.properties ?? {});
    const req = x.inputSchema.required ?? [];
    if (props.length) out.push(`| ${t.name} | ${t.type} | ${t.req} | ${t.desc} |`, "|---|---|---|---|", ...props.map(([n, s]) => `| \`${n}\` | ${cell(typeOf(s))} | ${req.includes(n) ? t.yes : t.no} | ${cell(s.description ?? "")} |`), "");
    else out.push(`${t.none}\n`);
    const c = calls.find(c => c.tool === x.name);
    if (c) out.push(`### ${t.call}\n`, `${t.sent}:\n`, "```json", JSON.stringify({ name: x.name, arguments: c.args }, null, 2), "```\n", `${t.got}:\n`, "```text", c.text, "```\n");
  }
  return out.join("\n");
}

export async function generate() {
  process.env.ALTA_ROOT = ROOT; // the bundle lives in a temporary folder: tell the check where the game is
  const { authorTools } = await load();
  const dir = mkdtempSync(join(tmpdir(), "alta-mcp-"));
  try {
    const root = realpathSync(dir);
    const { tools } = authorTools({ root, repo: ROOT });
    const calls = [];
    for (const c of CALLS) {
      const tool = tools.find(x => x.name === c.tool);
      let r;
      try { r = await tool.handler(c.args); } catch (e) { r = { text: `error: ${e.message}` }; }
      calls.push({ ...c, text: (r.text ?? JSON.stringify(r.structured, null, 2)).split(root + "/").join("").split(root).join(".") });
    }
    const mine = tools.filter(x => x.space !== "world"), world = tools.filter(x => x.space === "world");
    return {
      files: { "reference/mcp/tools.md": page(mine, calls, "en"), "fr/reference/mcp/tools.md": page(mine, calls, "fr") },
      world: { "reference/mcp/tools.md": page(world, calls, "en", true), "fr/reference/mcp/tools.md": page(world, calls, "fr", true) },
    };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { files, world } = await generate();
  writeOrCheck(files, process.argv.includes("--check"), "mcp");
  writeOrCheck(world, process.argv.includes("--check"), "mcp (World docs)", WORLD_SITE);
}
