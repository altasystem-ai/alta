// What a space knows, kept on disk by the owner's server only (docs/standards/alta-knowledge-0.1.md):
//
//   <space home>/knowledge/profile.json            the profile (§1), written whole and atomically, mode 600
//   <space home>/knowledge/documents/<yyyy>/<id>.md one document: its header, then its text (§2)
//   <space home>/knowledge/files/<id>.<ext>        a file the owner added; its header is a document
//   <space home>/knowledge/index.json              one row per document, rebuilt from the headers (reindex)
//   <space home>/knowledge/words.json              the word index of §4, rebuilt the same way
//   <space home>/knowledge/removed/                what the owner removed, kept 30 days
//   <space state>/knowledge.json                   what the server counts: proposals per block and chart, documents
//                                                  per chart and day, documents the owner marked stale, the time of
//                                                  the owner's last gesture on a block or a document
//
// Every rule is a pure function of core/knowledge/ and core/charts/knowledge.ts: this file reads, calls them, writes
// and says the events. Everything is synchronous, in this one process: two gestures never interleave. A refusal is
// `{ ok: false, status, code, message, ... }`; the routes and the tools say it as it is. Nothing here logs a text.
//
// A store is opened for one space (`openSpace`), or as the demo machine's (`openDemo`: the knowledge of
// content/demo/space, read only, sealed with the demo's key).

import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readChart } from "../lib/chart-file.mjs";
import { core } from "../lib/core.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { listSpaces, spaceHome, spaceState } from "../spaces/paths.mjs";
import { emit } from "../events/emit.mjs";
import { agentNames, declarations as declaredIn } from "./charts.mjs";
import { sealKey } from "./key.mjs";

const P = await core("knowledge/profile.ts");
const D = await core("knowledge/document.ts");
const I = await core("knowledge/index.ts");
const W = await core("knowledge/search.ts");
const SL = await core("knowledge/seal.ts");
const K = await core("charts/knowledge.ts");

export { P, D };
const DAY_MS = 86_400_000;
const REMOVED_KEEP_MS = 30 * DAY_MS;
/** What a file of the owner may be, by extension: what it is served as. */
export const FILE_TYPES = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", webp: "image/webp", txt: "text/plain; charset=utf-8", md: "text/markdown; charset=utf-8", csv: "text/csv; charset=utf-8" };
export const NOTE_MAX = 2000;

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);
const refuse = (status, code, message, extra = {}) => ({ ok: /** @type {const} */ (false), status, code, message, ...extra });
const iso = now => (typeof now === "string" ? now : new Date(now ?? Date.now()).toISOString());

