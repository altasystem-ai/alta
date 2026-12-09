// The global space of the documentation (the protocol, Agent Charts, and Alta OS) says nothing of the game: the game's
// documentation is the Alta World space (docs-world/). In the spirit of tests/purity.test.ts, this fails when a game
// word appears in
//   - a page of docs-site/ (English and French, the generated pages included),
//   - README.md,
//   - a specification or a schema the Agent Charts standard exports (scripts/export-agent-charts.mjs), and the README
//     that export writes.
// Banned (whole words, any case, with their plurals): game, player, quest, universe, cinematic, "Alta World"; jeu,
// joueur, joueuse, quête, univers, cinématique. No line is exempt: the way to the World space is the product
// switcher of the top bar, whose labels come from SPACES (docs-site/scripts/sites.mjs) and are in no page.
//
// There is no list of exceptions: a word that belongs to an app goes to that app's space.
//
// The protocol and the engine never call an owner's install "a world" either (the game is Alta World): "world",
// "worlds", "monde", "mondes" are banned as words too, except in the literal forms that name the app's own artefacts
// (APP_NAMES): a path of the World space (`/world/…`), the app id `alta.world`, the SDK entry `@altasystem/sdk/world`,
// a file path of the app (`world/…`), the slug of one of its specifications (WORLD_SPECS, sites.mjs), and the DSSE
// specification's own test vector (`"hello world"`, alta-attestation-0.1).
//
// The mirror rule: the Alta Company space (docs-company/) holds no game word either, with no debt.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts
import { walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { FILES as EXPORTED, README as EXPORT_README } from "../scripts/export-agent-charts.mjs";
// @ts-ignore
import { WORLD_SPECS } from "../docs-site/scripts/sites.mjs";

const ROOT = join(__dirname, "..");

/** The banned words, each with its plural (and the French feminine). */
export const WORDS = [
  "games?", "players?", "quests?", "universes?", "cinematics?", "alta\\s+world",
  "jeux?", "joueurs?", "joueuses?", "quêtes?", "univers", "cinématiques?",
];
const BANNED = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${WORDS.join("|")})(?![\\p{L}\\p{N}_])`, "giu");

/** "world" as a word: the owner's machine is never "a world" in the protocol and the engine. */
const WORLD = /(?<![\p{L}\p{N}_])(?:worlds?|mondes?)(?![\p{L}\p{N}_])/giu;
/** The literal forms that name the app's own artefacts, taken out of a text before WORLD is looked for. */
export const APP_NAMES = new RegExp([
  "\\/world(?=[/#)\"'`\\s]|$)",                              // a path of the World space: /world/, /world/fr/…
  "\\balta\\.world\\b",                                         // the app id, extensions["alta.world"]
  "@altasystem\\/sdk\\/world\\b",                                // the SDK entry of its formats
  "(?<![\\p{L}\\p{N}_.-])world\\/[\\w./-]*",                     // a file path of the app: world/repo.ts
  ...WORLD_SPECS.map((s: string) => `\\b${s.replace(/\./g, "\\.")}\\b`), // the slug of one of its specifications
  '"hello world"', "\\b11 hello world\\b",                       // the DSSE specification's test vector
].join("|"), "gu");

/** The pages of a docs folder, path relative to the repository -> its text. */
function pagesOf(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of walk(join(ROOT, dir), (n: string) => n.endsWith(".md")) as string[]) {
    if (/^(node_modules|\.vitepress|public)\//.test(f) || f.includes("/node_modules/")) continue;
    out[`${dir}/${f}`] = readFileSync(join(ROOT, dir, f), "utf8");
  }
  return out;
}

/** Every watched file of the global space, path relative to the repository -> its text. */
function watched(): Record<string, string> {
  const out = pagesOf("docs-site");
  out["README.md"] = readFileSync(join(ROOT, "README.md"), "utf8");
  for (const [src] of EXPORTED as [string, string][]) if (src.startsWith("docs/standards/")) out[src] = readFileSync(join(ROOT, src), "utf8");
  out["(export) README.md"] = EXPORT_README;
  return out;
}

