#!/usr/bin/env node
// The index of neutral words: every word of the neutral layers (core/, content/, client/), written at build time
// to dist/neutral-words.json. checkPack (core/universe/pack.ts) refuses a world whose own words are in it, so the
// world creator (lot W) can check a pack at run time without reading the sources.
// Same tokenizer as `words` in core/universe/pack.ts (tested equal in tests/contracts.test.ts).
// Usage: node scripts/neutral-words.mjs [out]   (default dist/neutral-words.json; "-" prints to stdout)
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const LAYERS = ["core", "content", "client"];
export const words = s => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function files(dir) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|json|html|css)$/.test(f) ? [p] : [];
  });
}

export function neutralWords(root = ROOT) {
  const set = new Set(LAYERS.flatMap(l => files(join(root, l))).flatMap(f => words(readFileSync(f, "utf8"))));
  return [...set].sort();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = process.argv[2] ?? join(ROOT, "dist", "neutral-words.json");
  const body = JSON.stringify({ schema: "alta.neutral-words/0.1", layers: LAYERS, words: neutralWords() });
  if (out === "-") process.stdout.write(body + "\n");
  else { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, body + "\n"); }
}
