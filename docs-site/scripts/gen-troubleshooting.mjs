#!/usr/bin/env node
// The troubleshooting page (troubleshooting.md and fr/troubleshooting.md): the symptoms, written here, and the twenty
// most common mistakes, each a change to a fresh `alta new quest-pack my-pack` (troubleshooting-cases.mjs) run
// through the real `alta lint`: the "before" must fail on its rule, the "after" must pass, and the page prints the
// real output. With --check, fails if the page is stale.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-quickstart.mjs";
import { CASES } from "./troubleshooting-cases.mjs";

const anchor = id => id.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
const apply = (f, text) => { if (/^t =>/.test(f.toString())) return f(text); const d = JSON.parse(text); f(d); return JSON.stringify(d, null, 2) + "\n"; };

/** Each case's "before" output, after checking that the before fails on its rule and the after passes. */
export function outputs() {
  const base = mkdtempSync(join(tmpdir(), "alta-troubleshooting-"));
  try {
    const created = alta(["new", "quest-pack", "my-pack"], base);
    if (created.code) throw new Error(created.out);
    const good = readFileSync(join(base, "my-pack/quests.json"), "utf8");
    const run = (name, text) => {
      const dir = join(base, name); mkdirSync(join(dir, "my-pack"), { recursive: true });
      writeFileSync(join(dir, "my-pack/quests.json"), text);
      return alta(["check", "my-pack"], dir);
    };
    return Object.fromEntries(CASES.map(c => {
      const b = run(`${c.rule}-before`, apply(c.before, good)), a = run(`${c.rule}-after`, apply(c.after, good));
      if (b.code !== 1 || !b.out.includes(`[${c.rule}]`) || a.code !== 0) throw new Error(`troubleshooting case ${c.rule} no longer holds:\n${b.out}\n${a.out}`);
      return [c.rule, b.out.replace(/\n+$/, "")];
    }));
  } finally { rmSync(base, { recursive: true, force: true }); }
}