/** Writes a file whole and atomically, mode 600, its folder 700. */
function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(4).toString("hex")}`;
  writeFileSync(tmp, typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
}

// ---------------------------------------------------------------- who listens

const listeners = new Set();
/** Called after a block changes (`{ space, key, event }`): the flow engines wake the steps that wait for a block. */
export function onBlockChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const docListeners = new Set();
/** Hears every change of a space's documents: `fn(store, { put: [id], forget: [id] })` (the search by meaning). */
export function onDocumentsChange(fn) { docListeners.add(fn); return () => docListeners.delete(fn); }
function documentsChanged(store, change) { for (const fn of docListeners) { try { fn(store, change); } catch { /* a listener's failure never stops the change */ } } }
function changed(store, key, event) {
  for (const fn of listeners) { try { fn({ space: store.space, key, event }); } catch { /* a listener never stops a gesture */ } }
}
function say(store, event) {
  if (store.readOnly || !event) return;
  emit(event.name, event.data, { source: "knowledge", space: store.space });
}

// ---------------------------------------------------------------- opening a space

/** The knowledge folder of a space. */
export const knowledgeDir = (space, home = HOME) => join(spaceHome(space, home), "knowledge");
const stateFile = (space, home = HOME) => join(spaceState(space, home), "knowledge.json");

/**
 * The store of one space of this home. `extra`: charts counted as installed beside the real ones (an install being
 * checked). Opening reads nothing yet.
 */
export function openSpace(space, { home = HOME, extra = [] } = {}) {
  return {
    space, home, readOnly: false,
    dir: knowledgeDir(space, home),
    stateFile: stateFile(space, home),
    secret: () => sealKey(home),
    decls: () => declaredIn(space, home, extra),
  };
}

/**
 * The demo machine's knowledge: the profile and documents of its example space (content/demo/space, the space `bakery`
 * of content/demo/system.demo.json), declared by the two charts installed there in the demo (team-lead, its lead, and
 * marketing-machine), read only, sealed with the demo's key.
 */
export const DEMO_DIR = join(ROOT, "content/demo/space");
const DEMO_CHARTS = ["team-lead", "marketing-machine"].map(id => join(ROOT, "modules", id));
export const DEMO_KEY = "the key of the examples, never a real one";
export function openDemo(space) {
  const profile = readJson(join(DEMO_DIR, "profile.json"));
  const charts = DEMO_CHARTS.map(readChart).filter(Boolean);
  const mine = profile?.space === space;
  return {
    space, home: null, readOnly: true, demo: true,
    dir: mine ? DEMO_DIR : null,
    stateFile: null,
    secret: () => DEMO_KEY,
    decls: () => {
      const blocks = new Map(), kinds = new Map(), charts_ = new Map(), reads = new Map();
      if (!mine) return { blocks, kinds, charts: charts_, reads };
      for (const c of charts) {
        const k = K.knowledgeOf(c);
        charts_.set(c.id, { id: c.id, knowledge: k, title: c.title, agents: agentNames(c) });
        for (const b of k?.blocks ?? []) {
          const key = P.blockKey(c.id, b);
          if (blocks.has(key)) { blocks.get(key).declared.push(c.id); continue; }
          blocks.set(key, { key, id: b.id, scope: b.scope, title: b.title, ...(b.hint ? { hint: b.hint } : {}), ...(b.ask ? { ask: b.ask } : {}), max: b.max ?? P.BLOCK_MAX.default, declared: [c.id] });
        }
        for (const w of k?.writes ?? []) { const f = K.freshMs(w.fresh); kinds.set(`${c.id}.${w.kind}`, { chart: c.id, kind: w.kind, title: w.title, max: w.max ?? D.BODY_MAX.default, ...(f ? { freshMs: f } : {}) }); }
        for (const r of k?.reads ?? []) reads.set(r, [...(reads.get(r) ?? []), c.id]);
      }
      return { blocks, kinds, charts: charts_, reads };
    },
  };
}

/**
 * The space's knowledge folder and an empty profile, when absent (the first start of the server that ships this, and
 * the first write in a space). Returns true when it made something.
 */
export function ensureKnowledge(store) {
  if (store.readOnly || !store.dir) return false;
  let made = false;
  for (const d of ["", "documents", "files", "removed"]) {
    const p = join(store.dir, d);
    if (!existsSync(p)) { mkdirSync(p, { recursive: true, mode: 0o700 }); made = true; }
  }
  if (!existsSync(join(store.dir, "profile.json"))) { writePrivate(join(store.dir, "profile.json"), { schema: P.PROFILE_SCHEMA, space: store.space, blocks: {} }); made = true; }
  if (made) { const st = readState(store); if (!st.created) writeState(store, { ...st, created: new Date().toISOString() }); }
  return made;
}

// ---------------------------------------------------------------- the files

const profilePath = s => join(s.dir, "profile.json");
const docPath = (s, id) => join(s.dir, I.documentPath(id));

/** The profile of the space as kept (an empty one when there is none, or it cannot be read). */
export function readProfile(store) {
  const p = store.dir ? readJson(profilePath(store)) : null;
  return isObj(p) && isObj(p.blocks) ? { schema: P.PROFILE_SCHEMA, space: store.space, blocks: p.blocks } : { schema: P.PROFILE_SCHEMA, space: store.space, blocks: {} };
}
function writeProfile(store, profile) {
  ensureKnowledge(store);
  // A profile that is there and does not read (edited by hand) is set aside, never written over.
  const p = profilePath(store), was = readJson(p);
  if (!isObj(was) || !isObj(was.blocks)) toRemoved(store, p, `profile.${Date.now()}.json`);
  writePrivate(p, profile);
}
/** Moves a file to removed/, where it is kept 30 days from now (the date of a moved file is still the one it was written). */
function toRemoved(store, file, name) {
  const to = join(store.dir, "removed", name), now = new Date();
  mkdirSync(dirname(to), { recursive: true, mode: 0o700 });
  renameSync(file, to);
  utimesSync(to, now, now);
}

/** What was removed more than 30 days ago goes: at a removal, and once a day in every space (server/server.mjs). */
export function purgeRemoved(store) {
  if (store.readOnly || !store.dir) return;
  const gone = join(store.dir, "removed");
  let names;
  try { names = readdirSync(gone); } catch { return; }   // nothing was ever removed
  for (const n of names) { try { if (Date.now() - statSync(join(gone, n)).mtimeMs > REMOVED_KEEP_MS) rmSync(join(gone, n), { force: true }); } catch { /* gone already: nothing to remove */ } }
}

const EMPTY_STATE = () => ({ proposals: {}, written: {}, stale: [], gestures: {} });
/**
 * The search by meaning of the space (§4) as the server keeps it: `{ provider, since, pending }`, or null (off).
 * `pending`: the documents still to send to it, `<id>` to index, `-<id>` to forget.
 */
export function readMeaning(store) {
  const m = readState(store).meaning;
  return isObj(m) && typeof m.provider === "string" ? { provider: m.provider, since: m.since, pending: Array.isArray(m.pending) ? m.pending.filter(x => D.DOCUMENT_ID.test(String(x).replace(/^-/, ""))) : [] } : null;
}
/** Keeps the search by meaning's state (null: off). Ids only, never a text. */
export function writeMeaning(store, m) {
  const st = readState(store);
  if (m) st.meaning = { provider: m.provider, since: m.since, pending: [...new Set(m.pending ?? [])] };
  else delete st.meaning;
  writeState(store, st);
}
/** Every document id of the space (what turning the search by meaning on indexes). */
export const documentIds = store => rowsAndWords(store).rows.map(r => r.id);
/** The paragraphs a search by meaning makes vectors of, for one document; null when it is not there. */
export function paragraphsOfDocument(store, id) {
  if (!store.dir || !D.DOCUMENT_ID.test(String(id))) return null;
  let text;
  try { text = readFileSync(docPath(store, id), "utf8"); } catch { return null; }
  const d = D.parseDocument(text);
  return d.header ? W.paragraphsOf(String(d.header.title ?? ""), d.body) : null;
}
export function readState(store) {
  const s = store.stateFile ? readJson(store.stateFile) : null;
  const e = EMPTY_STATE();
  return isObj(s) ? { ...e, ...s, proposals: isObj(s.proposals) ? s.proposals : {}, written: isObj(s.written) ? s.written : {}, stale: Array.isArray(s.stale) ? s.stale : [], gestures: isObj(s.gestures) ? s.gestures : {} } : e;
}
function writeState(store, st) { if (!store.readOnly && store.stateFile) writePrivate(store.stateFile, st); }

const sealCheck = store => ({ space: store.space, secret: store.secret() });

// ---------------------------------------------------------------- the profile (§1)

/** The views of every block the space knows: declared by a chart of the space, or kept in the profile. */
export function blockViews(store, { decls = store.decls(), profile = readProfile(store), state = readState(store) } = {}) {
  const seal = sealCheck(store);
  const keys = [...new Set([...decls.blocks.keys(), ...Object.keys(profile.blocks)])];
  const out = {};
  for (const key of keys) {
    const d = decls.blocks.get(key);
    const b = isObj(profile.blocks[key]) ? profile.blocks[key] : undefined;
    const v = P.blockState(b, key, { seal, declared: !!d });
    const since = (v.state === "confirmed" ? b?.confirmed?.at : v.state === "proposed" ? (b?.proposed?.at ?? b?.confirmed?.at) : undefined)
      ?? b?.declined?.at ?? state.gestures[key] ?? state.created ?? b?.confirmed?.at ?? "1970-01-01T00:00:00.000Z";
    out[key] = {
      key, title: d?.title ?? { en: key, fr: key }, scope: d?.scope ?? (key.includes("/") ? "chart" : "space"), state: v.state,
      ...(v.change ? { change: true } : {}), ...(v.reason ? { reason: v.reason } : {}), rev: b?.rev ?? 0, since,
      ...(b?.confirmed ? { confirmed: { text: b.confirmed.text, at: b.confirmed.at, by: b.confirmed.by, rev: b.confirmed.rev } } : {}),
      ...(b?.proposed ? { proposed: b.proposed } : {}), ...(b?.declined ? { declined: b.declined } : {}),
      declared: d?.declared ?? [], max: d?.max ?? P.BLOCK_MAX.max, ...(d?.hint ? { hint: d.hint } : {}), ...(d?.ask ? { ask: d.ask } : {}),
    };
  }
  return out;
}

/**
 * The titles of what the texts of a space name by id: the kinds (the engine's, and those its charts declare), the charts,
 * their agents (`<chart>/<agent>`) and the blocks. An id whose chart is no longer in the space has none.
 */
export function titlesOf(store, decls = store.decls()) {
  const charts = [...decls.charts.values()];
  return {
    kinds: { ...D.ENGINE_KIND_TITLES, ...Object.fromEntries([...decls.kinds].filter(([, k]) => k.title).map(([id, k]) => [id, k.title])) },
    charts: Object.fromEntries(charts.filter(c => c.title).map(c => [c.id, c.title])),
    agents: Object.fromEntries(charts.flatMap(c => Object.entries(c.agents ?? {}).map(([id, name]) => [`${c.id}/${id}`, name]))),
    blocks: Object.fromEntries([...decls.blocks.values()].filter(b => b.title).map(b => [b.key, b.title])),
  };
}

/** GET /api/spaces/<space>/profile: every block, its state, its texts, who declares it, the titles of what they name. */
export function profileView(store) {
  const views = blockViews(store);
  for (const v of Object.values(views)) delete v.since;
  return { space: store.space, blocks: views, titles: titlesOf(store) };
}

/**
 * One of the owner's four gestures on a block (§1, §6): `{ do, rev, text? }`, from a page or the command line.
 * @param {any} store
 * @param {string} key
 * @param {any} body
 * @param {{ now?: string | number | Date }} [opts]
 */
export function ownerGesture(store, key, body, { now } = {}) {
  if (store.readOnly) return refuse(403, "Demo", "a demo keeps nothing");
  if (!isObj(body)) return refuse(400, "BadInput", "an object: { do, rev, text? }");
  const extra = Object.keys(body).filter(k => !["do", "rev", "text"].includes(k));
  if (extra.length) return refuse(400, "BadInput", `unknown key: ${extra.join(", ")}`);
  if (!["confirm", "write", "decline", "clear"].includes(body.do)) return refuse(400, "BadInput", "do: confirm, write, decline or clear");
  if (!Number.isInteger(body.rev) || body.rev < 0) return refuse(400, "BadInput", "rev: the revision of the block the page shows");
  if (body.do === "write" ? typeof body.text !== "string" : body.text !== undefined) return refuse(400, "BadInput", body.do === "write" ? "text: the text the owner writes" : "text: only with write");
  if (typeof key !== "string" || !P.BLOCK_KEY.test(key)) return refuse(400, "BadInput", "a block key: its id, or <chart id>/<id>");
  const decls = store.decls();
  const profile = readProfile(store);
  const d = decls.blocks.get(key);
  if (!d && !isObj(profile.blocks[key])) return refuse(404, "NoBlock", `no block ${key} in the space ${store.space}`);
  const at = iso(now);
  const state = readState(store);
  let disputedBy;
  if (body.do === "decline" && !profile.blocks[key]?.proposed) {
    // A decline with no proposal answers a dispute (§5): it names the chart whose document disputes the block.
    const row = indexedRows(store, { decls, profile, state, now: at }).find(r => r.disputes === key && r.status === "disputed" && r.by !== "owner" && r.by !== "engine");
    disputedBy = row?.by;
  }
  const g = body.do === "write" ? { do: "write", rev: body.rev, text: body.text } : body.do === "decline" ? { do: "decline", rev: body.rev, ...(disputedBy ? { disputedBy } : {}) } : { do: body.do, rev: body.rev };
  const r = P.applyGesture(profile.blocks[key], key, g, { at, seal: sealCheck(store), max: d?.max ?? P.BLOCK_MAX.max });
  if (!r.ok) {
    const view = blockViews(store, { decls, profile, state })[key];
    if (r.reason === "StaleRev") return refuse(409, "StaleRev", `the block changed since it was shown (${r.detail}): look at it again`, { block: view });
    if (r.reason === "NothingProposed") return refuse(409, "NothingProposed", body.do === "decline" ? "nothing is proposed and no document disputes the block" : "nothing is proposed: write a text instead", { block: view });
    return refuse(400, "BadText", `text: ${r.detail}`);
  }
  profile.blocks[key] = r.block;
  writeProfile(store, profile);
  // A decline, a write or a confirmation settles every document that disputes the block (§5).
  if (body.do !== "clear") writeState(store, { ...state, gestures: { ...state.gestures, [key]: at } });
  say(store, r.event);
  changed(store, key, r.event);
  return { ok: true, block: blockViews(store, { decls })[key] };
}

/**
 * An agent proposes a text for a block its chart declares (tool knowledge.propose). `chart` and `space` come from the
 * caller's token, `agent` from its checked `as`. Answers `{ ok, block, rev }`.
 * @param {any} store
 * @param {{ chart: string, agent?: string, block: string, text: string, why?: string, from?: string[] }} input
 * @param {{ now?: string | number | Date }} [opts]
 */
export function propose(store, { chart, agent, block, text, why, from }, { now } = {}) {
  if (store.readOnly) return refuse(403, "Demo", "a demo keeps nothing");
  const decls = store.decls();
  const mine = decls.charts.get(chart);
  if (!mine) return refuse(403, "NoKnowledge", `the chart ${chart} declares no knowledge in the space ${store.space}`);
  if (typeof block !== "string") return refuse(400, "BadInput", "block: the id of a block the chart declares");
  const decl = (mine.knowledge.blocks ?? []).find(b => b.id === block || P.blockKey(chart, b) === block);
  if (!decl) return refuse(403, "NotDeclared", `the chart ${chart} does not declare the block ${block}: it proposes only the blocks of its knowledge.blocks`);
  if (why !== undefined && (typeof why !== "string" || [...why].length > P.WHY_MAX)) return refuse(400, "BadInput", `why: a text of ${P.WHY_MAX} characters at most`);
  if (from !== undefined && (!Array.isArray(from) || from.length > P.FROM_MAX || from.some(x => typeof x !== "string" || !D.DOCUMENT_ID.test(x)))) return refuse(400, "BadInput", `from: 1 to ${P.FROM_MAX} document ids`);
  const key = P.blockKey(chart, decl);
  const at = iso(now);
  const state = readState(store);
  const slot = `${chart} ${key}`;
  const times = Array.isArray(state.proposals[slot]) ? state.proposals[slot] : [];
  if (!P.proposalAllowed(times, at)) return refuse(429, "TooManyProposals", `the block ${key} was proposed ${P.PROPOSALS_PER_WEEK} times by ${chart} in 7 days: wait for the owner's answer`);
  const profile = readProfile(store);
  const r = P.applyGesture(profile.blocks[key], key, { do: "propose", text, by: chart, ...(agent ? { agent } : {}), ...(why ? { why } : {}), ...(from?.length ? { from } : {}) }, { at, seal: sealCheck(store), max: decl.max ?? P.BLOCK_MAX.default });
  if (!r.ok) return refuse(400, "BadText", `text: ${r.detail}`);
  profile.blocks[key] = r.block;
  writeProfile(store, profile);
  writeState(store, { ...state, proposals: { ...state.proposals, [slot]: [...times.filter(t => Date.parse(at) - Date.parse(t) < P.WEEK_MS), at] } });
  say(store, r.event);
  changed(store, key, r.event);
  return { ok: true, block: key, rev: r.block.rev };
}