/** The banned words of a text. */
export function hits(text: string): string[] {
  return [...text.matchAll(BANNED)].map(m => m[0]);
}

/** "world" used as a word in a text, once the app's own names are taken out. */
export function worldHits(text: string): string[] {
  return [...text.replace(APP_NAMES, " ").matchAll(WORLD)].map(m => m[0]);
}

describe("the Alta OS docs say nothing of the game", () => {
  const files = watched();

  it("no watched file holds a game word", () => {
    const found = Object.entries(files).map(([p, t]) => [p, hits(t)] as const).filter(([, h]) => h.length).map(([p, h]) => `${p}: ${h.length} (${[...new Set(h)].slice(0, 5).join(", ")})`);
    expect(found).toEqual([]);
  });

  it("no watched file calls the owner's machine a world (only the app's own names: APP_NAMES)", () => {
    const found = Object.entries(files).flatMap(([p, t]) => t.split("\n").map((l, i) => [`${p}:${i + 1}`, worldHits(l), l] as const))
      .filter(([, h]) => h.length).map(([at, , l]) => `${at}: ${l.trim().slice(0, 120)}`);
    expect(found).toEqual([]);
  });

  it("the world check finds the word and its French, and leaves the app's own names alone", () => {
    expect(worldHits("a hosted world, two worlds, le monde, des mondes, World")).toHaveLength(5);
    expect(worldHits("tout le monde")).toHaveLength(1);
    expect(worldHits("[errors](/world/reference/errors) · `alta.world` · extensions[\"alta.world\"] · @altasystem/sdk/world · tools/cli/src/world/lint.ts · [alta-world-extension-0.1](x) · world-standards")).toEqual([]);
    expect(worldHits("ensureWorld, worldwide, HelloWorld, world_scaffold")).toEqual([]);
    expect(worldHits("world-ready, the world's runtime")).toEqual(["world", "world"]);
  });

  it("watches the pages, the README and the exported standard", () => {
    expect(Object.keys(files)).toContain("docs-site/index.md");
    expect(Object.keys(files)).toContain("docs-site/reference/errors.md");
    expect(Object.keys(files)).toContain("docs/standards/alta-chart-0.1.md");
    expect(Object.keys(files).some(f => f.startsWith("docs/standards/schemas/"))).toBe(true);
    expect(Object.keys(files).some(f => f.startsWith("docs-site/fr/"))).toBe(true);
  });

  it("the word check finds a word, its plural and its French, whole words only", () => {
    expect(hits("A Quest, two quests, the players' game, une quête, des joueuses, l'univers, Alta  World, cinematics")).toHaveLength(9);
    expect(hits("gameplay, questions, universal, conquest, playerless, jeune, universitaire")).toEqual([]);
    expect(hits("alta.game/0.3 and quests.json")).toEqual(["game", "quests"]);
    expect(hits(`<p class="alta-ref-links"><span>Building for Alta World?</span></p>`)).toHaveLength(1);
  });

  it("the theme names no product: the switcher's labels come from SPACES (sites.mjs), never written in a page or a component", () => {
    const theme = walk(join(ROOT, "docs-site/.vitepress"), (n: string) => /\.(vue|ts|mts|css)$/.test(n)).filter((f: string) => !f.startsWith("dist/") && !f.startsWith("cache/"));
    expect(theme.length).toBeGreaterThan(10);
    expect(theme.filter((f: string) => /Alta (World|Company)/.test(readFileSync(join(ROOT, "docs-site/.vitepress", f), "utf8")))).toEqual([]);
  });
});

describe("the Alta Company space says nothing of the game", () => {
  it("no page of docs-company/ holds a game word (no debt)", () => {
    const pages = pagesOf("docs-company");
    expect(Object.keys(pages)).toContain("docs-company/index.md");
    expect(Object.keys(pages)).toContain("docs-company/fr/index.md");
    expect(Object.entries(pages).map(([p, t]) => [p, hits(t)]).filter(([, h]) => h.length)).toEqual([]);
  });
});
