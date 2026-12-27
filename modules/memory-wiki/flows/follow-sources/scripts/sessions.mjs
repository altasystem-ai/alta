// Reads one session of Claude Code (a .jsonl file of ~/.claude/projects, one line an event) as the words exchanged,
// day by day: what the owner typed and what Claude answered. The output of a tool, the thinking, the attached files,
// the side conversations of sub-agents and the lines Claude Code writes for itself are left out. What looks like a
// key or a token is replaced, so a secret pasted in a session does not enter the memory.
const SECRET = [
  /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}\b/g, /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g, /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g, /\bAIza[0-9A-Za-z_-]{30,}\b/g, /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{6,}\b/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  /\b((?:api[_-]?key|token|secret|password|passwd|authorization)["']?\s*[:=]\s*["']?)[^\s"']{8,}/gi,
];
/** A text with what looks like a secret replaced. */
export function withoutSecrets(text) {
  let t = String(text);
  for (const [i, re] of SECRET.entries()) t = t.replace(re, i === SECRET.length - 1 ? "$1[secret]" : "[secret]");
  return t;
}

const MOST_SAID = 4000, MOST_DAY = 300_000;
/** The words of a message: its text parts only. */
function words(content) {
  const parts = typeof content === "string" ? [content] : Array.isArray(content) ? content.filter(p => p?.type === "text" && typeof p.text === "string").map(p => p.text) : [];
  const t = parts.join("\n").trim();
  // A line Claude Code wrote for itself (a command, a reminder, the output of a local command) is not the owner's.
  if (!t || /^<(?:command-|local-command-|system-reminder|task-notification|user-prompt-submit-hook)/.test(t) || /^\[Request interrupted/.test(t) || t.startsWith("Caveat: The messages below")) return "";
  return withoutSecrets(t.length > MOST_SAID ? `${t.slice(0, MOST_SAID)} […]` : t);
}

/**
 * The days of a session, oldest first: [{ day, title, project, text, typed, chars }]. `dayOf` gives the day of a time
 * in the hour of this machine. `typed` counts what the owner typed that day, `chars` their length.
 */
export function sessionDays(jsonl, dayOf) {
  const days = new Map();
  let project = "";
  for (const raw of jsonl.split("\n")) {
    if (!raw.trim()) continue;
    let e;
    try { e = JSON.parse(raw); } catch { continue; }
    if ((e.type !== "user" && e.type !== "assistant") || e.isSidechain || e.isMeta || !e.message) continue;
    if (!project && typeof e.cwd === "string") project = e.cwd.split("/").filter(Boolean).pop() ?? "";
    const said = words(e.message.content), day = dayOf(Date.parse(e.timestamp));
    if (!said || !day) continue;
    const d = days.get(day) ?? { day, lines: [], typed: 0, chars: 0, size: 0, first: "" };
    days.set(day, d);
    if (d.size > MOST_DAY) continue;
    const mine = e.type === "user";
    if (mine) { d.typed++; d.chars += said.length; d.first ||= said; }
    d.lines.push(`**${mine ? "Me" : "Claude"}:** ${said}`);
    d.size += said.length;
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).map(d => ({
    day: d.day, project, typed: d.typed, chars: d.chars, text: d.lines.join("\n\n"),
    title: `${project ? `${project}: ` : ""}${d.first.replace(/\s+/g, " ").trim().slice(0, 70) || "a session of Claude Code"}`,
  }));
}