/**
 * What an agent of `chart` reads of the profile (tool knowledge.read): the blocks its chart declares or reads.
 * @param {any} store
 * @param {string} chart
 * @param {{ block?: string }} [opts]
 */
export function agentBlocks(store, chart, { block } = {}) {
  const decls = store.decls();
  const mine = decls.charts.get(chart);
  if (!mine) return refuse(403, "NoKnowledge", `the chart ${chart} declares no knowledge in the space ${store.space}`);
  const readable = K.readableBlocks({ id: chart, knowledge: mine.knowledge });
  const views = blockViews(store, { decls });
  const shown = key => {
    const v = views[key] ?? { key, title: decls.blocks.get(key)?.title ?? { en: key, fr: key }, state: "empty", rev: 0 };
    const sealed = v.state === "confirmed";
    return {
      key, title: v.title, state: v.state, ...(v.change ? { change: true } : {}), ...(v.reason ? { reason: v.reason } : {}), rev: v.rev,
      ...(sealed ? { confirmed: v.confirmed.text } : {}),
      ...(v.proposed ? { proposed: { text: v.proposed.text, by: v.proposed.by, ...(v.proposed.why ? { why: v.proposed.why } : {}) } } : !sealed && v.confirmed ? { proposed: { text: v.confirmed.text, by: "unknown" } } : {}),
      ...(v.ask ? { ask: v.ask } : {}), ...(v.hint ? { hint: v.hint } : {}),
    };
  };
  if (block !== undefined) {
    const key = readable.find(k => k === block || k === `${chart}/${block}`);
    if (!key) return refuse(403, "NotReadable", `the chart ${chart} neither declares nor reads the block ${block}`);
    return { ok: true, blocks: [shown(key)] };
  }
  return { ok: true, blocks: readable.map(shown) };
}

