// GET /api/world: the system map (or the demo state).

import { send } from "../http.mjs";
import { world } from "../game.mjs";

export default [
  { method: "GET", path: "/api/world", handler: async (req, res) => send(res, 200, await world()) },
];
