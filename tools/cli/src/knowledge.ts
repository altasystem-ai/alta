// `alta knowledge`: what a space knows (docs/standards/alta-knowledge-0.1.md §9), through the machine's server.
//
//   alta knowledge show <space>             each block of the profile (its state, its text, a proposal) and the newest documents
//   alta knowledge search <space> <words…> [--from n]
//                                           the documents that hold these words, confirmed first, 20 at a time
//   alta knowledge confirm <space> <block>  confirm the proposal of a block: shown, then a typed yes on a terminal
//   alta knowledge reindex <space>          rebuild the index and the word index from the documents' headers
//
// The server computes every state; this command shows them. A confirmation is the owner's gesture: it asks for a typed
// yes and refuses without a terminal (a script cannot confirm in the owner's place).

import { server, type Server } from "./net";
import type { ChartIO } from "./release";

type Json = Record<string, any>;
export const KNOWLEDGE_SUBS = ["show", "search", "confirm", "reindex"] as const;
const SPACE = /^[a-z][a-z0-9-]{1,31}$/;
const BLOCK = /^(?:[a-z][a-z0-9-]{1,40}\/)?[a-z][a-z0-9-]{0,31}$/;
const STATE: Record<string, string> = { empty: "empty", proposed: "proposed", confirmed: "confirmed" };
const STATUS: Record<string, string> = { current: "", stale: "out of date", replaced: "replaced", disputed: "contradicts a confirmed fact" };

export interface KnowledgeOptions {
  json?: boolean; server?: string;
  /** search: the rank of the first row shown, from 0. */
  from?: string;
  /** Asks the owner a question on the terminal and resolves to the line typed; absent: no terminal. */
  ask?: (question: string) => Promise<string>;
}

const why = (b: Json) => String(b?.error ?? "refused") + (b?.reason ? ` (${b.reason})` : "");
const one = (s: unknown, n = 300) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const writer = (r: Json) => (r.kind === "owner.said" ? "said by the owner, not confirmed" : r.by === "owner" ? "the owner" : r.by === "engine" ? "a thread" : `written by ${r.by}`);
const docLine = (r: Json) => `${String(r.at).slice(0, 10)}  ${r.id}  ${r.title}  (${r.kind}, ${writer(r)}${r.confirmed ? ", confirmed" : ""}${STATUS[r.status] ? `, ${STATUS[r.status]}` : ""})`;

export async function knowledge(sub: string | undefined, words: string[], o: KnowledgeOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err("usage: alta knowledge show <space> | search <space> <words…> | confirm <space> <block> | reindex <space>"); return 2; };
  if (!sub || !(KNOWLEDGE_SUBS as readonly string[]).includes(sub)) return usage();
  const [space, ...rest] = words;
  if (!space || !SPACE.test(space)) return usage();
  if ((sub === "show" || sub === "reindex") && rest.length) return usage();
  if (sub === "search" && !rest.length) return usage();
  if (o.from !== undefined && (sub !== "search" || !/^\d{1,4}$/.test(o.from))) { io.err("--from: a whole number from 0, with search only"); return 2; }
  if (sub === "confirm" && (rest.length !== 1 || !BLOCK.test(rest[0]))) return usage();
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    if (sub === "show") return await show(s, space, o, io);
    if (sub === "search") return await search(s, space, rest.join(" "), o, io);
    if (sub === "reindex") {
      const r = await s.post(`/api/spaces/${space}/reindex`, {});
      if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
      if (o.json) { io.out(JSON.stringify(r.body, null, 2)); return r.body.problems?.length ? 1 : 0; }
      io.out([`the index of ${space} holds ${r.body.documents} document(s)`, ...(r.body.problems ?? []).map((p: string) => `  left out: ${p}`)].join("\n"));
      return r.body.problems?.length ? 1 : 0;
    }
    return await confirm(s, space, rest[0], o, io);
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
}