const L = {
  en: {
    front: '---\ntitle: "Troubleshooting"\ntype: reference\noutline: [2, 2]\ndescription: "Find your symptom or your error message, and how to fix it: the twenty most common mistakes, before and after."\n---\n',
    title: "Troubleshooting",
    lead: "Two ways in. **By message**: search the rule printed in brackets, `[step.kind]`; every rule has its section on the [errors page](/reference/errors), and the most common ones are below, before and after. **By symptom**: something does not happen and nothing tells you why.",
    sym: "By symptom", msg: "By message: the twenty most common",
    msgLead: "Each case starts from the pack of `alta new quest-pack my-pack`, breaks one thing, and shows what `alta lint my-pack` prints. Fix the **before** into the **after** and the check passes.",
    out: "Output", rule: "Rule",
    symptoms: `### \`alta: command not found\` {#command-not-found}

\`alta\` is not on your path. Run the last line of [Install the CLI](/start/install) again, or run every command through npm from the repository folder: \`npm run alta -- check my-pack\`.

### My file is not checked {#skipped}

\`alta lint\` only checks a \`.json\` file that has a \`schema\` field (or a universe folder). A file without it, or with a misspelled one, is skipped:

\`\`\`text [Output]
no content file found (a content file is a .json with a \`schema\` field, or a universe folder)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Write the schema as \`alta new\` does, for example \`"schema": "alta.quests/0.3"\`. The [standards](/reference/standards/) list every schema name.

### \`alta dev\` does not start {#dev-does-not-start}

\`alta dev\` checks your content first and stops on a problem: it prints \`the content does not pass alta lint:\` and the same report as \`alta lint\`. Fix what it says, then run \`alta dev\` again. If it says it \`runs from the Alta OS repository\`, your \`alta\` was not installed from the repository: see [Install the CLI](/start/install).

### My quest does not appear in the game {#quest-not-shown}

- It \`requires\` another quest: it shows once that quest is done.
- It is not for your system: its \`support.platforms\` do not list it, or every step has an \`os\` that leaves your system out.
- Its file is not checked (see [My file is not checked](#skipped)), so \`alta dev\` did not add it.

### My quest stays locked {#quest-locked}

A quest opens when every quest of its \`requires\` is done. \`alta lint\` does not check yet that these uids exist: a misspelled uid, \`"core.my-pack.welcom"\`, passes the check and keeps the quest locked for ever. Copy each uid from the quest it names.

### A misspelled field changes nothing {#ignored-field}

A field the standard does not know is ignored, not reported: \`"titel"\` next to \`"title"\` passes the check and is never shown. Use [autocomplete in your editor](/recipes/editor-schemas): the JSON Schemas underline names they do not know.

### My universe looks simpler in \`alta dev\` {#universe-preview}

\`alta dev\` draws a universe pack with a preview renderer, from its \`art.json\` (shapes, colours, light), so it can look simpler than a universe that ships with the game. If something is missing from the preview, check \`art.json\` with \`alta lint\` first.

### \`alta publish\` says the folder is not in a git repository {#publish-not-git}

\`alta publish\` reads the commit, the remote and the files of a git repository; it sends nothing.

\`\`\`text [Output]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run \`alta publish\` again.
\`\`\`

Put the folder in a git repository with an https remote, commit, push, and run it again. See [Pin a commit and fill source](/recipes/pin-commit).
`,
    end: "Still stuck? Every rule is on the [errors page](/reference/errors), and every recipe on [Recipes](/recipes/).",
  },
  fr: {
    front: '---\ntitle: "Dépannage"\ntype: reference\noutline: [2, 2]\ndescription: "Trouve ton symptôme ou ton message d\'erreur, et comment réparer : les vingt erreurs les plus courantes, avant et après."\n---\n',
    title: "Dépannage",
    lead: "Deux entrées. **Par message** : cherche la règle affichée entre crochets, `[step.kind]` ; chaque règle a sa section sur la [page des erreurs](/fr/reference/errors), et les plus courantes sont ci-dessous, avant et après. **Par symptôme** : quelque chose ne se passe pas et rien ne dit pourquoi.",
    sym: "Par symptôme", msg: "Par message : les vingt plus courants",
    msgLead: "Chaque cas part du pack de `alta new quest-pack my-pack`, casse une chose, et montre ce qu'affiche `alta lint my-pack`. Passe de **avant** à **après** et la vérification passe.",
    out: "Sortie", rule: "Règle",
    symptoms: `### \`alta: command not found\` {#command-not-found}

\`alta\` n'est pas dans ton chemin. Relance la dernière ligne de [Installer la CLI](/fr/start/install), ou lance chaque commande par npm depuis le dossier du dépôt : \`npm run alta -- check my-pack\`.

### Mon fichier n'est pas vérifié {#skipped}

\`alta lint\` ne vérifie qu'un fichier \`.json\` qui a un champ \`schema\` (ou un dossier d'univers). Un fichier sans ce champ, ou avec un nom mal écrit, est ignoré :

\`\`\`text [Sortie]
no content file found (a content file is a .json with a \`schema\` field, or a universe folder)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Écris le schéma comme \`alta new\`, par exemple \`"schema": "alta.quests/0.3"\`. Les [standards](/fr/reference/standards/) donnent chaque nom de schéma.

### \`alta dev\` ne démarre pas {#dev-does-not-start}

\`alta dev\` vérifie d'abord ton contenu et s'arrête sur un problème : il affiche \`the content does not pass alta lint:\` puis le même rapport que \`alta lint\`. Répare ce qu'il dit, puis relance \`alta dev\`. S'il dit qu'il \`runs from the Alta OS repository\`, ton \`alta\` n'a pas été installé depuis le dépôt : vois [Installer la CLI](/fr/start/install).

### Ma quête n'apparaît pas dans le jeu {#quest-not-shown}

- Elle a un \`requires\` : elle apparaît une fois cette quête faite.
- Elle n'est pas pour ton système : son \`support.platforms\` ne le liste pas, ou chaque étape a un \`os\` qui l'exclut.
- Son fichier n'est pas vérifié (vois [Mon fichier n'est pas vérifié](#skipped)), donc \`alta dev\` ne l'a pas ajoutée.

### Ma quête reste verrouillée {#quest-locked}

Une quête s'ouvre quand chaque quête de son \`requires\` est faite. \`alta lint\` ne vérifie pas encore que ces uid existent : un uid mal écrit, \`"core.my-pack.welcom"\`, passe la vérification et garde la quête verrouillée pour toujours. Copie chaque uid depuis la quête qu'il nomme.

### Un champ mal écrit ne change rien {#ignored-field}

Un champ que le standard ne connaît pas est ignoré, pas signalé : \`"titel"\` à côté de \`"title"\` passe la vérification et n'est jamais affiché. Utilise [l'autocomplétion dans ton éditeur](/fr/recipes/editor-schemas) : les schémas JSON soulignent les noms qu'ils ne connaissent pas.

### Mon univers a l'air plus simple dans \`alta dev\` {#universe-preview}

\`alta dev\` dessine un pack d'univers avec un rendu d'aperçu, à partir de son \`art.json\` (formes, couleurs, lumière) : il peut avoir l'air plus simple qu'un univers livré avec le jeu. S'il manque quelque chose dans l'aperçu, vérifie d'abord \`art.json\` avec \`alta lint\`.

### \`alta publish\` dit que le dossier n'est pas dans un dépôt git {#publish-not-git}

\`alta publish\` lit le commit, le dépôt distant et les fichiers d'un dépôt git ; il n'envoie rien.

\`\`\`text [Sortie]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run \`alta publish\` again.
\`\`\`

Mets le dossier dans un dépôt git avec un dépôt distant en https, fais un commit, pousse, et relance. Vois [Épingler un commit et remplir source](/fr/recipes/pin-commit).
`,
    end: "Toujours bloqué ? Chaque règle est sur la [page des erreurs](/fr/reference/errors), et chaque recette dans [Recettes](/fr/recipes/).",
  },
};

export function generate() {
  const outs = outputs();
  const files = {};
  for (const lang of ["en", "fr"]) {
    const t = L[lang];
    const parts = [t.front, `# ${t.title}\n`, `${t.lead}\n`, `## ${t.sym}\n`, t.symptoms, `## ${t.msg} {#by-message}\n`, `${t.msgLead}\n`];
    for (const c of CASES) {
      parts.push(`### ${c.title[lang]} {#${anchor(c.rule)}}\n`, `${t.rule} <ErrorRef id="${c.rule}" />. ${c.say[lang]}\n`,
        "<BeforeAfter>\n<template #before>\n", "```json [quests.json]", c.b, "```\n", "</template>\n<template #after>\n", "```json [quests.json]", c.a, "```\n", "</template>\n</BeforeAfter>\n",
        `\`\`\`text [${t.out}]`, outs[c.rule], "```\n");
    }
    parts.push(`${t.end}\n`);
    files[`${lang === "fr" ? "fr/" : ""}troubleshooting.md`] = parts.join("\n");
  }
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "troubleshooting");
