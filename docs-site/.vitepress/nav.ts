import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
// The navigation of the docs, declared once for both languages. Every public page is listed here: the test "no orphan
// page" reads the built site, and a page that is not in a sidebar is not reachable.
// Paths are written without the language prefix; the French site puts /fr/ in front of each.
// The site is a list of SECTIONS (at the bottom): each one is a tab of the top bar and a sidebar for its pages. A new
// top-level section is one more entry there, nothing else.
// Five sections, each a tab of the top bar: Get started, Charts, Store, Extend, Reference. A sidebar has two levels
// (a group, then its pages) and a group holds at most seven pages; only the generated reference lists (the commands,
// the components, the specifications, the core API) are longer, and those are collapsed. A page is named once in the
// sidebar of its own section; a link to another section belongs in the page's text.
// A page belongs to the section of its address (the sidebar is chosen by the longest prefix).
// The quest and world pages are a site of their own, docs-world/ (its navigation: docs-world/.vitepress/nav.ts).
import { makeNav, t, type Item, type Section } from "./nav-lib.ts";

export type { Lang } from "./nav-lib.ts";

// ---------------------------------------------------------------- Get started

const START: Item[] = [
  {
    text: t("Get started", "Démarrer"), items: [
      { text: t("Quickstart", "Démarrage rapide"), link: "/start/quickstart" },
      { text: t("Install a chart on a Mac", "Installer un chart sur un Mac"), link: "/start/first-install" },
      { text: t("Install Alta OS", "Installer Alta OS"), link: "/start/alta-os" },
      { text: t("Install the CLI", "Installer la CLI"), link: "/start/install" },
      { text: t("How Alta works", "Comment marche Alta"), link: "/start/how-it-works" },
      { text: t("Use with an AI agent", "Utiliser avec un agent IA"), link: "/start/agents" },
    ],
  },
  {
    text: t("Resources", "Ressources"), items: [
      { text: t("Troubleshooting", "Dépannage"), link: "/troubleshooting" },
      { text: t("Changelog", "Journal des changements"), link: "/changelog" },
      { text: t("If you know Kubernetes", "En venant de Kubernetes"), link: "/start/kubernetes" },
      { text: t("Contribute", "Contribuer"), link: "/contribute/" },
    ],
  },
];

// ---------------------------------------------------------------- Charts

