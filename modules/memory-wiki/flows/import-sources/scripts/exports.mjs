// How an export of conversations is read: a conversations.json of ChatGPT or of Claude, one conversation at a time.
import { closeSync, openSync, readSync } from "node:fs";
import { dayOf } from "./lib.mjs";

/**
 * Each element of a JSON file that is one array, one at a time: an export of thousands of conversations is never
 * parsed whole. `each` gets the parsed element; an element that is not JSON, or not of the shape `each` reads, is
 * counted in `bad`, and so is a file that is no array or stops before its end. An error of the disk is thrown.
 */
export function eachOfArray(path, each) {
  const fd = openSync(path, "r"), buf = Buffer.alloc(1024 * 1024);
  let depth = 0, inString = false, escaped = false, started = false, bad = 0;
  let parts = [];
  const decoder = new TextDecoder("utf-8");
  try {
    for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0;) {
      const text = decoder.decode(buf.subarray(0, n), { stream: true });
      let from = 0;
      for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        if (inString) {
          if (escaped) escaped = false;
          else if (c === 92) escaped = true;
          else if (c === 34) inString = false;
          continue;
        }
        if (c === 34) { inString = true; continue; }
        if (c === 123 || c === 91) {
          depth++;
          if (!started) { if (c === 123) return { bad: 1 }; started = true; continue; }
          if (depth === 2) from = i;
        } else if (c === 125 || c === 93) {
          depth--;
          if (depth === 1) {
            parts.push(text.slice(from, i + 1));
            try { each(JSON.parse(parts.join(""))); } catch (e) { if (e.syscall) throw e; bad++; }
            parts = [];
            from = i + 1;
          }
        }
      }
      if (depth >= 2) parts.push(text.slice(from));
    }
  } finally { closeSync(fd); }
  return { bad: started && depth === 0 ? bad : bad + 1 };
}

/** The messages of a ChatGPT conversation, in the order they were kept: from the current node up to the root. */
export function chatgptMessages(c) {
  const map = c.mapping ?? {}, chain = [];
  let id = c.current_node;
  if (!id || !map[id]) id = Object.keys(map).find(k => !(map[k].children ?? []).length);
  for (let guard = 0; id && map[id] && guard < 100_000; guard++) { chain.push(map[id]); id = map[id].parent; }
  const out = [];
  for (const node of chain.reverse()) {
    const m = node.message, role = m?.author?.role;
    if (!m || (role !== "user" && role !== "assistant")) continue;
    // What the assistant sends to a tool (a search, a piece of code) is not said to anyone.
    if (m.recipient && m.recipient !== "all") continue;
    const parts = Array.isArray(m.content?.parts) ? m.content.parts : typeof m.content?.text === "string" ? [m.content.text] : [];
    // A conversation held by voice keeps its words in parts of their own, beside the sound.
    const text = parts.map(p => (typeof p === "string" ? p : p?.content_type === "audio_transcription" && typeof p.text === "string" ? p.text : "")).filter(Boolean).join("\n").trim();
    if (text) out.push({ who: role === "user" ? "human" : "assistant", text, at: dayOf(m.create_time) });
  }
  return out;
}

/** The messages of a Claude conversation. */
export function claudeMessages(c) {
  const out = [];
  for (const m of c.chat_messages ?? []) {
    const fromParts = Array.isArray(m.content) ? m.content.filter(p => p?.type === "text" && typeof p.text === "string").map(p => p.text).join("\n") : "";
    const text = (fromParts || (typeof m.text === "string" ? m.text : "")).trim();
    if (text) out.push({ who: m.sender === "human" ? "human" : "assistant", text, at: dayOf(m.created_at) });
  }
  return out;
}
