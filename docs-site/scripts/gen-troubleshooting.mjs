#!/usr/bin/env node
// The troubleshooting pages (troubleshooting.md and fr/troubleshooting.md), one per space: the symptoms, written here,
// and the most common mistakes, each a change to a fresh skeleton (troubleshooting-cases.mjs) run through the real
// `alta lint`: the "before" must fail on its rule, the "after" must pass, and the page prints the real output. The
// global space starts from `alta chart new my-agent` (charts, install, runtimes, the registry); the World space from
// `alta world new quest-pack my-pack`. The French of the global space addresses nobody (instructions in the
// infinitive); the World space says "tu", the game's voice. With --check, fails if a page is stale.
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL } from "./sites.mjs";
import { alta } from "./gen-quickstart.mjs";
import { CASES, CHART_CASES } from "./troubleshooting-cases.mjs";

const anchor = id => id.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
const apply = (f, text) => { if (/^t =>/.test(f.toString())) return f(text); const d = JSON.parse(text); f(d); return JSON.stringify(d, null, 2) + "\n"; };

/** The skeleton of each space: the command that writes it, its folder and the file the cases change. */
export const SKELETONS = {
  world: { argv: ["world", "new", "quest-pack", "my-pack"], dir: "my-pack", file: "quests.json", cases: CASES },
  docs: { argv: ["chart", "new", "my-agent"], dir: "my-agent", file: "chart.json", cases: CHART_CASES },
};

/** Each case's "before" output, after checking that the before fails on its rule and the after passes. */
export function outputs(space = "world") {
  const k = SKELETONS[space];
  const base = mkdtempSync(join(tmpdir(), "alta-troubleshooting-"));
  try {
    const created = alta(k.argv, base);
    if (created.code) throw new Error(created.out);
    const good = readFileSync(join(base, k.dir, k.file), "utf8");
    const run = (name, text) => {
      const dir = join(base, name);
      cpSync(join(base, k.dir), join(dir, k.dir), { recursive: true });
      writeFileSync(join(dir, k.dir, k.file), text);
      return alta(["check", k.dir], dir);
    };
    return Object.fromEntries(k.cases.map(c => {
      const b = run(`${c.rule}-before`, apply(c.before, good)), a = run(`${c.rule}-after`, apply(c.after, good));
      if (b.code !== 1 || !b.out.includes(`[${c.rule}]`) || a.code !== 0) throw new Error(`troubleshooting case ${c.rule} no longer holds:\n${b.out}\n${a.out}`);
      return [c.rule, b.out.replace(/\n+$/, "")];
    }));
  } finally { rmSync(base, { recursive: true, force: true }); }
}

