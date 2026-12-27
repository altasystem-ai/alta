// openclaw acp : the ACP bridge (Agent Client Protocol over standard input and output, JSON-RPC, one message per
// line), as OpenClaw 2026.12 documents it (docs/cli/acp.md) and as its src/acp/translator.ts answers. The sessions are
// the fake Gateway's, kept in $ALTA_USER_HOME/.fake-openclaw-sessions.json:
//   { sessions: { "<key>": { title?, updatedAt, cwd?, mode?, messages: [{ role: "user" | "assistant", text }] } } }
// A test writes that file to give the Gateway sessions before the bridge starts.
//
//   initialize            protocolVersion 1, loadSession, sessionCapabilities list, resume, close
//   session/list          every session, newest first, `sessionId` = its key, `cwd` the session's or, when the Gateway
//                         keeps none, the bridge's own working directory; pages of FAKE_OPENCLAW_ACP_PAGE (default 100)
//                         with a base64url cursor
//   session/new           a new session under `_meta.sessionKey` (else `acp-bridge:<uuid>`, the only case where the
//                         Gateway keeps `cwd`); answers a `sessionId` of the bridge's own and the modes (thought
//                         levels); a non-empty `mcpServers` is refused as the real one refuses it
//   session/load          `sessionId` is the key; replays the texts as user_message_chunk and agent_message_chunk
//                         (each text in two chunks), then answers the modes; a key the Gateway does not have fails
//   session/resume        the same without the replay
//   session/prompt        one turn, played from words of the text:
//                           "think"    an agent_thought_chunk first
//                           "tool"     a tool call (read notes.md in the session's folder): pending, in_progress, completed
//                           "plan"     a plan of three entries, then the same with the first done (the real bridge
//                                      sends no plan today; the fake does, so the readers of ACP's plan are tried)
//                           "approve"  a tool call (execute) and a session/request_permission with three options;
//                                      allow: the call completes; reject: it fails; cancelled: the turn is cancelled
//                           "slow"     one chunk, then waits (FAKE_OPENCLAW_ACP_SLOW_MS, default 30000) or until
//                                      session/cancel, which ends the turn with stopReason "cancelled"
//                           "usage-limit" the account is at its limit: one chunk "[OpenClaw interruption] <why>", end_turn
//                           "crash"    the bridge ends at once, mid-turn
//                         then the answer in two agent_message_chunk ("Heard: <first 60 characters>"), stopReason
//                         end_turn. A second prompt while one runs cancels the first, as the real bridge does.
//   session/set_mode      a current_mode_update, then {}
//   session/cancel        (a notification) ends the turn that runs
//   session/close         {}
// Each method is written in the journal as { bin: "openclaw-acp", argv: [method] }: never a text.

import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";
import { logCall, sleep } from "../../lib/fake.mjs";

const LEVELS = ["off", "minimal", "low", "medium", "high", "adaptive"];
const modesOf = current => ({ currentModeId: current, availableModes: LEVELS.map(id => ({ id, name: id[0].toUpperCase() + id.slice(1), ...(id === "adaptive" ? { description: "Use the Gateway session default thought level." } : {}) })) });

