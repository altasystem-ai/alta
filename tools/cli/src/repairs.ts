// `alta repairs`: the machine's repair policy and the repairs the owner allows in advance
// (docs/standards/alta-chart-extensions-0.2.md §13, alta.grants/0.1).
//
//   alta repairs policy [auto|ask]         the machine's repair policy, or set it (`repair` in ~/.config/alta/system.toml)
//   alta repairs list [<chart>]            each repair of the installed charts: its class, the policy that applies, and
//                                          its state: repaired by itself, allowed, can be allowed, always asked
//   alta repairs grant <chart> <repair>    allow one repair of one chart to run without asking (until revoked): the
//                                          owner's override of `ask`
//   alta repairs revoke <chart> <repair>   take it back
//   alta repairs again <chart> <repair>    try again a repair that stopped (given up, or too many failures in a day)
//   alta repairs pause | resume            stop every automatic repair at once, or let them run again
//   alta repairs log                       the last repairs the guard loop ran, asked or gave up
//
// Everything goes through the machine's server (its token from ALTA_TOKEN, never an argument): only the server writes
// ~/.config/alta/grants.json and the `repair` line of system.toml. A repair runs by itself only on a machine whose
// switch is on: `allow_repair = true` in system.toml (the guard job passes --allow-repair to its round only then).

import { server, why, type ChartIO } from "./release";

type Json = Record<string, any>;
const en = (t: unknown) => (t && typeof t === "object" ? String((t as Json).en ?? "") : String(t ?? ""));
const ID = /^[a-z][a-z0-9-]{0,40}$/;
const POLICIES = ["auto", "ask"];
const POLICY_WORDS: Record<string, string> = {
  auto: "a safe repair (a restart, a download, a recovery) runs by itself and is reported; the others are asked",
  ask: "every repair is asked, except the ones you allowed with alta repairs grant",
};
/** What a line of the log says of its repair, in parentheses; nothing when it says nothing. */
const said = (parts: unknown[]) => { const p = parts.filter(Boolean); return p.length ? `  (${p.join(", ")})` : ""; };
/** The machine switch, `allow_repair` in system.toml: what the guard job obeys. `paused` is known only from GET. */
const switchLine = (sw: Json, paused?: boolean) => `automatic repairs on this machine: ${sw.value === true ? (paused ? "paused (alta repairs resume)" : "on") : "off (allow_repair = true in ~/.config/alta/system.toml turns them on): every repair is asked"}`;

