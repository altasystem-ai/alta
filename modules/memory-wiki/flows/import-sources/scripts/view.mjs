// Writes the memory as the app shows it: one document (alta.memory/0.1) in the folder of this chart's instance, from
// what the memory holds (state/graph.json written with the wiki, the syntheses, the sources, the sources followed, the
// questions that wait). It is written again at each publication and at each look at the sources; the page Memory of
// the app reads it. Without a graph yet, it says how many sources are kept and read.
import { closeSync, openSync, readSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { budget, line, questions, readJsonOr, sources, spaceOf, synthesis, writeJson } from "./lib.mjs";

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
const FOLLOWED = [["plaud", "Plaud"], ["claude-code", "Claude Code"], ["inbox", "~/Alta Memory/inbox"]];

/** The document, in the folder of this chart's instance: ~/.local/share/alta/spaces/<space>/charts/memory-wiki. */
export const viewFile = input => join(homedir(), ".local/share/alta/spaces", spaceOf(input), "charts/memory-wiki/memory/memory.json");

export function viewOf(home) {
  const graph = readJsonOr(join(home, "state/graph.json"), undefined) ?? { nodes: [], edges: [] };
  const kept = sources(home), known = new Set(kept.map(s => s.id));
  const pages = graph.nodes.filter(n => n.kind !== "source").map(n => {
    const syn = synthesis(home, n.id), w = n.whose;
    return only({
      id: n.id, kind: n.kind, title: clip(n.title, 200), about: clip(n.about, 400), today: clip(syn?.today, 2000), evolution: clip(syn?.evolution, 3000),
      whose: w ? only({ is: w.is, person: clip(w.person, 80), sure: w.sure === true }) : undefined,
      path: (n.path ?? []).filter(m => known.has(m.source)).map(m => only({ date: m.date, source: m.source, said: clip(m.said, 400) ?? "", quote: clip(m.quote, 400), who: m.quote ? clip(m.who, 80) : undefined, change: clip(syn?.changes?.[m.source], 400) })),
    });
  }).filter(p => p.title && p.path.length);
  const there = new Set(pages.map(p => p.id));
  const follow = readJsonOr(join(home, "state/follow.json"), undefined)?.sources ?? {};
  return {
    schema: "alta.memory/0.1", at: new Date().toISOString(),
    counts: { sources: kept.length, read: kept.filter(s => s.state === "extracted").length },
    ...(budget(home).choice === "stop" ? { stopped: true } : {}),
    sources: kept.map(s => ({ id: s.id, kind: kindOf(home, s), title: clip(s.title, 200) ?? s.id })),
    pages, links: graph.edges.filter(e => there.has(e.from) && there.has(e.to)).map(e => [e.from, e.to, e.weight]),
    followed: FOLLOWED.filter(([id]) => follow[id]).map(([id, title]) => { const f = follow[id]; return only({ id, title, on: f.on === true, looked: f.checked, arrived: f.arrived, taken: Number(f.kept) || 0, waiting: Number(f.waiting) || 0, problem: clip(f.problem, 400) }); }),
    questions: questions(home).slice(0, 200).map(q => only({ statement: clip(q.statement, 400) ?? q.id, why: clip(q.why, 800) })),
  };
}

/** Writes the document; returns how many pages it holds. */
export function writeView(input, home) {
  const view = viewOf(home);
  writeJson(viewFile(input), view);
  return { pages: view.pages.length };
}
