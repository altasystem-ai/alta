import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
// The navigation of the docs, declared once for both languages. Every public page is listed here: the test "no orphan
// page" reads the built site, and a page that is not in a sidebar is not reachable.
// Paths are written without the language prefix; the French site puts /fr/ in front of each.
// The site is a list of SECTIONS (at the bottom): each one is a tab of the top bar and a sidebar for its pages. A new
// top-level section is one more entry there, nothing else.
// Eight sections. A developer comes for one of three paths, and the first three tabs after Get started are those paths, in
// order: write a chart (Agent Charts), publish and sell it (Registry), plug in a runtime (Runtimes). Then Build worlds,
// UI components, Reference, Contribute. A page belongs to the section of its address (the sidebar is chosen by the longest prefix).
import type { DefaultTheme } from "vitepress";

export type Lang = "en" | "fr";
type L = { en: string; fr: string };
interface Item { text: L; link?: string; items?: Item[]; collapsed?: boolean; badge?: L }

const t = (en: string, fr: string): L => ({ en, fr });

// ---------------------------------------------------------------- Get started

const START: Item[] = [
  {
    text: t("Get started", "Démarrer"), items: [
      { text: t("Quickstart", "Démarrage rapide"), link: "/quickstart" },
      { text: t("Install the CLI", "Installer la CLI"), link: "/start/install" },
      { text: t("Use with your agent", "Avec ton agent"), link: "/start/agents" },
      { text: t("How Alta works", "Comment marche Alta"), link: "/start/how-it-works" },
    ],
  },
  {
    text: t("Three paths", "Trois chemins"), items: [
      { text: t("Write a chart", "Écrire un chart"), link: "/charts/" },
      { text: t("Publish and sell in the registry", "Publier et vendre dans le registre"), link: "/marketplace/publish" },
      { text: t("Plug in a runtime", "Brancher un runtime"), link: "/runtimes/" },
      { text: t("If you know Kubernetes", "Si tu connais Kubernetes"), link: "/start/kubernetes" },
    ],
  },
  {
    text: t("Help", "Aide"), items: [
      { text: t("Troubleshooting", "Dépannage"), link: "/troubleshooting" },
      { text: t("Changelog", "Journal des changements"), link: "/changelog" },
    ],
  },
];

// ---------------------------------------------------------------- Agent Charts

/** Agent Charts: the package format of an agent, a team or a module (docs/standards/alta-chart-0.1.md). */
const CHARTS: Item[] = [
  {
    text: t("Agent Charts", "Agent Charts"), items: [
      { text: t("What a chart is", "Ce qu'est un chart"), link: "/charts/" },
      { text: t("Your first chart in 5 minutes", "Ton premier chart en 5 minutes"), link: "/charts/quickstart" },
    ],
  },
  {
    text: t("Concepts", "Concepts"), items: [
      { text: t("Anatomy of a chart", "Anatomie d'un chart"), link: "/charts/concepts/anatomy" },
      { text: t("Values", "Valeurs"), link: "/charts/concepts/values" },
      { text: t("Needs", "Besoins"), link: "/charts/concepts/needs" },
      { text: t("Sign-ins", "Connexions"), link: "/charts/concepts/sign-ins" },
      { text: t("Parts", "Parties"), link: "/charts/concepts/parts" },
      { text: t("Proofs", "Preuves"), link: "/charts/concepts/proofs" },
      { text: t("Repairs and grants", "Réparations et accords permanents"), link: "/charts/concepts/repairs" },
      { text: t("Conditions", "États"), link: "/charts/concepts/conditions" },
      { text: t("Dependencies", "Dépendances"), link: "/charts/concepts/dependencies" },
      { text: t("Locality and online services", "Localité et services en ligne"), link: "/charts/concepts/locality" },
      { text: t("Trust", "Confiance"), link: "/charts/concepts/trust" },
      { text: t("How the game renders a chart", "Comment le jeu montre un chart"), link: "/charts/concepts/from-chart-to-quests" },
    ],
  },
  {
    text: t("Guides", "Guides"), items: [
      { text: t("Package an agent", "Empaqueter un agent"), link: "/charts/guides/agent" },
      { text: t("Package a module", "Empaqueter un module"), link: "/charts/guides/module" },
      { text: t("Package a quest pack", "Empaqueter un pack de quêtes"), link: "/charts/guides/quest-pack" },
      { text: t("A paid business agent, end to end", "Un agent métier payant, de bout en bout"), link: "/charts/guides/business-agent" },
      { text: t("Say what your chart needs online", "Dire ce que ton chart utilise en ligne"), link: "/charts/guides/declare-services" },
      { text: t("Sign in to a site for your agent", "Connecter ton agent à un site"), link: "/charts/guides/browser-signin" },
      { text: t("Browse the catalog in the game", "Parcourir le catalogue dans le jeu"), link: "/charts/guides/catalog" },
      { text: t("Let the owner allow a repair", "Laisser la personne autoriser une réparation"), link: "/charts/guides/repairs" },
      { text: t("Share an agent", "Partager un agent"), link: "/charts/guides/share" },
      { text: t("Coming from Helm", "Si tu viens de Helm"), link: "/charts/guides/from-helm" },
    ],
  },
  {
    text: t("Reference", "Référence"), items: [
      { text: t("Chart reference", "Référence des charts"), link: "/charts/reference" },
      { text: t("Every field of chart.json", "Chaque champ de chart.json"), link: "/reference/standards/chart" },
      { text: t("Errors of alta lint", "Erreurs de alta lint"), link: "/reference/errors" },
      { text: t("Specification", "Spécification"), link: "/reference/advanced/specs/alta-chart-0.1" },
    ],
  },
];

