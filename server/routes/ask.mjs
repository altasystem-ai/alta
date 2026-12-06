// POST /api/ask: sends a prepared message to an agent, through the executor agent.message (server/exec/). It changes
// the live system: capability `ask` (the route table refuses it unless the owner started the server with
// --allow-ask). The owner's click on "Send", under the shown text, is the agreement: plan and run happen at once.

import { readBody, send } from "../http.mjs";
import { engine } from "../runs/index.mjs";
import { hostEvent } from "./host.mjs";

let replied = false;

export default [
  {
    method: "POST", path: "/api/ask", cap: "ask", handler: async (req, res) => {
      const b = await readBody(req, 16 * 1024);
      if (typeof b?.agent !== "string" || typeof b?.text !== "string" || !b.text.trim() || b.text.length > 2000) return send(res, 400, { error: "bad request" });
      try {
        const r = await engine.direct("agent.message", { agent: b.agent, text: b.text.trim() });
        // Hosted: the funnel's "first agent reply" (the control plane measures the time since the player entered).
        if (r.result?.ok && !replied) { replied = true; hostEvent("first-reply"); }
        return send(res, 200, r.result?.ok ? { ok: true, reply: r.result.reply } : { ok: false, error: r.result?.error ?? "the agent did not answer" });
      } catch (e) {
        return send(res, e.status ?? 500, e.body ?? { error: "server error" });
      }
    },
  },
];
