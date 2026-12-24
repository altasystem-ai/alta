// The agent's own memory (the Alta tool `memory.use`, alta-runtime-0.1 §6): one tool, `alta_memory`, that reads, keeps
// and forgets short notes in MEMORY.md of the agent's own workspace, and nothing else. OpenClaw's own way to keep a note
// is to write files, which would give the agent every file: with this tool an agent remembers without `fs.write`.
// OpenClaw loads MEMORY.md itself at the start of a conversation, but not in the run of an automation: there the agent
// reads it with the tool. The tool is optional in OpenClaw: only an agent whose list names it has it.

import { lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MEMORY_TOOL = "alta_memory";
export const NOTE_MAX = 500;
export const FILE_MAX = 16000;
const HEAD = "# Memory\n\nWhat you keep about the person you work for. Use it in every conversation, without being asked.\n\n";

/** One line, no control character. */
const oneLine = x => (typeof x === "string" ? x.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim() : "");
/** The words of a kept line, without its dash and its day. */
const words = line => line.replace(/^- (?:\d{4}-\d{2}-\d{2}: )?/, "");

/** The text of the memory; "" when there is none yet. A link or a folder in its place is never followed. */
function load(file) {
  let s;
  try { s = lstatSync(file); } catch (e) { if (e.code === "ENOENT") return ""; throw e; }
  if (!s.isFile()) throw new Error("MEMORY.md is not a plain file");
  return readFileSync(file, "utf8");
}
function save(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  try { writeFileSync(tmp, text, { mode: 0o600, flag: "wx" }); renameSync(tmp, file); } finally { rmSync(tmp, { force: true }); }
}

/**
 * One call of the tool: { action: "read" } | { action: "keep", note } | { action: "forget", note }.
 * Answers { ok, text }: `text` is what the agent reads. What it says is kept was read back from the file.
 */
export function useMemory(workspace, params, now = new Date()) {
  const no = text => ({ ok: false, text });
  if (!workspace) return no("No memory here: this agent has no folder.");
  const file = join(workspace, "MEMORY.md");
  try {
    const text = load(file);
    if (params?.action === "read") return { ok: true, text: text.trim() ? text : "Nothing kept yet." };
    const note = oneLine(params?.note);
    if (!note) return no("Nothing done: give the note.");
    if (params.action === "keep") {
      if (note.length > NOTE_MAX) return no(`Not kept: ${NOTE_MAX} characters at most.`);
      if (text.split("\n").some(l => l.startsWith("- ") && words(l) === note)) return { ok: true, text: `Already kept: ${note}` };
      const next = `${text.trim() ? `${text.trimEnd()}\n` : HEAD}- ${now.toISOString().slice(0, 10)}: ${note}\n`;
      if (next.length > FILE_MAX) return no("Not kept: the memory is full. Forget notes that no longer matter, then try again.");
      save(file, next);
      return load(file) === next ? { ok: true, text: `Kept: ${note}` } : no("Not kept: the note was not found in the file afterwards.");
    }
    if (params.action === "forget") {
      const lines = text.split("\n"), left = lines.filter(l => !(l.startsWith("- ") && (words(l) === note || l === note || l === `- ${note}`)));
      if (left.length === lines.length) return no("Nothing forgotten: no note has exactly these words. Read the memory first.");
      save(file, left.join("\n"));
      return { ok: true, text: `Forgotten: ${note}` };
    }
    return no("Nothing done: the action is read, keep or forget.");
  } catch (e) { return no(`Not done: ${e instanceof Error ? e.message : String(e)}`); }
}

/** What OpenClaw adds to the instructions of an agent that has the tool, and of no other. */
export const MEMORY_GUIDANCE = `## Memory
You forget everything after this conversation, except what the tool \`${MEMORY_TOOL}\` keeps.
- When the person tells you something that matters later (a preference, a pain, a habit, a goal) or asks you to remember, call \`${MEMORY_TOOL}\` with action "keep" before you answer. Saying it is noted without that call is false.
- When no memory is shown to you, as in a scheduled message, call it with action "read" first.`;

/** The tool as OpenClaw takes it, for the agent of `ctx`. */
export const memoryTool = ctx => ({
  name: MEMORY_TOOL,
  label: "Memory",
  // Always in front of the agent: behind OpenClaw's tool search, a small model says it will remember and calls nothing.
  catalogMode: "direct-only",
  description: "Your own memory, kept from one conversation to the next. read: everything kept. keep: one short note that says who or what it is about, in plain words (\"Has a sore left knee\"). forget: the exact words of a note. A thing is remembered only when keep answered \"Kept\".",
  parameters: {
    type: "object", additionalProperties: false, required: ["action"],
    properties: {
      action: { type: "string", enum: ["read", "keep", "forget"] },
      note: { type: "string", description: "The note to keep or to forget (not for read)." },
    },
  },
  async execute(_id, params) {
    const r = useMemory(ctx?.workspaceDir, params);
    return { content: [{ type: "text", text: r.text }], details: { ok: r.ok }, ...(r.ok ? {} : { isError: true }) };
  },
});
