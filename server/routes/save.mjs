// GET and POST /api/save: the game's own save, whitelisted (save.mjs).

import { readBody, send } from "../http.mjs";
import { goingOf, said } from "../charts/going.mjs";
import { cleanSave, readSave, writeSave } from "../save.mjs";
import { refreshSystem } from "../system/refresh.mjs";

export default [
  { method: "GET", path: "/api/save", handler: async (req, res) => send(res, 200, await readSave()) },
  {
    method: "POST", path: "/api/save", handler: async (req, res) => {
      const clean = cleanSave(await readBody(req));
      const was = JSON.stringify(goingOf(await readSave()));
      await writeSave(clean);
      // An install that starts, or that the app no longer waits for: the document's `setup` says so now.
      if (JSON.stringify(goingOf(clean)) !== was) { said(clean); refreshSystem(undefined, { cached: true }); }
      return send(res, 200, { ok: true });
    },
  },
];
