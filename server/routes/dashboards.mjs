// The dashboards the agents of a space made (alta-dashboard-0.1, RFC 0043): read only, no capability, behind the
// server's token and exact Host check like every route. A page shows each one in a frame whose address is the row's
// `frame`: a path outside /api (server/http.mjs serves it under DASHBOARD_CSP, in an origin of its own), since a frame
// cannot send the token and the page it shows must never hold it.
//
//   GET /api/dashboards?space=<id>   200 { dashboards: DashboardRow[] }, the newest first
//
// With `--demo` the list is the example space's (content/demo/dashboards.demo.json).

import { send } from "../http.mjs";
import { core } from "../lib/core.mjs";
import { dashboards } from "../dashboards/index.mjs";

const { isSpaceId } = await core("spaces/space-id.ts");

export default [
  { method: "GET", path: "/api/dashboards", handler: async (req, res, url) => {
    const space = url.searchParams.get("space") ?? "";
    if (!isSpaceId(space)) return send(res, 400, { error: "space: a space id" });
    try { return send(res, 200, (await dashboards()).list(space)); } catch { return send(res, 500, { error: "server error" }); }
  } },
];