// ---------------------------------------------------------------- Runtimes

/** The program that keeps agents alive, behind its adapter (docs/standards/alta-runtime-0.1.md). */
const RUNTIMES: Item[] = [
  {
    text: t("Runtimes", "Runtimes"), items: [
      { text: t("What a runtime is", "Ce qu'est un runtime"), link: "/runtimes/" },
      { text: t("Write your adapter", "Écrire ton adaptateur"), link: "/runtimes/write-an-adapter" },
      { text: t("Test it: alta runtime test", "Le tester : alta runtime test"), link: "/runtimes/write-an-adapter#test" },
    ],
  },
  {
    text: t("Reference", "Référence"), items: [
      { text: t("alta.runtime/0.1", "alta.runtime/0.1"), link: "/runtimes/reference" },
      { text: t("alta runtime", "alta runtime"), link: "/reference/cli/runtime" },
      { text: t("Specification", "Spécification"), link: "/reference/advanced/specs/alta-runtime-0.1" },
    ],
  },
];

// ---------------------------------------------------------------- Marketplace

/** The registry: publish (and later sell) a chart in a charts repository, and where charts come from that are not on the machine. */
const MARKETPLACE: Item[] = [
  {
    text: t("Registry", "Registre"), items: [
      { text: t("How the marketplace works", "Comment marche la marketplace"), link: "/marketplace/" },
    ],
  },
  {
    text: t("Publish and sell", "Publier et vendre"), items: [
      { text: t("Publish a chart", "Publier un chart"), link: "/marketplace/publish" },
      { text: t("How charts are reviewed", "Comment les charts sont relus"), link: "/marketplace/review" },
      { text: t("Badges", "Badges"), link: "/marketplace/badges" },
      { text: t("Run a charts repository", "Tenir un dépôt de charts"), link: "/marketplace/run-a-repository" },
    ],
  },
  {
    text: t("Install", "Installer"), items: [
      { text: t("Find and install a chart", "Trouver et installer un chart"), link: "/marketplace/find-and-install" },
      { text: t("Add a repository", "Ajouter un dépôt"), link: "/marketplace/add-a-repository" },
      { text: t("Report a chart", "Signaler un chart"), link: "/marketplace/report" },
    ],
  },
  {
    text: t("Reference", "Référence"), items: [
      { text: t("alta publish", "alta publish"), link: "/reference/cli/publish" },
      { text: t("alta search", "alta search"), link: "/reference/cli/search" },
      { text: t("alta pull", "alta pull"), link: "/reference/cli/pull" },
      { text: t("alta repo", "alta repo"), link: "/reference/cli/repo" },
      { text: t("The index format", "Le format de l'index"), link: "/reference/advanced/specs/alta-index-0.1" },
    ],
  },
];

// ---------------------------------------------------------------- Build worlds

