// The apps of this server (rfcs/0017, docs/standards/alta-app-0.1.md): read only, no capability, behind the token like
// every route. Alta OS's page builds its left bar from it.
//
//   GET /api/apps   200 { apps: [{ id, name, summary, version, nav, register, docs?, icon?, href }] }, by English name

import { send } from "../http.mjs";
import { APPS, publicApp } from "../lib/apps.mjs";

export default [
  { method: "GET", path: "/api/apps", handler: async (req, res) => send(res, 200, { apps: APPS.apps.map(publicApp) }) },
];