/** The global space: charts, the install, runtimes, the registry. */
const GLOBAL = {
  en: {
    front: '---\ntitle: "Troubleshooting"\ntype: reference\noutline: [2, 2]\ndescription: "Find your symptom or your error message, and how to fix it: the most common mistakes in a chart, before and after."\n---\n',
    title: "Troubleshooting",
    lead: "Two ways in. **By message**: search the rule printed in brackets, `[chart.kind]`; every rule has its section on the [errors page](/reference/errors), and the most common ones are below, before and after. **By symptom**: something does not happen and nothing tells you why. A problem with an app's own files is on that app's troubleshooting page.",
    sym: "By symptom", msg: "By message: the most common",
    msgLead: "Each case starts from the chart of `alta chart new my-agent`, breaks one thing, and shows what `alta lint my-agent` prints. Fix the **before** into the **after** and the check passes (the warning on `source` stays until you publish).",
    out: "Output", rule: "Rule", file: "chart.json",
    symptoms: `### \`alta: command not found\` {#command-not-found}

\`alta\` is not on your path. Install it again, \`npm install --global @altasystem/cli\` ([Install the CLI](/start/install)), or run every command through npm from the repository folder: \`npm run alta -- lint my-agent\`.

### My file is not checked {#skipped}

\`alta lint\` checks a chart folder, and a \`.json\` file that has a \`schema\` field (or a folder an app recognises). A file without it, or with a misspelled one, is skipped:

\`\`\`text [Output]
no content file found (a content file is a .json with a \`schema\` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Write the schema as \`alta chart new\` does, for example \`"schema": "alta.chart/0.1"\`. The [standards](/reference/standards/) list the schema name of each file.

### \`alta template\` says the chart is not installable {#not-installable}

\`alta template\` plans the install on a machine, read only, and says why a step cannot run there: a system its parts leave out, a runtime that lacks what it asks for, a need no provider of that machine can meet. Try another machine with \`--host\` or another runtime with \`--runtime\` ([alta template](/reference/cli/template)), or change the chart's \`support\` and \`needs\`.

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
    front: '---\ntitle: "Dépannage"\ntype: reference\noutline: [2, 2]\ndescription: "Trouver un symptôme ou un message d\'erreur, et comment réparer : les erreurs les plus courantes dans un chart, avant et après."\n---\n',
    title: "Dépannage",
    lead: "Deux entrées. **Par message** : chercher la règle affichée entre crochets, `[chart.kind]` ; chaque règle a sa section sur la [page des erreurs](/fr/reference/errors), et les plus courantes sont ci-dessous, avant et après. **Par symptôme** : quelque chose ne se passe pas et rien ne dit pourquoi. Un problème avec les fichiers propres à une app est sur la page de dépannage de cette app.",
    sym: "Par symptôme", msg: "Par message : les plus courants",
    msgLead: "Chaque cas part du chart de `alta chart new my-agent`, casse une chose, et montre ce qu'affiche `alta lint my-agent`. Passer de **avant** à **après** et la vérification passe (l'avertissement sur `source` reste jusqu'à la publication).",
    out: "Sortie", rule: "Règle", file: "chart.json",
    symptoms: `### \`alta: command not found\` {#command-not-found}

\`alta\` n'est pas dans le chemin du terminal. L'installer à nouveau, \`npm install --global @altasystem/cli\` ([Installer la CLI](/fr/start/install)), ou lancer chaque commande par npm depuis le dossier du dépôt : \`npm run alta -- lint my-agent\`.

### Mon fichier n'est pas vérifié {#skipped}

\`alta lint\` vérifie un dossier de chart, et un fichier \`.json\` qui a un champ \`schema\` (ou un dossier qu'une app reconnaît). Un fichier sans ce champ, ou avec un nom mal écrit, est ignoré :

\`\`\`text [Sortie]
no content file found (a content file is a .json with a \`schema\` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Écrire le schéma comme \`alta chart new\`, par exemple \`"schema": "alta.chart/0.1"\`. Les [standards](/fr/reference/standards/) donnent le nom de schéma de chaque fichier.

### \`alta template\` dit que le chart n'est pas installable {#not-installable}

\`alta template\` planifie l'installation sur une machine, en lecture seule, et dit pourquoi une étape ne peut pas y tourner : un système que ses parties laissent de côté, un runtime à qui manque ce qu'il demande, un besoin qu'aucun fournisseur de cette machine ne remplit. Essayer une autre machine avec \`--host\` ou un autre runtime avec \`--runtime\` ([alta template](/fr/reference/cli/template)), ou changer le \`support\` et les \`needs\` du chart.

### \`alta publish\` dit que le dossier n'est pas dans un dépôt git {#publish-not-git}

\`alta publish\` lit le commit, le dépôt distant et les fichiers d'un dépôt git ; il n'envoie rien.

\`\`\`text [Sortie]
not ready (dry run: nothing sent)
  problem: my-chart is not in a git repository
  1. Nothing was sent. Fix the problems above, then run \`alta publish\` again.
\`\`\`

Mettre le dossier dans un dépôt git avec un dépôt distant en https, faire un commit, pousser, et relancer. Voir [Épingler un commit et remplir source](/fr/recipes/pin-commit).
`,
    end: "Toujours bloqué ? Chaque règle est sur la [page des erreurs](/fr/reference/errors), et chaque recette dans [Recettes](/fr/recipes/).",
  },
};

