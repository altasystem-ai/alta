// What a paired device may reach (alta-devices-0.1, RFC 0098). Devices come through one https origin the owner gives the
// server at its start (`--device-origin`, or ALTA_DEVICE_ORIGIN), in front of the loopback: the server itself still
// listens on 127.0.0.1 only. On that host nothing else is served: no page, no /api route, and the page's token opens
// nothing. The paths are a closed list, in code.
//
//   POST /device/pair   { code, name, platform }   201 { device, token }
//   GET  /device/me     Authorization: Bearer …    200 { device }
//   GET  /device/decisions                         200 { at, open, waiting }
//   GET  /device/decisions/item?id=<id>            200 { decision, shows, whole, seen, unlock }
//   GET  /device/decisions/picture?id=&path=&seen= 200 the picture
//   POST /device/actions  { key, action, input }   what the action answers, once per key
//   GET  /device/events Authorization: Bearer …    200 text/event-stream, from Last-Event-ID

import { DEMO, opt } from "../lib/args.mjs";
import { HOSTED } from "../lib/mode.mjs";
import { actionLedger } from "./actions.mjs";
import { answerReview, decisionPicture, listDecisions, showDecision } from "./decisions.mjs";
import { eventLog, eventStreams } from "./events.mjs";
import { deviceStore } from "./store.mjs";

/** An https origin with a real host name, as a browser writes it; anything else is null. */
export function deviceOrigin(value) {
  try {
    const u = new URL(String(value ?? ""));
    return u.protocol === "https:" && u.origin === value && u.hostname.includes(".") && !/^[\d.]+$/.test(u.hostname) ? u.origin : null;
  } catch { return null; }
}

const GIVEN = opt("--device-origin", process.env.ALTA_DEVICE_ORIGIN);
/** Null when none was given, when it is malformed, on a demo server and on a hosted one. */
export const DEVICE_ORIGIN = GIVEN && !DEMO && !HOSTED ? deviceOrigin(GIVEN) : null;
export const deviceProblems = () => (GIVEN && !deviceOrigin(GIVEN) ? ["--device-origin must be an https origin, such as https://mac.example.ts.net"] : []);
const DEVICE_HOST = DEVICE_ORIGIN && new URL(DEVICE_ORIGIN).host;
export const isDeviceHost = host => DEVICE_HOST !== null && String(host ?? "").toLowerCase() === DEVICE_HOST;

export const store = deviceStore();
export const events = eventLog();
const streams = eventStreams(events);
const ledger = actionLedger();
/** What a device may ask for: a closed list. */
const ACTIONS = Object.freeze({ "decision.review": answerReview });
/** The owner's queue of decisions changed: the devices read it again. */
export const decisionsChanged = () => { if (DEVICE_ORIGIN) events.say("decisions.changed"); };

async function act(device, body) {
  const { key, action, input, ...rest } = body;
  if (Object.keys(rest).length || typeof action !== "string" || !Object.hasOwn(ACTIONS, action)) return { status: 400, body: { error: `action: ${Object.keys(ACTIONS).join(", ")}` } };
  return ledger.once(device.id, key, { action, input }, () => ACTIONS[action](input));
}

/** Withdraws a device: its token first, then its open streams, then the event the others read. */
export function revoke(id) {
  if (!store.revoke(id)) return false;
  streams.close(id);
  events.say("device.revoked", { device: id });
  return true;
}

/** Answers a request that came to the devices' host. `send` and `readBody` are the server's own. */
export async function deviceRequest(req, res, { send, readBody }) {
  const path = String(req.url ?? "").split("?")[0];
  // An app sends no Origin; a page of another site does, and is refused.
  if (req.headers.origin !== undefined && req.headers.origin !== DEVICE_ORIGIN) return send(res, 403, { error: "origin" });
  try {
    if (path === "/device/pair" && req.method === "POST") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "type" });
      const paired = store.pair(await readBody(req, 4096));
      events.say("device.paired", { device: paired.device.id });
      return send(res, 201, paired);
    }
    const m = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(String(req.headers.authorization ?? ""));
    const device = m && store.who(m[1]);
    if (!device) return send(res, 401, { error: "device" });
    if (path === "/device/me" && req.method === "GET") return send(res, 200, { device });
    if (path === "/device/events" && req.method === "GET") return streams.open(req, res, device.id, req.headers["last-event-id"]);
    const reply = r => send(res, r.status, r.body, r.type);
    const query = new URL(path + (String(req.url).includes("?") ? String(req.url).slice(String(req.url).indexOf("?")) : ""), DEVICE_ORIGIN).searchParams;
    if (path === "/device/decisions" && req.method === "GET") return reply(await listDecisions());
    if (path === "/device/decisions/item" && req.method === "GET") return reply(await showDecision(query.get("id")));
    if (path === "/device/decisions/picture" && req.method === "GET") return reply(await decisionPicture(query.get("id"), query.get("path"), query.get("seen")));
    if (path === "/device/actions" && req.method === "POST") {
      if (!String(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "type" });
      return reply(await act(device, await readBody(req)));
    }
    return send(res, 404, { error: "not found" });
  } catch (e) {
    if (res.headersSent) return res.destroy();
    return send(res, e?.status ?? 500, { error: e?.status ? e.message : "server error" });
  }
}
