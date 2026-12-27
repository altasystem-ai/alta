// GET /api/game: branches, check results, proven quests, the Daemon's name, what the game may do.
// `?fresh=1` runs the read-only checks again now ("Check again" after a sign-in), at most once every 2 s.

import { send } from "../http.mjs";
import { freshen, game } from "../game.mjs";

export default [
  { method: "GET", path: "/api/game", handler: async (req, res, url) => {
    if (url?.searchParams?.get("fresh") === "1") freshen();
    // `install=<chart>,…`: the install quests of those charts of the catalog, served before their release (at most 8);
    // `<space>/<chart>` for its instance in a space other than `default` (RFC 0020 §3).
    const install = String(url?.searchParams?.get("install") ?? "").split(",").filter(id => /^(?:[a-z][a-z0-9-]{1,31}\/)?[a-z0-9][a-z0-9-]{0,63}$/.test(id)).slice(0, 8);
    // `quest=<uid>,…`: the quests the page plays: their checks are waited for, the others served as last read (at most 32).
    const only = String(url?.searchParams?.get("quest") ?? "").split(",").filter(id => /^[A-Za-z0-9][A-Za-z0-9._@/-]{0,160}$/.test(id)).slice(0, 32);
    return send(res, 200, await game({ install, only }));
  } },
];
