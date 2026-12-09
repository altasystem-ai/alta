// The two documentation sites and what lives where. One place for their addresses: the Alta OS docs (docs-site/,
// Agent Charts and Alta OS) and the Alta World docs (docs-world/, quests, worlds, the game's formats). A link from one
// site to the other is written as an absolute address that starts with DOCS_URL or WORLD_URL; the tests check every
// such link against the other site's pages, and fail on an address to the other host that does not start with these.
// To move the World docs, change WORLD_URL here and the absolute links that start with the old value.

/** The Alta OS docs: Agent Charts, the registry, runtimes, the CLI, the SDK. */
export const DOCS_URL = "https://docs.altasystem.ai";
/** The Alta World docs, for quest and world authors. Its path ("/docs") is the World site's VitePress base. */
export const WORLD_URL = "https://world.altasystem.ai/docs";
export const WORLD_ORIGIN = new URL(WORLD_URL).origin;
/** "/docs/": the base the World site is built for. */
export const WORLD_BASE = `${new URL(WORLD_URL).pathname.replace(/\/$/, "")}/`;

/** The specifications of the game's formats (docs/standards/<slug>.md), generated into the World site. */
export const WORLD_SPECS = ["alta-game-0.3", "alta-game-0.2", "alta-onboarding-0.3", "alta-onboarding-0.2", "alta-cinematics-0.1", "alta-universe-0.1", "missions", "client-extension-points"];
/** The UI components of the game (packages/ui manifest names), whose reference is generated into the World site. */
export const WORLD_COMPONENTS = ["narrator-line", "unlock-tags", "achievement-toast", "quest-rail", "journey"];
/** The JSON Schemas of the game's formats: their field anchors are published by the World site. */
export const WORLD_SCHEMAS = ["alta.game", "alta.quests", "alta.onboarding", "alta.cinematics", "alta.universe"];

/** Where a spec page is, from the site that links to it. `site` is "docs" or "world". */
export function specHref(slug, site, hash = "") {
  const world = WORLD_SPECS.includes(slug);
  if (site === "world") return world ? `/reference/specs/${slug}${hash}` : `${DOCS_URL}/reference/advanced/specs/${slug}${hash}`;
  return world ? `${WORLD_URL}/reference/specs/${slug}${hash}` : `/reference/advanced/specs/${slug}${hash}`;
}

/**
 * Every page that left the Alta OS docs for the World docs: [old address, new address in the World site], both without
 * the language prefix. The French twin moved the same way (/fr/<old> -> /fr/<new>), except the specifications, which
 * are in English only. docs-site/public/_redirects holds a 301 for each, to its absolute World address.
 */
export const MOVED = [
  ["/quickstart", "/quickstart"],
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
  ...WORLD_SPECS.map(s => [`/reference/advanced/specs/${s}`, `/reference/specs/${s}`]),
];
/** Pages that exist in English only (no French twin moved). */
export const EN_ONLY_MOVED = /^\/reference\/advanced\/specs\//;

/** The World address of a moved page, or undefined. `path` may carry /fr and a #hash. */
export function movedTo(path) {
  const [p, hash = ""] = path.split("#");
  const fr = p.startsWith("/fr/");
  const bare = fr ? p.slice(3) : p;
  const hit = MOVED.find(([from]) => from === bare || (from.endsWith("/") && bare === from.slice(0, -1)) || bare === `${from}/index` || (from.endsWith("/") && bare === `${from}index`));
  if (!hit) return undefined;
  const lang = fr && !EN_ONLY_MOVED.test(hit[0]) ? "/fr" : "";
  return `${lang}${hit[1]}${hash ? `#${hash}` : ""}`;
}

/** A page of the Alta OS docs, its links to moved pages written as their absolute World address (Markdown links and
 *  NextSteps items; code blocks are left alone). The generators of the Alta OS docs pass their pages through it. */
export function repointMoved(md) {
  const parts = md.split(/(^```[\s\S]*?^```)/m);
  return parts.map((p, i) => i % 2 ? p : p.replace(/(\]\(|href="|link: ')(\/(?!\/)[^)"'\s]*)/g, (all, pre, path) => {
    const to = movedTo(path);
    return to ? `${pre}${WORLD_URL}${to}` : all;
  })).join("");
}
