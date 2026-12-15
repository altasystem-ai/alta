#!/usr/bin/env node
// The reference of the UI components (docs/ui/PLAN.md P10), generated from packages/ui/src/manifest.ts and
// packages/ui/styles/tokens.css, in English and French: ui/components/index.md (every component at a glance),
// ui/components/<name>.md (its tag, states, attributes, events, parts, slots, string keys) and ui/tokens.md (every
// token with its default value). Anchors are the names themselves, so a link to `#state-running` stays.
// A page's description is what it says of itself, cut at the end of a clause when longer than a description may be
// (shortDescription, lib.mjs); the page's lead keeps the whole sentence.
// The game's components (WORLD_COMPONENTS) are documented in the World docs: their pages, and an index of them, go to
// docs-world/ui/components/; the index of the Alta OS docs lists the others.
// The French of the global space addresses nobody (the infinitive); a page of the World space keeps the game's "tu"
// (worldEventsLead, and what WHAT says of a game component).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, front, shortDescription, writeOrCheck, WORLD_SITE } from "./lib.mjs";
import { DOCS_URL, WORLD_COMPONENTS, WORLD_PATH } from "./sites.mjs";

const { MANIFEST } = await import(pathToFileURL(join(ROOT, "packages/ui/src/manifest.ts")).href);
const TOKENS = readFileSync(join(ROOT, "packages/ui/styles/tokens.css"), "utf8");

