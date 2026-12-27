// The owner's alert modes (docs/standards/alta-alerts-0.1.md §6, RFC 0095). Behind the server's token and exact Host and
// Origin checks like every route (http.mjs).
//
//   GET  /api/alerts                        the modes, the one of now, the next brief, and the messages that left without a
//                                           sound since the last one, each with why (server/alerts/alerts.mjs `view`)
//   POST /api/alerts { file }               writes the whole file of modes; 400 { problems } when it is not one
//   POST /api/alerts/mode { mode, until? }  chooses a mode by hand; `mode` null: back to the week
//   POST /api/alerts/rule { id, alert }     from now on, the sender of that message always alerts, or never does
//   POST /api/alerts/brief                  the brief now: { count, sent }
//
// In demo (`--demo`), the messages are those of content/demo/alerts.demo.json and every action is turned off.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { ROOT } from "../lib/paths.mjs";
import { choose, correct, M, machineAlerts, view, viewOf, writeAlerts } from "../alerts/alerts.mjs";

export const DEMO_ALERTS = join(ROOT, "content/demo/alerts.demo.json");

/** The demo's view, in one language: its week, its messages, at its own time. */
export function demoView(lang = "en", file = DEMO_ALERTS) {
  const d = JSON.parse(readFileSync(file, "utf8")), l = lang === "fr" ? "fr" : "en";
  const messages = d.messages.map((m, i) => ({ id: `demo-${i}`, ...m, text: m.text[l] }));
  return viewOf({ file: { ...M.alertsDefault(l), week: d.week }, own: true, problems: [], messages, channel: d.channel, now: Date.parse(d.now), tz: d.tz, lang: l });
}

const done = async (res, problems) => {
  if (problems.length) return send(res, 400, { error: "bad input", problems });
  const a = await machineAlerts();
  void a.round();   // the runtime holds the new mode at once
  return send(res, 200, view());
};
const isObject = b => !!b && typeof b === "object" && !Array.isArray(b);
const post = (path, f) => ({ method: "POST", path, handler: async (req, res) => {
  if (DEMO) return send(res, 403, { error: "turned off", demo: true });
  const b = await readBody(req, 256 * 1024);
  return isObject(b) ? f(res, b) : send(res, 400, { error: "bad input", problems: ["an object"] });
} });

export default [
  { method: "GET", path: "/api/alerts", handler: (req, res, url) => send(res, 200, DEMO ? demoView(url.searchParams.get("lang") ?? "en") : view()) },
  post("/api/alerts", (res, b) => done(res, writeAlerts(b.file))),
  post("/api/alerts/mode", (res, b) => done(res, b.mode === null || typeof b.mode === "string" ? choose({ mode: b.mode, until: b.until }) : ["mode: the id of a mode, or null for the week"])),
  post("/api/alerts/rule", (res, b) => done(res, correct(b))),
  post("/api/alerts/brief", async res => send(res, 200, (await machineAlerts()).brief(true))),
];
