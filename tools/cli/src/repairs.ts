// `alta repairs`: the repairs the owner allows in advance (docs/standards/alta-chart-0.1.md §13, alta.grants/0.1).
//
//   alta repairs list [<chart>]            each repair of the installed charts: allowed, can be allowed, always asked
//   alta repairs grant <chart> <repair>    allow one repair of one chart to run without asking (until revoked)
//   alta repairs revoke <chart> <repair>   take it back
//   alta repairs pause | resume            stop every automatic repair at once, or let them run again
//   alta repairs log                       the last repairs the guard loop ran, asked or gave up
//
// Everything goes through the machine's server (its token from WORLD_TOKEN, never an argument): only the server writes
// ~/.config/alta/grants.json. A grant runs only on a machine whose server allows repairs (--allow-repair).

import { server, why, type ChartIO } from "./release";

type Json = Record<string, any>;
const en = (t: unknown) => (t && typeof t === "object" ? String((t as Json).en ?? "") : String(t ?? ""));
const ID = /^[a-z][a-z0-9-]{0,40}$/;

export async function repairs(sub: string | undefined, words: string[], o: { json?: boolean; server?: string }, io: ChartIO): Promise<number> {
  const usage = "usage: alta repairs list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | pause | resume | log";
  if (!sub || !["list", "grant", "revoke", "pause", "resume", "log"].includes(sub)) { io.err(usage); return 2; }
  const want = sub === "grant" || sub === "revoke" ? 2 : sub === "list" ? -1 : 0;
  if ((want >= 0 && words.length !== want) || (want < 0 && words.length > 1) || words.some(w => !ID.test(w))) { io.err(usage); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let r: { status: number; body: Json };
  try {
    r = sub === "list" || sub === "log" ? await s.get("/api/repairs")
      : await s.post(`/api/repairs/${sub}`, sub === "grant" || sub === "revoke" ? { chart: words[0], repair: words[1] } : {});
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
  if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
  const b = r.body;
  if (o.json) { io.out(JSON.stringify(sub === "log" ? { ledger: b.ledger ?? [] } : sub === "list" ? b : b, null, 2)); return 0; }
  if (sub === "grant") { io.out(`allowed: ${words[0]} ${words[1]} runs without asking when its proof fails${b.capOn === false ? " (this machine's server does not allow repairs yet: start it with --allow-repair)" : ""}. Take it back with alta repairs revoke ${words[0]} ${words[1]}`); return 0; }
  if (sub === "revoke") { io.out(`taken back: ${words[0]} ${words[1]} is asked again`); return 0; }
  if (sub === "pause") { io.out("paused: every repair is asked until alta repairs resume"); return 0; }
  if (sub === "resume") { io.out("resumed: the repairs you allowed run again"); return 0; }
  if (sub === "log") {
    const lines = (b.ledger ?? []) as Json[];
    io.out(lines.length ? lines.map(l => !l.chart ? `${String(l.at).slice(0, 16).replace("T", " ")}  ${String(l.result).padEnd(8)} policy ${l.policy}: ${l.problem ?? l.reason}` : `${String(l.at).slice(0, 16).replace("T", " ")}  ${String(l.result).padEnd(8)} ${l.chart} ${l.repair ?? (l.repairs ?? []).join(",")}  (proof ${l.proof}${l.attempt ? `, attempt ${l.attempt}` : ""}${l.reason ? `, ${l.reason}` : ""})`).join("\n") : "no repair yet");
    return 0;
  }
  const rows = ((b.charts ?? []) as Json[]).filter(c => !words[0] || c.chart === words[0]).flatMap(c => c.repairs as Json[]);
  if (words[0] && !rows.length) { io.err(`no repair of ${words[0]} on this machine (is it installed?)`); return 1; }
  const width = (k: string, min: number) => Math.max(min, ...rows.map(x => String(x[k]).length + 1));
  const w = { chart: width("chart", 20), repair: width("repair", 20), kind: width("kind", 18) };
  const state = (x: Json) => x.granted ? `allowed since ${String(x.grantedAt).slice(0, 10)}` : x.void ? "was allowed: the chart changed it, allow it again" : x.grantable ? "asked (you may allow it)" : x.later ? "asked (not offered yet)" : "always asked";
  io.out([
    `automatic repairs on this machine: ${b.capOn ? (b.paused ? "paused" : "on") : "off (the server runs without --allow-repair: every repair is asked)"}`,
    ...(rows.length ? [`${"CHART".padEnd(w.chart)} ${"REPAIR".padEnd(w.repair)} ${"KIND".padEnd(w.kind)} STATE`, ...rows.map(x => `${String(x.chart).padEnd(w.chart)} ${String(x.repair).padEnd(w.repair)} ${String(x.kind).padEnd(w.kind)} ${state(x)}${x.title ? `  ${en(x.title)}` : ""}`)] : ["no installed chart declares a repair"]),
  ].join("\n"));
  return 0;
}
