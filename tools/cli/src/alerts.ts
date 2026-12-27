// `alta alerts`: the owner's alert modes of this machine (docs/standards/alta-alerts-0.1.md), through its server. It shows
// what the server says; it decides nothing itself.
//
//   alta alerts [--json]                          the mode of now, the next brief, and why each message alerted or not
//   alta alerts mode <id> [--until <date>]        choose a mode by hand; `alta alerts mode week`: back to the week
//   alta alerts brief                             the brief now
//
// The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { ANSWERS, type Answer } from "../../../core/alerts/words";
import { server } from "./net";
import { why, type ChartIO } from "./release";

type Json = Record<string, any>;
export interface AlertsOptions { json?: boolean; server?: string; until?: string }

const WHY: Record<string, string> = {
  "mode-all": "everything alerts in this mode", "mode-none": "nothing interrupts this mode", always: "a rule: always", never: "a rule: never",
  "judged-yes": "judged: it may interrupt", "judged-no": "judged: it can wait", unjudged: "not judged, as the model did not answer: in doubt, it alerts", "no-rule": "no rule names it", handled: "settled before the alert", taken: "taken care of before the alert",
};
const HOW: Record<string, string> = { now: "alerted", asked: "with another", brief: "brief", read: "to read", new: "being judged" };

export async function alerts(words: string[], o: AlertsOptions, io: ChartIO): Promise<number> {
  const [sub, id, ...rest] = words;
  if (!((sub === undefined && o.until === undefined) || (sub === "brief" && id === undefined && o.until === undefined) || (sub === "mode" && id !== undefined && !rest.length && !(id === "week" && o.until !== undefined)))) {
    io.err("usage: alta alerts [--json] | mode <id> [--until <date>] | mode week | brief");
    return 2;
  }
  let until: string | undefined;
  if (o.until !== undefined) {
    const t = new Date(o.until);
    if (Number.isNaN(t.getTime()) || t.getTime() <= Date.now()) { io.err("--until: a date and time to come, as 2027-01-10T08:00"); return 2; }
    until = t.toISOString();
  }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    if (sub === "brief") {
      const r = await s.post("/api/alerts/brief", {});
      if (r.status !== 200) { io.err(`no brief: ${why(r.body)}`); return 1; }
      if (r.body.count && !r.body.sent) { io.err("no brief: the alert channel did not take it"); return 1; }
      io.out(o.json ? JSON.stringify(r.body, null, 2) : r.body.count ? `brief sent: ${r.body.count} message(s)` : "nothing waits for a brief");
      return 0;
    }
    const r = sub === "mode" ? await s.post("/api/alerts/mode", { mode: id === "week" ? null : id, ...(until ? { until } : {}) }) : await s.get("/api/alerts");
    if (r.status !== 200) { io.err(`${sub === "mode" ? "not chosen" : s.base}: ${why(r.body)}`); return 1; }
    io.out(o.json ? JSON.stringify(r.body, null, 2) : alertsText(r.body));
    return 0;
  } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
}

/** The view as lines: the mode, the next brief, then the messages. */
export function alertsText(v: Json): string {
  const at = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: v.tz, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const lines = [`${v.now.title}${v.now.until ? `, until ${at(v.now.until)}` : ""}${v.nextBrief ? `; next brief ${at(v.nextBrief)}` : ""}`];
  if (!v.channel) lines.push("no alert channel: every message alerts where it is written");
  if (v.judge?.ok === false) lines.push(`no model judges the messages: each one that no exact rule names alerts${v.judge.error ? ` (${v.judge.error})` : ""}`);
  for (const p of v.problems) lines.push(`alerts.json is not used: ${p}`);
  lines.push(`modes: ${v.file.modes.map((m: Json) => m.id).join(", ")}`, `${v.waiting} waiting for the brief`);
  for (const m of v.messages) lines.push(`  ${at(m.at)}  ${(HOW[m.alert] ?? m.alert).padEnd(12)}  ${m.who}: ${m.title}${m.why ? `  (${WHY[m.why] ?? m.why}${(m.tried ?? []).map((x: Json) => `; ${x.by}${x.did ?? x.answer ? `: ${x.did ?? ANSWERS[x.answer as Answer].en}` : ""}`).join("")})` : ""}`);
  return lines.join("\n");
}
