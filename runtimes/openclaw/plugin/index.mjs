// Alta link: the plugin the adapter `openclaw` puts in OpenClaw (alta-runtime-0.1 §3.7, RFC 0048). It does eight things:
//   - it writes down facts of what happens in the Gateway (a turn that failed, a run that waits for a yes, an automation
//     that ended, a skill an agent learned, a message an agent gave another), which the adapter's verb `events` gives to Alta;
//   - it holds a message between agents back once the owner's cap of the day is reached;
//   - it holds back a WhatsApp message to anyone but the owner's own chat and the groups the agents are in (outbound.mjs);
//   - it sends without a sound what does not alert the owner now, and writes it down for the brief (alerts.mjs);
//   - it sends a message to a person who may take care of it, and writes their answer down (ask.mjs);
//   - it makes those groups when the owner asks Alta for them (community.mjs);
//   - it keeps the owner's WhatsApp messages on this machine for their main agent, once they gave access (messages.mjs);
//   - it gives an agent whose chart allows `memory.use` a memory of its own (memory.mjs).
// It asks for no access to the agents' conversations. Of a message about to leave, it reads the channel and the address; it
// keeps none of its words, except of one that leaves without a sound: the engine reads them for the brief. It opens no network connection.

import { readFileSync } from "node:fs";
import { quiet, toolSend, toOwner } from "./alerts.mjs";
import { NAMESPACE, send, tapped } from "./ask.mjs";
import { agentOfKey, heldBack, MESSAGE_TOOLS, recipient } from "./cap.mjs";
import { community } from "./community.mjs";
import { approvalFact, automationFact, skillFact, turnFact } from "./facts.mjs";
import { MEMORY_GUIDANCE, MEMORY_TOOL, memoryTool } from "./memory.mjs";
import { answer, GUIDANCE, messages as inbox, TOOL } from "./messages.mjs";
import { commandHeld, mayLeave, toolHeld } from "./outbound.mjs";
import { spool } from "./spool.mjs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

