// The core, the content, the client, the universe kit and the shared fakes must not contain any word that
// belongs to one universe (plan §3), nor the generic words of one setting ("planet": say `entity`).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");
/** The game's own name (owner, 2026-12-06): the default universe carries it as its title, yet it is no universe word. */
const PRODUCT = "alta world";
const universes = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_"));
const words = universes.flatMap(u => {
  const m = JSON.parse(readFileSync(join(ROOT, "universes", u, "universe.json"), "utf8"));
  return [m.name, ...m.distinctive].map((w: string) => ({ u, w: w.toLowerCase() })).filter(x => x.w !== PRODUCT);
});
/** Words of one setting that no neutral layer may use, whatever the universes declare. */
const SETTING = ["planet", "planets", "planète", "planètes", "planete", "planetes"].map(w => ({ u: "any setting", w }));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|json|html|css|mjs|sh|md)$/.test(f) || !f.includes(".") ? [p] : [];
  });
}

describe("universe-neutral layers", () => {
  // The hosted service's code and the marketing copy live in a separate, private repository and are not checked here.
  // server/ is left out: it names real paths of the machine (the Alta map folder, the app's save folder), not universe texts.
  for (const layer of ["core", "content", "client", "universes/_kit", "tests/fakes"]) {
    it(`${layer}/ holds no universe word`, () => {
      const hits: string[] = [];
      if (!existsSync(join(ROOT, layer))) return;
      for (const f of files(join(ROOT, layer))) {
        const text = readFileSync(f, "utf8").toLowerCase();
        for (const { u, w } of [...words, ...SETTING]) {
          const re = new RegExp(`(^|[^\\p{L}0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}0-9])`, "u");
          if (re.test(text)) hits.push(`${f.slice(ROOT.length + 1)}: "${w}" (${u})`);
        }
      }
      expect(hits).toEqual([]);
    });
  }
  // The UI library's words (packages/ui-core/src/strings): neutral too, whatever page shows them.
  it("the UI library's strings hold no universe word", () => {
    const hits: string[] = [];
    for (const f of files(join(ROOT, "packages", "ui-core", "src", "strings"))) {
      const text = readFileSync(f, "utf8").toLowerCase();
      for (const { u, w } of [...words, ...SETTING]) {
        const re = new RegExp(`(^|[^\\p{L}0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}0-9])`, "u");
        if (re.test(text)) hits.push(`${f.slice(ROOT.length + 1)}: "${w}" (${u})`);
      }
    }
    expect(hits).toEqual([]);
  });
  it("the layers that must exist exist, and the word check does find a word", () => {
    for (const l of ["core", "content", "client", "universes/_kit", "tests/fakes"]) expect(existsSync(join(ROOT, l)), l).toBe(true);
    const re = (w: string) => new RegExp(`(^|[^\\p{L}0-9])${w}($|[^\\p{L}0-9])`, "u");
    expect(re("planète").test("une planète bleue")).toBe(true);
    expect(re("planet").test("a planetary map")).toBe(false);
  });
  it("every universe declares distinctive words", () => {
    expect(universes.length).toBeGreaterThanOrEqual(3);
    for (const u of universes) expect(words.filter(x => x.u === u).length).toBeGreaterThan(3);
  });
});
