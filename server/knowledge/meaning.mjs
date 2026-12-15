// The search by meaning of a space (docs/standards/alta-knowledge-0.1.md §4), optional, turned on per space by the
// owner (the executor knowledge.meaning, server/exec/knowledge-meaning.mjs). The vectors are made and kept by the Engine
// command `alta-knowledge-meaning` (engine/scripts/brain/): one database per space in the owner's Postgres, the
// provider bound to the owner's need `embeddings`. This file only hands it ids and paragraphs, and reads its hits.
//
//   - Every change of the space's documents (a document added, one removed) is queued, ids only, in the space's state
//     (`meaning.pending`), and sent to `alta-knowledge-meaning index` a moment later, in one call per space. A failure
//     keeps the ids queued for the next change or the next start: nothing is lost, nothing is retried in a loop.
//   - A search with words asks `alta-knowledge-meaning search` for the nearest documents; when it fails or takes too
//     long, the search is by words only, as when meaning is off.
//
// No text is logged, kept in the state or put in an argument: the paragraphs and the query go on the command's
// standard input only.

import { bin } from "../lib/bins.mjs";
import { runProgram } from "../exec/proc.mjs";
import { core } from "../lib/core.mjs";
import { documentIds, onDocumentsChange, openSpace, paragraphsOfDocument, readMeaning, writeMeaning } from "./store.mjs";

const W = await core("knowledge/search.ts");
export const PROGRAM = "alta-knowledge-meaning";
const FLUSH_MS = 1500;
const BATCH = 100;
const SEARCH_TIMEOUT_MS = 8000;

/** The command's path, or null when it is not installed. */
export function program() { const p = bin(PROGRAM); return p.includes("/") ? p : null; }

const timers = new Map();
const running = new Map();

/** Queues ids of a space's documents to index (`put`) or forget; sent a moment later. */
export function queue(store, { put = [], forget = [] } = {}) {
  const m = readMeaning(store);
  if (!m || store.readOnly) return;
  // One entry per document, its last change: `<id>` to index, `-<id>` to forget.
  const marks = [...put, ...forget.map(id => `-${id}`)];
  const ids = new Set(marks.map(x => x.replace(/^-/, "")));
  writeMeaning(store, { ...m, pending: [...m.pending.filter(x => !ids.has(x.replace(/^-/, ""))), ...marks] });
  schedule(store.space, store.home);
}

function schedule(space, home) {
  clearTimeout(timers.get(space));
  const t = setTimeout(() => { timers.delete(space); flush(space, { home }).catch(() => {}); }, FLUSH_MS);
  t.unref?.();
  timers.set(space, t);
}

/**
 * Sends what a space has queued to the command, BATCH documents a call; answers `{ ok, indexed, left }`. One flush per
 * space at a time; a failure keeps the ids queued.
 * @param {string} space
 * @param {{ home?: string }} [opts]
 */
export async function flush(space, { home } = {}) {
  if (running.has(space)) return running.get(space);
  const p = (async () => {
    const store = openSpace(space, home ? { home } : {});
    let indexed = 0;
    for (;;) {
      const m = readMeaning(store);
      if (!m || !m.pending.length) return { ok: true, indexed, left: 0 };
      const exe = program();
      if (!exe) return { ok: false, indexed, left: m.pending.length, error: `${PROGRAM} is not installed` };
      const batch = m.pending.slice(0, BATCH);
      const forget = batch.filter(x => x.startsWith("-")).map(x => x.slice(1));
      const put = [];
      for (const id of batch.filter(x => !x.startsWith("-"))) {
        const paragraphs = paragraphsOfDocument(store, id);
        if (paragraphs) put.push({ id, paragraphs }); else forget.push(id);
      }
      const r = await runProgram(exe, ["index", space], { stdin: JSON.stringify({ put, forget }), timeoutMs: 300000 });
      if (r.code !== 0) return { ok: false, indexed, left: m.pending.length, error: r.stderrTail?.at(-1) ?? `${PROGRAM} index ended with ${r.code}` };
      indexed += put.length;
      const now = readMeaning(store);
      if (!now) return { ok: true, indexed, left: 0 };
      writeMeaning(store, { ...now, pending: now.pending.filter(x => !batch.includes(x)) });
    }
  })();
  running.set(space, p);
  try {
    const r = await p;
    // The machine's document says how many documents wait: written again once some were sent.
    if (r.indexed || !r.left) void import("../system/refresh.mjs").then(m => m.refreshSystem(undefined, { cached: true })).catch(() => {});
    return r;
  } finally { running.delete(space); }
}

/**
 * Turned on: the provider kept, and every document of the space queued.
 * @param {any} store
 * @param {any} provider
 * @param {{ now?: string | number | Date }} [opts]
 */
export function turnedOn(store, provider, { now } = {}) {
  writeMeaning(store, { provider, since: new Date(now ?? Date.now()).toISOString(), pending: documentIds(store) });
  schedule(store.space, store.home);
}
/** Turned off: nothing kept, nothing queued. */
export function turnedOff(store) { clearTimeout(timers.get(store.space)); writeMeaning(store, null); }

/**
 * The hits by meaning of a query in a space (`[{ id, score }]`), or [] when meaning is off, the query has no word, or
 * the command fails or is slow (the search is then by words only).
 */
export async function meaningHits(store, q) {
  if (!q || store.readOnly || !readMeaning(store)) return [];
  const exe = program();
  if (!exe) return [];
  const r = await runProgram(exe, ["search", store.space, "--n", String(W.MEANING_N)], { stdin: String(q).slice(0, W.QUERY_MAX), timeoutMs: SEARCH_TIMEOUT_MS });
  if (r.code !== 0) return [];
  try {
    const hits = JSON.parse(r.stdout).hits;
    return Array.isArray(hits) ? hits.filter(h => h && typeof h.id === "string" && typeof h.score === "number") : [];
  } catch { return []; }
}

// Every change of a space's documents, heard once this module is loaded (by the routes and the tools of knowledge).
onDocumentsChange((store, change) => queue(store, change));

/**
 * At start: a space whose queue was left (the server stopped before it was sent) is sent again.
 * @param {string[]} spaces
 * @param {{ home?: string }} [opts]
 */
export function resume(spaces, { home } = {}) {
  for (const space of spaces) {
    try { const m = readMeaning(openSpace(space, home ? { home } : {})); if (m?.pending.length) schedule(space, home); } catch { /* a space that cannot be opened waits for the next start */ }
  }
}