/** The keys of a requirement that do not hold (§7): `requires` as a flow writes it, `chart` the flow's chart. */
export function blocksWaiting(store, chart, requires) {
  const decls = store.decls();
  const mine = decls.charts.get(chart);
  const keyOf = name => (mine ? K.profileKey({ id: chart, knowledge: mine.knowledge }, name) : name);
  return P.blocksHold(requires, readProfile(store), { keyOf, seal: sealCheck(store) });
}

// ---------------------------------------------------------------- the documents (§2, §5)

function readIndexFile(store) {
  const j = store.dir ? readJson(join(store.dir, "index.json")) : null;
  return isObj(j) && Array.isArray(j.rows) ? j.rows : null;
}
function readWords(store) {
  const j = store.dir ? readJson(join(store.dir, "words.json")) : null;
  return isObj(j) && isObj(j.words) ? j.words : null;
}

/** Every document file of the space, parsed: `[{ header, body, problems, file }]`. */
function scanDocuments(store) {
  const out = [];
  const root = store.dir ? join(store.dir, "documents") : null;
  if (!root || !existsSync(root)) return out;
  for (const year of readdirSync(root).filter(y => /^\d{4}$/.test(y)).sort()) {
    for (const name of readdirSync(join(root, year)).filter(n => /^d-[0-9]{8}-[a-z0-9]{6}\.md$/.test(n)).sort()) {
      const file = join(root, year, name);
      let text;
      try { text = readFileSync(file, "utf8"); } catch { continue; }
      const d = D.parseDocument(text);
      const problems = [...d.problems, ...(d.header ? D.checkDocumentHeader(d.header) : [])];
      if (d.header?.id !== name.slice(0, -3)) problems.push(`id: the file ${name} holds another id (document.header)`);
      out.push({ header: d.header, body: d.body, problems, file });
    }
  }
  return out;
}

