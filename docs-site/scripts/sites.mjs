// The documentation of Alta is one site at one address, ORIGIN, made of spaces: a global space (Agent Charts and Alta
// OS, docs-site/, at the root) and one space per product (docs-world/ under /world/, docs-company/ under /company/).
// Each space is a VitePress site of its own, with the theme and the shared config of docs-site/.vitepress/;
// `npm run docs:build` builds them all and assembles one folder (docs-site/scripts/build.mjs), served whole by
// `npm run docs:preview` and published as one Cloudflare Pages project (docs-site/wrangler.toml).
//
// This file is the one place for the addresses. SPACES lists the spaces; a fourth product is one more entry (and its
// folder, a copy of docs-company/'s frame). A link from one space to another:
//   - to a product space, from any space: its path on the site, `/world/...`, `/company/...` (a space never has a
//     folder named after another product's base, tests/docs-spaces.test.ts checks it);
//   - to the global space, from a product space: its full address, `${ORIGIN}/charts/...` (the global space owns the
//     root, so a bare path would be read as a page of the product).
// Both are rendered as paths of the site (shared.ts, spaceLinks), checked against the target space's pages by the
// build (dead links) and by the tests, and followed by a full page load (theme/index.ts).

/** The address of the documentation. Every space is a path of it. */
export const ORIGIN = "https://docs.altasystem.ai";

/**
 * The spaces of the documentation, global first. `dir` is the VitePress site's folder (relative to the repository),
 * `base` its path on the site, `name` the words of the product switcher, `title` the site's title, `label` the small
 * product label next to the logo (none for the global space), `langs` its languages built (English only for now: the
 * French pages stay in each space's fr/ folder, out of the build), `tone` how its French addresses the reader:
 * "neutral" (it addresses nobody: no "tu", no "vous", instructions in the infinitive, as the words of an interface),
 * "tu" (the game's own voice) or "vous"; tests/docs-spaces.test.ts and the audit's `register` check hold a neutral
 * space to it. `accent` is its accent colour in light and dark mode (none: the theme's own blue), applied through the
 * design tokens (docs-site/.vitepress/shared.ts, accentCss). Each accent reads at WCAG AA on every surface of its mode
 * (tests/docs-site.test.ts). `lost` lists the pages its 404 page offers a reader or an agent who guessed an address,
 * each link written as a page of the space writes it (a path of the space, or an address of the site); one that is
 * not written yet is left out (shared.ts, lostPages).
 */
export const SPACES = [
  {
    id: "docs", dir: "docs-site", base: "/", name: { en: "Alta docs", fr: "Doc Alta" }, title: "Alta OS", label: null,
    langs: ["en"], tone: "neutral", accent: null,
    lost: [
      { link: "/start/quickstart", en: "Quickstart", fr: "Démarrage rapide" },
      { link: "/start/install", en: "Install the CLI", fr: "Installer la CLI" },
      { link: "/reference/cli/", en: "CLI reference", fr: "Référence de la CLI" },
      { link: "/reference/errors", en: "Errors", fr: "Erreurs" },
      { link: "/reference/glossary", en: "Glossary", fr: "Glossaire" },
    ],
  },
  {
    id: "world", dir: "docs-world", base: "/world/", name: { en: "Alta World", fr: "Alta World" }, title: "Alta World", label: "World",
    langs: ["en"], tone: "tu",
    // The game's own accent (client/styles/base.css, --accent: #f80) in dark mode; the same orange, deepened, on paper.
    accent: { light: "#a65300", lightHover: "#7f4000", dark: "#ff8800", darkHover: "#ffa033" },
    lost: [
      { link: "/quickstart", en: "Quickstart", fr: "Démarrage rapide" },
      { link: `${ORIGIN}/start/install`, en: "Install the CLI", fr: "Installer la CLI" },
      { link: "/reference/cli/", en: "CLI reference", fr: "Référence de la CLI" },
      { link: "/reference/errors", en: "Errors", fr: "Erreurs" },
      { link: "/troubleshooting", en: "Troubleshooting", fr: "Dépannage" },
    ],
  },
  {
    id: "company", dir: "docs-company", base: "/company/", name: { en: "Alta Company", fr: "Alta Company" }, title: "Alta Company", label: "Company",
    langs: ["en"], tone: "neutral",
    // Sober: the warm graphite of the Alta design system (docs/ui/alta-theme-source.md, ink-secondary).
    accent: { light: "#48443e", lightHover: "#0a0a0a", dark: "#bdb7ac", darkHover: "#f5f1e8" },
    lost: [
      { link: `${ORIGIN}/start/quickstart`, en: "Quickstart", fr: "Démarrage rapide" },
      { link: `${ORIGIN}/start/install`, en: "Install the CLI", fr: "Installer la CLI" },
    ],
  },
];
/** The product spaces (every space but the global one). */
export const PRODUCTS = SPACES.filter(s => s.base !== "/");
export const spaceById = id => SPACES.find(s => s.id === id);
/** A space's path on the site, without the trailing slash: "" for the global space, "/world" for the World space. */
export const pathOf = id => spaceById(id).base.replace(/\/$/, "");
/** A space's address: `${ORIGIN}/world` (no trailing slash). */
export const urlOf = id => `${ORIGIN}${pathOf(id)}`;

