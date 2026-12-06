// Forged worlds (lot W): the packs in the game's folder (<save dir>/universes/<id>/), checked by the SDK at every
// read. Reading and changing their state write only to the game's own folder: no capability. Nothing is deleted.
//
//   GET  /api/universes                 { packs: [summary], active: [summary + pack + variants] }
//   GET  /api/universes/:id             summary + pack + variants (a draft too, for the preview)
//   POST /api/universes/:id/activate    the world enters the switcher (only if it passes its check: else 422)
//   POST /api/universes/:id/archive     the world leaves the switcher and stays on disk

import { send } from "../http.mjs";
import { universes } from "../universes/instance.mjs";

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};

export default [
  { method: "GET", path: "/api/universes", handler: (req, res) => reply(res, () => universes.list()) },
  { method: "GET", path: "/api/universes/:id", handler: (req, res, url, p) => reply(res, () => universes.get(p.id)) },
  { method: "POST", path: "/api/universes/:id/activate", handler: (req, res, url, p) => reply(res, () => universes.setState(p.id, "active")) },
  { method: "POST", path: "/api/universes/:id/archive", handler: (req, res, url, p) => reply(res, () => universes.setState(p.id, "archived")) },
];
