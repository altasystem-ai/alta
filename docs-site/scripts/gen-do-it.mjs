#!/usr/bin/env node
// The outputs the guide "Make a step that does it" shows (guides/quests/do-it-step.md), produced by doing what the
// guide says with the real `alta` in a temporary folder: a pack from `alta world new quest-pack my-pack`, the complete
// example saved as my-pack/do-it.json, `alta lint my-pack`; then the secret input given a `saves`, checked again.
// tests/docs-snippets.test.ts replays the commands read from the page and compares.
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-quickstart.mjs";

export const DO_IT = { pack: "my-pack", example: "examples/quest-pack/do-it.fragment.json", file: "do-it.json" };

/** The guide's last step: the secret input of the "connect" step is given a `saves`. */
export function breakDoIt(text) {
  const doc = JSON.parse(text);
  const step = doc.quests[0].steps.find(s => s.id === "connect");
  step.inputs[0].saves = "answers.do-it.token";
  return JSON.stringify(doc, null, 2) + "\n";
}

/** Sets up the guide's folder in `dir`: the quickstart's pack, and the example saved next to it. */
export function setUp(dir) {
  const created = alta(["world", "new", "quest-pack", DO_IT.pack], dir);
  if (created.code) throw new Error(created.out);
  copyFileSync(join(ROOT, DO_IT.example), join(dir, DO_IT.pack, DO_IT.file));
  return join(dir, DO_IT.pack, DO_IT.file);
}

export function generate() {
  const dir = mkdtempSync(join(tmpdir(), "alta-do-it-"));
  try {
    const file = setUp(dir);
    const checked = alta(["check", DO_IT.pack], dir);
    writeFileSync(file, breakDoIt(readFileSync(file, "utf8")));
    const broken = alta(["check", DO_IT.pack], dir);
    if (checked.code || broken.code !== 1 || !broken.out.includes("[step.input-secret]")) throw new Error(`the guide does not run as written:\n${checked.out}\n${broken.out}`);
    return { ".generated/do-it/check.txt": checked.out, ".generated/do-it/check-broken.txt": broken.out };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "do-it");
