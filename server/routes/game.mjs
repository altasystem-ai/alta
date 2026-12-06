// GET /api/game: branches, check results, proven quests, the Daemon's name, what the game may do.
// `?fresh=1` runs the read-only checks again now ("Check again" after a sign-in), at most once every 2 s.

import { send } from "../http.mjs";
import { freshen, game } from "../game.mjs";

export default [
  { method: "GET", path: "/api/game", handler: async (req, res, url) => { if (url?.searchParams?.get("fresh") === "1") freshen(); return send(res, 200, await game()); } },
];
