#!/usr/bin/env node
// The errors pages, one per space, from the SDK's rule tables: the protocol's rules (packages/sdk/src/rules.ts) on
// reference/errors.md of the global space, Alta World's (packages/sdk/src/world/rules.ts) on reference/errors.md of
// the World space; each with its French frame. And .generated/rules.json, every rule with its space (the components
// <ErrorRef> and <StandardRules> link each rule to the page of its space). One section per rule; the anchor is the
// rule id with dashes and never changes: `alta lint` prints it under each problem, on the page of the rule's space.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, front, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL } from "./sites.mjs";

const { PROTOCOL_RULES, ruleAnchor } = await import(join(ROOT, "packages/sdk/src/rules.ts"));
const { WORLD_RULES } = await import(join(ROOT, "packages/sdk/src/world/rules.ts"));

/** The standards of each space, in the order of its page. A page of the same space is a path; of the other, an address. */
const STANDARDS = {
  protocol: {
    file: { en: "Files", fr: "Fichiers", page: null },
    steps: { en: "Steps and checks", fr: "Étapes et vérifications", page: "/reference/standards/checks" },
    support: { en: "Support", fr: "Support", page: "/reference/standards/support" },
    chart: { en: "Agent Charts", fr: "Agent Charts", page: "/reference/standards/chart" },
    system: { en: "The state of a machine", fr: "L'état d'une machine", page: "/reference/advanced/specs/alta-system-1" },
    spaces: { en: "Spaces", fr: "Espaces", page: "/reference/advanced/specs/alta-spaces-0.1" },
    flow: { en: "Flows", fr: "Flows", page: "/reference/advanced/specs/alta-flow-0.1" },
    decisions: { en: "The owner's queue of decisions", fr: "La file des décisions du propriétaire", page: "/reference/advanced/specs/alta-decisions-0.1" },
    agreements: { en: "Standing agreements", fr: "Les accords permanents", page: "/reference/advanced/specs/alta-decisions-0.1" },
    app: { en: "Apps for Alta OS", fr: "Apps pour Alta OS", page: "/reference/advanced/specs/alta-app-0.1" },
    os: { en: "The tabs of the page of an instance", fr: "Les onglets de la page d'une instance", page: "/reference/advanced/specs/alta-os-extension-0.1" },
    knowledge: { en: "The knowledge of a space", fr: "Ce que sait un espace", page: "/reference/advanced/specs/alta-knowledge-0.1" },
    dashboard: { en: "Dashboards made by agents", fr: "Tableaux de bord faits par les agents", page: "/reference/advanced/specs/alta-dashboard-0.1" },
    memory: { en: "The memory a chart keeps", fr: "La mémoire tenue par un chart", page: "/reference/advanced/specs/alta-memory-0.1" },
    thread: { en: "Threads between agents", fr: "Échanges entre agents", page: "/reference/advanced/specs/alta-thread-0.1" },
  },
  world: {
    file: { en: "Files", fr: "Fichiers", page: null },
    quests: { en: "Quests", fr: "Quêtes", page: "/reference/standards/quests" },
    checks: { en: "The game's check types", fr: "Les types de vérification du jeu", page: "/reference/standards/checks" },
    mission: { en: "Missions", fr: "Missions", page: "/reference/standards/mission" },
    onboarding: { en: "Onboarding", fr: "Onboarding", page: "/reference/standards/onboarding" },
    cinematics: { en: "Cinematics", fr: "Cinématiques", page: "/reference/standards/cinematics" },
    universe: { en: "Universe", fr: "Univers", page: "/reference/standards/universe" },
    world: { en: "The extension `alta.world`", fr: "L'extension `alta.world`", page: "/reference/standards/chart-extension" },
  },
};
const T = {
  world: {
    en: { title: "Errors", lead: "Every problem `alta lint` can report on Alta World's files: quest packs, guides, scenes, universe packs, missions and the `alta.world` extension of a chart. Each line of its output ends with the rule id in brackets, `[quest.uid]`, and a link to its section here. The rules of the steps, the checks and the charts themselves are on the [errors page of the protocol](" + DOCS_URL + "/reference/errors).", fix: "Fix", std: "Standard", read: "How to read a problem", how: "`alta lint` prints the file, the field, the validator's message and the rule, then how to fix it and the link to the page of the rule:", more: "When a step does something (`inputs`, `run`, `check`, `human`), three more lines say where, which case, and what you can write instead: `in` names the step and the quest, `detail` the exact case, `hint` the values this file can use (the step's inputs, the executor's arguments, a close name).", from: "(drawn from the guide)", moreLink: "The guide [Make a step that does it](/guides/quests/do-it-step) breaks its example on purpose to show this." },
    fr: { title: "Erreurs", lead: "Chaque problème que `alta lint` peut signaler sur les fichiers d'Alta World : packs de quêtes, guides, scènes, packs d'univers, missions et l'extension `alta.world` d'un chart. Chaque ligne de sa sortie finit par l'identifiant de la règle entre crochets, `[quest.uid]`, et un lien vers sa section ici. Les règles des étapes, des vérifications et des charts eux-mêmes sont sur la [page des erreurs du protocole](" + DOCS_URL + "/fr/reference/errors).", fix: "Réparer", std: "Standard", read: "Lire un problème", how: "`alta lint` affiche le fichier, le champ, le message du validateur et la règle, puis comment réparer et le lien vers la page de la règle :", note: "Les descriptions des règles sont en anglais, comme les messages de la CLI.", more: "Quand une étape fait quelque chose (`inputs`, `run`, `check`, `human`), trois lignes de plus disent où, quel cas, et quoi écrire à la place : `in` nomme l'étape et la quête, `detail` le cas exact, `hint` les valeurs que ce fichier peut utiliser (les champs de l'étape, les arguments de l'exécuteur, un nom proche).", from: "(tiré du guide)", moreLink: "Le guide [Faire une étape qui le fait](/fr/guides/quests/do-it-step) casse son exemple exprès pour le montrer." },
  },
  protocol: {
  en: { title: "Errors", lead: "Every problem `alta lint` can report on the files of the protocol: charts, catalogs, licences, indexes, flows, steps and checks. Each line of its output ends with the rule id in brackets, `[chart.kind]`, and a link to its section here. The rules of an app's own files are on the errors page of its docs (the app `alta.world`: [its errors](/world/reference/errors)).", fix: "Fix", std: "Standard", read: "How to read a problem", how: "`alta lint` prints the file, the field, the validator's message and the rule, then how to fix it and the link to this page:", more: "When a step does something (`inputs`, `run`, `check`, `human`), three more lines say where, which case, and what you can write instead: `in` names the step and what holds it, `detail` the exact case, `hint` the values this file can use (the step's inputs, the executor's arguments, a close name).", from: "(drawn from the guide)" },
  fr: { title: "Erreurs", lead: "Chaque problème que `alta lint` peut signaler sur les fichiers du protocole : charts, catalogues, licences, index, flows, étapes et vérifications. Chaque ligne de sa sortie finit par l'identifiant de la règle entre crochets, `[chart.kind]`, et un lien vers sa section ici. Les règles des fichiers propres à une app sont sur la page des erreurs de sa doc (l'app `alta.world` : [ses erreurs](/world/fr/reference/errors)).", fix: "Réparer", std: "Standard", read: "Lire un problème", how: "`alta lint` affiche le fichier, le champ, le message du validateur et la règle, puis comment réparer et le lien vers cette page :", note: "Les descriptions des règles sont en anglais, comme les messages de la CLI.", more: "Quand une étape fait quelque chose (`inputs`, `run`, `check`, `human`), trois lignes de plus disent où, quel cas, et quoi écrire à la place : `in` nomme l'étape et ce qui la contient, `detail` le cas exact, `hint` les valeurs que ce fichier peut utiliser (les champs de l'étape, les arguments de l'exécuteur, un nom proche).", from: "(tiré du guide)" },
  },
};

