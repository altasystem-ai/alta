// The words of Alta OS's own page (the setup cards' words come from the UI library and the quests).
// English first. Nobody is addressed, in either language (decision of 8 December 2026: no "tu" or "vous" outside
// World); tests/texts.test.ts checks it.
export type Lang = "en" | "fr";

const en = {
  "app.name": "Alta OS",
  "nav.label": "Pages",
  "nav.system": "System",
  "system.title": "What runs on this Mac",
  "system.lead": "By kind. Each row says its role, where it comes from, whether it is as installed and whether it works; a click opens the details on the right.",
  "system.tabs": "Filter by kind",
  "system.demo": "Example: this Mac is not read yet. The real state comes once the server serves it.",
  "nav.setup": "Setup",
  "nav.apps": "Apps",
  "apps.missing": "This app is not in this version of Alta OS.",
  "apps.frame": "{app}: {entry}",
  "lang.label": "Language",
  "demo.badge": "Demo",
  "demo.note": "Demo: nothing runs on this Mac.",
  "setup.title": "Set up this Mac",
  "setup.lead": "Alta OS installs OpenClaw, the assistant and the AI it thinks with, a memory, the team and voice. Each step shows what it will do, and runs only after agreement.",
  "setup.steps": "Setup steps",
  "setup.missing": "Not available yet in this version of Alta OS ({quest}): {what} The setup goes on without it.",
  "setup.chart": "The install of {chart}: what it asks for first, then each step.",
  "setup.step": "One step of {chart}, to do again.",
  "setup.all": "Back to the whole setup",
  "nav.flows": "Flows",
  "flows.title": "What this Mac does step by step",
  "flows.lead": "Each flow is a sequence of steps, each done by an agent, a script or a person. A flow opens on its runs and its graph.",
  "flows.demo": "Example: the server does not serve flows yet. These are the two example flows; nothing runs on this Mac.",
  "flows.tabs.flow": "Views of the flow",
  "flows.tabs.run": "Views of the run",
  "flows.tab.runs": "Runs",
  "flows.tab.graph": "Graph",
  "flows.tab.engine": "Details in {engine}",
  "flows.engine.line": "The {engine} engine's own page: each attempt of each step, and its log.",
  "flows.engine.all": "All runs in {engine}",
  "flows.engine.allHint": "{engine}'s own page, in the browser",
  "flows.graph.hint": "A click on a step shows who does it, what it reads and writes, and its code.",
  "flows.graph.hintRun": "A click on a step shows its state, what was said, and the answer to give when it waits for someone.",
  "flows.graph.label": "Graph of {flow}",
  "flows.graph.labelRun": "Graph of the run {run}",
  "flows.graph.back": "if no · {max} max",
  "flows.graph.controls": "Graph controls",
  "flows.graph.zoomIn": "Zoom in",
  "flows.graph.zoomOut": "Zoom out",
  "flows.graph.fit": "Show the whole flow",
  "flows.close": "Close",
  "setup.writesOff": "Actions are off: Alta OS's server was started without the right to install. Each step can still be planned and read.",
};
export type Key = keyof typeof en;

const fr: Record<Key, string> = {
  "app.name": "Alta OS",
  "nav.label": "Pages",
  "nav.system": "Système",
  "system.title": "Ce qui tourne sur ce Mac",
  "system.lead": "Par type. Chaque ligne dit son rôle, d'où elle vient, si elle est conforme et si elle fonctionne ; un clic ouvre le détail à droite.",
  "system.tabs": "Filtrer par type",
  "system.demo": "Exemple : ce Mac n'est pas encore lu. Le vrai état arrive quand le serveur le donnera.",
  "nav.setup": "Installation",
  "nav.apps": "Apps",
  "apps.missing": "Cette app n'est pas dans cette version d'Alta OS.",
  "apps.frame": "{app} : {entry}",
  "lang.label": "Langue",
  "demo.badge": "Démo",
  "demo.note": "Démo : rien ne s'exécute sur ce Mac.",
  "setup.title": "Installer ce Mac",
  "setup.lead": "Alta OS installe OpenClaw, l'assistant et l'IA avec laquelle il réfléchit, une mémoire, l'équipe et la voix. Chaque étape montre ce qu'elle va faire, et ne s'exécute qu'après accord.",
  "setup.steps": "Étapes de l'installation",
  "setup.missing": "Pas encore disponible dans cette version d'Alta OS ({quest}) : {what} L'installation continue sans elle.",
  "setup.chart": "L'installation de {chart} : ce qu'elle demande d'abord, puis chaque étape.",
  "setup.step": "Une étape de {chart}, à refaire.",
  "setup.all": "Revenir à toute l'installation",
  "nav.flows": "Flows",
  "flows.title": "Ce que ce Mac fait étape par étape",
  "flows.lead": "Chaque flow est une suite d'étapes, chacune faite par un agent, un script ou une personne. Un flow s'ouvre sur ses runs et son schéma.",
  "flows.demo": "Exemple : le serveur ne sert pas encore les flows. Ce sont les deux flows d'exemple ; rien ne tourne sur ce Mac.",
  "flows.tabs.flow": "Vues du flow",
  "flows.tabs.run": "Vues du run",
  "flows.tab.runs": "Runs",
  "flows.tab.graph": "Schéma",
  "flows.tab.engine": "Détail dans {engine}",
  "flows.engine.line": "La page du moteur {engine} lui-même : chaque essai de chaque étape, et son journal.",
  "flows.engine.all": "Tous les runs dans {engine}",
  "flows.engine.allHint": "La page de {engine} elle-même, dans le navigateur",
  "flows.graph.hint": "Un clic sur une étape montre qui la fait, ce qu'elle lit et écrit, et son code.",
  "flows.graph.hintRun": "Un clic sur une étape montre son état, ce qui a été dit, et la réponse à donner quand elle attend quelqu'un.",
  "flows.graph.label": "Schéma de {flow}",
  "flows.graph.labelRun": "Schéma du run {run}",
  "flows.graph.back": "si non · {max} max",
  "flows.graph.controls": "Commandes du schéma",
  "flows.graph.zoomIn": "Agrandir",
  "flows.graph.zoomOut": "Réduire",
  "flows.graph.fit": "Voir tout le flow",
  "flows.close": "Fermer",
  "setup.writesOff": "Les actions sont coupées : le serveur d'Alta OS a été lancé sans le droit d'installer. Chaque étape peut quand même être planifiée et lue.",
};

export const TABLES: Record<Lang, Record<Key, string>> = { en, fr };

export function tr(lang: Lang, key: Key, vars: Record<string, string | number> = {}): string {
  return (TABLES[lang][key] ?? en[key]).replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
/** A text of the standard ({ en, fr }) in this language. */
export const textIn = (x: { en?: string; fr?: string } | string | undefined | null, lang: Lang): string =>
  !x ? "" : typeof x === "string" ? x : (x[lang] ?? x.en ?? "");
export const firstLang = (): Lang => (navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en");
