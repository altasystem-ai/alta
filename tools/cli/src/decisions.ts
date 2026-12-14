// `alta decisions` and `alta agreements`: the owner's queue of decisions and the standing agreements of this machine
// (docs/standards/alta-decisions-0.1.md), through its server. They show what the server wrote; they never merge the
// sources themselves.
//
//   alta decisions [--space <id>] [--json]          what waits for the owner, every space together, then what closed
//   alta decisions later <id> <1d…7d>               put an open item aside: no reminder before then
//   alta decisions notify [--per-day n] [--quiet HH:MM-HH:MM] [--interval 2h]   the budget of messages outside the apps
//   alta agreements list [--json]                   each agreement: its space, limits, uses in the window, its end
//   alta agreements give <space>/<chart> <flow> <step> --uses n --per 1d|7d|30d --until <date>
//   alta agreements revoke <id> | pause | resume
//
// Answers keep their own commands (alta flow answer, the plan cards). The server's token comes from the file the running
// server writes (or ALTA_TOKEN), never an argument.

import { server } from "./net";
import { why, type ChartIO } from "./release";

type Json = Record<string, any>;
const en = (t: unknown) => (t && typeof t === "object" ? String((t as Json).en ?? "") : String(t ?? ""));
const day = (s: unknown) => (typeof s === "string" ? s.slice(0, 16).replace("T", " ") : "");
const ASK: Record<string, string> = { review: "review", pick: "choose", files: "files", text: "write", card: "agree", confirm: "confirm" };

export interface DecisionsOptions { json?: boolean; server?: string; space?: string; perDay?: string; quiet?: string; interval?: string }

export async function decisions(words: string[], o: DecisionsOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err("usage: alta decisions [--space <id>] [--json] | later <id> <1d…7d> | notify [--per-day n] [--quiet HH:MM-HH:MM] [--interval 2h]"); return 2; };
  const [sub, ...rest] = words;
  if (sub !== undefined && sub !== "later" && sub !== "notify") return usage();
  if ((sub === "later" && rest.length !== 2) || (sub === "notify" && rest.length) || (sub === undefined && rest.length)) return usage();
  if (sub !== "notify" && (o.perDay !== undefined || o.quiet !== undefined || o.interval !== undefined)) return usage();
  if (sub !== undefined && o.space !== undefined) return usage();
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    if (sub === "later") {
      const m = /^([1-7])d$/.exec(rest[1]);
      if (!m) { io.err("later: 1d to 7d"); return 2; }
      const until = new Date(Date.now() + Number(m[1]) * 86_400_000).toISOString();
      const r = await s.post("/api/decisions/later", { id: rest[0], until });
      if (r.status !== 200) { io.err(`not put aside: ${why(r.body)}`); return 1; }
      io.out(o.json ? JSON.stringify(r.body, null, 2) : `${rest[0]}: put aside until ${day(r.body.later)}`);
      return 0;
    }
    if (sub === "notify") {
      const body: Json = {};
      if (o.perDay !== undefined) { if (!/^\d{1,2}$/.test(o.perDay)) { io.err("--per-day: 0 to 12"); return 2; } body.perDay = Number(o.perDay); }
      if (o.quiet !== undefined) body.quiet = o.quiet;
      if (o.interval !== undefined) body.gap = o.interval;
      if (!Object.keys(body).length) {
        const q = await s.get("/api/decisions");
        const n = q.body?.notify;
        if (q.status !== 200 || !n) { io.err(`no queue yet: ${why(q.body)}`); return 1; }
        io.out(o.json ? JSON.stringify(n, null, 2) : budgetLine(n));
        return 0;
      }
      const r = await s.post("/api/decisions/notify", body);
      if (r.status !== 200) { io.err(`not written: ${why(r.body)}`); return 1; }
      io.out(o.json ? JSON.stringify(r.body, null, 2) : `written in ~/.config/alta/system.toml [notify]: ${budgetLine({ ...r.body.notify, used: 0 })}`);
      return 0;
    }
    const r = await s.get(`/api/decisions${o.space ? `?space=${encodeURIComponent(o.space)}` : ""}`);
    if (r.status === 404) { io.err("no queue yet: the server builds it once it runs"); return 1; }
    if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
    if (o.json) { io.out(JSON.stringify(r.body, null, 2)); return 0; }
    io.out(queueText(r.body));
    return 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
}

const budgetLine = (n: Json) => `messages outside the apps: ${n.perDay} a day at most${n.perDay ? `, none between ${String(n.quiet).replace("-", " and ")}, ${n.gap} apart at least (${n.used} sent today)` : " (the apps only)"}${n.next ? `; next message at ${day(n.next)}` : ""}`;