export default async ({ env }) => {
  const file = env.ALTA_USER_HOME ? join(env.ALTA_USER_HOME, ".fake-openclaw-sessions.json") : null;
  const read = () => { try { return JSON.parse(readFileSync(file, "utf8")).sessions ?? {}; } catch { return {}; } };
  const write = sessions => { if (file) writeFileSync(file, JSON.stringify({ sessions }, null, 2) + "\n"); };
  const change = (key, fn) => { const all = read(); all[key] = fn(all[key] ?? { messages: [] }) ?? all[key]; all[key].updatedAt = new Date().toISOString(); write(all); };

  const out = msg => process.stdout.write(JSON.stringify(msg) + "\n");
  const update = (sessionId, u) => out({ jsonrpc: "2.0", method: "session/update", params: { sessionId, update: u } });
  const chunk = (sessionId, kind, text) => update(sessionId, { sessionUpdate: kind, content: { type: "text", text } });
  /** The bridge's sessions of this process: its own session id → { key, cwd, run? }. */
  const open = new Map();
  const waiting = new Map();
  let asked = 0;
  const ask = (method, params) => new Promise(resolve => { const id = `fake-${++asked}`; waiting.set(id, resolve); out({ jsonrpc: "2.0", id, method, params }); });

  const titleOf = (key, s) => s.title ?? s.messages?.find(m => m.role === "user")?.text.split("\n")[0].slice(0, 60) ?? key;
  const snapshot = (sessionId, key) => {
    const s = read()[key] ?? {};
    update(sessionId, { sessionUpdate: "session_info_update", title: titleOf(key, s), updatedAt: s.updatedAt ?? null, _meta: { sessionKey: key, kind: "direct" } });
    update(sessionId, { sessionUpdate: "available_commands_update", availableCommands: [{ name: "compact", description: "Compact the session" }] });
  };
  const noMcp = servers => { if (Array.isArray(servers) && servers.length) throw new Error("ACP bridge mode does not support per-session MCP servers. Configure MCP on the OpenClaw gateway or agent instead."); };
  const absolute = (cwd, method) => { if (typeof cwd !== "string" || !isAbsolute(cwd)) throw new Error(`ACP ${method} requires an absolute cwd.`); };
  const need = sessionId => { const s = open.get(sessionId); if (!s) throw new Error(`Session ${sessionId} not found`); return s; };

  async function prompt(p) {
    const s = need(p.sessionId);
    const text = (Array.isArray(p.prompt) ? p.prompt : []).filter(b => b?.type === "text").map(b => b.text).join("\n");
    // A prompt while one runs cancels the one before (the real bridge's admission).
    if (s.run) { s.run.cancelled = true; s.run.wake?.(); await s.run.done; }
    const run = { cancelled: false, wake: null, done: null };
    let finish;
    run.done = new Promise(r => { finish = r; });
    s.run = run;
    const id = p.sessionId;
    change(s.key, x => ({ ...x, messages: [...(x.messages ?? []), { role: "user", text }] }));
    const end = stopReason => { if (s.run === run) s.run = null; finish(); return { stopReason }; };
    try {
      if (/crash/.test(text)) { process.stderr.write("Error: gateway closed (1006): connection lost\n"); process.exit(1); }
      if (/usage-limit/.test(text)) { chunk(id, "agent_message_chunk", "[OpenClaw interruption] You've hit your 5-hour limit · resets 3:10am (Asia/Bangkok)"); return end("end_turn"); }
      if (/think/.test(text)) chunk(id, "agent_thought_chunk", "The owner asks something; the notes come first.");
      if (/plan/.test(text)) {
        const entries = ["Read the notes", "Draft the answer", "Check it"].map(content => ({ content, priority: "medium", status: "pending" }));
        update(id, { sessionUpdate: "plan", entries });
        await sleep(5);
        update(id, { sessionUpdate: "plan", entries: entries.map((e, n) => ({ ...e, status: n === 0 ? "completed" : n === 1 ? "in_progress" : "pending" })) });
      }
      if (/tool/.test(text)) {
        const call = `call-${randomUUID().slice(0, 8)}`;
        update(id, { sessionUpdate: "tool_call", toolCallId: call, title: "Read notes.md", kind: "read", status: "pending", locations: [{ path: join(s.cwd, "notes.md") }], rawInput: { path: join(s.cwd, "notes.md") } });
        await sleep(5);
        update(id, { sessionUpdate: "tool_call_update", toolCallId: call, status: "in_progress" });
        await sleep(5);
        update(id, { sessionUpdate: "tool_call_update", toolCallId: call, status: "completed", rawOutput: { bytes: 120 } });
      }
      if (/approve/.test(text)) {
        const call = `call-${randomUUID().slice(0, 8)}`;
        const toolCall = { toolCallId: call, title: "Run: npm test (host gateway)", kind: "execute", status: "pending" };
        update(id, { sessionUpdate: "tool_call", ...toolCall });
        const r = await ask("session/request_permission", { sessionId: id, toolCall, options: [
          { optionId: "allow-once", name: "Allow once", kind: "allow_once" },
          { optionId: "allow-always", name: "Always allow", kind: "allow_always" },
          { optionId: "reject-once", name: "Reject", kind: "reject_once" }] });
        const picked = r?.outcome?.outcome === "selected" ? String(r.outcome.optionId) : null;
        if (!picked || run.cancelled) { update(id, { sessionUpdate: "tool_call_update", toolCallId: call, status: "failed" }); return end("cancelled"); }
        update(id, { sessionUpdate: "tool_call_update", toolCallId: call, status: picked.startsWith("allow") ? "completed" : "failed" });
        chunk(id, "agent_message_chunk", picked.startsWith("allow") ? `Approved (${picked}). ` : "Refused. ");
      }
      if (/slow/.test(text)) {
        chunk(id, "agent_message_chunk", "Working on it… ");
        await Promise.race([sleep(Number(env.FAKE_OPENCLAW_ACP_SLOW_MS ?? 30000)), new Promise(r => { run.wake = r; })]);
      }
      if (run.cancelled) return end("cancelled");
      const reply = `Heard: ${text.slice(0, 60)}`;
      chunk(id, "agent_message_chunk", reply.slice(0, 7));
      await sleep(5);
      chunk(id, "agent_message_chunk", reply.slice(7));
      change(s.key, x => ({ ...x, messages: [...(x.messages ?? []), { role: "assistant", text: reply }] }));
      return end("end_turn");
    } catch (e) { end("end_turn"); throw e; }
  }

  const methods = {
    initialize: () => ({
      protocolVersion: 1,
      agentCapabilities: { loadSession: true, promptCapabilities: { image: true, audio: false, embeddedContext: true }, mcpCapabilities: { http: false, sse: false }, sessionCapabilities: { list: {}, resume: {}, close: {} } },
      agentInfo: { name: "openclaw-acp", title: "OpenClaw ACP Gateway", version: env.FAKE_OPENCLAW_VERSION ?? "2026.12.2" }, authMethods: [],
    }),
    "session/list": p => {
      const size = Number(env.FAKE_OPENCLAW_ACP_PAGE ?? 100);
      const offset = p.cursor ? JSON.parse(Buffer.from(p.cursor, "base64url").toString("utf8")).offset : 0;
      const all = Object.entries(read()).map(([key, s]) => ({ sessionId: key, cwd: s.cwd ?? process.cwd(), title: titleOf(key, s), updatedAt: s.updatedAt, _meta: { sessionKey: key, kind: "direct" } }))
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      return { sessions: all.slice(offset, offset + size), nextCursor: all.length > offset + size ? Buffer.from(JSON.stringify({ v: 1, offset: offset + size }), "utf8").toString("base64url") : null };
    },
    "session/new": p => {
      noMcp(p.mcpServers); absolute(p.cwd, "session/new");
      const sessionId = randomUUID();
      const given = p._meta?.sessionKey;
      const key = typeof given === "string" && given ? given : `acp-bridge:${sessionId}`;
      // The Gateway keeps the folder only of a session the bridge named itself.
      change(key, x => ({ ...x, messages: x.messages ?? [], mode: x.mode ?? "adaptive", ...(given ? {} : { cwd: p.cwd }) }));
      open.set(sessionId, { key, cwd: p.cwd, run: null });
      snapshot(sessionId, key);
      return { sessionId, modes: modesOf(read()[key].mode), configOptions: [] };
    },
    "session/load": p => {
      noMcp(p.mcpServers);
      const s = read()[p.sessionId];
      if (!s) throw new Error("Could not load this session's Gateway history. Reconnect to the Gateway and reload the session.");
      open.set(p.sessionId, { key: p.sessionId, cwd: p.cwd, run: null });
      for (const m of s.messages ?? []) {
        const kind = m.role === "user" ? "user_message_chunk" : "agent_message_chunk";
        const half = Math.ceil(m.text.length / 2);
        chunk(p.sessionId, kind, m.text.slice(0, half));
        if (m.text.length > half) chunk(p.sessionId, kind, m.text.slice(half));
      }
      snapshot(p.sessionId, p.sessionId);
      return { modes: modesOf(s.mode ?? "adaptive"), configOptions: [] };
    },
    "session/resume": p => {
      noMcp(p.mcpServers ?? []); absolute(p.cwd, "session/resume");
      const s = read()[p.sessionId];
      if (!s) throw new Error(`Session key not found: ${p.sessionId}`);
      open.set(p.sessionId, { key: p.sessionId, cwd: p.cwd, run: null });
      return { modes: modesOf(s.mode ?? "adaptive"), configOptions: [] };
    },
    "session/prompt": prompt,
    "session/set_mode": p => {
      const s = need(p.sessionId);
      if (!LEVELS.includes(p.modeId)) throw new Error(`Unknown thinking level: ${String(p.modeId)}`);
      change(s.key, x => ({ ...x, mode: p.modeId }));
      update(p.sessionId, { sessionUpdate: "current_mode_update", currentModeId: p.modeId });
      return {};
    },
    "session/close": p => { const s = need(p.sessionId); if (s.run) { s.run.cancelled = true; s.run.wake?.(); } open.delete(p.sessionId); return {}; },
  };

  for await (const line of createInterface({ input: process.stdin })) {
    let msg;
    try { msg = JSON.parse(line); } catch { continue; }
    if (msg.method === undefined) { waiting.get(msg.id)?.(msg.result); waiting.delete(msg.id); continue; }
    logCall("openclaw-acp", [msg.method]);
    if (msg.id === undefined) {
      if (msg.method === "session/cancel") {
        const s = open.get(msg.params?.sessionId);
        if (s?.run) { s.run.cancelled = true; s.run.wake?.(); }
        // A permission request left unanswered is answered `cancelled` by the client; nothing to do here.
      }
      continue;
    }
    const fn = methods[msg.method];
    if (!fn) { out({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `Method not found: ${msg.method}` } }); continue; }
    // Not awaited: a turn runs while the next messages (a cancel, an answer) are read.
    Promise.resolve().then(() => fn(msg.params ?? {})).then(
      result => out({ jsonrpc: "2.0", id: msg.id, result }),
      e => out({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: "Internal error", data: { details: String(e?.message ?? e) } } }));
  }
  return { code: 0 };
};
