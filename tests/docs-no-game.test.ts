// The documentation of the protocol (Agent Charts) and of Alta OS says nothing of the game: the game's documentation
// is the Alta World docs (docs-world/). In the spirit of tests/purity.test.ts, this fails when a game word appears in
//   - a page of docs-site/ (English and French, the generated pages included),
//   - README.md,
//   - a specification or a schema the Agent Charts standard exports (scripts/export-agent-charts.mjs), and the README
//     that export writes.
// Banned (whole words, any case, with their plurals): game, player, quest, universe, cinematic, "Alta World"; jeu,
// joueur, joueuse, quête, univers, cinématique. The one line of the home pages that leads to the World docs is exempt.
//
// The debt: docs-no-game.debt.json lists the files that still hold such words, with their count. A file not listed
// must hold none; a listed file fails if its count goes up, and also once it reaches zero while still listed (remove
// it), so the list can only shrink. Lower a count in the list when a change removes words.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-ignore: plain ESM scripts
import { walk } from "../docs-site/scripts/lib.mjs";
// @ts-ignore
import { WORLD_URL } from "../docs-site/scripts/sites.mjs";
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

/** The one sanctioned line to the World docs, on each home page of docs-site/. */
const EXEMPT: Record<string, RegExp> = {
  "docs-site/index.md": new RegExp(`^<p class="alta-ref-links"><span>Building for Alta World\\?</span> <a href="${WORLD_URL}/">The Alta World docs</a></p>$`),
  "docs-site/fr/index.md": new RegExp(`^<p class="alta-ref-links"><span>Tu crées pour Alta World \\?</span> <a href="${WORLD_URL}/fr/">La doc d'Alta World</a></p>$`),
};

/** Every watched file, path relative to the repository -> its text. */
function watched(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of walk(join(ROOT, "docs-site"), (n: string) => n.endsWith(".md")) as string[]) {
    if (/^(node_modules|\.vitepress|public)\//.test(f) || f.includes("/node_modules/")) continue;
    out[`docs-site/${f}`] = readFileSync(join(ROOT, "docs-site", f), "utf8");
  }
  out["README.md"] = readFileSync(join(ROOT, "README.md"), "utf8");
  for (const [src] of EXPORTED as [string, string][]) if (src.startsWith("docs/standards/")) out[src] = readFileSync(join(ROOT, src), "utf8");
  out["(export) README.md"] = EXPORT_README;
  return out;
}

/** The banned words of one file, the exempt line left out. */
export function hits(path: string, text: string): string[] {
  const exempt = EXEMPT[path];
  let used = false;
  return text.split("\n").flatMap(line => {
    if (exempt && !used && exempt.test(line)) { used = true; return []; }
    return [...line.matchAll(BANNED)].map(m => m[0]);
  });
}

describe("the Alta OS docs say nothing of the game", () => {
  const files = watched();
  const counts = Object.fromEntries(Object.entries(files).map(([p, t]) => [p, hits(p, t).length]).filter(([, n]) => (n as number) > 0)) as Record<string, number>;
  const debt: Record<string, number> = JSON.parse(readFileSync(DEBT_FILE, "utf8"));

  it("a file outside the debt list holds no game word", () => {
    const fresh = Object.entries(counts).filter(([p]) => !(p in debt)).map(([p, n]) => `${p}: ${n} (${[...new Set(hits(p, files[p]))].slice(0, 5).join(", ")})`);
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

  it("the word check finds a word, its plural and its French, whole words only, and spares the one line to the World docs", () => {
    expect(hits("x.md", "A Quest, two quests, the players' game, une quête, des joueuses, l'univers, Alta  World, cinematics")).toHaveLength(9);
    expect(hits("x.md", "gameplay, questions, universal, conquest, playerless, jeune, universitaire")).toEqual([]);
    expect(hits("x.md", "alta.game/0.3 and quests.json")).toEqual(["game", "quests"]);
    const line = `<p class="alta-ref-links"><span>Building for Alta World?</span> <a href="${WORLD_URL}/">The Alta World docs</a></p>`;
    expect(hits("docs-site/index.md", line)).toEqual([]);
    expect(hits("docs-site/index.md", `${line}\n${line}`)).toHaveLength(2);
    expect(hits("docs-site/start/install.md", line)).toHaveLength(2);
  });
});
