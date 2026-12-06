// The world creator (lot W): a description becomes a universe pack, saved as a draft (then previewed, activated or
// archived through /api/universes). Capability `forge`: every route answers 403 unless the owner started the server
// with --allow-forge. The description goes to the Claude API only with the player's agreement (`consent: true`, given
// by ticking the box under the exact text) and never in a sandbox or with WORLD_FORGE_FAKE (offline forge then).
// No response, page, log or address ever holds the key.
//
//   GET  /api/forge    { mode: "offline" | "claude", model, keySet, axes, limits }
//   POST /api/forge    { description, axes?, consent: true } → the draft (summary + pack + variants), or 422 + problems

import { readBody, send } from "../http.mjs";
import { universes } from "../universes/instance.mjs";

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};

export default [
  { method: "GET", path: "/api/forge", handler: (req, res) => reply(res, () => universes.info()) },
  { method: "POST", path: "/api/forge", handler: async (req, res) => { const b = await readBody(req, 16 * 1024); return reply(res, () => universes.forge(b)); } },
];