const WORLDS: Item[] = [
  { text: t("Build worlds", "Créer des mondes"), items: [{ text: t("All guides", "Tous les guides"), link: "/guides/" }] },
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
    text: t("Worlds", "Mondes"), items: [
      { text: t("Create a universe", "Créer un univers"), link: "/guides/universes/create" },
      { text: t("Create an onboarding variant", "Créer une variante d'onboarding"), link: "/guides/onboarding/variant" },
      { text: t("Create a cinematic", "Créer une cinématique"), link: "/guides/cinematics/scene" },
      { text: t("Send an agent on a mission", "Envoyer un agent en mission"), link: "/guides/missions/send-agent" },
    ],
  },
  {
    text: t("Concepts", "Concepts"), collapsed: false, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/concepts/" },
      { text: t("The world model", "Le modèle du monde"), link: "/concepts/world-model" },
      { text: t("Quests and proof", "Quêtes et preuves"), link: "/concepts/quests-and-proof" },
      { text: t("Consent", "L'accord du joueur"), link: "/concepts/consent" },
      { text: t("The game does it, the player agrees", "Le jeu le fait, le joueur accepte"), link: "/concepts/do-it" },
      { text: t("Universes", "Univers"), link: "/concepts/universes" },
      { text: t("Standards and versions", "Standards et versions"), link: "/concepts/standards-and-versions" },
      { text: t("Platforms", "Systèmes"), link: "/concepts/platforms" },
    ],
  },
  {
    text: t("Tools", "Outils"), items: [
      { text: t("Validate in CI", "Valider en CI"), link: "/guides/tools/validate-ci" },
      { text: t("Connect the author MCP", "Brancher le MCP auteur"), link: "/guides/tools/connect-mcp" },
    ],
  },
  {
    text: t("Recipes", "Recettes"), collapsed: true, items: [
      { text: t("All recipes", "Toutes les recettes"), link: "/recipes/" },
      { text: t("Autocomplete in your editor", "Autocomplétion dans ton éditeur"), link: "/recipes/editor-schemas" },
      { text: t("Check a repository in GitHub Actions", "Vérifier un dépôt dans GitHub Actions"), link: "/recipes/ci-github-actions" },
      { text: t("Check a file from a Node script", "Vérifier un fichier depuis un script Node"), link: "/recipes/validate-from-node" },
      { text: t("Generate twenty quests from a table", "Générer vingt quêtes depuis un tableau"), link: "/recipes/generate-quests" },
      { text: t("A daily quest that resets at 4 am", "Une quête quotidienne qui se remet à zéro à 4 h"), link: "/recipes/daily-at-4am" },
      { text: t("A different step on each system", "Une étape différente sur chaque système"), link: "/recipes/step-per-system" },
      { text: t("Translate a pack", "Traduire un pack"), link: "/recipes/translate-pack" },
      { text: t("Compute a chart's digest", "Calculer l'empreinte d'un chart"), link: "/recipes/chart-digest" },
      { text: t("Pin a commit and fill source", "Épingler un commit et remplir source"), link: "/recipes/pin-commit" },
      { text: t("Let an agent write a pack", "Faire écrire un pack par un agent"), link: "/recipes/agent-writes-pack" },
    ],
  },
];

// ---------------------------------------------------------------- UI components

/** The UI components (@altasystem/ui): the hand-written pages, then the reference generated by gen-ui.mjs. */
const UI_COMPONENTS = ["provider", "plan-card", "agreement", "run-progress", "proof-badge", "condition", "secret-field", "choice-group", "resource-gate",
  "values-form", "signin", "step-chain", "narrator-line", "unlock-tags", "achievement-toast", "quest-rail", "journey", "terminal", "system-list", "system-drawer"];
const UI: Item[] = [
  {
    text: t("UI components", "Composants UI"), items: [
      { text: t("What they are", "Ce que c'est"), link: "/ui/" },
      { text: t("A plan card in five minutes", "Une carte de plan en cinq minutes"), link: "/ui/quickstart" },
      { text: t("Theming", "Thèmes"), link: "/ui/theming" },
      { text: t("Secrets", "Secrets"), link: "/ui/secrets" },
      { text: t("The quest panel", "Le panneau de quête"), link: "/ui/rail" },
    ],
  },
  {
    text: t("Reference", "Référence"), items: [
      { text: t("Every component", "Tous les composants"), link: "/ui/components/" },
      { text: t("Tokens", "Jetons"), link: "/ui/tokens" },
      ...UI_COMPONENTS.map(c => ({ text: t(`alta-${c}`, `alta-${c}`), link: `/ui/components/${c}` })),
    ],
  },
];

