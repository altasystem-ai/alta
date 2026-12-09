#!/usr/bin/env node
// The SDK reference (DOCS-V2 §4.7): one page per group of functions of each entry of the SDK. @altasystem/sdk (the
// protocol) in the global space (reference/sdk/), @altasystem/sdk/world (Alta World's formats) in the World space
// (docs-world/reference/sdk/, with its index). Each function's signature and sentence are read from the SDK's source
// (its doc comment), each page's example is a file of examples/sdk/ (examples/sdk/world/ for World's), run as a reader
// would (`node example.mjs`, with "@altasystem/sdk" resolved to the package), and the page prints its real output
// (.generated/sdk/<name>.txt). English text, French frame.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, front, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL } from "./sites.mjs";
import { runExample } from "./load.mjs";

const SRC = join(ROOT, "packages/sdk/src");
const t2 = (en, fr) => ({ en, fr });

export const PAGES = [
  { name: "validate", title: "validate", lead: t2("Check a document in memory: its kind is read from its `schema` field, and every problem comes explained (field, rule, fix).", "Vérifier un document en mémoire : sa sorte est lue dans son champ `schema`, et chaque problème vient expliqué (champ, règle, réparation)."),
    fns: [["kinds.ts", "validate"], ["kinds.ts", "detect"]] },
  { name: "explain", title: "explain", lead: t2("Turn a validator's message into a problem an author can act on, and print it as `alta lint` does.", "Transformer un message du validateur en problème qu'un auteur peut réparer, et l'afficher comme `alta lint`."),
    fns: [["explain.ts", "explain"], ["explain.ts", "formatProblem"], ["rules.ts", "ruleInfo"], ["rules.ts", "ruleUrl"]] },
  { name: "scaffold", title: "scaffold", lead: t2("The files `alta chart new` writes, as data: a valid start for each kind of chart.", "Les fichiers qu'écrit `alta chart new`, sous forme de données : un départ valide pour chaque sorte de chart."),
    fns: [["chart-scaffold.ts", "chartScaffold"]] },
  { name: "pack", title: "pack", lead: t2("Deterministic packing: the same files always give the same archive and the same tree digest, the `source.sha256` of a chart.", "L'empaquetage déterministe : les mêmes fichiers donnent toujours la même archive et la même empreinte d'arbre, le `source.sha256` d'un chart."),
    fns: [["pack.ts", "pack"], ["pack.ts", "treeDigest"], ["pack.ts", "unpack"], ["pack.ts", "sha256"], ["pack.ts", "checkPackFiles"], ["node.ts", "readTree"], ["node.ts", "packDir"]] },
  { name: "schemas", title: "schemas", lead: t2("The JSON Schema of each standard, for an editor, a form or another language.", "Le JSON Schema de chaque standard, pour un éditeur, un formulaire ou un autre langage."),
    fns: [["schemas.ts", "schemaFor"], ["schemas.ts", "validateSchema"], ["schemas.ts", "schemaFields"]] },
  { name: "steps", title: t2("Steps that do it", "Étapes qui le font"), lead: t2("Build steps (inputs, `run`, `check`, `human`) and check them alone, before they go into a file.", "Construire des étapes (champs, `run`, `check`, `human`) et les vérifier seules, avant de les mettre dans un fichier."),
    fns: [["steps.ts", "actionStep"], ["steps.ts", "humanStep"], ["steps.ts", "fromInput"], ["steps.ts", "fromAnswer"], ["steps.ts", "stepProblems"], ["steps.ts", "executorParams"], ["steps.ts", "executorTable"], ["steps.ts", "registerCheckType"]] },
];

/** The pages of @altasystem/sdk/world, in the World space. */
export const WORLD_PAGES = [
  { name: "scaffold", title: "scaffold", lead: t2("The files `alta world new` writes, as data: a valid start for each genre of Alta World content.", "Les fichiers qu'écrit `alta world new`, sous forme de données : un départ valide pour chaque genre de contenu d'Alta World."),
    fns: [["world/scaffold.ts", "scaffold"], ["world/scaffold.ts", "resolveGenre"]] },
  { name: "packs", title: t2("Universe packs", "Packs d'univers"), lead: t2("A universe pack as a folder of files: assemble it, split it, find the file of a field; check guides and scenes against a pack's quests.", "Un pack d'univers comme un dossier de fichiers : l'assembler, le découper, trouver le fichier d'un champ ; vérifier guides et scènes avec les quêtes d'un pack."),
    fns: [["world/packfolder.ts", "assemblePack"], ["world/packfolder.ts", "splitPack"], ["world/packfolder.ts", "packFileOf"], ["world/kinds.ts", "withFragments"]] },
];