/** What each component is for, in a line (EN, FR). */
const WHAT = {
  "provider": ["Gives everything inside it a client, a language, a theme, a colour scheme and motion. Has no look.", "Donne à tout ce qu'il contient un client, une langue, un thème, un mode clair ou sombre et le mouvement. Sans apparence."],
  "plan-card": ["What a run would do, before anything is written: the title, what gets installed or changed, the cost, the details folded away.", "Ce qu'un run ferait, avant que rien ne soit écrit : le titre, ce qui s'installe ou change, le coût, les détails repliés."],
  "agreement": ["The owner's yes to a plan, with what it asks for (a capability, a permission, a sign-in). Nothing runs before it.", "Le oui de la personne à un plan, avec ce qu'il demande (une capacité, une permission, une connexion). Rien ne tourne avant."],
  "run-progress": ["A run going, then how it ended: a progress line, the last activity in words, stop, the log folded, the failure lines.", "Un run en cours, puis sa fin : une barre, la dernière activité en mots, arrêter, le journal replié, les lignes d'échec."],
  "proof-badge": ["What the machine proves about a step: checking, passed, failed, or taken on your word.", "Ce que la machine prouve d'une étape : en vérification, prouvée, en échec, ou confirmée à la main."],
  "condition": ["The state of an installed chart (ready, drifted, repairing, failed…), as a dot, a tag or a line.", "L'état d'un chart installé (prêt, dérivé, en réparation, en échec…), en point, en étiquette ou en ligne."],
  "secret-field": ["A password field the page cannot read: the value goes only to the owner's server, once, and is cleared.", "Un champ mot de passe que la page ne peut pas lire : la valeur ne va qu'au serveur de la personne, une fois, puis s'efface."],
  "choice-group": ["One answer among a few, each with what it needs of the machine; an option the machine cannot take is greyed with its reason.", "Une réponse parmi quelques-unes, chacune avec ce qu'elle demande à la machine ; une option impossible est grisée avec sa raison."],
  "resource-gate": ["What a step needs of the machine (memory, disk, chip), as a sentence or chips.", "Ce qu'une étape demande à la machine (mémoire, disque, puce), en phrase ou en pastilles."],
  "values-form": ["The values a run needs (a name, a time zone, a key), checked as they are typed.", "Les valeurs dont un run a besoin (un nom, un fuseau, une clé), vérifiées pendant la saisie."],
  "signin": ["A sign-in with a tool: a link, a device code, an e-mail, a secret, or the tool's own window.", "Une connexion à un outil : un lien, un code d'appareil, un e-mail, un secret, ou la fenêtre de l'outil."],
  "step-chain": ["The steps of a list in order (an install plan, a flow): the one to do now open, those done folded, those to come shown but closed. The step's line is said by a speaker, with a name and a picture (`<alta-narrator-line>`); `line=\"plain\"` says it as a plain sentence.", "Les étapes d'une liste dans l'ordre (un plan d'installation, un flow) : celle à faire ouverte, celles faites repliées, celles à venir visibles mais fermées. La ligne de l'étape est dite par quelqu'un, avec un nom et une image (`<alta-narrator-line>`) ; `line=\"plain\"` la dit en simple phrase."],
  "narrator-line": ["One line said by the guide, typed out, with a tone.", "Une ligne dite par le guide, tapée lettre à lettre, avec un ton."],
  "unlock-tags": ["What finishing a quest opens: skills, agents, automations, charts, quests.", "Ce que finir une quête ouvre : compétences, agents, automatisations, charts, quêtes."],
  "achievement-toast": ["A short message when something is proved or finished.", "Un court message quand quelque chose est prouvé ou fini."],
  "setup": ["The whole setup of a machine as a few screens: its questions, what will be installed and the one agreement, the install with its progress, then the end. Beside them, a card of the agent fills in with each answer. It plays the `screens` of a guide.", "Toute l'installation d'une machine en quelques écrans : ses questions, ce qui sera installé et l'unique accord, l'installation avec son avancée, puis la fin. À côté, une carte de l'agent se remplit à chaque réponse. Il joue les `screens` d'un guide."],
  "journey": ["The steps of a guide outside the game, in order: done, now, to do, or not needed here; with `play`, the step to do now is played under the list (`line=\"plain\"` passes to its chain).", "Les étapes d'un guide hors du jeu, dans l'ordre : faites, maintenant, à faire, ou pas utiles ici ; avec `play`, l'étape à faire se joue sous la liste (`line=\"plain\"` passe à sa chaîne)."],
  "quest-rail": ["The panel that holds a quest beside the page: normal, wide, full screen or folded; a bottom sheet on a phone; on demand, it opens only when a step needs the person.", "Le panneau qui tient une quête à côté de la page : normal, large, plein écran ou replié ; une feuille du bas sur téléphone ; à la demande, il ne s'ouvre que quand une étape a besoin de toi."],
  "terminal": ["What a run does, as a terminal shows it: the exact command with Copy, then its output as it arrives, secrets masked. Folded by default.", "Ce que fait un run, comme un terminal le montre : la commande exacte avec Copier, puis sa sortie au fil de l'eau, secrets masqués. Replié par défaut."],
  "system-list": ["What runs on this machine (provisional): tabs by kind with their counts, rows grouped to do, installed, available and outside any chart, each with its sync and health; one drawer on a click.", "Ce qui tourne sur cette machine (provisoire) : onglets par type avec leur nombre, lignes groupées à faire, installé, disponible et hors chart, chacune avec sa conformité et sa santé ; un tiroir au clic."],
  "system-drawer": ["The one drawer of the System view (provisional): a chart or an object, its sync and health with the reason, its last repair, its action, and links to where it comes from and what it holds.", "Le tiroir unique de la vue Système (provisoire) : un chart ou un objet, sa conformité et sa santé avec la raison, sa dernière réparation, son action, et des liens vers d'où il vient et ce qu'il contient."],
  "connection-list": ["The connections of a machine of one kind (provisional): its channels, sources or accounts, connected then available, each with what it is used for, its state, who set it up, who uses it and its one action.", "Les connexions d'une machine d'un type (provisoire) : ses canaux, ses sources ou ses comptes, connectés puis disponibles, chacun avec ce à quoi il sert, son état, qui l'a réglé, qui s'en sert et son unique action."],
  "flow-list": ["The flows installed on a machine: what waits for an answer first, then each flow with its steps, its last run and a start button.", "Les flows installés sur une machine : d'abord ce qui attend une réponse, puis chaque flow avec ses étapes, son dernier run et un bouton pour le lancer."],
  "run-list": ["A flow's runs, one row each: state, title, started, duration, steps done, who it waits for, engine.", "Les runs d'un flow, une ligne chacun : état, titre, début, durée, étapes faites, qui il attend, moteur."],
  "flow-header": ["The head of a flow's page: the way back, its title and version, its summary, the start button, its problems and files to approve.", "L'en-tête de la page d'un flow : le chemin de retour, son titre et sa version, son résumé, le bouton pour le lancer, ses problèmes et fichiers à approuver."],
  "run-header": ["The head of a run's page: the way back, its title and state, one line of facts, the engine's page and cancel, the steps done.", "L'en-tête de la page d'un run : le chemin de retour, son titre et son état, une ligne de faits, la page du moteur et l'annulation, les étapes faites."],
  "flow-step": ["The panel of one step: who does it and its code, or with a run each item's state, comments, files and the answer form.", "Le panneau d'une étape : qui la fait et son code, ou avec un run l'état de chaque élément, les commentaires, les fichiers et le formulaire de réponse."],
  "flow-start": ["The form that starts a run from the flow's inputs, with the files to read and approve first.", "Le formulaire qui lance un run à partir des entrées du flow, avec les fichiers à lire et approuver d'abord."],
};