/** Agent Charts: the package format of an agent, a team or a module (docs/standards/alta-chart-0.2.md). */
const CHARTS: Item[] = [
  {
    text: t("Charts", "Charts"), items: [
      { text: t("What a chart is", "Ce qu'est un chart"), link: "/charts/" },
      { text: t("How it fits together", "Comment tout s'imbrique"), link: "/charts/concepts/overview" },
      { text: t("Tutorial: deploy a team chart", "Tutoriel : déployer un chart d'équipe"), link: "/charts/tour" },
    ],
  },
  {
    text: t("What a chart declares", "Ce qu'un chart déclare"), items: [
      { text: t("Anatomy of a chart", "Anatomie d'un chart"), link: "/charts/concepts/anatomy" },
      { text: t("Values", "Valeurs"), link: "/charts/concepts/values" },
      { text: t("Needs", "Besoins"), link: "/charts/concepts/needs" },
      { text: t("Sign-ins", "Connexions"), link: "/charts/concepts/sign-ins" },
      { text: t("Parts", "Parties"), link: "/charts/concepts/parts" },
      { text: t("Dependencies", "Dépendances"), link: "/charts/concepts/dependencies" },
    ],
  },
  {
    text: t("How a chart stays working", "Comment un chart reste en marche"), items: [
      { text: t("Proofs", "Preuves"), link: "/charts/concepts/proofs" },
      { text: t("Repairs and grants", "Réparations et accords permanents"), link: "/charts/concepts/repairs" },
      { text: t("Conditions", "États"), link: "/charts/concepts/conditions" },
      { text: t("Locality and online services", "Localité et services en ligne"), link: "/charts/concepts/locality" },
      { text: t("Trust", "Confiance"), link: "/charts/concepts/trust" },
    ],
  },
  {
    text: t("Package", "Empaqueter"), items: [
      { text: t("Package an agent", "Empaqueter un agent"), link: "/charts/guides/agent" },
      { text: t("Package a module", "Empaqueter un module"), link: "/charts/guides/module" },
      { text: t("Package a skill", "Empaqueter une compétence"), link: "/charts/guides/skill" },
      { text: t("Build a business agent", "Construire un agent métier"), link: "/charts/guides/business-agent" },
      { text: t("Bundle a whole service", "Réunir un service entier en un bundle"), link: "/charts/guides/bundle" },
      { text: t("Share an agent", "Partager un agent"), link: "/charts/guides/share" },
      { text: t("Migrate from Helm", "Venir de Helm"), link: "/charts/guides/from-helm" },
    ],
  },
  {
    text: t("Connect to services", "Relier à des services"), items: [
      { text: t("Declare online services", "Déclarer les services en ligne"), link: "/charts/guides/declare-services" },
      { text: t("Sign an agent in to a site", "Connecter un agent à un site"), link: "/charts/guides/browser-signin" },
      { text: t("Install MCP servers", "Installer des serveurs MCP"), link: "/charts/guides/mcp-servers" },
      { text: t("Own a database", "Posséder une base de données"), link: "/charts/guides/own-database" },
      { text: t("Make a connector chart", "Faire un chart de connexion"), link: "/charts/guides/connector" },
      { text: t("Write a book connector", "Écrire un connecteur de livres"), link: "/charts/guides/library-connector" },
    ],
  },
  {
    text: t("Automate", "Automatiser"), items: [
      { text: t("Schedule an agent", "Planifier un agent"), link: "/charts/guides/automations" },
      { text: t("Ship flows and triggers", "Livrer des flows et des déclencheurs"), link: "/charts/guides/ship-flows" },
      { text: t("Personalise a chart", "Personnaliser un chart"), link: "/charts/guides/personalise" },
      { text: t("What a chart makes", "Ce que fait un chart"), link: "/charts/guides/output" },
      { text: t("Emit events", "Émettre des événements"), link: "/charts/guides/emit-events" },
      { text: t("Port a flow built with Claude agents", "Porter un flow fait avec des agents Claude"), link: "/charts/guides/flow-from-claude-agents" },
      { text: t("Give an agent a skill learned from books", "Donner à un agent un skill appris dans les livres"), link: "/charts/guides/learn-from-books" },
    ],
  },
  {
    text: t("Work in a space", "Travailler dans un espace"), items: [
      { text: t("Install an agent in a space", "Installer un agent dans un espace"), link: "/charts/guides/spaces" },
      { text: t("Share what a space knows", "Partager ce que sait un espace"), link: "/charts/guides/space-knowledge" },
      { text: t("Agents that talk to each other", "Des agents qui se parlent"), link: "/charts/guides/agent-threads" },
      { text: t("An agent that makes a dashboard", "Un agent qui fait un tableau de bord"), link: "/charts/guides/agent-dashboards" },
      { text: t("Give the page of an agent its own tabs", "Donner des onglets à la page d'un agent"), link: "/charts/guides/instance-views" },
    ],
  },
  {
    text: t("Keep it working", "Garder en marche"), items: [
      { text: t("Declare repairs", "Déclarer les réparations"), link: "/charts/guides/repairs" },
      { text: t("Find out why a chart does not work", "Trouver pourquoi un chart ne marche pas"), link: "/charts/guides/diagnose" },
    ],
  },
  {
    text: t("Recipes", "Recettes"), items: [
      { text: t("All recipes", "Toutes les recettes"), link: "/recipes/" },
      { text: t("Get autocomplete in an editor", "Autocomplétion dans un éditeur"), link: "/recipes/editor-schemas" },
      { text: t("Check a repository in GitHub Actions", "Vérifier un dépôt dans GitHub Actions"), link: "/recipes/ci-github-actions" },
      { text: t("Check a file from a Node script", "Vérifier un fichier depuis un script Node"), link: "/recipes/validate-from-node" },
      { text: t("Compute a chart's digest", "Calculer l'empreinte d'un chart"), link: "/recipes/chart-digest" },
      { text: t("Pin a commit and fill source", "Épingler un commit et remplir source"), link: "/recipes/pin-commit" },
    ],
  },
  { text: t("Reference", "Référence"), items: [{ text: t("Chart reference", "Référence des charts"), link: "/charts/reference" }] },
];

