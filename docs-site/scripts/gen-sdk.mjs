#!/usr/bin/env node
// The SDK reference (DOCS-V2 §4.7): one page per group of functions of @altasystem/sdk. Each function's signature
// and sentence are read from the SDK's source (its doc comment), each page's example is a file of examples/sdk/,
// run as a reader would (`node example.mjs`, with "@altasystem/sdk" resolved to the package), and the page prints
// its real output (.generated/sdk/<name>.txt). English text, French frame.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, front, writeOrCheck } from "./lib.mjs";
import { runExample } from "./load.mjs";

const SRC = join(ROOT, "packages/sdk/src");
const t2 = (en, fr) => ({ en, fr });

export const PAGES = [
  { name: "validate", title: "validate", lead: t2("Check a document in memory: its kind is read from its `schema` field, and every problem comes explained (field, rule, fix).", "Vérifier un document en mémoire : sa sorte est lue dans son champ `schema`, et chaque problème vient expliqué (champ, règle, réparation)."),
    fns: [["kinds.ts", "validate"], ["kinds.ts", "detect"], ["kinds.ts", "withFragments"]] },
  { name: "explain", title: "explain", lead: t2("Turn a validator's message into a problem an author can act on, and print it as `alta lint` does.", "Transformer un message du validateur en problème qu'un auteur peut réparer, et l'afficher comme `alta lint`."),
    fns: [["explain.ts", "explain"], ["explain.ts", "formatProblem"], ["rules.ts", "ruleInfo"], ["rules.ts", "ruleUrl"]] },
  { name: "scaffold", title: "scaffold", lead: t2("The files `alta new` writes, as data: a valid start for each genre.", "Les fichiers qu'écrit `alta new`, sous forme de données : un départ valide pour chaque genre."),
    fns: [["scaffold.ts", "scaffold"], ["scaffold.ts", "resolveGenre"]] },
  { name: "pack", title: "pack", lead: t2("Deterministic packing: the same files always give the same archive and the same tree digest, the `source.sha256` of a chart.", "L'empaquetage déterministe : les mêmes fichiers donnent toujours la même archive et la même empreinte d'arbre, le `source.sha256` d'un chart."),
    fns: [["pack.ts", "pack"], ["pack.ts", "treeDigest"], ["pack.ts", "unpack"], ["pack.ts", "sha256"], ["pack.ts", "checkPackFiles"], ["node.ts", "readTree"], ["node.ts", "packDir"]] },
  { name: "schemas", title: "schemas", lead: t2("The JSON Schema of each standard, for an editor, a form or another language.", "Le JSON Schema de chaque standard, pour un éditeur, un formulaire ou un autre langage."),
    fns: [["schemas.ts", "schemaFor"], ["schemas.ts", "validateSchema"], ["schemas.ts", "schemaFields"]] },
  { name: "steps", title: t2("Steps that do it", "Étapes qui le font"), lead: t2("Build the steps of `alta.quests/0.3` (inputs, `run`, `check`, `human`) and check them alone, before they go into a quest.", "Construire les étapes de `alta.quests/0.3` (champs, `run`, `check`, `human`) et les vérifier seules, avant de les mettre dans une quête."),
    fns: [["steps.ts", "actionStep"], ["steps.ts", "humanStep"], ["steps.ts", "fromInput"], ["steps.ts", "fromAnswer"], ["steps.ts", "stepProblems"], ["steps.ts", "executorParams"], ["steps.ts", "executorTable"]] },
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

function page(p, outs, lang) {
  const t = T[lang], pre = lang === "fr" ? "/fr" : "";
  const title = typeof p.title === "string" ? p.title : p.title[lang];
  const out = [front({ title, type: "reference", outline: [2, 2] }), `# ${p.name === title ? `\`${title}\`` : title} {#top}\n`, `${p.lead[lang]}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  out.push(`## ${t.example} {#example}\n`, `<!-- example: examples/sdk/${p.name}.mjs -->`, "```js [example.mjs]", "(drawn from the example)", "```\n", `${t.run}\n`,
    `<!-- example: docs-site/.generated/sdk/${p.name}.txt -->`, `\`\`\`text [${t.out}]`, "(drawn from the run)", "```\n");
  out.push(`## ${t.fns} {#functions}\n`);
  for (const [file, name] of p.fns) {
    const s = signature(file, name);
    out.push(`### \`${name}\` {#${name.toLowerCase()}}\n`, "```ts", s.sig, "```\n", ...(s.doc ? [`${s.doc}\n`] : []), ...(file === "node.ts" ? [`${t.node}\n`] : []));
  }
  out.push(`## ${t.see}\n`, `- [SDK](${pre}/reference/sdk/)`, `- [${lang === "fr" ? "Erreurs" : "Errors"}](${pre}/reference/errors)\n`);
  return out.join("\n");
}

export async function generate() {
  const files = {};
  for (const p of PAGES) files[`.generated/sdk/${p.name}.txt`] = (await runExample(`examples/sdk/${p.name}.mjs`)).replace(/\n+$/, "\n");
  for (const lang of ["en", "fr"]) for (const p of PAGES) files[`${lang === "fr" ? "fr/" : ""}reference/sdk/${p.name}.md`] = page(p, files, lang);
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(await generate(), process.argv.includes("--check"), "sdk");