/** The pages of @altasystem/sdk/world, in the World space. */
export const WORLD_PAGES = [
  { name: "scaffold", title: "scaffold", lead: t2("The files `alta world new` writes, as data: a valid start for each genre of Alta World content.", "Les fichiers qu'écrit `alta world new`, sous forme de données : un départ valide pour chaque genre de contenu d'Alta World."),
    fns: [["world/scaffold.ts", "scaffold"], ["world/scaffold.ts", "resolveGenre"]] },
  { name: "packs", title: t2("Universe packs", "Packs d'univers"), lead: t2("A universe pack as a folder of files: assemble it, split it, find the file of a field; check guides and scenes against a pack's quests.", "Un pack d'univers comme un dossier de fichiers : l'assembler, le découper, trouver le fichier d'un champ ; vérifier guides et scènes avec les quêtes d'un pack."),
    fns: [["world/packfolder.ts", "assemblePack"], ["world/packfolder.ts", "splitPack"], ["world/packfolder.ts", "packFileOf"], ["world/kinds.ts", "withFragments"]] },
];

const T = {
  en: { fns: "Functions", example: "Example", out: "Output", run: "Run it from a folder where the package is installed: `node example.mjs`.", see: "See also", note: "", node: "From `@altasystem/sdk/node` (reads the disk)." },
  fr: { fns: "Fonctions", example: "Exemple", out: "Sortie", run: "Lance-le depuis un dossier où le paquet est installé : `node example.mjs`.", see: "Voir aussi", note: "Les signatures et leurs descriptions sont en anglais, comme le code.", node: "Depuis `@altasystem/sdk/node` (lit le disque)." },
};

