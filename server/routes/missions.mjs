// Missions over HTTP (PLAN-V2 §3.3, lot M). Sending writes to the runtime (a session of the agent): capability `ask`,
// refused unless the owner started the server with --allow-ask; the owner's click on "Send", under the shown text,
// is the agreement. Reading the missions and archiving one that came back need no capability (the game's own file).
//
//   GET  /api/missions               { rev, missions (without text and answer), limits, estimates }
//   POST /api/missions               { agent, text, quest?, step?, key?, target? } → the mission, state "out"
//   GET  /api/missions/:id           the mission, with its text and the agent's answer (8 000 characters at most)
//   POST /api/missions/:id/archive   hides a mission that came back from the board (never erased)

import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS } from "../lib/caps.mjs";
import { describeHost } from "../lib/mode.mjs";
import { SAVE_DIR } from "../lib/paths.mjs";
import { createMissions } from "../missions/missions.mjs";

const timeout = Number(process.env.ALTA_MISSION_TIMEOUT_MS);
export const missions = createMissions({
  caps: CAPS, host: describeHost(), dir: SAVE_DIR, journal: join(SAVE_DIR, "logs", "runs.jsonl"),
  // A demo says no event: nothing of a demo reaches the machine's journal or Inngest.
  events: !DEMO,
  ...(Number.isFinite(timeout) && timeout > 0 ? { timeoutMs: timeout } : {}),
});

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: "server error" }); }
};

export default [
  { method: "GET", path: "/api/missions", cap: undefined, handler: (req, res) => send(res, 200, missions.list()) },
  { method: "POST", path: "/api/missions", cap: "ask", handler: async (req, res) => { const b = await readBody(req, 16 * 1024); return reply(res, () => missions.send(b)); } },
  { method: "GET", path: "/api/missions/:id", cap: undefined, handler: (req, res, url, p) => { const m = missions.get(p.id); return m ? send(res, 200, m) : send(res, 404, { error: "unknown mission" }); } },
  { method: "POST", path: "/api/missions/:id/archive", cap: undefined, handler: (req, res, url, p) => reply(res, () => missions.archive(p.id)) },
];
