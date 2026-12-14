#!/usr/bin/env node
// The knowledge of the demo machine's example space as the routes answer it (docs/standards/alta-knowledge-0.1.md §9):
// content/demo/knowledge.demo.json, what the UI library's spacesDemo() reads when no server answers (the static demo).
// Built, never written by hand: GET /api/spaces/bakery/profile, …/documents and …/documents/<id> of a demo server
// (content/demo/space read by server/knowledge/store.mjs `openDemo`), on a fixed clock.
//
//   node scripts/knowledge-demo.mjs            writes content/demo/knowledge.demo.json
//   node scripts/knowledge-demo.mjs --check    exits 1 when the file is not what this script builds (tests/spaces-demo.test.ts)

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { openDemo, profileView, readDocument, searchDocuments } from "../server/knowledge/store.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DEMO_FILE = join(ROOT, "content/demo/knowledge.demo.json");
const SPACE = "bakery";
const NOW = "2026-12-14T12:00:00.000Z";

export function buildDemo() {
  const store = openDemo(SPACE);
  const rows = searchDocuments(store, {}, { now: NOW }).rows;
  const documents = Object.fromEntries(rows.map(r => {
    const { ok: _ok, ...d } = readDocument(store, r.id, { now: NOW });
    return [r.id, d];
  }));
  return {
    $comment: "Built by scripts/knowledge-demo.mjs from content/demo/space (the demo server's answers on a fixed clock); do not edit by hand.",
    space: SPACE, profile: profileView(store), rows, documents,
  };
}

export const demoText = () => `${JSON.stringify(buildDemo(), null, 2)}\n`;

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) {
  const want = demoText();
  if (process.argv.includes("--check")) {
    let have = "";
    try { have = readFileSync(DEMO_FILE, "utf8"); } catch {}
    if (have !== want) { console.error("content/demo/knowledge.demo.json is not what scripts/knowledge-demo.mjs builds: run node scripts/knowledge-demo.mjs"); process.exit(1); }
    console.log("content/demo/knowledge.demo.json is up to date");
  } else {
    writeFileSync(DEMO_FILE, want);
    console.log(`wrote ${DEMO_FILE.replace(ROOT + "/", "")}`);
  }
}
