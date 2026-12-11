import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
// The navigation of the docs, declared once for both languages. Every public page is listed here: the test "no orphan
// page" reads the built site, and a page that is not in a sidebar is not reachable.
// Paths are written without the language prefix; the French site puts /fr/ in front of each.
// The site is a list of SECTIONS (at the bottom): each one is a tab of the top bar and a sidebar for its pages. A new
// top-level section is one more entry there, nothing else.
// Seven sections. A developer comes for one of three paths, and the first three tabs after Get started are those paths, in
// order: write a chart (Agent Charts), publish and sell it (Registry), plug in a runtime (Runtimes). Then UI components,
// Reference, Contribute. A page belongs to the section of its address (the sidebar is chosen by the longest prefix).
// The quest and world pages are a site of their own, docs-world/ (its navigation: docs-world/.vitepress/nav.ts).
import { makeNav, t, type Item, type Section } from "./nav-lib.ts";

export type { Lang } from "./nav-lib.ts";

// ---------------------------------------------------------------- Get started

const START: Item[] = [
  {
    text: t("Get started", "Démarrer"), items: [
      { text: t("Quickstart", "Démarrage rapide"), link: "/charts/quickstart" },
      { text: t("Install Alta OS", "Installer Alta OS"), link: "/start/alta-os" },
      { text: t("Install the CLI", "Installer la CLI"), link: "/start/install" },
      { text: t("From Alta OS to your first installed chart", "D'Alta OS à ton premier chart installé"), link: "/start/developer" },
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
      { text: t("Deploy your first chart with Alta", "Déploie ton premier chart avec Alta"), link: "/charts/tour" },
    ],
  },
  {
    text: t("Concepts", "Concepts"), items: [
      { text: t("How it fits together", "Comment tout s'imbrique"), link: "/charts/concepts/overview" },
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
    ],
  },
  {
    text: t("Guides", "Guides"), items: [
      { text: t("Package an agent", "Empaqueter un agent"), link: "/charts/guides/agent" },
      { text: t("Package a module", "Empaqueter un module"), link: "/charts/guides/module" },
      { text: t("A paid business agent, end to end", "Un agent métier payant, de bout en bout"), link: "/charts/guides/business-agent" },
      { text: t("Say what your chart needs online", "Dire ce que ton chart utilise en ligne"), link: "/charts/guides/declare-services" },
      { text: t("Sign in to a site for your agent", "Connecter ton agent à un site"), link: "/charts/guides/browser-signin" },
      { text: t("Say how your chart repairs itself", "Dire comment ton chart se répare"), link: "/charts/guides/repairs" },
      { text: t("Say what happens with events", "Dire ce qui se passe avec des événements"), link: "/charts/guides/emit-events" },
      { text: t("Ship a flow with your chart", "Livrer un flow avec ton chart"), link: "/charts/guides/ship-flows" },
      { text: t("Give your agents an MCP server", "Donner un serveur MCP à tes agents"), link: "/charts/guides/mcp-servers" },
      { text: t("Give your chart a database", "Donner une base de données à ton chart"), link: "/charts/guides/own-database" },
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

// ---------------------------------------------------------------- UI components

/** The UI components (@altasystem/ui): the hand-written pages, then the reference generated by gen-ui.mjs. */
const UI_COMPONENTS = ["provider", "plan-card", "agreement", "run-progress", "proof-badge", "condition", "secret-field", "choice-group", "resource-gate",
  "values-form", "signin", "step-chain", "terminal", "system-list", "system-drawer", "flow-list", "run-list", "flow-header", "run-header", "flow-step",
  "flow-start"];
const UI: Item[] = [
  {
    text: t("UI components", "Composants UI"), items: [
      { text: t("What they are", "Ce que c'est"), link: "/ui/" },
      { text: t("A plan card in five minutes", "Une carte de plan en cinq minutes"), link: "/ui/quickstart" },
      { text: t("Theming", "Thèmes"), link: "/ui/theming" },
      { text: t("Secrets", "Secrets"), link: "/ui/secrets" },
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
const SPECS: [string, string][] = [["alta-chart-0.1", "alta.chart/0.1"], ["alta-runtime-0.1", "alta.runtime/0.1"], ["alta-index-0.1", "alta.index/0.1"], ["alta-attestation-0.1", "alta.attestation/0.1"], ["alta-system-1", "alta.system/1"], ["alta-flow-0.1", "alta.flow/0.1"], ["alta-event-0.1", "alta.event/0.1"], ["alta-app-0.1", "alta.app/0.1"], ["platform", "platform"], ["resources", "resources"],
  ["runs-routes-checks", "runs, routes, checks"], ["hosted-mode", "hosted mode"],
  ["alta-control-0.1", "alta.control/0.1"], ["alta-install-0.1", "alta.install/0.1"], ["alta-server-0.1", "alta.server/0.1"], ["test-fakes", "test fakes"]];

const CLI_VERBS = ["chart", "lint", "package", "template", "install", "upgrade", "rollback", "uninstall", "status", "repo", "search", "pull", "repairs", "runtime", "publish", "verify", "attest", "schemas"];
const CLI_COMMANDS: Item[] = CLI_VERBS.map(v => ({ text: t(`alta ${v}`, `alta ${v}`), link: `/reference/cli/${v}` }));

const REFERENCE: Item[] = [
  { text: t("Reference", "Référence"), items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/" }, { text: t("Errors", "Erreurs"), link: "/reference/errors" }] },
  { text: t("The alta CLI", "La CLI alta"), collapsed: false, items: [{ text: t("Overview", "Vue d'ensemble"), link: "/reference/cli/" }, ...CLI_COMMANDS] },
  {
    text: t("Standards", "Standards"), items: [
      { text: t("Which file for what", "Quel fichier pour quoi"), link: "/reference/standards/" },
      { text: t("Agent Chart", "Agent Chart"), link: "/reference/standards/chart" },
      { text: t("Support", "Support"), link: "/reference/standards/support" },
      { text: t("Closed lists", "Listes fermées"), link: "/reference/standards/closed-lists" },
      { text: t("Executors", "Exécuteurs"), link: "/reference/standards/executors" },
      { text: t("Check types", "Types de vérification"), link: "/reference/standards/checks" },
    ],
  },
  {
    text: t("Recipes", "Recettes"), collapsed: true, items: [
      { text: t("All recipes", "Toutes les recettes"), link: "/recipes/" },
      { text: t("Autocomplete in your editor", "Autocomplétion dans ton éditeur"), link: "/recipes/editor-schemas" },
      { text: t("Check a repository in GitHub Actions", "Vérifier un dépôt dans GitHub Actions"), link: "/recipes/ci-github-actions" },
      { text: t("Check a file from a Node script", "Vérifier un fichier depuis un script Node"), link: "/recipes/validate-from-node" },
      { text: t("Compute a chart's digest", "Calculer l'empreinte d'un chart"), link: "/recipes/chart-digest" },
      { text: t("Pin a commit and fill source", "Épingler un commit et remplir source"), link: "/recipes/pin-commit" },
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

export const SECTIONS: Section[] = [
  { id: "start", text: t("Get started", "Démarrer"), link: "/start/install", match: "^/(fr/)?(start/|troubleshooting|changelog)", prefixes: ["/start/", "/troubleshooting", "/changelog"], groups: START },
  { id: "charts", text: t("Agent Charts", "Agent Charts"), link: "/charts/", match: "^/(fr/)?charts/", prefixes: ["/charts/"], groups: CHARTS },
  { id: "marketplace", text: t("Registry", "Registre"), link: "/marketplace/", match: "^/(fr/)?marketplace/", prefixes: ["/marketplace/"], groups: MARKETPLACE },
  { id: "runtimes", text: t("Runtimes", "Runtimes"), link: "/runtimes/", match: "^/(fr/)?runtimes/", prefixes: ["/runtimes/"], groups: RUNTIMES },
  { id: "ui", text: t("UI components", "Composants UI"), link: "/ui/", match: "^/(fr/)?ui/", prefixes: ["/ui/"], groups: UI },
  { id: "reference", text: t("Reference", "Référence"), link: "/reference/", match: "^/(fr/)?(reference|recipes)/", prefixes: ["/reference/", "/recipes/"], groups: REFERENCE },
  { id: "contribute", text: t("Contribute", "Contribuer"), link: "/contribute/", match: "^/(fr/)?contribute/", prefixes: ["/contribute/"], groups: CONTRIBUTE },
];

export const { nav, sidebar, allLinks } = makeNav(SECTIONS, EN_ONLY);
