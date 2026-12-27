// The repositories added on this machine (docs/standards/alta-index-0.1.md): read with no capability, the same token,
// Host and Origin checks as every route. The server downloads through the `alta` command it carries: on the owner's
// press (POST /api/market/update, capability install), and before each round of the charts' automatic updates.
//
//   GET /api/market?words=&locality=&kind=&tier=&plugin=&free=&fits=   { repos, charts: [{ repo, id, …, versions: [{ installable, pulled, installed }] }] }
//   GET /api/market/chart?id=&repo=                            one chart, every version
//   GET /api/market/update                                     the plan of an update of the catalog (its repositories,
//                                                              what is not pulled yet, what it writes) and its progress:
//                                                              { state: idle|running|done|failed, phase?, done?, total?,
//                                                              pulled?, failed?, error?, repos, missing, writes, command }
//   POST /api/market/update                                    capability install: the owner's press runs `alta repo
//                                                              update` then `alta pull` for each chart not here
//                                                              (lib/catalog-update.mjs), then the installed charts whose
//                                                              new version came are updated; answers at once, 409 while
//                                                              one runs

import { send } from "../http.mjs";
import { describeHost } from "../lib/mode.mjs";
import { altaIds } from "../lib/catalog.mjs";
import { market, marketChart } from "../lib/market.mjs";
import { catalogUpdate, startCatalogUpdate } from "../lib/catalog-update.mjs";
import { updateCharts } from "./charts.mjs";

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};

export default [
  { method: "GET", path: "/api/market", handler: (req, res, url) => reply(res, () => market(url.searchParams, describeHost(), altaIds())) },
  { method: "GET", path: "/api/market/chart", handler: (req, res, url) => reply(res, () => marketChart(url.searchParams, altaIds())) },
  { method: "GET", path: "/api/market/update", handler: (req, res) => reply(res, () => catalogUpdate()) },
  { method: "POST", path: "/api/market/update", cap: "install", handler: (req, res) => reply(res, () => startCatalogUpdate({ then: updateCharts })) },
];
