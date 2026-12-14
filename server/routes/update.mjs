// The Mac app's own updates (lib/update.mjs). No capability: the page is the owner's, and nothing is downloaded or
// replaced but after a press there. Off (state "off") outside the built app.
//
//   GET  /api/update            { state, current, latest?, progress?, error?, checkedAt, canInstall, installProblem, releases }
//                               state: off | idle | checking | available | downloading | preparing | ready | installing | error
//   POST /api/update/check      looks for a newer version now → the same
//   POST /api/update/download   downloads and checks the newer version (answers at once; `progress` follows) → the same
//   POST /api/update/install    replaces the app with the downloaded version; the app quits and opens again → the same
//                               (409 { error, problem } when nothing is ready or the app cannot be replaced here)

import { send } from "../http.mjs";
import { updater } from "../lib/updater.mjs";

export default [
  { method: "GET", path: "/api/update", handler: (req, res) => send(res, 200, updater.state()) },
  { method: "POST", path: "/api/update/check", handler: async (req, res) => send(res, 200, await updater.check()) },
  { method: "POST", path: "/api/update/download", handler: async (req, res) => send(res, 200, await updater.download()) },
  {
    method: "POST", path: "/api/update/install", handler: (req, res) => {
      try { return send(res, 200, updater.install()); }
      catch (e) { return send(res, e.status ?? 500, { error: e.message, problem: e.problem ?? null }); }
    },
  },
];
