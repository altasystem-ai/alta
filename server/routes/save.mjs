// GET and POST /api/save: the game's own save, whitelisted (save.mjs).

import { readBody, send } from "../http.mjs";
import { cleanSave, readSave, writeSave } from "../save.mjs";

export default [
  { method: "GET", path: "/api/save", handler: async (req, res) => send(res, 200, await readSave()) },
  {
    method: "POST", path: "/api/save", handler: async (req, res) => {
      const clean = cleanSave(await readBody(req));
      await writeSave(clean);
      return send(res, 200, { ok: true });
    },
  },
];