const T = {
  en: {
    idxTitle: "Every component", idxLead: "The elements of `@altasystem/ui`, generated from the library's manifest. Each one is a Custom Element in the light DOM: style it with `data-aui`, `data-state` and `data-part`.",
    comp: "Component", tag: "Tag", what: "What it is",
    states: "States", statesLead: "The closed list `data-state` takes on the element.", noStates: "No state: it only passes things down.",
    attrs: "Other attributes", attrsLead: "On the element, or on a part (`part: attribute`). A list of values is closed.", attr: "Attribute", on: "On", values: "Values", anyValue: "any", flag: "present or absent",
    events: "Events", eventsLead: "Dispatched on the element, bubbling. Listen with `addEventListener`.", noEvents: "No event.",
    parts: "Parts", partsLead: "Every node you can style, as `[data-part=\"…\"]`.", slots: "Slots", slotsLead: "Children with `slot=\"…\"` replace or add to these places.",
    nests: "Draws inside itself", strings: "Words it reads", stringsLead: "Keys of the string tables (override them on `<alta-provider>`).", files: "Files",
    host: "the element", style: "Style it", example: "For example",
    tokTitle: "Tokens", tokLead: "Every `--aui-*` custom property and its neutral default. A theme (`galaxy`, `alta`) or your own CSS changes the values; components read only these names.", token: "Token", def: "Default",
    groups: { color: "Colours", font: "Type", text: "Type sizes", space: "Spacing", radius: "Corners", shadow: "Shadows", dur: "Durations", ease: "Curves", other: "Semantic" },
    back: "All components",
    worldIdxTitle: "The game's components", worldIdxLead: "The elements of `@altasystem/ui` that draw the game's own parts: the guide's line, the quest panel, the journey, what a quest unlocks. Generated from the library's manifest, like the other components of the library.",
  },
  fr: {
    idxTitle: "Tous les composants", idxLead: "Les éléments de `@altasystem/ui`, générés depuis le manifeste de la bibliothèque. Chacun est un Custom Element dans le DOM léger, à styliser avec `data-aui`, `data-state` et `data-part`.",
    comp: "Composant", tag: "Balise", what: "Ce que c'est",
    states: "États", statesLead: "La liste fermée que prend `data-state` sur l'élément.", noStates: "Aucun état : il ne fait que transmettre.",
    attrs: "Autres attributs", attrsLead: "Sur l'élément, ou sur une partie (`partie: attribut`). Une liste de valeurs est fermée.", attr: "Attribut", on: "Sur", values: "Valeurs", anyValue: "libre", flag: "présent ou absent",
    events: "Événements", eventsLead: "Émis sur l'élément, ils remontent. À écouter avec `addEventListener`.", worldEventsLead: "Émis sur l'élément, ils remontent. Écoute-les avec `addEventListener`.", noEvents: "Aucun événement.",
    parts: "Parties", partsLead: "Chaque nœud stylable, en `[data-part=\"…\"]`.", slots: "Emplacements", slotsLead: "Des enfants avec `slot=\"…\"` remplacent ou complètent ces endroits.",
    nests: "Dessine en lui-même", strings: "Mots qu'il lit", stringsLead: "Clés des tables de textes (à surcharger sur `<alta-provider>`).", files: "Fichiers",
    host: "l'élément", style: "Le styliser", example: "Par exemple",
    tokTitle: "Jetons", tokLead: "Chaque propriété `--aui-*` et sa valeur neutre par défaut. Un thème (`galaxy`, `alta`) ou la CSS de la page change les valeurs ; les composants ne lisent que ces noms.", token: "Jeton", def: "Défaut",
    groups: { color: "Couleurs", font: "Typographie", text: "Tailles de texte", space: "Espacements", radius: "Coins", shadow: "Ombres", dur: "Durées", ease: "Courbes", other: "Sémantiques" },
    back: "Tous les composants",
    worldIdxTitle: "Les composants du jeu", worldIdxLead: "Les éléments de `@altasystem/ui` qui dessinent les parties propres au jeu : la ligne du guide, le panneau de quête, le parcours, ce qu'une quête débloque. Générés depuis le manifeste de la bibliothèque, comme ses autres composants.",
  },
};