const rowOf = (store, h, body) => {
  let bytes;
  if (h.kind === "owner.file" && typeof h.file === "string") { try { bytes = statSync(join(store.dir, h.file)).size; } catch { bytes = 0; } }
  return I.indexRow(h, body, bytes);
};

/**
 * Rebuilds the index and the word index of the space from the headers (`alta knowledge reindex`). A file whose header
 * is not valid is left out and said. Returns `{ ok, documents, problems }`.
 */
export function reindex(store) {
  const rows = [], docs = [], problems = [];
  for (const d of scanDocuments(store)) {
    if (d.problems.length || !d.header) { problems.push(`${d.file.slice(store.dir.length + 1)}: ${d.problems[0] ?? "no header"}`); continue; }
    rows.push(rowOf(store, d.header, d.body));
    docs.push({ id: d.header.id, title: d.header.title, body: d.body });
  }
  const words = W.wordIndex(docs);
  if (!store.readOnly && store.dir && existsSync(store.dir)) {
    writePrivate(join(store.dir, "index.json"), { rows });
    writePrivate(join(store.dir, "words.json"), { words });
  }
  return { ok: true, documents: rows.length, problems, rows, words };
}

function rowsAndWords(store) {
  const rows = readIndexFile(store), words = readWords(store);
  if (rows && words) return { rows, words };
  const r = reindex(store);
  return { rows: r.rows, words: r.words };
}

/** The ids of the confirmed documents whose seal holds. */
function sealedDocs(store, rows) {
  const out = new Set();
  const secret = store.secret();
  for (const r of rows) {
    if (!r.confirmed) continue;
    let d;
    try { d = D.parseDocument(readFileSync(docPath(store, r.id), "utf8")); } catch { continue; }
    if (d.header && SL.sealHolds(secret, { space: store.space, key: r.id, rev: 1, text: d.body, at: d.header.at }, d.header.seal)) out.add(r.id);
  }
  return out;
}

/**
 * The rows of the index with their status (§5), newest first; a confirmed document whose seal does not hold is not confirmed.
 * @param {any} store
 * @param {{ decls?: any, profile?: any, state?: any, now?: string | number | Date, rows?: any[] }} [opts]
 */
export function indexedRows(store, { decls = store.decls(), profile = readProfile(store), state = readState(store), now, rows = rowsAndWords(store).rows } = {}) {
  const seal = sealCheck(store);
  const sealed = sealedDocs(store, rows);
  const confirmed = new Set([...sealed]);
  for (const [key, b] of Object.entries(profile.blocks)) if (P.blockState(b, key, { seal }).state === "confirmed") confirmed.add(key);
  const freshMs = Object.fromEntries([...decls.kinds].filter(([, k]) => k.freshMs).map(([kind, k]) => [kind, k.freshMs]));
  const fixed = rows.map(r => (r.confirmed && !sealed.has(r.id) ? { ...r, confirmed: false } : r));
  return I.indexRows(fixed, { now: iso(now), confirmed, markedStale: new Set(state.stale), gestures: state.gestures, freshMs });
}

/** A row as a list or a search shows it: never its path. */
const shownRow = ({ path: _p, ...r }) => r;

/**
 * GET …/documents and the tool knowledge.search: `{ q?, kind?, about?, since?, by?, thread?, status?, n?, from? }`
 * (`by`, `thread`, `status`: the route's). One page: `{ ok, rows, total, next? }`; `next` is the `from` of the next page.
 * `choices: true` (the route) adds the kinds and the authors of every document of the space, for a page's filters, and
 * the titles of what the rows name (`titlesOf`).
 * `meaning`: the hits by meaning of the same query (server/knowledge/meaning.mjs), added after the word hits.
 * @param {any} store
 * @param {Record<string, any>} [q]
 * @param {{ now?: string | number | Date, choices?: boolean, meaning?: any[] }} [opts]
 */
export function searchDocuments(store, q = {}, { now, choices = false, meaning = [] } = {}) {
  const query = { ...(q.q ? { q: q.q } : {}), ...(q.kind ? { kind: q.kind } : {}), ...(q.about ? { about: q.about } : {}), ...(q.since ? { since: q.since } : {}),
    ...(q.by ? { by: q.by } : {}), ...(q.thread ? { thread: q.thread } : {}), ...(q.n !== undefined ? { n: q.n } : {}), ...(q.from !== undefined ? { from: q.from } : {}) };
  const problem = W.queryProblem(query);
  if (problem) return refuse(400, "BadInput", problem);
  if (q.status !== undefined && !D.DOCUMENT_STATUSES.includes(q.status)) return refuse(400, "BadInput", `status: ${D.DOCUMENT_STATUSES.join(", ")}`);
  const { rows, words } = rowsAndWords(store);
  const all = indexedRows(store, { rows, now });
  const page = q.status === "replaced"
    ? W.pageOf(all.filter(r => r.status === "replaced" && (!query.kind || r.kind === query.kind) && (!query.about || (r.about ?? []).includes(query.about))
      && (!query.by || r.by === query.by) && (!query.thread || r.thread === query.thread)), query)
    : W.searchRows(words, q.status ? all.filter(r => r.status === q.status) : all, query, meaning);
  const sorted = xs => [...new Set(xs)].sort();
  return { ok: true, rows: page.rows.map(shownRow), total: page.total, ...(page.next !== undefined ? { next: page.next } : {}),
    ...(choices ? { choices: { kinds: sorted(all.map(r => r.kind)), by: sorted(all.map(r => r.by)) }, titles: titlesOf(store) } : {}) };
}

/**
 * One document: its header, its status, its text (`{ ok, header, status, body }`), or 404.
 * @param {any} store
 * @param {string} id
 * @param {{ now?: string | number | Date }} [opts]
 */
