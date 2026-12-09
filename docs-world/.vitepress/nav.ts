// The navigation of the Alta World space, declared once for both languages, with the helpers of the global space
// (docs-site/.vitepress/nav-lib.ts). Every public page is listed here: tests/docs-spaces.test.ts reads the built site,
// and a page that is not in a sidebar is not reachable. A page belongs to the section of its address (the sidebar is
// chosen by the longest prefix). Paths are written without the language prefix and without the site's base (/docs).
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { makeNav, t, type Item, type Section } from "../../docs-site/.vitepress/nav-lib.ts";
// @ts-ignore: a plain ESM script of the docs
import { WORLD_COMPONENTS, WORLD_SPECS } from "../../docs-site/scripts/sites.mjs";

export type { Lang } from "../../docs-site/.vitepress/nav-lib.ts";

// ---------------------------------------------------------------- Get started

const START: Item[] = [
  {
    text: t("Get started", "Démarrer"), items: [
      { text: t("Quickstart", "Démarrage rapide"), link: "/quickstart" },
      { text: t("All guides", "Tous les guides"), link: "/guides/" },
    ],
  },
  { text: t("Help", "Aide"), items: [{ text: t("Troubleshooting", "Dépannage"), link: "/troubleshooting" }, { text: t("Changelog", "Journal des changements"), link: "/changelog" }] },
];

// ---------------------------------------------------------------- Quests

const QUESTS: Item[] = [
  {
    text: t("Quests", "Quêtes"), items: [
      { text: t("Create a quest pack", "Créer un pack de quêtes"), link: "/guides/quests/create-pack" },
      { text: t("Prove a step with a check", "Prouver une étape par la machine"), link: "/guides/quests/prove-with-checks" },
      { text: t("Make a step that does it", "Faire une étape qui le fait"), link: "/guides/quests/do-it-step" },
      { text: t("Make a step act", "Faire agir une étape"), link: "/guides/quests/run-actions" },
      { text: t("Add a sign-in to your quest", "Ajoute une connexion à ta quête"), link: "/guides/quests/sign-in-step" },
      { text: t("Daily and repeatable quests", "Quêtes quotidiennes et répétables"), link: "/guides/quests/daily-repeatable" },
      { text: t("One step per system", "Une étape par système"), link: "/guides/quests/per-os" },
      { text: t("What a step needs of the machine", "Ce qu'une étape demande à la machine"), link: "/guides/quests/resources" },
    ],
  },
  {
    text: t("Share", "Partager"), items: [
      { text: t("Package a quest pack", "Empaqueter un pack de quêtes"), link: "/guides/quest-pack" },
      { text: t("Browse the catalog in the game", "Parcourir le catalogue dans le jeu"), link: "/guides/catalog" },
    ],
  },
  {
    text: t("Tools", "Outils"), items: [
      { text: t("Validate in CI", "Valider en CI"), link: "/guides/tools/validate-ci" },
      { text: t("Connect the author MCP", "Brancher le MCP auteur"), link: "/guides/tools/connect-mcp" },
    ],
  },
];

// ---------------------------------------------------------------- Worlds

const WORLDS: Item[] = [
  {
    text: t("Worlds", "Mondes"), items: [
      { text: t("Create a universe", "Créer un univers"), link: "/guides/universes/create" },
      { text: t("Create an onboarding variant", "Créer une variante d'onboarding"), link: "/guides/onboarding/variant" },
      { text: t("Create a cinematic", "Créer une cinématique"), link: "/guides/cinematics/scene" },
      { text: t("Send an agent on a mission", "Envoyer un agent en mission"), link: "/guides/missions/send-agent" },
    ],
  },
];

// ---------------------------------------------------------------- Concepts

const CONCEPTS: Item[] = [
  {
    text: t("Concepts", "Concepts"), items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/concepts/" },
      { text: t("The world model", "Le modèle du monde"), link: "/concepts/world-model" },
      { text: t("Quests and proof", "Quêtes et preuves"), link: "/concepts/quests-and-proof" },
      { text: t("Consent", "L'accord du joueur"), link: "/concepts/consent" },
      { text: t("The game does it, the player agrees", "Le jeu le fait, le joueur accepte"), link: "/concepts/do-it" },
      { text: t("Universes", "Univers"), link: "/concepts/universes" },
      { text: t("How the game renders a chart", "Comment le jeu montre un chart"), link: "/concepts/from-chart-to-quests" },
      { text: t("Standards and versions", "Standards et versions"), link: "/concepts/standards-and-versions" },
      { text: t("Platforms", "Systèmes"), link: "/concepts/platforms" },
    ],
  },
];

// ---------------------------------------------------------------- Recipes

const RECIPES: Item[] = [
  {
    text: t("Recipes", "Recettes"), items: [
      { text: t("All recipes", "Toutes les recettes"), link: "/recipes/" },
      { text: t("Generate twenty quests from a table", "Générer vingt quêtes depuis un tableau"), link: "/recipes/generate-quests" },
      { text: t("A daily quest that resets at 4 am", "Une quête quotidienne qui se remet à zéro à 4 h"), link: "/recipes/daily-at-4am" },
      { text: t("A different step on each system", "Une étape différente sur chaque système"), link: "/recipes/step-per-system" },
      { text: t("Translate a pack", "Traduire un pack"), link: "/recipes/translate-pack" },
      { text: t("Let an agent write a pack", "Faire écrire un pack par un agent"), link: "/recipes/agent-writes-pack" },
    ],
  },
];

// ---------------------------------------------------------------- UI

