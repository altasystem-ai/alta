// The owner's gestures on what a space knows, over the owner's server (docs/standards/alta-knowledge-0.1.md §9): a
// block confirmed, declined or written (the revision the page showed is sent; an older one is refused 409 `StaleRev`
// in the server's words), a note or a file added, a document confirmed, taken back, marked out of date or removed. And
// one read beside them: the agent steps of the space's runs that wait for a block (GET /api/flows, its `asking` rows
// with `block`, alta-flow-0.1 §12), so that a block can say what waits for it. The page computes none of it.
//
// `knowledgeSource({ token })` over the owner's server, `knowledgeDemo()` (testing/) without one: every gesture
// refused as the demo source refuses (403 `turned off`). The reads of the profile and the documents are SpacesSource's.
import { AltaError, callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { ProfileBlock, DocumentView } from "./spaces";
import type { Text } from "../model";

/** A gesture of the owner on a block, with the `rev` the page showed. `clear` is the route's too. */
export type BlockGesture = { do: "confirm" | "decline" | "clear"; rev: number } | { do: "write"; rev: number; text: string };
/** A gesture of the owner on a document. */
export type DocumentGesture = "confirm" | "unconfirm" | "stale" | "remove";
/** A note of the owner (`POST …/documents`): `about`, the block keys it is about. */
export interface OwnerNote { title: string; body: string; about?: string[] }
/** A file the owner adds (`PUT …/files/<name>?title=&note=`): its name says its type; `note` is its document's text. */
export interface OwnerFile { name: string; bytes: Blob; title?: string; note?: string }

/** An agent step of a run held for a block of its space (an `asking` row of GET /api/flows with `block`). */
export interface HeldRow {
  run: string; runTitle?: string; flow: string; flowTitle: Text; key: string; step: string; title: Text;
  /** The block's key in the profile (`offer`, `marketing/channels`). */
  block: string;
  space?: string; since: string;
}

export interface KnowledgeSource {
  /** `POST /api/spaces/<space>/profile/<key>`: the block as it is after the gesture. */
  gesture(space: string, key: string, g: BlockGesture): Promise<ProfileBlock>;
  /** `POST /api/spaces/<space>/documents { kind: "owner.note", title, body, about? }` → the new document's id. */
  note(space: string, n: OwnerNote): Promise<string>;
  /** `PUT /api/spaces/<space>/files/<name>?title=&note=` → the new document's id. */
  file(space: string, f: OwnerFile): Promise<string>;
  /** `POST /api/spaces/<space>/documents/<id> { do }`: the document after it, or nothing once removed. */
  documentGesture(space: string, id: string, g: DocumentGesture): Promise<DocumentView | undefined>;
  /** `GET /api/spaces/<space>/documents/<id>?file=1`: the file the owner added. */
  fileOf(space: string, id: string): Promise<Blob>;
  /** The agent steps of this space's runs that wait for a block (GET /api/flows); empty when the server has no flows. */
  held(space: string): Promise<HeldRow[]>;
}

const enc = encodeURIComponent;
/** A block key in the route: `offer`, or `<chart>/<block>` as two parts of the path. */
export const blockPath = (key: string) => key.split("/").map(enc).join("/");

/** The rows of GET /api/flows's `asking` that wait for a block of `space`, as the server gave them. */
export function heldRows(asking: readonly unknown[] | undefined, space: string): HeldRow[] {
  return (asking ?? []).filter((r): r is HeldRow => {
    const x = r as Partial<HeldRow> | null;
    return !!x && typeof x.block === "string" && x.space === space;
  });
}

export function knowledgeSource(o: ClientOptions = {}): KnowledgeSource {
  const base = (o.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = o.fetch ?? (typeof fetch === "function" ? fetch.bind(globalThis) : undefined);
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  // A file goes as the raw body of a PUT (the transport carries JSON only); a file comes back as bytes.
  const raw = async (method: "PUT" | "GET", path: string, body?: Blob): Promise<Response> => {
    if (!doFetch) throw new AltaError(0, "network");
    let r: Response;
    try {
      r = await doFetch(base + path, { method, ...(body ? { body } : {}), credentials: "same-origin",
        headers: { ...(body ? { "Content-Type": "application/octet-stream" } : {}), ...(token() ? { "X-Alta-Token": token() } : {}) } });
    } catch { throw new AltaError(0, "network"); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({})) as { error?: unknown; reason?: unknown };
      const reason = typeof j.reason === "string" && /^[A-Za-z]{1,40}$/.test(j.reason) ? j.reason : undefined;
      throw new AltaError(r.status, typeof j.error === "string" ? j.error.slice(0, 120) : "error", undefined, reason);
    }
    return r;
  };
  return knowledgeSourceOver(fetchTransport(o), { token }, {
    put: async (path, bytes) => (await (await raw("PUT", path, bytes)).json()) as { id: string },
    get: async path => (await raw("GET", path)).blob(),
  });
}

/** The same over any transport (the tests give theirs); `bytes` sends and reads a file (the transport carries JSON). */
export function knowledgeSourceOver(transport: Transport, o: { token?: () => string } = {},
  bytes?: { put(path: string, b: Blob): Promise<{ id: string }>; get(path: string): Promise<Blob> }): KnowledgeSource {
  const call = callerOver(transport, o);
  const noBytes = () => Promise.reject(new AltaError(0, "network"));
  return {
    gesture: (space, key, g) => call<{ block: ProfileBlock }>("POST", `/api/spaces/${enc(space)}/profile/${blockPath(key)}`, g).then(r => r.block),
    note: (space, n) => call<{ id: string }>("POST", `/api/spaces/${enc(space)}/documents`, { kind: "owner.note", title: n.title, body: n.body, ...(n.about?.length ? { about: n.about } : {}) }).then(r => r.id),
    file: (space, f) => {
      const q = [f.title ? `title=${enc(f.title)}` : "", f.note ? `note=${enc(f.note)}` : ""].filter(Boolean).join("&");
      return bytes ? bytes.put(`/api/spaces/${enc(space)}/files/${enc(f.name)}${q ? `?${q}` : ""}`, f.bytes).then(r => r.id) : noBytes();
    },
    documentGesture: (space, id, g) => call<{ document?: DocumentView & { ok?: boolean }; removed?: string }>("POST", `/api/spaces/${enc(space)}/documents/${enc(id)}`, { do: g })
      .then(r => { if (!r.document) return undefined; const { ok: _ok, ...d } = r.document; return d; }),
    fileOf: (space, id) => (bytes ? bytes.get(`/api/spaces/${enc(space)}/documents/${enc(id)}?file=1`) : noBytes()),
    held: space => call<{ asking?: unknown[] }>("GET", "/api/flows").then(r => heldRows(r.asking, space), () => []),
  };
}