export async function repairs(sub: string | undefined, words: string[], o: { json?: boolean; server?: string }, io: ChartIO): Promise<number> {
  const usage = "usage: alta repairs policy [auto|ask] | list [<chart>] | grant <chart> <repair> | revoke <chart> <repair> | again <chart> <repair> | pause | resume | log";
  if (!sub || !["policy", "list", "grant", "revoke", "again", "pause", "resume", "log"].includes(sub)) { io.err(usage); return 2; }
  const named = sub === "grant" || sub === "revoke" || sub === "again";
  const want = named ? 2 : sub === "list" || sub === "policy" ? -1 : 0;
  if ((want >= 0 && words.length !== want) || (want < 0 && words.length > 1) || words.some(w => !ID.test(w))) { io.err(usage); return 2; }
  if (sub === "policy" && words.length && !POLICIES.includes(words[0])) { io.err(usage); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let r: { status: number; body: Json };
  try {
    r = sub === "list" || sub === "log" || (sub === "policy" && !words.length) ? await s.get("/api/repairs")
      : await s.post(`/api/repairs/${sub}`, named ? { chart: words[0], repair: words[1] } : sub === "policy" ? { value: words[0] } : {});
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
  if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
  const b = r.body;
  const sw = (b.allowRepair ?? {}) as Json;
  if (sub === "policy") {
    const p = (b.policy ?? {}) as Json;
    if (o.json) { io.out(JSON.stringify({ policy: p, allowRepair: sw }, null, 2)); return p.problem || sw.problem ? 1 : 0; }
    io.out([
      `repair policy on this machine: ${p.value}`,
      ...(p.problem ? [`  ${p.problem}`, "  set it with alta repairs policy auto|ask"] : [`  ${POLICY_WORDS[p.value] ?? ""}`]),
      ...(words.length ? ["  written in ~/.config/alta/system.toml (repair)"] : []),
      switchLine(sw, b.paused),
      ...(sw.problem ? [`  ${sw.problem}`] : []),
    ].join("\n"));
    return p.problem || sw.problem ? 1 : 0;
  }
  if (o.json) { io.out(JSON.stringify(sub === "log" ? { ledger: b.ledger ?? [] } : b, null, 2)); return 0; }
  if (sub === "grant") { io.out(`allowed: ${words[0]} ${words[1]} runs without asking when its proof fails${sw.value === true ? "" : " (automatic repairs are off on this machine: allow_repair = true in ~/.config/alta/system.toml turns them on)"}. Take it back with alta repairs revoke ${words[0]} ${words[1]}`); return 0; }
  if (sub === "revoke") { io.out(`taken back: ${words[0]} ${words[1]} is asked again`); return 0; }
  if (sub === "again") { io.out(`asked: the guard tries ${words[0]} ${words[1]} again at its next round, within five minutes, if its proof still fails`); return 0; }
  if (sub === "pause") { io.out("paused: every repair is asked until alta repairs resume"); return 0; }
  if (sub === "resume") { io.out("resumed: the repairs you allowed run again"); return 0; }
  if (sub === "log") {
    const lines = (b.ledger ?? []) as Json[];
    io.out(lines.length ? lines.map(l => !l.chart ? `${String(l.at).slice(0, 16).replace("T", " ")}  ${String(l.result).padEnd(8)} policy ${l.policy}: ${l.problem ?? l.reason}` : `${String(l.at).slice(0, 16).replace("T", " ")}  ${String(l.result).padEnd(8)} ${l.chart} ${l.repair ?? (l.repairs ?? []).join(",")}${said([l.proof && `proof ${l.proof}`, l.attempt && `attempt ${l.attempt}`, l.reason])}`).join("\n") : "no repair yet");
    return 0;
  }
  const rows = ((b.charts ?? []) as Json[]).filter(c => !words[0] || c.chart === words[0]).flatMap(c => c.repairs as Json[]);
  if (words[0] && !rows.length) { io.err(`no repair of ${words[0]} on this machine (is it installed?)`); return 1; }
  const width = (k: string, min: number) => Math.max(min, ...rows.map(x => String(x[k]).length + 1));
  const w = { chart: width("chart", 20), repair: width("repair", 20), kind: width("kind", 18), class: width("class", 7), policy: width("policy", 7) };
  // Under `auto` a safe repair runs by itself and a grant adds nothing to it; under `ask` a grant is the owner's override.
  const state = (x: Json) => x.policy === "auto" && x.class === "safe" ? (sw.value === true && !b.paused ? "repaired by itself, then reported" : "repaired by itself once automatic repairs are on")
    : x.granted ? `allowed since ${String(x.grantedAt).slice(0, 10)}` : x.void ? "was allowed: the chart changed it, allow it again" : x.grantable ? "asked (you may allow it)" : x.later ? "asked (not offered yet)" : "always asked";
  const policy = (b.policy ?? {}) as Json;
  io.out([
    switchLine(sw, b.paused) + (sw.problem ? ` (${sw.problem})` : ""),
    `repair policy on this machine: ${policy.value}${policy.problem ? ` (${policy.problem})` : ""}`,
    ...(rows.length ? [
      `${"CHART".padEnd(w.chart)} ${"REPAIR".padEnd(w.repair)} ${"KIND".padEnd(w.kind)} ${"CLASS".padEnd(w.class)} ${"POLICY".padEnd(w.policy)} STATE`,
      ...rows.map(x => `${String(x.chart).padEnd(w.chart)} ${String(x.repair).padEnd(w.repair)} ${String(x.kind).padEnd(w.kind)} ${String(x.class).padEnd(w.class)} ${String(x.policy).padEnd(w.policy)} ${state(x)}${x.title ? `  ${en(x.title)}` : ""}`),
    ] : ["no installed chart declares a repair"]),
  ].join("\n"));
  return 0;
}