const code = s => `\`${s}\``;
const cell = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const prefix = lang => (lang === "fr" ? "/fr" : "");
const files = {};
const worldFiles = {};
const isWorld = name => WORLD_COMPONENTS.includes(name);
/** The address of a component's page, from a page of the site `from` ("docs" or "world"). */
const compHref = (name, lang, from) => {
  const path = `${prefix(lang)}/ui/components/${name}`;
  const on = isWorld(name) ? "world" : "docs";
  // To the World space: its path on the site; to the global space, from the World space: its address (sites.mjs).
  return on === from ? path : `${on === "world" ? WORLD_PATH : DOCS_URL}${path}`;
};

for (const lang of ["en", "fr"]) {
  const t = T[lang], p = prefix(lang), dir = lang === "fr" ? "fr/ui" : "ui", w = name => WHAT[name]?.[lang === "fr" ? 1 : 0] ?? "";
  const row = c => `| [${c.name}](${p}/ui/components/${c.name}) | ${code(`<${c.tag}>`)} | ${cell(w(c.name))} |`;
  const head = `| ${t.comp} | ${t.tag} | ${t.what} |\n|---|---|---|\n`;
  // The indexes: the library's components here, the game's in the World docs.
  files[`${dir}/components/index.md`] = front({ title: t.idxTitle, type: "reference", description: shortDescription(t.idxLead.replace(/`/g, "")) }) + `# ${t.idxTitle}\n\n${t.idxLead}\n\n${head}`
    + MANIFEST.filter(c => !isWorld(c.name)).map(row).join("\n") + "\n";
  worldFiles[`${dir}/components/index.md`] = front({ title: t.worldIdxTitle, type: "reference", description: shortDescription(t.worldIdxLead.replace(/`/g, "")) }) + `# ${t.worldIdxTitle}\n\n${t.worldIdxLead}\n\n${head}`
    + MANIFEST.filter(c => isWorld(c.name)).map(row).join("\n") + "\n";
  // One page per component.
  for (const c of MANIFEST) {
    const from = isWorld(c.name) ? "world" : "docs";
    const out = [front({ title: c.tag, type: "reference", description: shortDescription(w(c.name)) }), `# ${code(`<${c.tag}>`)}\n\n${w(c.name)}\n\n[${t.back}](${p}/ui/components/)\n`];
    out.push(`## ${t.states}\n\n${c.states.length ? `${t.statesLead}\n\n${c.states.map(s => `- <span id="state-${s}"></span>${code(s)}`).join("\n")}` : t.noStates}\n`);
    const data = Object.entries(c.data ?? {});
    if (data.length) {
      out.push(`## ${t.attrs}\n\n${t.attrsLead}\n\n| ${t.attr} | ${t.on} | ${t.values} |\n|---|---|---|\n` + data.map(([k, vs]) => {
        const [part, attr] = k.includes(":") ? k.split(":") : [null, k];
        const vals = vs.length === 1 && vs[0] === "" ? t.flag : vs.length ? vs.map(code).join(", ") : t.anyValue;
        return `| ${code(`data-${attr}`)} | ${part ? code(part) : t.host} | ${vals} |`;
      }).join("\n") + "\n");
    }
    out.push(`## ${t.events}\n\n${c.events.length ? `${(from === "world" && t.worldEventsLead) || t.eventsLead}\n\n${c.events.map(e => `- <span id="event-${e}"></span>${code(e)}`).join("\n")}` : t.noEvents}\n`);
    if (c.parts.length) out.push(`## ${t.parts}\n\n${t.partsLead}\n\n${c.parts.map(code).join(" · ")}\n`);
    if (c.slots?.length) out.push(`## ${t.slots}\n\n${t.slotsLead}\n\n${c.slots.map(code).join(" · ")}\n`);
    if (c.nests?.length) out.push(`## ${t.nests}\n\n${c.nests.map(n => `[${code(`<alta-${n}>`)}](${compHref(n, lang, from)})`).join(" · ")}\n`);
    const ex = c.states[0] ? `[data-aui="${c.name}"][data-state="${c.states.at(-1)}"]${c.parts[0] ? ` [data-part="${c.parts[0]}"]` : ""} { /* … */ }` : `[data-aui="${c.name}"] { /* … */ }`;
    out.push(`## ${t.style}\n\n\`\`\`css\n${ex}\n\`\`\`\n`);
    if (c.strings.length) out.push(`## ${t.strings}\n\n${t.stringsLead}\n\n${c.strings.map(code).join(" · ")}\n`);
    out.push(`## ${t.files}\n\n${c.files.map(f => code(`packages/ui/${f}`)).join(" · ")}\n`);
    (from === "world" ? worldFiles : files)[`${dir}/components/${c.name}.md`] = out.join("\n");
  }
  // The tokens.
  const decl = [...TOKENS.matchAll(/(--aui-[a-z0-9-]+)\s*:\s*([^;]+);/g)];
  const seen = new Map();
  for (const [, name, value] of decl) if (!seen.has(name)) seen.set(name, value.trim().replace(/\s+/g, " "));
  const group = n => (/^--aui-color-|^--aui-condition-/.test(n) ? "color" : /^--aui-font-/.test(n) ? "font" : /^--aui-text-/.test(n) ? "text" : /^--aui-space-/.test(n) ? "space"
    : /^--aui-radius-/.test(n) ? "radius" : /^--aui-shadow-/.test(n) ? "shadow" : /^--aui-dur-/.test(n) ? "dur" : /^--aui-ease-/.test(n) ? "ease" : "other");
  const byGroup = Object.keys(t.groups).map(g => [g, [...seen].filter(([n]) => group(n) === g)]).filter(([, xs]) => xs.length);
  files[`${dir}/tokens.md`] = front({ title: t.tokTitle, type: "reference", description: shortDescription(t.tokLead.replace(/`/g, "")) }) + `# ${t.tokTitle}\n\n${t.tokLead}\n\n` + byGroup.map(([g, xs]) =>
    `## ${t.groups[g]}\n\n| ${t.token} | ${t.def} |\n|---|---|\n${xs.map(([n, v]) => `| ${code(n)} | ${code(cell(v))} |`).join("\n")}\n`).join("\n");
}

writeOrCheck(files, process.argv.includes("--check"), "gen-ui");
writeOrCheck(worldFiles, process.argv.includes("--check"), "gen-ui (World docs)", WORLD_SITE);