// ---------------------------------------------------------------- Store

/** The store: publish (and later sell) a chart in a charts repository, and where charts come from that are not on the machine. */
const MARKETPLACE: Item[] = [
  { text: t("Store", "Store"), items: [{ text: t("How the store works", "Comment marche le store"), link: "/marketplace/" }] },
  {
    text: t("Install", "Installer"), items: [
      { text: t("Find and install a chart", "Trouver et installer un chart"), link: "/marketplace/find-and-install" },
      { text: t("Install a plugin", "Installer un plugin"), link: "/marketplace/install-a-plugin" },
      { text: t("Add a repository", "Ajouter un dépôt"), link: "/marketplace/add-a-repository" },
      { text: t("Report a chart", "Signaler un chart"), link: "/marketplace/report" },
    ],
  },
  {
    text: t("Publish", "Publier"), items: [
      { text: t("Publish a chart", "Publier un chart"), link: "/marketplace/publish" },
      { text: t("Publish a plugin", "Publier un plugin"), link: "/marketplace/publish-a-plugin" },
      { text: t("How charts are reviewed", "Comment les charts sont relus"), link: "/marketplace/review" },
      { text: t("Badges", "Badges"), link: "/marketplace/badges" },
      { text: t("Run a charts repository", "Tenir un dépôt de charts"), link: "/marketplace/run-a-repository" },
    ],
  },
];

// ---------------------------------------------------------------- Extend

/** Extend Alta OS: plug in a runtime behind its adapter (docs/standards/alta-runtime-0.1.md), or show the engine's
 *  plans and proofs in an app with the UI components (@altasystem/ui; their reference is generated by gen-ui.mjs). */
const UI_ORDER = ["provider", "plan-card", "agreement", "run-progress", "proof-badge", "condition", "secret-field", "choice-group", "resource-gate",
  "values-form", "signin", "step-chain", "setup", "terminal", "system-list", "system-drawer", "connection-list", "flow-list", "run-list", "flow-header", "run-header", "flow-step",
  "flow-start", "chart-catalog", "chart-preview", "chart-detail"];
/** The generated pages of the components, read from their folder so a new component is never an orphan: the order
 *  above first, then a page it does not name yet, by name. */
