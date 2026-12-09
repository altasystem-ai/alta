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
// The debt: docs-no-game.debt.json lists the files that still hold such words, with their count. A file not listed
// must hold none; a listed file fails if its count goes up, and also once it reaches zero while still listed (remove
// it), so the list can only shrink. Lower a count in the list when a change removes words.
//
// The mirror rule: the Alta Company space (docs-company/) holds no game word either, with no debt.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts
import { walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { FILES as EXPORTED, README as EXPORT_README } from "../scripts/export-agent-charts.mjs";

const ROOT = join(__dirname, "..");
const DEBT_FILE = join(__dirname, "docs-no-game.debt.json");

/** The banned words, each with its plural (and the French feminine). */
export const WORDS = [
  "games?", "players?", "quests?", "universes?", "cinematics?", "alta\\s+world",
  "jeux?", "joueurs?", "joueuses?", "quêtes?", "univers", "cinématiques?",
];
const BANNED = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${WORDS.join("|")})(?![\\p{L}\\p{N}_])`, "giu");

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

describe("the Alta OS docs say nothing of the game", () => {
  const files = watched();
  const counts = Object.fromEntries(Object.entries(files).map(([p, t]) => [p, hits(t).length]).filter(([, n]) => (n as number) > 0)) as Record<string, number>;
  const debt: Record<string, number> = JSON.parse(readFileSync(DEBT_FILE, "utf8"));

  it("a file outside the debt list holds no game word", () => {
    const fresh = Object.entries(counts).filter(([p]) => !(p in debt)).map(([p, n]) => `${p}: ${n} (${[...new Set(hits(files[p]))].slice(0, 5).join(", ")})`);
    expect(fresh).toEqual([]);
  });

  it("a listed file never holds more game words than its debt", () => {
    const up = Object.entries(debt).filter(([p, n]) => (counts[p] ?? 0) > n).map(([p, n]) => `${p}: ${counts[p]} > ${n}`);
    expect(up).toEqual([]);
  });

  it("the list only shrinks: a listed file with no game word left, or gone, leaves the list", () => {
    const done = Object.keys(debt).filter(p => !counts[p]).map(p => `${p}: ${existsSync(join(ROOT, p)) || p.startsWith("(export)") ? "no game word left, remove it from docs-no-game.debt.json" : "file gone, remove it from docs-no-game.debt.json"}`);
    expect(done).toEqual([]);
    const total = Object.values(debt).reduce((a, b) => a + b, 0);
    const now = Object.values(counts).reduce((a, b) => a + b, 0);
    // One line for the run's output (vitest keeps console output of a passing test to itself).
    process.stdout.write(`docs-no-game: ${now} game words left in ${Object.keys(counts).length} files (debt list: ${total} in ${Object.keys(debt).length})\n`);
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
