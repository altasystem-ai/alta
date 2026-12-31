// The owner's side of the paired devices (alta-devices-0.1, RFC 0098): behind the page's token, on the loopback.
//
//   GET  /api/devices              200 { origin, canSet, devices: [{ id, name, platform, at }] }   origin: null when no device can come
//   POST /api/devices/pairings     201 { origin, code, expiresAt }   shown once, as a QR code; 409 without an origin
//   POST /api/devices/:id/revoke   200 { ok: true }, or 404

import { send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS } from "../lib/caps.mjs";
import { HOSTED } from "../lib/mode.mjs";
import { PLATFORM } from "../lib/sandbox.mjs";
import { originGiven, originNow } from "../devices/access.mjs";
import { revoke, store } from "../devices/index.mjs";

/** Can the page open and close the access here (the executor `devices.access`)? */
const canSet = () => CAPS.setup && !originGiven && PLATFORM === "darwin";

const answer = fn => async (req, res, url, params) => {
  try { return fn(res, params); } catch (e) { return send(res, e?.status ?? 500, { error: e?.status ? e.message : "server error" }); }
};

export default [
  { method: "GET", path: "/api/devices", handler: answer(res => send(res, 200, { origin: originNow(), canSet: canSet(), devices: DEMO || HOSTED ? [] : store.list() })) },
  { method: "POST", path: "/api/devices/pairings", handler: answer(res => (originNow() ? send(res, 201, { origin: originNow(), ...store.open() }) : send(res, 409, { error: "unsupported" }))) },
  { method: "POST", path: "/api/devices/:id/revoke", handler: answer((res, p) => (!DEMO && !HOSTED && revoke(p.id) ? send(res, 200, { ok: true }) : send(res, 404, { error: "not found" }))) },
];