const UI_PAGES = readdirSync(fileURLToPath(new URL("../ui/components/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();
const UI_COMPONENTS = [...UI_ORDER.filter(c => UI_PAGES.includes(c)), ...UI_PAGES.filter(c => !UI_ORDER.includes(c))];
const EXTEND: Item[] = [
  {
    text: t("Runtimes", "Runtimes"), items: [
      { text: t("What a runtime is", "Ce qu'est un runtime"), link: "/runtimes/" },
      { text: t("Write an adapter", "Écrire un adaptateur"), link: "/runtimes/write-an-adapter" },
      { text: t("Adapter reference", "Référence de l'adaptateur"), link: "/runtimes/reference" },
    ],
  },
  {
    text: t("UI components", "Composants UI"), items: [
      { text: t("What they are", "Ce que c'est"), link: "/ui/" },
      { text: t("Quickstart: a plan card", "Démarrage rapide : une carte de plan"), link: "/ui/quickstart" },
      { text: t("Theming", "Thèmes"), link: "/ui/theming" },
      { text: t("Secrets", "Secrets"), link: "/ui/secrets" },
      { text: t("Tokens", "Jetons"), link: "/ui/tokens" },
    ],
  },
  {
    text: t("Components", "Composants"), collapsed: true, items: [
      { text: t("Every component", "Tous les composants"), link: "/ui/components/" },
      ...UI_COMPONENTS.map(c => ({ text: t(`alta-${c}`, `alta-${c}`), link: `/ui/components/${c}` })),
    ],
  },
];

// ---------------------------------------------------------------- Reference

/** The generated pages of the core API (one per core/ file), read from their folder so a new core file is never an orphan. */
const CORE_API = readdirSync(fileURLToPath(new URL("../reference/advanced/core-api/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();

/** The specifications, in English, generated from docs/standards/: the pages named here in this order, then a page of
 *  the folder this list does not name yet, under its file name, so a new specification is never an orphan. */
const SPEC_NAMES: [string, string][] = [["alta-chart-0.2", "alta.chart/0.2"], ["alta-runtime-0.1", "alta.runtime/0.1"], ["alta-index-0.1", "alta.index/0.1"], ["alta-attestation-0.1", "alta.attestation/0.1"], ["alta-system-1", "alta.system/1"], ["alta-spaces-0.1", "alta.spaces/0.1"], ["alta-flow-0.1", "alta.flow/0.1"], ["alta-skill-0.1", "alta.skill/0.1"], ["alta-plugin-0.1", "alta-plugin 0.1"], ["alta-event-0.1", "alta.event/0.1"], ["alta-knowledge-0.1", "alta.knowledge/0.1"], ["alta-decisions-0.1", "alta.decisions/0.1"], ["alta-alerts-0.1", "alta.alerts/0.1"], ["alta-thread-0.1", "alta.thread/0.1"], ["alta-dashboard-0.1", "alta.dashboard/0.1"], ["alta-memory-0.2", "alta.memory/0.2"], ["alta-activity-0.1", "alta.activity/0.1"], ["alta-app-0.1", "alta.app/0.1"], ["alta-os-extension-0.1", "alta.os extension 0.1"], ["platform", "platform"], ["resources", "resources"],
  ["runs-routes-checks", "runs, routes, checks"], ["hosted-mode", "hosted mode"],
  ["alta-control-0.1", "alta.control/0.1"], ["alta-install-0.1", "alta.install/0.1"], ["alta-server-0.1", "alta.server/0.1"], ["test-fakes", "test fakes"]];
const SPEC_PAGES = readdirSync(fileURLToPath(new URL("../reference/advanced/specs/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();
const SPECS: [string, string][] = [...SPEC_NAMES.filter(([f]) => SPEC_PAGES.includes(f)), ...SPEC_PAGES.filter(f => !SPEC_NAMES.some(([n]) => n === f)).map((f): [string, string] => [f, f])];

/** The generated pages of the CLI reference (one per command), read from their folder so a new command is never an orphan. */
const CLI_PAGES = readdirSync(fileURLToPath(new URL("../reference/cli/", import.meta.url)))
  .filter(f => f.endsWith(".md") && f !== "index.md").map(f => f.slice(0, -3)).sort();
/** Their order in the sidebar: what an author runs, what acts on a machine, what the store needs, then the rest. A
 *  command page this list does not name yet follows them, by name. */
const CLI_ORDER = [
  "chart", "lint", "template", "package", "schemas",
  "install", "upgrade", "rollback", "uninstall", "status", "repairs", "flow", "space", "project", "knowledge", "decisions", "agreements", "alerts", "system",
  "repo", "search", "pull", "publish", "verify", "attest",
  "runtime", "telemetry",
];
const CLI_VERBS = [...CLI_ORDER.filter(v => CLI_PAGES.includes(v)), ...CLI_PAGES.filter(v => !CLI_ORDER.includes(v))];
const CLI_COMMANDS: Item[] = CLI_VERBS.map(v => ({ text: t(`alta ${v}`, `alta ${v}`), link: `/reference/cli/${v}` }));

const REFERENCE: Item[] = [
  {
    text: t("Reference", "Référence"), items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/" },
      { text: t("Errors", "Erreurs"), link: "/reference/errors" },
      { text: t("Glossary", "Glossaire"), link: "/reference/glossary" },
    ],
  },
  { text: t("CLI", "CLI"), collapsed: false, items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/cli/" }, ...CLI_COMMANDS] },
  {
    text: t("Chart format", "Format des charts"), items: [
      { text: t("Which file for what", "Quel fichier pour quoi"), link: "/reference/standards/" },
      { text: t("chart.json fields", "Champs de chart.json"), link: "/reference/standards/chart" },
      { text: t("Executors", "Exécuteurs"), link: "/reference/standards/executors" },
      { text: t("Check types", "Types de vérification"), link: "/reference/standards/checks" },
      { text: t("Closed lists", "Listes fermées"), link: "/reference/standards/closed-lists" },
      { text: t("Support", "Support"), link: "/reference/standards/support" },
    ],
  },
  {
    text: t("SDK", "SDK"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/sdk/" },
      ...["validate", "explain", "scaffold", "pack", "schemas", "steps", "types"].map(v => ({ text: t(v, v), link: `/reference/sdk/${v}` })),
    ],
  },
  {
    text: t("MCP server", "Serveur MCP"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/mcp/" },
      { text: t("Setup", "Installation"), link: "/reference/mcp/setup" },
      { text: t("Tools", "Outils"), link: "/reference/mcp/tools" },
    ],
  },
  {
    text: t("Specifications", "Spécifications"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/advanced/specs/" },
      ...SPECS.map(([f, name]) => ({ text: t(name, name), link: `/reference/advanced/specs/${f}` })),
    ],
  },
  {
    text: t("Core API", "API du cœur"), collapsed: true, items: [
      { text: t("Overview", "Vue d'ensemble"), link: "/reference/advanced/core-api/" },
      { text: t("Internal contracts", "Contrats internes"), link: "/reference/advanced/internals" },
      ...CORE_API.map(f => ({ text: t(f.replace("-", "/"), f.replace("-", "/")), link: `/reference/advanced/core-api/${f}` })),
    ],
  },
];

// ---------------------------------------------------------------- Contribute

/** Not a tab of the top bar: the home page and the Get started sidebar lead to it. */
const CONTRIBUTE: Item[] = [{
  text: t("Contribute", "Contribuer"), items: [
    { text: t("Ways to contribute", "Comment contribuer"), link: "/contribute/" },
    { text: t("Open a first pull request", "Ouvrir une première pull request"), link: "/contribute/pull-request" },
    { text: t("Improve the docs", "Améliorer la doc"), link: "/contribute/docs" },
    { text: t("Propose a change to a standard", "Proposer un changement de standard"), link: "/contribute/standards" },
    { text: t("How decisions are made", "Comment les décisions se prennent"), link: "/contribute/governance" },
    { text: t("Report a vulnerability", "Signaler une faille"), link: "/contribute/security" },
  ],
}];

// ---------------------------------------------------------------- rendering

/** Generated in English only: the French site links to them as they are. */
export const EN_ONLY = /^\/reference\/advanced\/(core-api|specs)\//;

export const SECTIONS: Section[] = [
  { id: "start", text: t("Get started", "Démarrer"), link: "/start/quickstart", match: "^/(fr/)?(start/|troubleshooting|changelog)", prefixes: ["/start/", "/troubleshooting", "/changelog"], groups: START },
  { id: "charts", text: t("Charts", "Charts"), link: "/charts/", match: "^/(fr/)?(charts|recipes)/", prefixes: ["/charts/", "/recipes/"], groups: CHARTS },
  { id: "marketplace", text: t("Store", "Store"), link: "/marketplace/", match: "^/(fr/)?marketplace/", prefixes: ["/marketplace/"], groups: MARKETPLACE },
  { id: "extend", text: t("Extend", "Étendre"), link: "/runtimes/", match: "^/(fr/)?(runtimes|ui)/", prefixes: ["/runtimes/", "/ui/"], groups: EXTEND },
  { id: "reference", text: t("Reference", "Référence"), link: "/reference/", match: "^/(fr/)?reference/", prefixes: ["/reference/"], groups: REFERENCE },
  { id: "contribute", text: t("Contribute", "Contribuer"), link: "/contribute/", match: "^/(fr/)?contribute/", prefixes: ["/contribute/"], groups: CONTRIBUTE, tab: false },
];

export const { nav, sidebar, allLinks } = makeNav(SECTIONS, EN_ONLY);