/** The game's UI components: the panel guide, then the reference generated by docs-site/scripts/gen-ui.mjs. */
const UI: Item[] = [
  { text: t("UI", "UI"), items: [{ text: t("The quest panel", "Le panneau de quête"), link: "/ui/rail" }] },
  {
    text: t("Components", "Composants"), items: [
      { text: t("The game's components", "Les composants du jeu"), link: "/ui/components/" },
      ...WORLD_COMPONENTS.map((c: string) => ({ text: t(`alta-${c}`, `alta-${c}`), link: `/ui/components/${c}` })),
    ],
  },
];

// ---------------------------------------------------------------- Reference

const SPEC_NAMES: Record<string, string> = { "world-standards": "the game's standards", missions: "missions", "client-extension-points": "client extension points", "alta-world-extension-0.1": "alta.world extension 0.1", "world-routes": "the game's routes", "world-resources": "resources in the game", "world-test-fixtures": "browser-test fixtures" };
const specName = (s: string) => SPEC_NAMES[s] ?? s.replace(/^alta-([a-z]+)-(\d+)\.(\d+)$/, "alta.$1/$2.$3");
/** Every specification page generated into this site, read from its folder so a new one is never an orphan. */
const SPECS = readdirSync(fileURLToPath(new URL("../reference/specs/", import.meta.url))).filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3));
const ORDERED = [...WORLD_SPECS.filter((s: string) => SPECS.includes(s)), ...SPECS.filter(s => !WORLD_SPECS.includes(s))];

/** The generated pages of the core API of the apps layer's files (one per file), read from their folder. */
const CORE_API = readdirSync(fileURLToPath(new URL("../reference/core-api/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();

const REFERENCE: Item[] = [
  { text: t("Reference", "Référence"), items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/" }, { text: t("Errors", "Erreurs"), link: "/reference/errors" }] },
  {
    text: t("The alta world commands", "Les commandes alta world"), items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/cli/" },
      ...["new", "dev", "template"].map(c => ({ text: t(`alta world ${c}`, `alta world ${c}`), link: `/reference/cli/world-${c}` })),
    ],
  },
  {
    text: t("SDK", "SDK"), collapsed: true, items: [
      { text: t("@altasystem/sdk/world", "@altasystem/sdk/world"), link: "/reference/sdk/" },
      { text: t("scaffold", "scaffold"), link: "/reference/sdk/scaffold" },
      { text: t("Universe packs", "Packs d'univers"), link: "/reference/sdk/packs" },
    ],
  },
  { text: t("Author MCP", "MCP auteur"), collapsed: true, items: [{ text: t("World tools", "Outils World"), link: "/reference/mcp/tools" }] },
  {
    text: t("Formats", "Formats"), items: [
      { text: t("Quests", "Quêtes"), link: "/reference/standards/quests" },
      { text: t("Check types", "Types de vérification"), link: "/reference/standards/checks" },
      { text: t("Onboarding", "Onboarding"), link: "/reference/standards/onboarding" },
      { text: t("Cinematics", "Cinématiques"), link: "/reference/standards/cinematics" },
      { text: t("Universe", "Univers"), link: "/reference/standards/universe" },
      { text: t("Mission", "Mission"), link: "/reference/standards/mission" },
      { text: t("Chart extension", "Extension d'un chart"), link: "/reference/standards/chart-extension" },
    ],
  },
  { text: t("Specifications", "Spécifications"), collapsed: true, items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/specs/" }, ...ORDERED.map(s => ({ text: t(specName(s), specName(s)), link: `/reference/specs/${s}` }))] },
  {
    text: t("Core API", "API du cœur"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/core-api/" },
      ...CORE_API.map(f => ({ text: t(f.replace("-", "/"), f.replace("-", "/")), link: `/reference/core-api/${f}` })),
    ],
  },
];

// ---------------------------------------------------------------- rendering

/** Generated in English only: the French site links to them as they are. */
export const EN_ONLY = /^\/reference\/(specs|core-api)\//;

export const SECTIONS: Section[] = [
  { id: "start", text: t("Get started", "Démarrer"), link: "/quickstart", match: "^/(fr/)?(quickstart|troubleshooting|changelog|guides/$|guides/index)", prefixes: ["/quickstart", "/troubleshooting", "/changelog", "/guides/index"], groups: START },
  { id: "quests", text: t("Quests", "Quêtes"), link: "/guides/quests/create-pack", match: "^/(fr/)?guides/(quests/|quest-pack|catalog|tools/)", prefixes: ["/guides/quests/", "/guides/quest-pack", "/guides/catalog", "/guides/tools/"], groups: QUESTS },
  { id: "worlds", text: t("Worlds", "Mondes"), link: "/guides/universes/create", match: "^/(fr/)?guides/(universes|onboarding|cinematics|missions)/", prefixes: ["/guides/universes/", "/guides/onboarding/", "/guides/cinematics/", "/guides/missions/"], groups: WORLDS },
  { id: "concepts", text: t("Concepts", "Concepts"), link: "/concepts/", match: "^/(fr/)?concepts/", prefixes: ["/concepts/"], groups: CONCEPTS },
  { id: "recipes", text: t("Recipes", "Recettes"), link: "/recipes/", match: "^/(fr/)?recipes/", prefixes: ["/recipes/"], groups: RECIPES },
  { id: "ui", text: t("UI", "UI"), link: "/ui/rail", match: "^/(fr/)?ui/", prefixes: ["/ui/"], groups: UI },
  { id: "reference", text: t("Reference", "Référence"), link: "/reference/", match: "^/(fr/)?reference/", prefixes: ["/reference/"], groups: REFERENCE },
];

export const { nav, sidebar, allLinks } = makeNav(SECTIONS, EN_ONLY);
