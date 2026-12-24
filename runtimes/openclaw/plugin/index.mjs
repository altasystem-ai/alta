// Alta link: the plugin the adapter `openclaw` puts in OpenClaw (alta-runtime-0.1 §3.7, RFC 0048). It does three things:
//   - it writes down facts of what happens in the Gateway (a turn that failed, a run that waits for a yes, an automation
//     that ended, a skill an agent learned, a message an agent gave another), which the adapter's verb `events` gives to Alta;
//   - it holds a message between agents back once the owner's cap of the day is reached;
//   - it gives an agent whose chart allows `memory.use` a memory of its own (memory.mjs).
// It asks for no access to conversations: OpenClaw gives it none of their words. It opens no network connection.

import { readFileSync } from "node:fs";
import { heldBack, MESSAGE_TOOLS, recipient } from "./cap.mjs";
import { approvalFact, automationFact, skillFact, turnFact } from "./facts.mjs";
import { MEMORY_GUIDANCE, MEMORY_TOOL, memoryTool } from "./memory.mjs";
import { spool } from "./spool.mjs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default {
  id: "alta-link",
  name: "Alta link",
  description: "Tells Alta OS what happens in OpenClaw and holds Alta's daily cap between agents, and keeps the notes of the agents that may remember.",
  register(api) {
    if (api.registrationMode !== "full") return;
    // Optional: OpenClaw gives it only to an agent whose own list names it.
    api.registerTool(memoryTool, { name: MEMORY_TOOL, optional: true, workspaceAccess: "execute", promptGuidance: MEMORY_GUIDANCE });
    const out = spool(api.runtime.state.resolveStateDir(process.env));
    /** The messages between agents of the last two days, from the facts kept. */
    let seen = null;
    const messages = now => (seen = (seen ?? out.all().filter(f => f.name === "agent.messaged").map(f => ({ seq: f.seq, at: f.at, agent: f.agent }))).filter(m => now - m.at < 48 * 3600 * 1000));

    api.on("gateway_start", () => { out.linked(version); });
    api.on("cron_changed", e => { const f = automationFact(e); if (f) out.add(f); });
    api.on("skill_changed", e => { const f = skillFact(e); if (f) out.add(f); });
    api.on("before_tool_call", (e, ctx) => {
      const from = ctx?.agentId;
      if (!from) return;
      const agent = recipient(e.params, from), now = Date.now();
      const held = heldBack(out.limits(), messages(now), agent, now);
      if (held) {
        out.add({ name: "agent.capped", agent, from, ...held }, now);
        const whose = held.over === "agent" ? `${agent} reached its cap` : "the space reached its cap";
        return { block: true, blockReason: `Alta holds this message back: ${whose} of ${held.cap} messages today. Do not try again today; tell the owner.` };
      }
      const seq = out.add({ name: "agent.messaged", agent, from }, now);
      if (seq) messages(now).push({ seq, at: now, agent });
    }, { matcher: MESSAGE_TOOLS });
    const stop = api.runtime.events.onAgentEvent(e => { const f = turnFact(e) ?? approvalFact(e); if (f) out.add(f); });
    api.lifecycle?.onDispose?.(stop);
  },
};