/** The space a path of the site belongs to (the longest base it starts with). */
export function spaceOfPath(path) {
  const p = path.split(/[?#]/)[0];
  return [...SPACES].sort((a, b) => b.base.length - a.base.length).find(s => p.startsWith(s.base) || `${p}/` === s.base) ?? SPACES[0];
}

/** The space a link written in a page of `from` leads to, and its path on the site (with its #hash), or undefined for
 *  a link that leaves the documentation (another host, mailto:) or stays on the page (#x) or is relative (./x). */
export function linkTarget(from, href) {
  if (href === ORIGIN || href.startsWith(`${ORIGIN}/`) || href.startsWith(`${ORIGIN}#`)) {
    const path = href.slice(ORIGIN.length) || "/";
    return { space: spaceOfPath(path).id, path: path.startsWith("/") ? path : `/${path}` };
  }
  if (!href.startsWith("/") || href.startsWith("//")) return undefined;
  const other = PRODUCTS.find(s => s.id !== from && (href.startsWith(s.base) || href.split(/[?#]/)[0] === pathOf(s.id)));
  if (other) return { space: other.id, path: href };
  return { space: from, path: `${pathOf(from)}${href}` };
}

/** Kept for the pages and scripts that name them: the address of the global space and of the World space. */
export const DOCS_URL = urlOf("docs");
export const WORLD_URL = urlOf("world");
/** "/world/": the base the World space is built for. */
export const WORLD_BASE = spaceById("world").base;
/** "/world": the start of a link to the World space from another space. */
export const WORLD_PATH = pathOf("world");

/** The specifications of the game's formats (docs/standards/<slug>.md), generated into the World space. */
export const WORLD_SPECS = ["world-standards", "alta-game-0.3", "alta-game-0.2", "alta-onboarding-0.3", "alta-onboarding-0.2", "alta-cinematics-0.1", "alta-universe-0.1", "missions", "client-extension-points", "alta-world-extension-0.1", "world-routes", "world-resources", "world-test-fixtures"];
/** The World specifications born in the World space: the extension, and the pages split from the engine's standards
 *  (the index of the game's standards, the game's routes, its use of resources, its browser-test fixtures). */
const BORN_IN_WORLD = ["world-standards", "alta-world-extension-0.1", "world-routes", "world-resources", "world-test-fixtures"];
/** The specifications that left the global space for the World space. */
const MOVED_SPECS = WORLD_SPECS.filter(s => !BORN_IN_WORLD.includes(s));
/** The UI components of the game (packages/ui manifest names), whose reference is generated into the World space. */
export const WORLD_COMPONENTS = ["narrator-line", "unlock-tags", "achievement-toast", "quest-rail", "journey"];
/** The JSON Schemas of the game's formats: their field anchors are published by the World space. */
export const WORLD_SCHEMAS = ["alta.game", "alta.quests", "alta.onboarding", "alta.cinematics", "alta.universe", "alta.world-extension"];

/** The pages of the core API that left the global space for the World space: the files of the apps layer
 *  (scripts/layers.mjs) that had a page there. A file of that layer added since is born in the World space. */
export const MOVED_CORE_API = ["cinematics-cinematics", "layout-layout", "missions-missions", "onboarding-onboarding", "quests-from-chart", "quests-from",
  "quests-renderable", "quests-sources-common", "quests-sources-index", "quests-sources-personal", "quests-sources-repair", "quests-sources-system",
  "quests-standard", "universe-contract", "universe-pack", "world-extension", "worldmodel-normalize", "worldmodel-types"];

/** Where a spec page is, from the space that links to it. `site` is "docs" or "world". */
export function specHref(slug, site, hash = "") {
  const world = WORLD_SPECS.includes(slug);
  if (site === "world") return world ? `/reference/specs/${slug}${hash}` : `${DOCS_URL}/reference/advanced/specs/${slug}${hash}`;
  return world ? `${WORLD_PATH}/reference/specs/${slug}${hash}` : `/reference/advanced/specs/${slug}${hash}`;
}

/**
 * Every page that left the global space for the World space: [old path, new path in the World space], both without
 * the language prefix. The French twin moved the same way (/fr/<old> -> /fr/<new>), except the specifications, which
 * are in English only. docs-site/public/_redirects holds a 301 for each, to its path under /world.
 * `/quickstart` is not one of them: it is an address a reader or an agent guesses, and it leads to the quickstart of
 * the global space (GUESSED below).
 */
export const MOVED = [
  ...["/guides/", "/guides/quests/create-pack", "/guides/quests/daily-repeatable", "/guides/quests/do-it-step", "/guides/quests/per-os",
    "/guides/quests/prove-with-checks", "/guides/quests/resources", "/guides/quests/run-actions", "/guides/quests/sign-in-step",
    "/guides/tools/connect-mcp", "/guides/tools/validate-ci", "/guides/universes/create", "/guides/onboarding/variant",
    "/guides/cinematics/scene", "/guides/missions/send-agent"].map(p => [p, p]),
  ...["/concepts/", "/concepts/consent", "/concepts/do-it", "/concepts/platforms", "/concepts/quests-and-proof",
    "/concepts/standards-and-versions", "/concepts/universes", "/concepts/world-model"].map(p => [p, p]),
  ...["generate-quests", "daily-at-4am", "step-per-system", "translate-pack", "agent-writes-pack"].map(r => [`/recipes/${r}`, `/recipes/${r}`]),
  ["/charts/concepts/from-chart-to-quests", "/concepts/from-chart-to-quests"],
  ["/charts/guides/quest-pack", "/guides/quest-pack"],
  ["/charts/guides/catalog", "/guides/catalog"],
  ...["quests", "onboarding", "cinematics", "universe", "mission"].map(s => [`/reference/standards/${s}`, `/reference/standards/${s}`]),
  ["/ui/rail", "/ui/rail"],
  ...WORLD_COMPONENTS.map(c => [`/ui/components/${c}`, `/ui/components/${c}`]),
  ...MOVED_SPECS.map(s => [`/reference/advanced/specs/${s}`, `/reference/specs/${s}`]),
  // The core API of the apps layer's files (scripts/layers.mjs).
  ...MOVED_CORE_API.map(s => [`/reference/advanced/core-api/${s}`, `/reference/core-api/${s}`]),
  // The commands that author and preview the game's content became the `alta world` group.
  ["/reference/cli/new", "/reference/cli/world-new"],
  ["/reference/cli/dev", "/reference/cli/world-dev"],
];
/** Pages that exist in English only (no French twin moved). */
export const EN_ONLY_MOVED = /^\/reference\/advanced\/(specs|core-api)\//;

/**
 * The addresses a reader or an agent guesses before reading the index, and the page of the global space each one
 * means: [guessed path, page, where its Markdown form leads]. docs-site/public/_redirects holds a 301 for each, and one
 * for its Markdown form (`/quickstart.md` -> `/start/quickstart.md`: an agent asks for the Markdown of a page more
 * often than for its HTML); asked as Markdown, the two that mean "the docs" lead to llms.txt, the index of every page.
 * A page still to be written has no line until its file is there (tests/docs-site.test.ts says which is missing).
 */
export const GUESSED = [
  ["/quickstart", "/start/quickstart"], ["/getting-started", "/start/quickstart"], ["/get-started", "/start/quickstart"],
  ["/install", "/start/install"], ["/installation", "/start/install"],
  ["/cli", "/reference/cli/"], ["/api", "/reference/"], ["/errors", "/reference/errors"], ["/glossary", "/reference/glossary"],
  ["/faq", "/troubleshooting"], ["/docs", "/", "/llms.txt"], ["/search", "/", "/llms.txt"],
].map(([from, to, md]) => [from, to, md ?? `${to.endsWith("/") ? `${to}index` : to}.md`]);

/** The path of a moved page in the World space (without /world), or undefined. `path` may carry /fr and a #hash. */
export function movedTo(path) {
  const [p, hash = ""] = path.split("#");
  const fr = p.startsWith("/fr/");
  const bare = fr ? p.slice(3) : p;
  const hit = MOVED.find(([from]) => from === bare || (from.endsWith("/") && bare === from.slice(0, -1)) || bare === `${from}/index` || (from.endsWith("/") && bare === `${from}index`));
  if (!hit) return undefined;
  const lang = fr && !EN_ONLY_MOVED.test(hit[0]) ? "/fr" : "";
  return `${lang}${hit[1]}${hash ? `#${hash}` : ""}`;
}

/** A page of the global space, its links to moved pages written as their path in the World space (Markdown links and
 *  NextSteps items; code blocks are left alone). The generators of the global space pass their pages through it. */
export function repointMoved(md) {
  const parts = md.split(/(^```[\s\S]*?^```)/m);
  return parts.map((p, i) => i % 2 ? p : p.replace(/(\]\(|href="|link: ')(\/(?!\/)[^)"'\s]*)/g, (all, pre, path) => {
    const to = movedTo(path);
    return to ? `${pre}${WORLD_PATH}${to}` : all;
  })).join("");
}
