// hermes acp: the conversations of one profile over ACP (JSON-RPC, one message per line), as Hermes Agent v1.0.8 answers
// (seen on the real one: runtimes/hermes/README.md, "Conversations"). They are kept in <profile>/fake-sessions.json:
//   { "<local-…>": { title, updatedAt, cwd, mode, messages: [{ role: "user" | "assistant", text }] } }
//
//   session/new      a `local-<hash>` and the modes; nothing listed before the first turn
//   session/list     newest first, FAKE_HERMES_ACP_PAGE (default 50) a page, the cursor is the last id of the page before
//   session/load     replays each text whole, then answers; an unknown id fails with `not_found`
//   session/prompt   announces a title (the first line of the text), then plays words of the text: "tool" a tool call,
//                    "approve" a request with Hermes' five options, "slow" waits for a cancel; then `Heard: <text>`
// Each method is written in the journal as { bin: "hermes-acp", argv: [profile folder's name, method] }: never a text.

import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { createInterface } from "node:readline";
import { logCall, sleep } from "../lib/fake.mjs";

const MODES = [["default", "Default", "Ask before edits."], ["accept_edits", "Accept Edits", "Auto-allow workspace and temp-dir edits; still asks for sensitive paths."], ["dont_ask", "Don't Ask", "Auto-allow file edits for this session except sensitive paths."]];
const modesOf = currentModeId => ({ currentModeId, availableModes: MODES.map(([id, name, description]) => ({ id, name, description })) });

export default async home => {
  const file = join(home, "fake-sessions.json");
  const read = () => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return {}; } };
  const change = (id, fn) => { const all = read(); all[id] = { ...fn(all[id] ?? { mode: "default", messages: [] }), updatedAt: new Date().toISOString() }; writeFileSync(file, JSON.stringify(all, null, 2)); };
  const out = msg => process.stdout.write(JSON.stringify(msg) + "\n");
  const update = (sessionId, u) => out({ jsonrpc: "2.0", method: "session/update", params: { sessionId, update: u } });
  const chunk = (id, sessionUpdate, text) => update(id, { sessionUpdate, content: { type: "text", text } });
  const open = new Map(), waiting = new Map();
  let asked = 0;
  const ask = params => new Promise(resolve => { const id = asked++; waiting.set(id, resolve); out({ jsonrpc: "2.0", id, method: "session/request_permission", params }); });
  const need = id => { const s = open.get(id); if (!s) throw new Error("not_found"); return s; };

  const methods = {
    initialize: () => ({ protocolVersion: 1, agentCapabilities: { loadSession: true, promptCapabilities: { image: true }, sessionCapabilities: { close: {}, fork: {}, list: {}, resume: {} } }, agentInfo: { name: "hermes-agent", version: "1.0.8" }, authMethods: [] }),
    "session/list": p => {
      const size = Number(process.env.FAKE_HERMES_ACP_PAGE ?? 50);
      let all = Object.entries(read()).filter(([, s]) => s.messages.length).sort((a, b) => b[1].updatedAt.localeCompare(a[1].updatedAt));
      if (p.cursor) all = all.slice(all.findIndex(([id]) => id === p.cursor) + 1);
      const page = all.slice(0, size);
      return { sessions: page.map(([sessionId, s]) => ({ sessionId, cwd: s.cwd, title: s.title, updatedAt: s.updatedAt })), nextCursor: all.length > size ? page.at(-1)[0] : null };
    },
    "session/new": p => {
      const id = `local-${randomBytes(32).toString("hex")}`;
      open.set(id, { cwd: p.cwd });
      change(id, s => ({ ...s, cwd: p.cwd }));
      return { sessionId: id, modes: modesOf("default") };
    },
    "session/load": p => {
      const s = read()[p.sessionId];
      if (!s) throw new Error("not_found");
      open.set(p.sessionId, { cwd: p.cwd });
      for (const m of s.messages) chunk(p.sessionId, m.role === "user" ? "user_message_chunk" : "agent_message_chunk", m.text);
      return { modes: modesOf(s.mode) };
    },
    "session/set_mode": p => { need(p.sessionId); if (!MODES.some(([id]) => id === p.modeId)) throw new Error("invalid_params"); change(p.sessionId, s => ({ ...s, mode: p.modeId })); return {}; },
    "session/close": p => { open.delete(p.sessionId); return {}; },
    "session/prompt": async p => {
      const s = need(p.sessionId), id = p.sessionId, text = p.prompt.map(b => b.text).join("\n");
      s.cancelled = false;
      change(id, x => ({ ...x, title: x.title ?? text.split("\n")[0].slice(0, 60), messages: [...x.messages, { role: "user", text }] }));
      update(id, { sessionUpdate: "session_info_update", title: read()[id].title, updatedAt: read()[id].updatedAt });
      if (/tool/.test(text)) {
        update(id, { sessionUpdate: "tool_call", toolCallId: "c1", title: "read: notes.md", kind: "read", status: "pending", locations: [{ path: join(s.cwd, "notes.md") }] });
        update(id, { sessionUpdate: "tool_call_update", toolCallId: "c1", status: "completed" });
      }
      if (/approve/.test(text)) {
        const r = await ask({ sessionId: id, toolCall: { toolCallId: "perm-check-1", title: "delete in root path: rm -rf /tmp/x", kind: "execute", status: "pending" }, options: [
          ["allow_once", "allow_once", "Allow once"], ["allow_session", "allow_always", "Allow for session"], ["allow_always", "allow_always", "Allow always"], ["deny", "reject_once", "Deny"], ["deny_always", "reject_always", "Deny always"]].map(([optionId, kind, name]) => ({ optionId, kind, name })) });
        chunk(id, "agent_message_chunk", r?.outcome?.outcome === "selected" && r.outcome.optionId.startsWith("allow") ? "Done. " : "Not done. ");
      }
      if (/slow/.test(text)) await Promise.race([sleep(20000), new Promise(r => { s.wake = r; })]);
      if (s.cancelled) return { stopReason: "cancelled" };
      const reply = `Heard: ${text.slice(-60)}`;
      chunk(id, "agent_message_chunk", reply);
      change(id, x => ({ ...x, messages: [...x.messages, { role: "assistant", text: reply }] }));
      return { stopReason: "end_turn" };
    },
  };

  for await (const l of createInterface({ input: process.stdin })) {
    let msg;
    try { msg = JSON.parse(l); } catch { continue; }
    if (msg.method === undefined) { waiting.get(msg.id)?.(msg.result); waiting.delete(msg.id); continue; }
    logCall("hermes-acp", [basename(home), msg.method]);
    if (msg.id === undefined) { const s = open.get(msg.params?.sessionId); if (msg.method === "session/cancel" && s) { s.cancelled = true; s.wake?.(); } continue; }
    // Not awaited: a turn runs while the next messages (a cancel, an answer) are read.
    Promise.resolve().then(() => methods[msg.method](msg.params ?? {})).then(result => out({ jsonrpc: "2.0", id: msg.id, result }),
      e => out({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: "Internal error", data: { details: String(e?.message ?? e) } } }));
  }
};
