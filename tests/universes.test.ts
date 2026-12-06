import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkUniverse, text, type Universe } from "../core/universe/contract";

const ROOT = join(__dirname, "..");
const ids = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_"));
const json = (u: string, f: string) => JSON.parse(readFileSync(join(ROOT, "universes", u, f), "utf8"));

async function load(u: string): Promise<Universe> {
  const { renderer } = await import(`../universes/${u}/render.ts`);
  return { manifest: json(u, "universe.json"), vocabulary: json(u, "vocabulary.json"), palette: json(u, "palette.json"), copy: { en: json(u, "copy/en.json"), fr: json(u, "copy/fr.json") }, renderer };
}

describe("universe contract", () => {
  for (const u of ids) it(`${u} holds the contract`, async () => {
    const uni = await load(u);
    expect(checkUniverse(uni)).toEqual([]);
    expect(uni.manifest.id).toBe(u);
  });
  it("orders are unique", () => {
    const orders = ids.map(u => json(u, "universe.json").order);
    expect(new Set(orders).size).toBe(orders.length);
  });
  it("a broken universe is reported, not loaded", async () => {
    const uni = await load(ids[0]);
    const broken = { ...uni, vocabulary: { ...uni.vocabulary, kinds: { ...uni.vocabulary.kinds, automation: undefined as any } } };
    expect(checkUniverse(broken)).toContain("vocabulary.kinds.automation missing");
  });
  it("texts fall back to the neutral copy, then to the key", () => {
    expect(text("a", { a: "U" }, { a: "N" })).toBe("U");
    expect(text("a", {}, { a: "N {x}" }, { x: "1" })).toBe("N 1");
    expect(text("missing", {}, {})).toBe("missing");
  });
});