/** The World space: quest packs, universes, guides, scenes, and `alta world dev`. */
const WORLD = {
  en: {
    front: '---\ntitle: "Troubleshooting"\ntype: reference\noutline: [2, 2]\ndescription: "Find your symptom or your error message, and how to fix it: the twenty most common mistakes in a quest pack, before and after."\n---\n',
    title: "Troubleshooting",
    lead: "Two ways in. **By message**: search the rule printed in brackets, `[quest.uid]`; every rule has its section on the [errors page](/reference/errors) (the rules of the steps and the checks on the [protocol's](__D__/reference/errors)), and the most common ones are below, before and after. **By symptom**: something does not happen and nothing tells you why.",
    sym: "By symptom", msg: "By message: the twenty most common",
    msgLead: "Each case starts from the pack of `alta world new quest-pack my-pack`, breaks one thing, and shows what `alta lint my-pack` prints. Fix the **before** into the **after** and the check passes.",
    out: "Output", rule: "Rule", file: "quests.json",
    symptoms: `### My file is not checked {#skipped}

\`alta lint\` only checks a \`.json\` file that has a \`schema\` field (or a universe folder). A file without it, or with a misspelled one, is skipped:

\`\`\`text [Output]
no content file found (a content file is a .json with a \`schema\` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Write the schema as \`alta world new\` does, for example \`"schema": "alta.quests/0.3"\`. The [formats](/reference/) list every schema name.

### \`alta world dev\` does not start {#dev-does-not-start}

\`alta world dev\` checks your content first and stops on a problem: it prints \`the content does not pass alta lint:\` and the same report as \`alta lint\`. Fix what it says, then run \`alta world dev\` again. If it says it \`runs from the Alta OS repository\`, your \`alta\` comes from npm: this command needs the one installed from the repository, see [Install the CLI, From the repository](__D__/start/install#from-the-repository).

### My quest does not appear in the game {#quest-not-shown}

- It \`requires\` another quest: it shows once that quest is done.
- It is not for your system: its \`support.platforms\` do not list it, or every step has an \`os\` that leaves your system out.
- Its file is not checked (see [My file is not checked](#skipped)), so \`alta world dev\` did not add it.

### My quest stays locked {#quest-locked}

A quest opens when every quest of its \`requires\` is done. \`alta lint\` does not check yet that these uids exist: a misspelled uid, \`"core.my-pack.welcom"\`, passes the check and keeps the quest locked for ever. Copy each uid from the quest it names.

### A misspelled field changes nothing {#ignored-field}

A field the standard does not know is ignored, not reported: \`"titel"\` next to \`"title"\` passes the check and is never shown. Use [autocomplete in your editor](__D__/recipes/editor-schemas): the JSON Schemas underline names they do not know.

### My universe looks simpler in \`alta world dev\` {#universe-preview}

\`alta world dev\` draws a universe pack with a preview renderer, from its \`art.json\` (shapes, colours, light), so it can look simpler than a universe that ships with the game. If something is missing from the preview, check \`art.json\` with \`alta lint\` first.
`,
    end: "Still stuck? Every rule is on the [errors page](/reference/errors), every recipe on [Recipes](/recipes/), and the command itself on the [protocol's troubleshooting](__D__/troubleshooting).",
  },
  fr: {
    front: '---\ntitle: "Dépannage"\ntype: reference\noutline: [2, 2]\ndescription: "Trouve ton symptôme ou ton message d\'erreur, et comment réparer : les vingt erreurs les plus courantes dans un pack de quêtes, avant et après."\n---\n',
    title: "Dépannage",
    lead: "Deux entrées. **Par message** : cherche la règle affichée entre crochets, `[quest.uid]` ; chaque règle a sa section sur la [page des erreurs](/fr/reference/errors) (les règles des étapes et des vérifications sur [celle du protocole](__D__/fr/reference/errors)), et les plus courantes sont ci-dessous, avant et après. **Par symptôme** : quelque chose ne se passe pas et rien ne dit pourquoi.",
    sym: "Par symptôme", msg: "Par message : les vingt plus courants",
    msgLead: "Chaque cas part du pack de `alta world new quest-pack my-pack`, casse une chose, et montre ce qu'affiche `alta lint my-pack`. Passe de **avant** à **après** et la vérification passe.",
    out: "Sortie", rule: "Règle", file: "quests.json",
    symptoms: `### Mon fichier n'est pas vérifié {#skipped}

\`alta lint\` ne vérifie qu'un fichier \`.json\` qui a un champ \`schema\` (ou un dossier d'univers). Un fichier sans ce champ, ou avec un nom mal écrit, est ignoré :

\`\`\`text [Sortie]
no content file found (a content file is a .json with a \`schema\` field, or a folder an app recognises)
0 checked, 0 errors, 0 warnings, 1 skipped (no schema)
\`\`\`

Écris le schéma comme \`alta world new\`, par exemple \`"schema": "alta.quests/0.3"\`. Les [formats](/fr/reference/) donnent chaque nom de schéma.

### \`alta world dev\` ne démarre pas {#dev-does-not-start}

\`alta world dev\` vérifie d'abord ton contenu et s'arrête sur un problème : il affiche \`the content does not pass alta lint:\` puis le même rapport que \`alta lint\`. Répare ce qu'il dit, puis relance \`alta world dev\`. S'il dit qu'il \`runs from the Alta OS repository\`, ton \`alta\` vient de npm : cette commande demande celui installé depuis le dépôt, vois [Installer la CLI, Depuis le dépôt](__D__/fr/start/install#depuis-le-depot).

### Ma quête n'apparaît pas dans le jeu {#quest-not-shown}

- Elle a un \`requires\` : elle apparaît une fois cette quête faite.
- Elle n'est pas pour ton système : son \`support.platforms\` ne le liste pas, ou chaque étape a un \`os\` qui l'exclut.
- Son fichier n'est pas vérifié (vois [Mon fichier n'est pas vérifié](#skipped)), donc \`alta world dev\` ne l'a pas ajoutée.

### Ma quête reste verrouillée {#quest-locked}

Une quête s'ouvre quand chaque quête de son \`requires\` est faite. \`alta lint\` ne vérifie pas encore que ces uid existent : un uid mal écrit, \`"core.my-pack.welcom"\`, passe la vérification et garde la quête verrouillée pour toujours. Copie chaque uid depuis la quête qu'il nomme.

### Un champ mal écrit ne change rien {#ignored-field}

Un champ que le standard ne connaît pas est ignoré, pas signalé : \`"titel"\` à côté de \`"title"\` passe la vérification et n'est jamais affiché. Utilise [l'autocomplétion dans ton éditeur](__D__/fr/recipes/editor-schemas) : les schémas JSON soulignent les noms qu'ils ne connaissent pas.

### Mon univers a l'air plus simple dans \`alta world dev\` {#universe-preview}

\`alta world dev\` dessine un pack d'univers avec un rendu d'aperçu, à partir de son \`art.json\` (formes, couleurs, lumière) : il peut avoir l'air plus simple qu'un univers livré avec le jeu. S'il manque quelque chose dans l'aperçu, vérifie d'abord \`art.json\` avec \`alta lint\`.
`,
    end: "Toujours bloqué ? Chaque règle est sur la [page des erreurs](/fr/reference/errors), chaque recette dans [Recettes](/fr/recipes/), et la commande elle-même sur le [dépannage du protocole](__D__/fr/troubleshooting).",
  },
};
const fill = o => JSON.parse(JSON.stringify(o).split("__D__").join(DOCS_URL));

