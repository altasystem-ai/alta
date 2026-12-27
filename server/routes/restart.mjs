// What this Mac does by itself after a power cut (server/lib/restart.mjs), for Settings › This Mac. Optional: nothing
// of Alta OS waits for it, and no todo asks for it. The panes of System Settings are opened with `mac.open-pane`,
// the updates of macOS held or let go with `mac.updates`.
//
//   GET  /api/restart              { supported: false } | { supported: true, ready, settings: { power, filevault,
//                                  autologin, app }, updates: { versions, security } }, read now, read only, no capability
//   POST /api/restart/app { on }   Alta OS opened at login, or no longer → the same document; 409 { reason:
//                                  "NoApp" } when the server was not started by the built app
//
// No capability: like the updates of the app (update.mjs), it is the app's own, turned on and off by the owner's press.
// In demo (`--demo`) nothing is read: GET answers an example (`example: true`), POST 403.

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { loginItem } from "../lib/login-item.mjs";
import { restartState, summed } from "../lib/restart.mjs";

const EXAMPLE = { example: true, ...summed({ power: "on", filevault: "on", autologin: "off", app: "off" }, { versions: "auto", security: "on" }) };

export default [
  { method: "GET", path: "/api/restart", handler: async (req, res) => send(res, 200, DEMO ? EXAMPLE : await restartState()) },
  { method: "POST", path: "/api/restart/app", handler: async (req, res) => {
    if (DEMO) return send(res, 403, { error: "turned off", demo: true });
    const b = await readBody(req);
    if (typeof b?.on !== "boolean") return send(res, 400, { error: "on: true or false" });
    if (await loginItem(b.on) === "absent") return send(res, 409, { error: "only the Mac app opens at login", reason: "NoApp" });
    return send(res, 200, await restartState());
  } },
];