/** The queue as lines: grouped by space when there is more than one, oldest first. */
export function queueText(q: Json): string {
  const open = (q.open ?? []) as Json[];
  const lines: string[] = [open.length ? `${open.length} waiting` : "nothing waiting"];
  const groups = new Map<string, Json[]>();
  for (const d of open) groups.set(d.space ?? "", [...(groups.get(d.space ?? "") ?? []), d]);
  for (const [space, items] of groups) {
    if (groups.size > 1 || space !== "default") lines.push("", `${space || "machine"} · ${items.length}`);
    for (const d of items) {
      const what = d.ask === "pick" && d.count ? `choose among ${d.count}` : ASK[d.ask] ?? d.ask;
      lines.push(`  ${d.id}  ${what}: ${en(d.title)}${d.subject ? ` (${d.subject})` : ""}  since ${day(d.since)}${d.later ? `, aside until ${day(d.later)}` : ""}${d.agreeable ? "  [an agreement may answer it]" : ""}`);
    }
  }
  const closed = (q.closed ?? []) as Json[];
  if (closed.length) lines.push("", `closed in the last 7 days: ${closed.length}`, ...closed.slice(0, 10).map(c => `  ${day(c.at)}  ${c.outcome} by ${c.by}${c.agreement ? ` (${c.agreement})` : ""}  ${en(c.title)}${c.space ? `  [${c.space}]` : ""}`));
  if (q.notify) lines.push("", budgetLine(q.notify));
  return lines.join("\n");
}

export interface AgreementsOptions { json?: boolean; server?: string; uses?: string; per?: string; until?: string }

export async function agreements(sub: string | undefined, words: string[], o: AgreementsOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err("usage: alta agreements list | give <space>/<chart> <flow> <step> --uses n --per 1d|7d|30d --until <date> | revoke <id> | pause | resume"); return 2; };
  const want: Record<string, number> = { list: 0, give: 3, revoke: 1, pause: 0, resume: 0 };
  if (!sub || !(sub in want) || words.length !== want[sub]) return usage();
  if (sub !== "give" && (o.uses !== undefined || o.per !== undefined || o.until !== undefined)) return usage();
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    if (sub === "give") {
      const [inst, flow, step] = words;
      const m = /^(?:([a-z][a-z0-9-]*)\/)?([a-z][a-z0-9-]*)$/.exec(inst);
      if (!m || !o.uses || !o.per || !o.until) return usage();
      const space = m[1] && m[1] !== "machine" ? m[1] : undefined;
      const chart = m[2];
      // The digest of the flow as the server reads it now: the agreement covers that flow, and is void once it changes.
      const offer = await s.get(`/api/agreements/offer?${new URLSearchParams({ chart, flow, step, ...(space ? { space } : {}) })}`);
      if (offer.status !== 200) { io.err(`not given: ${why(offer.body)}`); return 1; }
      if (!offer.body.digest || offer.body.problems?.length) { io.err(`not given:\n${(offer.body.problems ?? []).map((p: string) => `  ${p}`).join("\n")}`); return 1; }
      const until = /^\d{4}-\d\d-\d\d$/.test(o.until) ? `${o.until}T23:59:59Z` : o.until;
      const r = await s.post("/api/agreements/give", { ...(space ? { space } : {}), chart, flow, step, limits: { uses: Number(o.uses), per: o.per }, until, digest: offer.body.digest });
      if (r.status !== 200) { io.err(`not given: ${r.body?.problems ? r.body.problems.join("; ") : why(r.body)}`); return 1; }
      const a = r.body.agreement;
      io.out(o.json ? JSON.stringify(r.body, null, 2) : `given: ${a.id} answers yes to ${flow} ${step} of ${inst}, at most ${a.limits.uses} times every ${a.limits.per}, until ${day(a.until)}. Never covered: payments, sign-ins, removals, changes to a chart. Take it back with alta agreements revoke ${a.id}`);
      return 0;
    }
    if (sub !== "list") {
      const r = await s.post(`/api/agreements/${sub}`, sub === "revoke" ? { id: words[0] } : {});
      if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
      io.out(o.json ? JSON.stringify(r.body, null, 2) : sub === "revoke" ? `taken back: ${words[0]}; its step is asked again` : sub === "pause" ? "paused: every step is asked until alta agreements resume" : "resumed: the agreements answer again");
      return 0;
    }
    const r = await s.get("/api/agreements");
    if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
    if (o.json) { io.out(JSON.stringify(r.body, null, 2)); return 0; }
    const list = (r.body.agreements ?? []) as Json[];
    io.out([
      ...(r.body.problems ? [`the agreements file is not valid, none is used: ${r.body.problems.join("; ")}`] : []),
      ...(r.body.paused ? ["paused: every step is asked (alta agreements resume)"] : []),
      ...(list.length ? list.map(a => `${a.id}  ${a.space ?? "machine"}/${a.chart} ${a.flow} ${a.step}  ${a.used} of ${a.limits.uses} in the last ${a.limits.per}, until ${day(a.until)}${a.void ? "  (void: the flow changed)" : ""}${a.ended ? "  (ended)" : ""}`) : ["no agreement"]),
    ].join("\n"));
    return 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
}