/** One space's page, in both languages. */
function pages(space) {
  const L = space === "world" ? fill(WORLD) : GLOBAL;
  const outs = outputs(space);
  const files = {};
  for (const lang of ["en", "fr"]) {
    const t = L[lang];
    const parts = [t.front, `# ${t.title}\n`, `${t.lead}\n`, `## ${t.sym}\n`, t.symptoms, `## ${t.msg} {#by-message}\n`, `${t.msgLead}\n`];
    for (const c of SKELETONS[space].cases) {
      parts.push(`### ${c.title[lang]} {#${anchor(c.rule)}}\n`, `${t.rule} <ErrorRef id="${c.rule}" />. ${c.say[lang]}\n`,
        "<BeforeAfter>\n<template #before>\n", `\`\`\`json [${t.file}]`, c.b, "```\n", "</template>\n<template #after>\n", `\`\`\`json [${t.file}]`, c.a, "```\n", "</template>\n</BeforeAfter>\n",
        `\`\`\`text [${t.out}]`, outs[c.rule], "```\n");
    }
    parts.push(`${t.end}\n`);
    files[`${lang === "fr" ? "fr/" : ""}troubleshooting.md`] = parts.join("\n");
  }
  return files;
}

export const generate = () => pages("docs");
export const generateWorld = () => pages("world");

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeOrCheck(generate(), process.argv.includes("--check"), "troubleshooting");
  writeOrCheck(generateWorld(), process.argv.includes("--check"), "troubleshooting (World docs)", WORLD_SITE);
}