export default {
  id: "alta-link",
  name: "Alta link",
  description: "Tells Alta OS what happens in OpenClaw and holds Alta's daily cap between agents and WhatsApp messages to other people, and keeps the notes of the agents that may remember.",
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
    // An agent's own sends, whatever they carry: a file, a poll and a reaction do not pass by `message_sending`. OpenClaw
    // refuses the call when this hook fails.
    const HELD = "Alta holds this WhatsApp message back: agents write only to the owner's own chat and to the groups made for them.";
    api.on("before_tool_call", (e, ctx) => {
      const why = toolHeld(api.runtime.config.current(), e.params, ctx?.requester?.channel);
      if (why) return { block: true, blockReason: why === "channel" ? "Name the channel of this message (`channel`), then try again." : `${HELD} Do not try another way; tell the owner.` };
    }, { matcher: ["message"] });
    api.on("before_tool_call", e => (commandHeld(e.params) ? { block: true, blockReason: `${HELD} Do not try another way; tell the owner.` } : undefined), { matcher: ["exec"] });
    // Every text OpenClaw sends: a reply, an automation, `openclaw message send`. A failure holds the message back too:
    // OpenClaw lets a message go when this hook throws.
    api.on("message_sending", (e, ctx) => {
      if ((ctx?.channelId ?? e?.metadata?.channel) !== "whatsapp") return;
      let ok = false;
      try { ok = mayLeave(api.runtime.config.current(), e.to, ctx?.accountId); } catch { /* held */ }
      if (!ok) return { cancel: true, cancelReason: HELD };
    }, { priority: 1000 });
    // The owner's modes: what does not alert now leaves without a sound. After the checks above, so a message held back is
    // not written down. An answer to the owner's own words always alerts. A failure alerts: nothing is ever lost here.
    const TEXT = 4000;
    const nameOf = agent => { try { const a = api.runtime.config.current()?.agents?.list?.find(x => x.id === agent); return a?.identity?.name ?? a?.name; } catch { return undefined; } };
    /** The names of the automations, by the id their sessions carry. A rule of the owner names the automation, not only its agent. */
    const automations = new Map();
    api.on("cron_changed", e => { if (e.action === "removed") automations.delete(e.jobId); else if (e.job?.name) automations.set(e.jobId, e.job.name); });
    const automationOf = key => automations.get(/^agent:[^:]+:cron:([^:]+)/.exec(key ?? "")?.[1]);
    const message = (agent, source, text, key) => ({ source, from: [source === "automation" ? automationOf(key) : undefined, agent, nameOf(agent)].filter(Boolean), text: String(text ?? "").slice(0, TEXT) });
    /** The tool's own sends of the last minute, which pass by `message_sending` too. */
    let sent = [];
    api.on("before_tool_call", (e, ctx) => {
      try {
        const s = toolSend(e.params, ctx?.requester?.channel), plan = out.plan(), now = Date.now();
        if (!s || !ctx?.agentId) return;
        sent = [...sent.filter(x => now - x.at < 60000), { at: now, text: s.text }];
        if (ctx.trigger === "user" && ctx.requester?.senderIsOwner === true || !toOwner(plan, s.channel, s.to)) return;
        const m = message(ctx.agentId, ctx.trigger === "cron" ? "automation" : "agent", s.text, ctx.sessionKey);
        if (!quiet(plan, m, now)) return;
        out.quiet({ agent: ctx.agentId, channel: s.channel, ...m }, now);
        return { params: { ...e.params, silent: true } };
      } catch { /* it alerts */ }
    }, { matcher: ["message"], priority: -100 });
    // What an automation announces is sent by OpenClaw, which cannot do it without a sound: the plugin sends it so first,
    // then stops OpenClaw's own. When it could not be sent, OpenClaw's leaves.
    api.on("message_sending", async (e, ctx) => {
      try {
        const agent = /^agent:[^:]+:cron:/.test(ctx?.sessionKey ?? "") ? agentOfKey(ctx.sessionKey) : null, channel = ctx?.channelId ?? e?.metadata?.channel;
        if (!agent || !e.content || e.metadata?.mediaUrls?.length || sent.some(x => x.text.includes(e.content.trim()))) return;
        const plan = out.plan(), now = Date.now(), m = message(agent, "automation", e.content, ctx.sessionKey);
        if (!toOwner(plan, channel, e.to) || !quiet(plan, m, now)) return;
        const adapter = await api.runtime.channel.outbound.loadAdapter(channel);
        await adapter.sendText({ cfg: api.runtime.config.current(), to: e.to, text: e.content, accountId: ctx?.accountId, threadId: e.threadId, replyToId: e.replyToId, silent: true });
        out.quiet({ agent, channel, ...m }, now);
        return { cancel: true, cancelReason: "Alta sent it without a sound." };
      } catch (err) { api.logger?.warn?.(`alta-link: an announcement alerts: ${String(err?.message ?? err).slice(0, 200)}`); }
    }, { priority: -100 });
    // The owner's groups, made on the link the Gateway holds (community.mjs). Alta's adapter alone calls it.
    const method = (name, f) => api.registerGatewayMethod(name, async ({ params, respond }) => {
      try { respond(true, await f(params ?? {}), undefined); } catch (e) { respond(false, undefined, { code: "UNAVAILABLE", message: String(e?.message ?? e).slice(0, 200) }); }
    }, { scope: "operator.admin" });
    /** The connection OpenClaw's WhatsApp plugin keeps open now, or null. */
    const whatsapp = () => api.runtime.channel?.runtimeContexts?.get({ channelId: "whatsapp", accountId: api.runtime.config.current()?.channels?.whatsapp?.defaultAccount ?? "default", capability: "connection-controller" })?.getCurrentSock?.() ?? null;
    method("alta-link.whatsapp.groups", p => { const sock = whatsapp(); if (!sock) throw new Error("WhatsApp is not connected"); return community(sock, p); });

    method("alta-link.ask", ({ id }) => send(out, id, { adapter: c => api.runtime.channel.outbound.loadAdapter(c), cfg: api.runtime.config.current() }));
    api.registerInteractiveHandler({ channel: "telegram", namespace: NAMESPACE, handler: ctx => tapped(out, ctx) });

    // The owner's messages (messages.mjs), for their main agent alone. Each new connection is listened to as soon as it is
    // open: baileys holds what came meanwhile until it has read all of it.
    const store = inbox({ state: api.runtime.state.resolveStateDir(process.env), config: () => api.runtime.config.current() });
    method("alta-link.whatsapp.messages", ({ op }) => {
      if (op === "status") return { ...store.status(), connected: !!whatsapp() };
      if (op === "chats") return { chats: store.chats({ all: true, limit: 500 }).map(({ id, chat, group }) => ({ id, chat, group })), aside: store.aside() };
      if (op === "forget") { store.forget(); return store.status(); }
      if (op === "erase") return { erased: store.erase() };
      throw new Error("unknown operation");
    });
    let heard = null, turn = 0;
    const look = () => { try { if (++turn % 20 === 0) store.obey(); const sock = whatsapp(); if (sock && sock !== heard) { heard = sock; store.listen(sock, m => api.logger?.warn?.(m)); } } catch { /* looked at again */ } };
    const watch = setInterval(look, 50);
    watch.unref?.();
    api.registerTool(ctx => (ctx?.agentId === "main" && store.setting()
      ? { ...TOOL, resultContentSource: "network", execute: async (_id, p) => ({ content: [{ type: "text", text: answer(store, p) }], details: {} }) } : null),
    { name: TOOL.name, promptGuidance: GUIDANCE, workspaceAccess: false });
    const stop = api.runtime.events.onAgentEvent(e => { const f = turnFact(e) ?? approvalFact(e); if (f) out.add(f); });
    api.lifecycle?.onDispose?.(() => { stop(); clearInterval(watch); store.close(); });
  },
};