async function show(s: Server, space: string, o: KnowledgeOptions, io: ChartIO): Promise<number> {
  const p = await s.get(`/api/spaces/${space}/profile`);
  if (p.status !== 200) { io.err(`${s.base}: ${why(p.body)}`); return 1; }
  const d = await s.get(`/api/spaces/${space}/documents?n=20`);
  if (d.status !== 200) { io.err(`${s.base}: ${why(d.body)}`); return 1; }
  if (o.json) { io.out(JSON.stringify({ profile: p.body, documents: d.body.rows }, null, 2)); return 0; }
  const blocks = Object.values(p.body.blocks ?? {}) as Json[];
  const lines = [`the profile of ${space}:`];
  if (!blocks.length) lines.push("  no block: no chart of this space declares one");
  for (const b of blocks) {
    lines.push(`  ${b.key}  ${b.title?.en ?? b.key}: ${b.change ? "confirmed, a change is proposed" : STATE[b.state]}${b.reason === "SealInvalid" ? " (its seal does not hold: confirm it again)" : b.reason === "NoDeclarer" ? " (no chart of the space declares it any more)" : ""}  rev ${b.rev}`);
    if (b.state === "confirmed" && b.confirmed) lines.push(`      confirmed: ${one(b.confirmed.text)}`);
    if (b.proposed) lines.push(`      proposed by ${b.proposed.by}: ${one(b.proposed.text)}${b.proposed.why ? `  (why: ${one(b.proposed.why, 120)})` : ""}`, `      confirm it: alta knowledge confirm ${space} ${b.key}`);
    if (b.state === "empty" && b.ask) lines.push(`      ${b.ask.en}`);
  }
  const rows = (d.body.rows ?? []) as Json[];
  lines.push("", rows.length ? `the newest documents of ${space}:` : `no document in ${space} yet`, ...rows.map(r => `  ${docLine(r)}`));
  io.out(lines.join("\n"));
  return 0;
}

async function search(s: Server, space: string, q: string, o: KnowledgeOptions, io: ChartIO): Promise<number> {
  const from = Number(o.from ?? 0);
  const r = await s.get(`/api/spaces/${space}/documents?q=${encodeURIComponent(q)}&n=20&from=${from}`);
  if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
  const rows = (r.body.rows ?? []) as Json[];
  if (o.json) { io.out(JSON.stringify({ rows, total: r.body.total, ...(r.body.next !== undefined ? { next: r.body.next } : {}) }, null, 2)); return 0; }
  if (!rows.length) { io.out(from ? `no document of ${space} past the ${from} first ones holds these words` : `no document of ${space} holds these words`); return 0; }
  const total = Number(r.body.total ?? rows.length);
  const tail = r.body.next !== undefined
    ? `${from + 1} to ${from + rows.length} of ${total}; the next ones: alta knowledge search ${space} ${q} --from ${r.body.next}`
    : `${from + 1} to ${from + rows.length} of ${total}`;
  io.out([...rows.map(x => `${docLine(x)}\n    ${one(x.excerpt, 200)}`), tail].join("\n"));
  return 0;
}

async function confirm(s: Server, space: string, key: string, o: KnowledgeOptions, io: ChartIO): Promise<number> {
  if (!o.ask) { io.err("a confirmation is typed on a terminal: run alta knowledge confirm in one (a script cannot confirm in the owner's place)"); return 2; }
  const p = await s.get(`/api/spaces/${space}/profile`);
  if (p.status !== 200) { io.err(`${s.base}: ${why(p.body)}`); return 1; }
  const b = (p.body.blocks ?? {})[key] as Json | undefined;
  if (!b) { io.err(`no block ${key} in ${space} (alta knowledge show ${space})`); return 1; }
  if (!b.proposed) { io.err(`nothing is proposed for ${key}: the owner writes its text in a page`); return 1; }
  io.out([`${key}  ${b.title?.en ?? key}, proposed by ${b.proposed.by}:`, "", b.proposed.text, ...(b.confirmed ? ["", `it replaces: ${b.confirmed.text}`] : []), ""].join("\n"));
  const typed = (await o.ask("Type yes to confirm this text: ")).trim().toLowerCase();
  if (typed !== "yes") { io.err("not confirmed: nothing changed"); return 1; }
  const r = await s.post(`/api/spaces/${space}/profile/${key}`, { do: "confirm", rev: b.rev });
  if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}${r.body?.reason === "StaleRev" ? `: alta knowledge show ${space}, then again` : ""}`); return 1; }
  if (o.json) { io.out(JSON.stringify(r.body, null, 2)); return 0; }
  io.out(`confirmed: ${key} (rev ${r.body.block?.rev})`);
  return 0;
}