function page(space, rules0, lang) {
  const t = T[space][lang];
  const p = lang === "fr" ? "/fr" : "";
  const out = [front({ title: t.title, type: "reference", outline: [2, 2], pageClass: "alta-errors" }), `# ${t.title}\n`, `${t.lead}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  // How a problem reads: the chart quickstart's broken chart (global space), the quest quickstart's broken pack (World).
  const read = space === "world" ? "docs-site/.generated/quickstart/check-broken.txt" : "docs-site/.generated/chart-quickstart/lint-broken.txt";
  out.push(`## ${t.read}\n`, `${t.how}\n`, `<!-- example: ${read} -->`, "```text [Output]", "(drawn from the quickstart)", "```\n");
  // The lines of a step that does something: the guide "Make a step that does it" breaks its example (World space).
  if (space === "world") out.push(`${t.more}\n`, "<!-- example: docs-site/.generated/do-it/check-broken.txt -->", "```text [Output]", t.from, "```\n", `${t.moreLink}\n`);
  else out.push(`${t.more}\n`);
  for (const [std, s] of Object.entries(STANDARDS[space])) {
    const rules = rules0.filter(r => r.standard === std);
    if (!rules.length) continue;
    out.push(`## ${s[lang]} {#standard-${std}}\n`);
    // The specifications are in English only: their link has no language prefix.
    const href = s.page?.startsWith("/world/") ? `/world${p}${s.page.slice("/world".length)}` : `${s.page?.startsWith("/reference/advanced/") ? "" : p}${s.page}`;
    if (s.page) out.push(`${t.std} : [${s[lang]}](${href})\n`.replace(" :", lang === "fr" ? " :" : ":"));
    for (const r of rules) out.push(`### \`${r.id}\` {#${ruleAnchor(r.id)}}\n`, `${r.summary}\n`, `**${t.fix}${lang === "fr" ? " :" : ":"}** ${r.fix}\n`);
  }
  return out.join("\n");
}

export function generate() {
  return {
    "reference/errors.md": page("protocol", PROTOCOL_RULES, "en"),
    "fr/reference/errors.md": page("protocol", PROTOCOL_RULES, "fr"),
    ".generated/rules.json": JSON.stringify([...PROTOCOL_RULES, ...WORLD_RULES].map(r => ({ id: r.id, space: r.space, summary: r.summary })), null, 1) + "\n",
  };
}

/** The errors page of the World space. */
export function generateWorld() {
  return { "reference/errors.md": page("world", WORLD_RULES, "en"), "fr/reference/errors.md": page("world", WORLD_RULES, "fr") };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeOrCheck(generate(), process.argv.includes("--check"), "errors");
  writeOrCheck(generateWorld(), process.argv.includes("--check"), "errors (World docs)", WORLD_SITE);
}
