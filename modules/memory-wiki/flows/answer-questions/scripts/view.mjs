// Writes what the page Memory of the app needs and the brain does not hold (alta.memory/0.2), in the folder of this
// chart's instance: the source of GBrain that holds the memory (state/brain.json, written with the pages), how many
// sources are kept and read, the sources followed, the questions that wait. It is written again at each publication and
// at each look at the sources.
import { closeSync, openSync, readSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { budget, line, questions, readJsonOr, sources, spaceOf, writeJson } from "./lib.mjs";

/** A text of one line, cut at the end of a word with the sign that it goes on; undefined when there is none. */
const clip = (s, max) => { const t = line(s, max + 1); return !t ? undefined : t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "") || t.slice(0, max)}…`; };
/** The keys that have a value. */
const only = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));
/** What a source is for its owner: a note that holds the transcript of a recording (follow.mjs writes them so) is a recording. */
const kindOf = (home, s) => {
  if (s.kind !== "note" || !s.text) return s.kind;
  try {
    const fd = openSync(join(home, s.text), "r"), b = Buffer.alloc(2048);
    try { return /^A recording .*, put into words by Plaud\./m.test(b.toString("utf8", 0, readSync(fd, b, 0, b.length, 0))) ? "audio" : s.kind; } finally { closeSync(fd); }
  } catch { return s.kind; }
};
/**
 * The source followed that brought each source kept, by the folder of the inbox its file came from: what the page counts
 * as taken is then a part of what is kept (the marks of follow.mjs also hold what was too short to keep, or kept twice).
 */
const takenOf = (home, kept) => {
  let real = home;
  try { real = realpathSync(home); } catch { /* no archive yet */ }
  const roots = [...new Set([home, real])].map(h => `${join(h, "inbox")}/`), n = {};
  for (const s of kept) {
    const root = roots.find(r => s.origin?.startsWith(r));
    if (!root) continue;
    const first = s.origin.slice(root.length).split("/")[0], id = first === "plaud" || first === "claude-code" ? first : "inbox";
    n[id] = (n[id] ?? 0) + 1;
  }
  return n;
};
const FOLLOWED = [["plaud", "Plaud"], ["claude-code", "Claude Code"], ["inbox", "~/Alta Memory/inbox"]];

/** The state, in the folder of this chart's instance: ~/.local/share/alta/spaces/<space>/charts/memory-wiki. */
export const viewFile = input => join(homedir(), ".local/share/alta/spaces", spaceOf(input), "charts/memory-wiki/memory/state.json");

export function viewOf(home) {
  const kept = sources(home), kinds = new Map();
  for (const s of kept) { const k = kindOf(home, s); kinds.set(k, (kinds.get(k) ?? 0) + 1); }
  const taken = takenOf(home, kept), follow = readJsonOr(join(home, "state/follow.json"), undefined)?.sources ?? {};
  return only({
    schema: "alta.memory/0.2", at: new Date().toISOString(),
    source: readJsonOr(join(home, "state/brain.json"), undefined)?.source,
    counts: { sources: kept.length, read: kept.filter(s => s.state === "extracted").length, kinds: [...kinds].sort((a, b) => b[1] - a[1]).slice(0, 40) },
    stopped: budget(home).choice === "stop" ? true : undefined,
    followed: FOLLOWED.filter(([id]) => follow[id]).map(([id, title]) => { const f = follow[id]; return only({ id, title, on: f.on === true, looked: f.checked, arrived: f.arrived, taken: taken[id] ?? 0, waiting: Number(f.waiting) || 0, problem: f.problem && { en: clip(f.problem.en, 400), fr: clip(f.problem.fr, 400) } }); }),
    questions: questions(home).slice(0, 200).map(q => only({ statement: clip(q.statement, 400) ?? q.id, why: clip(q.why, 800) })),
  });
}

/** Writes the state; returns how many sources it counts. */
export function writeView(input, home) {
  const view = viewOf(home);
  writeJson(viewFile(input), view);
  return { sources: view.counts.sources };
}
