// What a space knows, over HTTP (docs/standards/alta-knowledge-0.1.md §9): the texts as kept, the states the server
// computes. Behind the server's token and exact Host and Origin checks like every route (http.mjs); no capability: the
// owner's own gestures on the owner's own data. Agents never come here: they use the four tools of their instance's
// Alta server (server/alta-mcp/tools/knowledge.mjs).
//
//   GET  /api/spaces/<space>/profile                    { space, blocks: { <key>: { title, scope, state, change?, rev,
//                                                        confirmed?, proposed?, declined?, declared, max, hint?, ask? } }, titles }
//   POST /api/spaces/<space>/profile/<key>              { do: confirm | write | decline | clear, rev, text? } → { block }
//                                                        (a chart block: /profile/<chart>/<block>); 409 StaleRev with the
//                                                        block as it is now
//   GET  /api/spaces/<space>/documents?q=&kind=&about=&since=&by=&thread=&status=&n=&from=
//                                                       { rows, total, next?, choices: { kinds, by }, titles }: one page;
//                                                       with meaning on, the documents near q follow (found: meaning)
//   GET  /api/spaces/<space>/documents/<id>             { header, status, body, titles }; ?file=1: the file the owner added
//   POST /api/spaces/<space>/documents                  { kind: "owner.note", title, body, about? } → 201 { id }
//   PUT  /api/spaces/<space>/files/<name>?title=&note=  the file as it is, ≤ 25 MB → 201 { id }
//   POST /api/spaces/<space>/documents/<id>             { do: confirm | unconfirm | stale | remove }
//   POST /api/spaces/<space>/reindex                    {} → { documents, problems }: the index rebuilt from the headers
//
// A space that is not one of the machine's answers 404. A demo serves the example space's knowledge (content/demo/space,
// the space `bakery`) and keeps nothing: every POST and PUT answers 403.

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { core } from "../lib/core.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { meaningHits } from "../knowledge/meaning.mjs";
import { D, documentGesture, ensureKnowledge, openDemo, openSpace, ownerFile, ownerGesture, ownerNote, profileView, readDocument, readFile, reindex, searchDocuments, titlesOf } from "../knowledge/store.mjs";

const SID = await core("spaces/space-id.ts");

/** The store of a space of this machine, or null (404). */
function storeOf(space) {
  if (!SID.isSpaceId(space)) return null;
  if (DEMO) return openDemo(space);
  return listSpaces().some(s => s.id === space) ? openSpace(space) : null;
}
const noSpace = (res, space) => send(res, 404, { error: `no space ${space} on this machine` });
const answer = (res, r, ok = 200) => (r.ok ? send(res, ok, Object.fromEntries(Object.entries(r).filter(([k]) => k !== "ok"))) : send(res, r.status, { error: r.message, reason: r.code, ...Object.fromEntries(Object.entries(r).filter(([k]) => !["ok", "status", "code", "message"].includes(k))) }));
const demoRefusal = res => send(res, 403, { error: "a demo keeps nothing", reason: "Demo" });

async function rawBody(req, limit) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error("too large"), { status: 413 }); parts.push(c); }
  return Buffer.concat(parts);
}

/** The name of a file sent in a path, decoded, or null: one name, never a path. */
function fileName(encoded) {
  let name;
  try { name = decodeURIComponent(encoded); } catch { return null; }
  return /^[^/\\\0-\x1f\x7f]{1,200}$/.test(name) ? name : null;
}

async function gesture(req, res, space, key) {
  const store = storeOf(space);
  if (!store) return noSpace(res, space);
  if (store.readOnly) return demoRefusal(res);
  return answer(res, ownerGesture(store, key, await readBody(req, 64 * 1024)));
}

export default [
  { method: "GET", path: "/api/spaces/:space/profile", handler: (req, res, url, { space }) => {
    const store = storeOf(space);
    return store ? send(res, 200, profileView(store)) : noSpace(res, space);
  } },
  { method: "POST", path: "/api/spaces/:space/profile/:key", handler: (req, res, url, { space, key }) => gesture(req, res, space, key) },
  { method: "POST", path: "/api/spaces/:space/profile/:chart/:block", handler: (req, res, url, { space, chart, block }) => gesture(req, res, space, `${chart}/${block}`) },
  { method: "GET", path: "/api/spaces/:space/documents", handler: async (req, res, url, { space }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    const q = Object.fromEntries(["q", "kind", "about", "since", "by", "thread", "status"].map(k => [k, url.searchParams.get(k) ?? undefined]).filter(([, v]) => v !== undefined));
    for (const k of ["n", "from"]) if (url.searchParams.has(k)) q[k] = Number(url.searchParams.get(k));
    // With meaning on, the documents near the query follow the word hits (§4); without, by words only.
    const meaning = q.q && !q.status ? await meaningHits(store, q.q) : [];
    return answer(res, searchDocuments(store, q, { choices: true, meaning }));
  } },
  { method: "GET", path: "/api/spaces/:space/documents/:id", handler: (req, res, url, { space, id }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    if (url.searchParams.get("file") === "1") {
      const f = /** @type {{ ok: boolean, bytes?: Buffer, type?: string }} */ (readFile(store, id));
      return f.ok ? send(res, 200, f.bytes, f.type) : answer(res, f);
    }
    const r = readDocument(store, id);
    return answer(res, r.ok ? { ...r, titles: titlesOf(store) } : r);
  } },
  { method: "POST", path: "/api/spaces/:space/documents", handler: async (req, res, url, { space }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    if (store.readOnly) return demoRefusal(res);
    return answer(res, ownerNote(store, await readBody(req, D.BODY_MAX.max + 16 * 1024)), 201);
  } },
  // A prefix: the name is the owner's own (spaces, accents, parentheses), sent encoded; it is never a path of the machine.
  { method: "PUT", path: "/api/spaces/:space/files/", prefix: true, handler: async (req, res, url, { space }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    if (store.readOnly) return demoRefusal(res);
    const name = fileName(url.pathname.slice(`/api/spaces/${space}/files/`.length));
    if (!name) return send(res, 400, { error: "the file name: encoded, no /, no \\, 200 characters at most", reason: "BadInput" });
    const bytes = await rawBody(req, D.SPACE_LIMITS.file);
    return answer(res, ownerFile(store, { name, title: url.searchParams.get("title") ?? undefined, note: url.searchParams.get("note") ?? "", bytes }), 201);
  } },
  { method: "POST", path: "/api/spaces/:space/documents/:id", handler: async (req, res, url, { space, id }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    if (store.readOnly) return demoRefusal(res);
    return answer(res, documentGesture(store, id, await readBody(req, 4 * 1024)));
  } },
  { method: "POST", path: "/api/spaces/:space/reindex", handler: async (req, res, url, { space }) => {
    const store = storeOf(space);
    if (!store) return noSpace(res, space);
    if (store.readOnly) return demoRefusal(res);
    await readBody(req, 1024);
    ensureKnowledge(store);
    const r = reindex(store);
    return send(res, 200, { documents: r.documents, problems: r.problems });
  } },
];
