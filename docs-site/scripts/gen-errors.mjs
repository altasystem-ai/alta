#!/usr/bin/env node
// The errors page (reference/errors.md, and its French frame) and .generated/rules.json, from the SDK's rule table
// (packages/sdk/src/rules.ts). One section per rule; the anchor is the rule id with dashes and never changes:
// `alta lint` prints it under each problem.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, front, writeOrCheck } from "./lib.mjs";

const { RULES, ruleAnchor } = await import(join(ROOT, "packages/sdk/src/rules.ts"));

const STANDARDS = {
  file: { en: "Files", fr: "Fichiers", page: null },
  quests: { en: "Quests", fr: "Quêtes", page: "/reference/standards/quests" },
  mission: { en: "Missions", fr: "Missions", page: "/reference/standards/mission" },
  support: { en: "Support", fr: "Support", page: "/reference/standards/support" },
  onboarding: { en: "Onboarding", fr: "Onboarding", page: "/reference/standards/onboarding" },
  cinematics: { en: "Cinematics", fr: "Cinématiques", page: "/reference/standards/cinematics" },
  universe: { en: "Universe", fr: "Univers", page: "/reference/standards/universe" },
  chart: { en: "Agent Charts", fr: "Agent Charts", page: "/reference/standards/chart" },
  // An app's extension of a chart: its page is in the app's space (`/world` + the language + the path).
  world: { en: "The extension `alta.world`", fr: "L'extension `alta.world`", page: "/world/reference/standards/chart-extension" },
  system: { en: "The state of a machine", fr: "L'état d'une machine", page: "/reference/advanced/specs/alta-system-1" },
  flow: { en: "Flows", fr: "Flows", page: "/reference/advanced/specs/alta-flow-0.1" },
};
const T = {
  en: { title: "Errors", lead: "Every problem `alta lint` can report. Each line of its output ends with the rule id in brackets, `[step.kind]`, and a link to its section here.", fix: "Fix", std: "Standard", read: "How to read a problem", how: "`alta lint` prints the file, the field, the validator's message and the rule, then how to fix it and the link to this page:", more: "When a step does something (`inputs`, `run`, `check`, `human`), three more lines say where, which case, and what you can write instead: `in` names the quest and the step, `detail` the exact case, `hint` the values this file can use (the step's inputs, the executor's arguments, a close name).", from: "(drawn from the guide)", moreLink: "The guide [Make a step that does it](/guides/quests/do-it-step) breaks its example on purpose to show this." },
  fr: { title: "Erreurs", lead: "Chaque problème que `alta lint` peut signaler. Chaque ligne de sa sortie finit par l'identifiant de la règle entre crochets, `[step.kind]`, et un lien vers sa section ici.", fix: "Réparer", std: "Standard", read: "Lire un problème", how: "`alta lint` affiche le fichier, le champ, le message du validateur et la règle, puis comment réparer et le lien vers cette page :", note: "Les descriptions des règles sont en anglais, comme les messages de la CLI.", more: "Quand une étape fait quelque chose (`inputs`, `run`, `check`, `human`), trois lignes de plus disent où, quel cas, et quoi écrire à la place : `in` nomme la quête et l'étape, `detail` le cas exact, `hint` les valeurs que ce fichier peut utiliser (les champs de l'étape, les arguments de l'exécuteur, un nom proche).", from: "(tiré du guide)", moreLink: "Le guide [Faire une étape qui le fait](/fr/guides/quests/do-it-step) casse son exemple exprès pour le montrer." },
};

function page(lang) {
  const t = T[lang];
  const p = lang === "fr" ? "/fr" : "";
  const out = [front({ title: t.title, type: "reference", outline: [2, 2], pageClass: "alta-errors" }), `# ${t.title}\n`, `${t.lead}\n`];
  if (t.note) out.push(`<p class="alta-lang-note">${t.note}</p>\n`);
  out.push(`## ${t.read}\n`, `${t.how}\n`, "<!-- example: docs-site/.generated/quickstart/check-broken.txt -->", "```text [Output]", "(drawn from the quickstart)", "```\n");
  out.push(`${t.more}\n`, "<!-- example: docs-site/.generated/do-it/check-broken.txt -->", "```text [Output]", t.from, "```\n", `${t.moreLink}\n`);
  for (const [std, s] of Object.entries(STANDARDS)) {
    const rules = RULES.filter(r => r.standard === std);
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
    "reference/errors.md": page("en"),
    "fr/reference/errors.md": page("fr"),
    ".generated/rules.json": JSON.stringify(RULES.map(r => ({ id: r.id, summary: r.summary })), null, 1) + "\n",
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "errors");