export function readDocument(store, id, { now } = {}) {
  if (typeof id !== "string" || !D.DOCUMENT_ID.test(id) || !store.dir) return refuse(404, "NoDocument", `no document ${id}`);
  let text;
  try { text = readFileSync(docPath(store, id), "utf8"); } catch { return refuse(404, "NoDocument", `no document ${id} in the space ${store.space}`); }
  const d = D.parseDocument(text);
  if (!d.header) return refuse(404, "NoDocument", `no document ${id}`);
  const row = indexedRows(store, { now }).find(r => r.id === id);
  const { seal: _s, ...header } = d.header;
  return { ok: /** @type {const} */ (true), header: { ...header, confirmed: !!row?.confirmed }, status: row?.status ?? "current", body: d.body };
}

/** The file of an owner's document (`{ ok, bytes, type, name }`), or 404. */
export function readFile(store, id) {
  const r = readDocument(store, id);
  if (!r.ok) return r;
  if (r.header.kind !== "owner.file" || typeof r.header.file !== "string") return refuse(404, "NoFile", `the document ${id} is not a file the owner added`);
  const ext = r.header.file.split(".").pop();
  try { return { ok: true, bytes: readFileSync(join(store.dir, r.header.file)), type: FILE_TYPES[ext] ?? "application/octet-stream", name: r.header.file.slice(6) }; }
  catch { return refuse(404, "NoFile", `the file of ${id} is not there`); }
}