/** The signature and doc comment of an exported function or arrow constant of the SDK. */
export function signature(file, name) {
  const src = readFileSync(join(SRC, file), "utf8");
  const re = new RegExp(`(?:/\\*\\*([^*]|\\*(?!/))*\\*/\\n)?export (?:async )?(?:function ${name}\\b|const ${name}\\b)`);
  const m = re.exec(src);
  if (!m) throw new Error(`${file}: no export ${name}`);
  const doc = (/\/\*\*([\s\S]*?)\*\//.exec(m[0])?.[1] ?? "").replace(/^\s*\* ?/gm, "").replace(/\s+/g, " ").trim();
  const start = m.index + m[0].indexOf("export");
  const text = src.slice(start);
  // The end of the signature: after the parameters (balanced), the return type up to the body's `{` or the arrow.
  let i = text.indexOf("("), depth = 0;
  for (; i < text.length; i++) { if ("([{<".includes(text[i])) depth++; else if (")]}>".includes(text[i]) && text[i - 1] !== "=") depth--; if (depth === 0) break; }
  i++;
  if (text[i] === ":") for (depth = 0, i += 2; i < text.length; i++) {
    if (depth === 0 && (text.startsWith(" {", i) || text.startsWith(" =>", i))) break;
    if ("([{<".includes(text[i])) depth++; else if (")]}>".includes(text[i]) && text[i - 1] !== "=") depth--;
  }
  const sig = text.slice(0, i).replace(/^export (async )?function /, "function ").replace(/^export const /, "const ");
  return { doc, sig: sig.replace(/\s+/g, " ").trim() };
}

function page(p, outs, lang, world = false) {
  const t = T[lang], pre = lang === "fr" ? "/fr" : "";
  const ex = world ? `world/${p.name}` : p.name;
  const title = typeof p.title === "string" ? p.title : p.title[lang];
  const out = [front({ title, type: "reference", outline: [2, 2] }), `# ${p.name === title ? `\`${title}\`` : title} {#top}\n`, `${p.lead[lang]}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  if (world) out.push(`${lang === "fr" ? "Depuis" : "From"} \`@altasystem/sdk/world\`${lang === "fr" ? " : l'importer enregistre les formats du jeu auprès de `@altasystem/sdk`." : ": importing it registers the game's formats with `@altasystem/sdk`."}\n`);
  out.push(`## ${t.example} {#example}\n`, `<!-- example: examples/sdk/${ex}.mjs -->`, "```js [example.mjs]", "(drawn from the example)", "```\n", `${t.run}\n`,
    `<!-- example: docs-site/.generated/sdk/${ex}.txt -->`, `\`\`\`text [${t.out}]`, "(drawn from the run)", "```\n");
  out.push(`## ${t.fns} {#functions}\n`);
  for (const [file, name] of p.fns) {
    const s = signature(file, name);
    out.push(`### \`${name}\` {#${name.toLowerCase()}}\n`, "```ts", s.sig, "```\n", ...(s.doc ? [`${s.doc}\n`] : []), ...(file === "node.ts" ? [`${t.node}\n`] : []));
  }
  const errors = lang === "fr" ? "Erreurs" : "Errors";
  if (world) out.push(`## ${t.see}\n`, `- [@altasystem/sdk/world](${pre}/reference/sdk/)`, `- [${errors} (World)](${pre}/reference/errors)`, `- [@altasystem/sdk](${DOCS_URL}${pre}/reference/sdk/)\n`);
  else out.push(`## ${t.see}\n`, `- [SDK](${pre}/reference/sdk/)`, `- [${errors}](${pre}/reference/errors)\n`);
  return out.join("\n");
}

/** The index of @altasystem/sdk/world, in the World space. */
function worldIndex(lang) {
  const pre = lang === "fr" ? "/fr" : "";
  const fr = lang === "fr";
  return [front({ title: fr ? "SDK World" : "World SDK", type: "index" }), `# \`@altasystem/sdk/world\`\n`,
    fr ? "Les formats d'Alta World en TypeScript : types et validateurs des fichiers de quêtes, des guides d'onboarding, des cinématiques, des packs d'univers, des missions et de l'extension `alta.world` d'un chart, leurs squelettes (`alta world new`), leurs règles et leurs schémas JSON. Une entrée du SDK, au-dessus du protocole (`@altasystem/sdk`)."
      : "Alta World's formats in TypeScript: types and validators of quest files, onboarding guides, cinematics, universe packs, missions and the `alta.world` extension of a chart, their skeletons (`alta world new`), their rules and their JSON Schemas. An entry of the SDK, on top of the protocol (`@altasystem/sdk`).",
    "",
    "```js",
    'import "@altasystem/sdk/world";            // registers the game\'s kinds, rules and schemas',
    'import { validate } from "@altasystem/sdk"; // now reads a quest pack, a guide, a universe pack…',
    "```",
    "",
    fr ? "Importer l'entrée enregistre ses sortes, ses règles, ses schémas et l'application `alta.world` d'un chart auprès du protocole : `validate`, `SCHEMAS` et `RULES` les connaissent ensuite. Chaque règle dit son espace : celles du jeu renvoient à la [page des erreurs d'Alta World](" + pre + "/reference/errors)."
      : "Importing the entry registers its kinds, rules, schemas and the `alta.world` app of a chart with the protocol: `validate`, `SCHEMAS` and `RULES` then know them. Each rule says its space: the game's link to the [errors page of Alta World](" + pre + "/reference/errors).",
    "",
    `| ${fr ? "Je veux…" : "I want to…"} | |`, "|---|---|",
    `| ${fr ? "Démarrer un contenu du jeu" : "Start game content"} | [\`scaffold\`](${pre}/reference/sdk/scaffold) |`,
    `| ${fr ? "Assembler un pack d'univers" : "Assemble a universe pack"} | [${fr ? "Packs d'univers" : "Universe packs"}](${pre}/reference/sdk/packs) |`,
    `| ${fr ? "Vérifier un document, lire un problème" : "Check a document, read a problem"} | [\`validate\`](${DOCS_URL}${pre}/reference/sdk/validate), [\`explain\`](${DOCS_URL}${pre}/reference/sdk/explain) |`,
    "",
  ].join("\n");
}

export async function generate() {
  const files = {}, world = {};
  for (const p of PAGES) files[`.generated/sdk/${p.name}.txt`] = (await runExample(`examples/sdk/${p.name}.mjs`)).replace(/\n+$/, "\n");
  for (const p of WORLD_PAGES) files[`.generated/sdk/world/${p.name}.txt`] = (await runExample(`examples/sdk/world/${p.name}.mjs`)).replace(/\n+$/, "\n");
  for (const lang of ["en", "fr"]) {
    const at = lang === "fr" ? "fr/" : "";
    for (const p of PAGES) files[`${at}reference/sdk/${p.name}.md`] = page(p, files, lang);
    world[`${at}reference/sdk/index.md`] = worldIndex(lang);
    for (const p of WORLD_PAGES) world[`${at}reference/sdk/${p.name}.md`] = page(p, files, lang, true);
  }
  return { files, world };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { files, world } = await generate();
  writeOrCheck(files, process.argv.includes("--check"), "sdk");
  writeOrCheck(world, process.argv.includes("--check"), "sdk (World docs)", WORLD_SITE);
}
