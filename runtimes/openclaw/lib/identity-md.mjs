// The Daemon's name, where it lives (read only here, except setName, which only computes a new text):
//
// (paths under OpenClaw's home, alta-runtime §2.3: ~/.openclaw, or ~/.openclaw-<profile> with a profile)
//   <home>/workspace/IDENTITY.md        OpenClaw's own file, the agent reads it at each session. Its template says
//                                         - **Name:**
//                                           _(pick something you like)_
//                                       The value is on the same line or on the indented line(s) under it. A template
//                                       hint `_(…)_` (or `(…)`) is no name: it reads as empty.
//   <home>/openclaw.json                `agents.entries.main.identity.name` (what `openclaw agents set-identity --agent
//                                       main --name <name>` writes, docs/cli/agents.md), or an `agents.list[]` row
//                                       with id "main" and `identity.name`.
//
// The map builder of the engine (engine/views/alta-map, daemon_name) reads the same two places with the same rules.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";

/** OpenClaw's home for the account whose home folder is `home` (its profile's, when the owner chose one). */
const ocHome = home => runtimeHome(manifest, undefined, home).home;
export const identityPath = home => join(ocHome(home), "workspace", "IDENTITY.md");
export const configPath = home => join(ocHome(home), "openclaw.json");

const LABEL = /^(\s*(?:[-*+]\s+)?)(\*\*Name:\*\*|\*\*Name\*\*:|Name:)[ \t]*(.*)$/i;
const ITEM = /^\s*[-*+]\s/;

/** A value as the player would read it: emphasis around it removed, a template hint `_(…)_` / `(…)` as "". */
export function cleanName(v) {
  let s = String(v ?? "").trim();
  for (let i = 0; i < 3; i++) { const m = /^([_*]+)(.*?)\1$/.exec(s); if (!m) break; s = m[2].trim(); }
  if (/^\(.*\)$/.test(s) || /^<.*>$/.test(s)) return "";
  return s.slice(0, 40).trim();
}

/** OpenClaw names a new agent after its id ("main"): that is no name the player gave (a fresh install would read as named). */
export function isDefaultName(v) {
  const n = cleanName(v);
  return !n || n.toLowerCase() === "main";
}

/** Where the Name field is in IDENTITY.md: { start, end (exclusive), prefix, label, value } over the text's lines. */
function field(lines) {
  for (let i = 0; i < lines.length; i++) {
    const m = LABEL.exec(lines[i]);
    if (!m) continue;
    let end = i + 1, value = m[3];
    if (!value.trim()) {
      // the value is on the indented line(s) right under the label (the template's form)
      while (end < lines.length && /^\s+\S/.test(lines[end]) && !ITEM.test(lines[end]) && !LABEL.test(lines[end])) end++;
      value = lines.slice(i + 1, end).map(l => l.trim()).find(Boolean) ?? "";
    }
    return { start: i, end, prefix: m[1], label: m[2], value };
  }
  return null;
}

/** The name an IDENTITY.md text gives ("" when the field is empty or still the template's hint, null when no field). */
export function nameInText(text) {
  const f = field(String(text).split("\n"));
  return f ? cleanName(f.value) : null;
}

/**
 * IDENTITY.md with only its Name field set to `name` (the rest of the file as it was). null when the text has no Name
 * field. `block` is the field as it was (to put it back), `line` the line written.
 */
export function setName(text, name) {
  const lines = String(text).split("\n");
  const f = field(lines);
  if (!f) return null;
  const line = `${f.prefix}${f.label} ${name}`;
  const block = lines.slice(f.start, f.end).join("\n");
  return { text: [...lines.slice(0, f.start), line, ...lines.slice(f.end)].join("\n"), block, line };
}

/** The IDENTITY.md of an agent that has a name before its first turn: the form OpenClaw reads (`- Label: value`), the name only. */
export const newIdentity = name => `# IDENTITY.md - Who Am I?\n\n- **Name:** ${name}\n`;

/** Puts `block` back where `line` is (the undo of setName); null when the field is no longer `line`. */
export function putBack(text, line, block) {
  const lines = String(text).split("\n");
  const f = field(lines);
  if (!f || lines.slice(f.start, f.end).join("\n") !== line) return null;
  return [...lines.slice(0, f.start), ...block.split("\n"), ...lines.slice(f.end)].join("\n");
}

/** The name in IDENTITY.md, or null (no file, no field, empty field, template hint). */
export async function identityMdName(home) {
  try { return nameInText(await readFile(identityPath(home), "utf8")) || null; } catch { return null; }
}

/** The name OpenClaw's config gives the agent main, or null. Read only, the name only. */
export async function configName(home) {
  let c;
  try { c = JSON.parse(await readFile(configPath(home), "utf8")); } catch { return null; }
  const a = c && typeof c === "object" ? c.agents : null;
  if (!a || typeof a !== "object") return null;
  const fromEntry = a.entries && typeof a.entries === "object" ? a.entries.main?.identity?.name : undefined;
  const row = Array.isArray(a.list) ? a.list.find(x => x && x.id === "main") : null;
  for (const v of [fromEntry, row?.identity?.name]) if (typeof v === "string" && !isDefaultName(v)) return cleanName(v);
  return null;
}

/** The Daemon's name: IDENTITY.md first, then OpenClaw's config; null when neither names it. */
export async function daemonName(home) {
  return (await identityMdName(home)) ?? (await configName(home));
}