function newId(store, at) {
  const day = at.slice(0, 10).replace(/-/g, "");
  for (;;) {
    const tail = [...randomBytes(6)].map(b => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
    const id = `d-${day}-${tail}`;
    if (!existsSync(docPath(store, id))) return id;
  }
}

/**
 * Adds a document (§2): what an agent writes, what the owner adds, a thread's result. `h`: the header without schema,
 * id, at and confirmed (the server makes them); `max`: the kind's max; `file`: { bytes, ext } for an owner's file.
 * Checks the header, the text, the links and the limits; writes the file, the index and the word index; says
 * `knowledge.document.added`. Answers `{ ok, id }`.
 * @param {any} store
 * @param {Record<string, any>} h
 * @param {any} body
 * @param {{ now?: string | number | Date, max?: number, file?: { bytes: Buffer, ext: string } }} [opts]
 */
export function addDocument(store, h, body, { now, max = D.BODY_MAX.default, file } = {}) {
  if (store.readOnly) return refuse(403, "Demo", "a demo keeps nothing");
  ensureKnowledge(store);
  const at = iso(now);
  const id = newId(store, at);
  const header = { schema: D.DOCUMENT_SCHEMA, id, title: h.title, kind: h.kind, source: h.source, by: h.by, ...(h.agent ? { agent: h.agent } : {}), at, confirmed: false,
    ...(h.about?.length ? { about: h.about } : {}), ...(h.supersedes ? { supersedes: h.supersedes } : {}), ...(h.disputes ? { disputes: h.disputes } : {}),
    ...(h.run ? { run: h.run } : {}), ...(h.thread ? { thread: h.thread } : {}), ...(file ? { file: `files/${id}.${file.ext}` } : {}) };
  const problems = [...D.checkDocumentHeader(header), ...D.bodyProblems(String(body ?? ""), max)].map(p => p.replace(/ \(document\.header\)$/, ""));
  if (typeof body !== "string") problems.push("body: a Markdown text");
  if (problems.length) return refuse(400, "BadDocument", problems.join("; "), { problems });
  const { rows, words } = rowsAndWords(store);
  const profile = readProfile(store);
  const links = I.linkProblems(header, rows, Object.keys(profile.blocks).concat([...store.decls().blocks.keys()]));
  if (links.length) return refuse(400, "BadLink", links.join("; "), { problems: links });
  // The limits of the space (§5): nothing is deleted to make room.
  const bytes = file ? file.bytes.length : Buffer.byteLength(body);
  if (file && bytes > D.SPACE_LIMITS.file) return refuse(413, "FileTooLarge", `a file of the owner is ${D.SPACE_LIMITS.file / 1024 / 1024} MB at most`);
  if (rows.length >= D.SPACE_LIMITS.documents) return refuse(507, "SpaceFull", `the space ${store.space} holds ${D.SPACE_LIMITS.documents} documents, its limit: the owner removes some first`);
  if (rows.reduce((n, r) => n + r.bytes, 0) + bytes > D.SPACE_LIMITS.bytes) return refuse(507, "SpaceFull", `the space ${store.space} holds ${D.SPACE_LIMITS.bytes / 1024 / 1024} MB of documents, its limit: the owner removes some first`);
  const state = readState(store);
  const day = at.slice(0, 10);
  if (h.source === "agent") {
    const w = state.written[h.by];
    const n = w?.day === day ? w.n : 0;
    if (n >= D.SPACE_LIMITS.perChartPerDay) return refuse(429, "TooManyDocuments", `the chart ${h.by} wrote ${D.SPACE_LIMITS.perChartPerDay} documents today, its limit: the next ones tomorrow`);
    state.written = { ...state.written, [h.by]: { day, n: n + 1 } };
    writeState(store, state);
  }
  if (file) writePrivate(join(store.dir, header.file), file.bytes);
  writePrivate(docPath(store, id), D.writeDocument(header, body));
  const row = rowOf(store, header, body);
  const merged = { ...words };
  for (const [w, ids] of Object.entries(W.wordIndex([{ id, title: header.title, body }]))) merged[w] = { ...(Object.hasOwn(merged, w) ? merged[w] : {}), ...ids };
  writePrivate(join(store.dir, "index.json"), { rows: [...rows, row] });
  writePrivate(join(store.dir, "words.json"), { words: merged });
  say(store, { name: "knowledge.document.added", data: { document: id, kind: header.kind, by: header.by, ...(header.about ? { about: header.about.join(",") } : {}),
    ...(header.disputes ? { disputes: header.disputes } : {}), ...(header.supersedes ? { supersedes: header.supersedes } : {}), bytes } });
  documentsChanged(store, { put: [id], forget: [] });
  return { ok: true, id };
}

/**
 * What an agent of `chart` writes (tool knowledge.write): a kind its chart declares (`campaign-plan` or
 * `<chart>.campaign-plan`), or `owner.said`. A block named by its id is the chart's own block when it declares one.
 * @param {any} store
 * @param {{ chart: string, agent?: string, kind: string, title: string, body: string, about?: string[], supersedes?: string, disputes?: string, run?: string }} input
 * @param {{ now?: string | number | Date }} [opts]
 */
export function agentWrite(store, { chart, agent, kind, title, body, about, supersedes, disputes, run }, { now } = {}) {
  if (store.readOnly) return refuse(403, "Demo", "a demo keeps nothing");
  const decls = store.decls();
  const mine = decls.charts.get(chart);
  if (!mine) return refuse(403, "NoKnowledge", `the chart ${chart} declares no knowledge in the space ${store.space}`);
  if (typeof kind !== "string") return refuse(400, "BadInput", "kind: a kind the chart declares, or owner.said");
  const full = kind === "owner.said" ? kind : kind.includes(".") ? kind : `${chart}.${kind}`;
  if (full !== "owner.said" && !decls.kinds.has(full)) {
    if (D.ENGINE_KINDS.includes(full)) return refuse(403, "EngineKind", `${full} is the engine's: an agent writes owner.said or a kind its chart declares`);
    return refuse(403, "NotDeclared", `${full} is not a kind the chart ${chart} declares in knowledge.writes`);
  }
  const keyOf = k => (typeof k === "string" ? K.profileKey({ id: chart, knowledge: mine.knowledge }, k) : k);
  if (about !== undefined && !Array.isArray(about)) return refuse(400, "BadInput", "about: a list of block keys");
  const kindDecl = decls.kinds.get(full);
  return addDocument(store, {
    title, kind: full, source: "agent", by: chart, ...(agent ? { agent } : {}),
    ...(about?.length ? { about: about.map(keyOf) } : {}), ...(supersedes ? { supersedes } : {}),
    ...(disputes ? { disputes: D.DOCUMENT_ID.test(String(disputes)) ? disputes : keyOf(disputes) } : {}), ...(run ? { run } : {}),
  }, body, { now, max: kindDecl?.max ?? D.BODY_MAX.default });
}

/**
 * The owner writes a note (POST …/documents { kind: "owner.note", title, body }).
 * @param {any} store
 * @param {any} body
 * @param {{ now?: string | number | Date }} [opts]
 */
export function ownerNote(store, body, { now } = {}) {
  if (!isObj(body)) return refuse(400, "BadInput", "an object: { kind: \"owner.note\", title, body }");
  const extra = Object.keys(body).filter(k => !["kind", "title", "body", "about"].includes(k));
  if (extra.length) return refuse(400, "BadInput", `unknown key: ${extra.join(", ")}`);
  if (body.kind !== "owner.note") return refuse(400, "BadInput", "kind: owner.note (a file is sent with PUT …/files/<name>)");
  return addDocument(store, { title: body.title, kind: "owner.note", source: "owner", by: "owner", ...(Array.isArray(body.about) && body.about.length ? { about: body.about } : {}) }, body.body, { now, max: D.BODY_MAX.max });
}

/**
 * The owner adds a file (PUT …/files/<name>?title=&note=): its header is a document whose text is the note.
 * @param {any} store
 * @param {{ name: string, title?: string, note?: string, bytes: any }} input
 * @param {{ now?: string | number | Date }} [opts]
 */
export function ownerFile(store, { name, title, note = "", bytes }, { now } = {}) {
  const ext = /\.([A-Za-z0-9]{1,5})$/.exec(String(name ?? ""))?.[1]?.toLowerCase();
  if (!ext || !D.FILE_EXTENSIONS.includes(ext)) return refuse(400, "BadInput", `a file of the owner is one of ${D.FILE_EXTENSIONS.join(", ")}`);
  if ([...String(note)].length > NOTE_MAX) return refuse(400, "BadInput", `note: ${NOTE_MAX} characters at most`);
  if (!Buffer.isBuffer(bytes) || !bytes.length) return refuse(400, "BadInput", "the file is empty");
  return addDocument(store, { title: title || String(name).replace(/\.[^.]+$/, "").slice(0, D.TITLE_MAX), kind: "owner.file", source: "owner", by: "owner" }, String(note), { now, max: D.BODY_MAX.max, file: { bytes, ext } });
}

/**
 * The result of a thread that closed `done` (RFC 0023 §7): a document `thread.result` by the engine, never confirmed.
 * The writer the threads are given (server/threads/index.mjs `setDocumentWriter`): `(space, { title, thread, body },
 * { home, now })`, answers `{ ok, id }` or a refusal `{ ok: false, … }`. Only `title`, `thread` and `body` are read: the
 * kind, the source and the author are the engine's, whatever the caller says.
 * @param {string} space
 * @param {{ thread?: string, title?: string, body?: string }} [result]
 * @param {{ home?: string, now?: string | number | Date }} [opts]
 */
export function writeThreadResult(space, { thread, title, body } = {}, { home = HOME, now } = {}) {
  return addDocument(openSpace(space, { home }), { title, kind: "thread.result", source: "thread", by: "engine", thread }, body, { now, max: D.BODY_MAX.max });
}

/**
 * One of the owner's gestures on a document (§5): confirm, unconfirm, stale, remove.
 * @param {any} store
 * @param {string} id
 * @param {any} body
 * @param {{ now?: string | number | Date }} [opts]
 */
export function documentGesture(store, id, body, { now } = {}) {
  if (store.readOnly) return refuse(403, "Demo", "a demo keeps nothing");
  if (!isObj(body) || Object.keys(body).some(k => k !== "do") || !["confirm", "unconfirm", "stale", "remove"].includes(body.do)) return refuse(400, "BadInput", "{ do: confirm, unconfirm, stale or remove }");
  if (typeof id !== "string" || !D.DOCUMENT_ID.test(id)) return refuse(404, "NoDocument", `no document ${id}`);
  const file = docPath(store, id);
  let text;
  try { text = readFileSync(file, "utf8"); } catch { return refuse(404, "NoDocument", `no document ${id} in the space ${store.space}`); }
  const d = D.parseDocument(text);
  if (!d.header) return refuse(404, "NoDocument", `no document ${id}`);
  const h = d.header;
  const at = iso(now);
  const state = readState(store);
  const settle = { ...state.gestures, [id]: at, ...(typeof h.disputes === "string" ? { [h.disputes]: at } : {}) };
  const { rows } = rowsAndWords(store);
  if (body.do === "confirm" || body.do === "unconfirm") {
    if (body.do === "confirm" && (h.kind === "owner.said" || h.kind === "thread.result")) return refuse(409, "NeverConfirmed", `${h.kind} is never confirmed: what was said stays as said`);
    const { seal: _s, ...rest } = h;
    const next = body.do === "confirm"
      ? { ...rest, confirmed: true, seal: SL.sealOf(store.secret(), { space: store.space, key: id, rev: 1, text: d.body, at: h.at }) }
      : { ...rest, confirmed: false };
    writePrivate(file, D.writeDocument(next, d.body));
    writePrivate(join(store.dir, "index.json"), { rows: rows.map(r => (r.id === id ? { ...r, confirmed: next.confirmed } : r)) });
    // Confirmed: a mark "out of date" the owner had put on it goes.
    writeState(store, { ...state, ...(body.do === "confirm" ? { stale: state.stale.filter(x => x !== id) } : {}), gestures: settle });
    say(store, { name: "knowledge.document.confirmed", data: { document: id, kind: h.kind, ...(body.do === "unconfirm" ? { confirmed: false } : {}) } });
  } else if (body.do === "stale") {
    writeState(store, { ...state, stale: [...new Set([...state.stale, id])], gestures: settle });
  } else {
    // Removed: kept 30 days in removed/, then gone.
    toRemoved(store, file, `${id}.md`);
    if (typeof h.file === "string") { try { toRemoved(store, join(store.dir, h.file), h.file.slice(6)); } catch { /* no attached file: nothing to move */ } }
    purgeRemoved(store);
    writeState(store, { ...state, stale: state.stale.filter(x => x !== id), gestures: settle });
    reindex(store);
    documentsChanged(store, { put: [], forget: [id] });
  }
  return { ok: true, ...(body.do === "remove" ? { removed: id } : { document: { ...readDocument(store, id, { now }), titles: titlesOf(store) } }) };
}

// ---------------------------------------------------------------- the owner's queue (alta-decisions-0.1 §2)

/**
 * The profile blocks that wait for the owner, every space of `home` together, as the queue of decisions reads them
 * (`BlockSource`, core/decisions/queue.ts): a block with a proposal (a first text or a change), or a confirmed block a
 * current document disputes. `{ space, key, title, chart?, since }`; `chart` the chart of a chart's own block.
 * @param {{ home?: string, now?: string | number | Date }} [opts]
 */
export function waitingBlockSources({ home = HOME, now } = {}) {
  const out = [];
  for (const { id: space } of listSpaces(home)) {
    let store;
    try { store = openSpace(space, { home }); } catch { continue; }
    if (!store.dir || !existsSync(store.dir)) continue;
    const decls = store.decls(), profile = readProfile(store), state = readState(store);
    const views = blockViews(store, { decls, profile, state });
    const disputed = new Set(indexedRows(store, { decls, profile, state, now: iso(now) }).filter(r => r.status === "disputed" && typeof r.disputes === "string").map(r => r.disputes));
    for (const v of Object.values(views)) {
      const waits = v.state === "proposed" || v.change || (v.state === "confirmed" && disputed.has(v.key));
      if (!waits) continue;
      const chart = v.scope === "chart" ? v.key.split("/")[0] : undefined;
      out.push({ space, key: v.key, title: v.title, ...(chart ? { chart } : {}), since: v.proposed?.at ?? v.since });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the machine's document (§9)

/**
 * The `knowledge` of a space in the machine's document: the states of its blocks, counts of its documents, never a
 * text. Undefined when no chart of the space declares knowledge and the space keeps no block nor document.
 * @param {any} store
 * @param {{ now?: string | number | Date }} [opts]
 */
export function spaceSummary(store, { now } = {}) {
  const decls = store.decls();
  const profile = readProfile(store);
  const state = readState(store);
  const hasDocs = store.dir && existsSync(join(store.dir, "documents")) && readdirSync(join(store.dir, "documents")).length > 0;
  if (!decls.charts.size && !Object.keys(profile.blocks).length && !hasDocs) return undefined;
  const views = blockViews(store, { decls, profile, state });
  const rows = indexedRows(store, { decls, profile, state, now });
  const documents = I.documentCounts(rows);
  const full = rows.length >= D.SPACE_LIMITS.documents || documents.bytes >= D.SPACE_LIMITS.bytes;
  return {
    blocks: Object.values(views).map(v => ({ key: v.key, title: v.title, scope: v.scope, state: v.state, ...(v.change ? { change: true } : {}), ...(v.reason ? { reason: v.reason } : {}), since: v.since })),
    documents, ...searchSummary(store, state), ...(full ? { full: true } : {}),
  };
}

/** `search` of the machine's document, and with meaning on, its provider and the documents still to index. */
function searchSummary(store, state) {
  const m = isObj(state.meaning) && typeof state.meaning.provider === "string" ? state.meaning : null;
  return m ? { search: "meaning", meaning: { provider: m.provider, ...(m.since ? { since: m.since } : {}), pending: Array.isArray(m.pending) ? m.pending.length : 0 } } : { search: "words" };
}

/**
 * The machine's document with each space's `knowledge` (never in a demo: the demo document is the demo's).
 * @param {any} doc
 * @param {{ home?: string, now?: string | number | Date }} [opts]
 */
export function withKnowledge(doc, { home = HOME, now } = {}) {
  if (!doc || !Array.isArray(doc.spaces)) return doc;
  return { ...doc, spaces: doc.spaces.map(s => {
    try { const k = spaceSummary(openSpace(s.id, { home }), { now }); return k ? { ...s, knowledge: k } : s; } catch { return s; }
  }) };
}
