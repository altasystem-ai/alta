// The repositories added on this machine (docs/standards/alta-index-0.1.md), read only: no capability needed, the same
// token, Host and Origin checks as every route. The server never downloads: `alta repo update` and `alta pull` do.
//
//   GET /api/market?words=&locality=&kind=&tier=&free=&fits=   { repos, charts: [{ repo, id, …, versions: [{ installable, pulled, installed }] }] }
//   GET /api/market/chart?id=&repo=                            one chart, every version

import { send } from "../http.mjs";
import { describeHost } from "../lib/mode.mjs";
import { market, marketChart } from "../lib/market.mjs";

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};

export default [
  { method: "GET", path: "/api/market", handler: (req, res, url) => reply(res, () => market(url.searchParams, describeHost())) },
  { method: "GET", path: "/api/market/chart", handler: (req, res, url) => reply(res, () => marketChart(url.searchParams)) },
];
