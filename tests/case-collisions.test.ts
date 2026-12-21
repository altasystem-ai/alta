// A Mac's disk does not tell `Markdown.tsx` from `markdown.ts`: two files whose paths differ only by case, or two
// modules whose paths without their extension differ only by case (`./markdown` then names either), build on Linux and
// break on a Mac. This test reads the files git tracks and refuses both.
import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean);
const MODULE = /\.(?:d\.ts|tsx?|mts|cts|jsx?|mjs|cjs)$/;

/** The groups of more than one distinct key whose lower-case form is the same. */
function collisions(keys: string[]): string[][] {
  const by = new Map<string, Set<string>>();
  for (const k of keys) (by.get(k.toLowerCase()) ?? by.set(k.toLowerCase(), new Set()).get(k.toLowerCase())!).add(k);
  return [...by.values()].filter(s => s.size > 1).map(s => [...s].sort());
}

it("no two tracked files differ only by case", () => {
  expect(collisions(files)).toEqual([]);
});

it("no two modules differ only by case once their extension is removed (an import without extension would name either)", () => {
  expect(collisions(files.filter(f => MODULE.test(f)).map(f => f.replace(MODULE, "")))).toEqual([]);
});

it("the check sees a collision", () => {
  expect(collisions(["a/Markdown", "a/markdown", "b/x"])).toEqual([["a/Markdown", "a/markdown"]]);
});
