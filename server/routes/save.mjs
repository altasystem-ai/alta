// The game's own save, whitelisted (save.mjs).
//   GET  /api/save            the save
//   POST /api/save            the whole save, in place of the one kept
//   POST /api/save/changes    what changed only (JSON merge patch, RFC 7396: `null` takes a key away): what another page
//                             wrote since this one read the save stays
// Both writes answer { ok: true }.

import { readBody, send } from "../http.mjs";
import { goingOf, said } from "../charts/going.mjs";
import { readSave, updateSave, withChanges } from "../save.mjs";
import { refreshSystem } from "../system/refresh.mjs";

const write = next => async (req, res) => {
  const body = await readBody(req);
  const { was, now } = await updateSave(save => next(save, body));
  // An install that starts, or that the app no longer waits for: the document's `setup` says so now.
  if (JSON.stringify(goingOf(now)) !== JSON.stringify(goingOf(was))) { said(now); refreshSystem(undefined, { cached: true }); }
  return send(res, 200, { ok: true });
};

export default [
  { method: "GET", path: "/api/save", handler: async (req, res) => send(res, 200, await readSave()) },
  { method: "POST", path: "/api/save", handler: write((_save, body) => body) },
  { method: "POST", path: "/api/save/changes", handler: write((save, body) => withChanges(save, body && typeof body === "object" && !Array.isArray(body) ? body : {})) },
];