// ---------------------------------------------------------------- Reference

/** The generated pages of the core API (one per core/ file), read from their folder so a new core file is never an orphan. */
const CORE_API = readdirSync(fileURLToPath(new URL("../reference/advanced/core-api/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();

/** The specifications, in English, generated from docs/standards/. */
const SPECS: [string, string][] = [["alta-game-0.3", "alta.game/0.3"], ["alta-game-0.2", "alta.game/0.2"], ["alta-onboarding-0.3", "alta.onboarding/0.3"], ["alta-onboarding-0.2", "alta.onboarding/0.2"], ["alta-cinematics-0.1", "alta.cinematics/0.1"],
  ["alta-universe-0.1", "alta.universe/0.1"], ["alta-chart-0.1", "alta.chart/0.1"], ["alta-runtime-0.1", "alta.runtime/0.1"], ["alta-index-0.1", "alta.index/0.1"], ["alta-attestation-0.1", "alta.attestation/0.1"], ["alta-system-1", "alta.system/1"], ["platform", "platform"], ["resources", "resources"], ["missions", "missions"],
  ["runs-routes-checks", "runs, routes, checks"], ["hosted-mode", "hosted mode"], ["client-extension-points", "client extension points"],
  ["alta-control-0.1", "alta.control/0.1"], ["alta-install-0.1", "alta.install/0.1"], ["alta-server-0.1", "alta.server/0.1"], ["test-fakes", "test fakes"]];

const CLI_VERBS = ["chart", "lint", "package", "template", "install", "upgrade", "rollback", "uninstall", "status", "repo", "search", "pull", "repairs", "runtime", "new", "dev", "publish", "verify", "attest", "schemas"];
const CLI_COMMANDS: Item[] = CLI_VERBS.map(v => ({ text: t(`alta ${v}`, `alta ${v}`), link: `/reference/cli/${v}` }));

const REFERENCE: Item[] = [
  { text: t("Reference", "Référence"), items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/" }, { text: t("Errors", "Erreurs"), link: "/reference/errors" }] },
  { text: t("The alta CLI", "La CLI alta"), collapsed: false, items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/cli/" }, ...CLI_COMMANDS] },
  {
    text: t("Standards", "Standards"), items: [
      { text: t("Which file for what", "Quel fichier pour quoi"), link: "/reference/standards/" },
      { text: t("Quests", "Quêtes"), link: "/reference/standards/quests" },
      { text: t("Onboarding", "Onboarding"), link: "/reference/standards/onboarding" },
      { text: t("Cinematics", "Cinématiques"), link: "/reference/standards/cinematics" },
      { text: t("Universe", "Univers"), link: "/reference/standards/universe" },
      { text: t("Agent Chart", "Agent Chart"), link: "/reference/standards/chart" },
      { text: t("Mission", "Mission"), link: "/reference/standards/mission" },
      { text: t("Support", "Support"), link: "/reference/standards/support" },
      { text: t("Closed lists", "Listes fermées"), link: "/reference/standards/closed-lists" },
      { text: t("Executors", "Exécuteurs"), link: "/reference/standards/executors" },
      { text: t("Check types", "Types de vérification"), link: "/reference/standards/checks" },
    ],
  },
  {
    text: t("SDK", "SDK"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/sdk/" },
      ...["validate", "explain", "scaffold", "pack", "schemas", "steps", "types"].map(v => ({ text: t(v, v), link: `/reference/sdk/${v}` })),
    ],
  },
  {
    text: t("Author MCP", "MCP auteur"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/mcp/" },
      { text: t("Setup", "Installation"), link: "/reference/mcp/setup" },
      { text: t("Tools", "Outils"), link: "/reference/mcp/tools" },
      { text: t("Consent", "Accord"), link: "/reference/mcp/consent" },
      { text: t("Views", "Vues"), link: "/reference/mcp/views" },
    ],
  },
  {
    text: t("Advanced", "Avancé"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/advanced/" },
      { text: t("Internal contracts", "Contrats internes"), link: "/reference/advanced/internals" },
      { text: t("Specifications", "Spécifications"), link: "/reference/advanced/specs/" },
      ...SPECS.map(([f, name]) => ({ text: t(name, name), link: `/reference/advanced/specs/${f}` })),
      { text: t("Core API", "API du cœur"), link: "/reference/advanced/core-api/" },
      ...CORE_API.map(f => ({ text: t(f.replace("-", "/"), f.replace("-", "/")), link: `/reference/advanced/core-api/${f}` })),
    ],
  },
];

// ---------------------------------------------------------------- Contribute

const CONTRIBUTE: Item[] = [{
  text: t("Contribute", "Contribuer"), items: [
    { text: t("Ways to contribute", "Comment contribuer"), link: "/contribute/" },
    { text: t("Your first pull request", "Ta première pull request"), link: "/contribute/pull-request" },
    { text: t("Improve the docs", "Améliorer la doc"), link: "/contribute/docs" },
    { text: t("Propose a change to a standard", "Proposer un changement de standard"), link: "/contribute/standards" },
    { text: t("How decisions are made", "Comment les décisions se prennent"), link: "/contribute/governance" },
    { text: t("Report a vulnerability", "Signaler une faille"), link: "/contribute/security" },
  ],
}];

// ---------------------------------------------------------------- rendering

/** Generated in English only: the French site links to them as they are. */
export const EN_ONLY = /^\/reference\/advanced\/(core-api|specs)\//;
const at = (lang: Lang, link: string) => (lang === "fr" && !EN_ONLY.test(link) ? `/fr${link}` : link);
function render(items: Item[], lang: Lang): DefaultTheme.SidebarItem[] {
  return items.map(i => ({
    text: i.text[lang], ...(i.link ? { link: at(lang, i.link) } : {}), ...(i.collapsed !== undefined ? { collapsed: i.collapsed } : {}),
    ...(i.items ? { items: render(i.items, lang) } : {}),
  }));
}

/** A top-level section: its tab in the top bar (`link`, active on `match`) and the sidebar of the pages under `prefixes`. */
export interface Section { id: string; text: L; link: string; match: string; prefixes: string[]; groups: Item[] }

export const SECTIONS: Section[] = [
  { id: "start", text: t("Get started", "Démarrer"), link: "/quickstart", match: "^/(fr/)?(quickstart|start/|troubleshooting|changelog)", prefixes: ["/quickstart", "/start/", "/troubleshooting", "/changelog"], groups: START },
  { id: "charts", text: t("Agent Charts", "Agent Charts"), link: "/charts/", match: "^/(fr/)?charts/", prefixes: ["/charts/"], groups: CHARTS },
  { id: "marketplace", text: t("Registry", "Registre"), link: "/marketplace/", match: "^/(fr/)?marketplace/", prefixes: ["/marketplace/"], groups: MARKETPLACE },
  { id: "runtimes", text: t("Runtimes", "Runtimes"), link: "/runtimes/", match: "^/(fr/)?runtimes/", prefixes: ["/runtimes/"], groups: RUNTIMES },
  { id: "worlds", text: t("Build worlds", "Créer des mondes"), link: "/guides/", match: "^/(fr/)?(guides|concepts|recipes)/", prefixes: ["/guides/", "/concepts/", "/recipes/"], groups: WORLDS },
  { id: "ui", text: t("UI components", "Composants UI"), link: "/ui/", match: "^/(fr/)?ui/", prefixes: ["/ui/"], groups: UI },
  { id: "reference", text: t("Reference", "Référence"), link: "/reference/", match: "^/(fr/)?reference/", prefixes: ["/reference/"], groups: REFERENCE },
  { id: "contribute", text: t("Contribute", "Contribuer"), link: "/contribute/", match: "^/(fr/)?contribute/", prefixes: ["/contribute/"], groups: CONTRIBUTE },
];

export function nav(lang: Lang): DefaultTheme.NavItem[] {
  return SECTIONS.map(n => ({ text: n.text[lang], link: at(lang, n.link), activeMatch: n.match }));
}

/** One sidebar per section; VitePress takes the longest prefix that matches. */
export function sidebar(lang: Lang): DefaultTheme.SidebarMulti {
  const p = lang === "fr" ? "/fr" : "";
  return Object.fromEntries(SECTIONS.flatMap(s => s.prefixes.map(prefix => [`${p}${prefix}`, render(s.groups, lang)])));
}

/** Every page the navigation names, without language prefix (for the tests and the stub pages). */
export function allLinks(): string[] {
  const out: string[] = [];
  const walk = (items: Item[]) => items.forEach(i => { if (i.link) out.push(i.link); if (i.items) walk(i.items); });
  walk(SECTIONS.flatMap(s => s.groups));
  return [...new Set(out)];
}
