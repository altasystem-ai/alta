// Writes the page of the memory, a dashboard (alta-dashboard-0.1) in the folder of this chart's instance: the graph of
// the pages in three dimensions, the path of each one with its dates, every moment month by month, the questions that
// wait and the state of the import. The page is one file that asks nothing of the network: what it shows is written in
// it, from state/graph.json. It is written again at each publication.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KIND_FOLDER, line, now, questions, readJsonOr, sources, spaceOf, synthesis, writeJson, writeText } from "./lib.mjs";

/** A text cut for the page at the end of a word, with the sign that it goes on; the wiki holds the whole text. */
const clip = (s, max) => { const t = line(s, max + 1); return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "") || t.slice(0, max)}…`; };

/**
 * Who says the words kept on a page, over its whole path: `[owner, others, voices]`: the quotes of the owner's own
 * voice, the quotes of any other voice, and the labels of those voices (4 at most). A page is never shown as the
 * owner's own: the page says whose words it holds, and that none are the owner's when none are.
 */
function spokenBy(path) {
  let owner = 0, others = 0;
  const voices = new Set();
  for (const m of path) {
    if (!m.quote) continue;
    if (m.who === "owner") owner++;
    else { others++; if (m.who) voices.add(m.who); }
  }
  return [owner, others, [...voices].slice(0, 4)];
}

/**
 * Whose a project or a book is, as the graph says it (`whose: { is, person?, by, sure }`): `[is, person, by, sure]`,
 * or nothing for a page that has no owner to name. Only what is sure is shown as established.
 */
const whoseOf = w => w && typeof w === "object" && typeof w.is === "string" ? [w.is, line(w.person ?? "", 60), typeof w.by === "string" ? w.by : "none", w.sure === true] : undefined;

/** The most bytes of a dashboard's page (alta-dashboard-0.1 §1), with room to spare. */
const MAX = 480 * 1024;
const TEMPLATE = join(dirname(fileURLToPath(import.meta.url)), "memory-view.html");

/** The folder of this chart's instance where dashboards are read: ~/.local/share/alta/spaces/<space>/charts/memory-wiki/dashboards. */
export const dashboardsHome = input => join(homedir(), ".local/share/alta/spaces", spaceOf(input), "charts/memory-wiki/dashboards");

/** What the page shows, from the graph: at most `most` pages, each with at most `steps` moments of its path. */
function dataOf(home, graph, most, steps) {
  const pages = (graph.nodes ?? []).filter(n => n.kind !== "source").sort((a, b) => b.moments - a.moments || a.id.localeCompare(b.id)).slice(0, most);
  const at = new Map(pages.map((n, i) => [n.id, i]));
  const records = new Map(sources(home).map(s => [s.id, s]));
  const used = new Map(), list = [];
  const sourceAt = id => { if (!used.has(id)) { used.set(id, list.length); const s = records.get(id); list.push([s?.kind ?? "", line(s?.title, 80)]); } return used.get(id); };
  const nodes = pages.map(n => {
    const syn = synthesis(home, n.id), path = n.path ?? [];
    // A long path is shown by its start and its end: where the idea came from, and where it is.
    const shown = path.length > steps ? [...path.slice(0, Math.ceil(steps / 3)), ...path.slice(-(steps - Math.ceil(steps / 3)))] : path;
    return [`${KIND_FOLDER[n.kind]}/${n.id}`, n.kind, n.title, clip(n.about, 240), n.first, n.last, n.moments, clip(syn?.today, 1200), clip(syn?.evolution, 1600),
      shown.map(m => [m.date, sourceAt(m.source), clip(m.said, 280), clip(m.quote, 240), clip(syn?.changes?.[m.source], 280), m.quote ? m.who ?? "" : ""]), spokenBy(path), whoseOf(n.whose)];
  });
  const edges = (graph.edges ?? []).filter(e => at.has(e.from) && at.has(e.to)).sort((a, b) => b.weight - a.weight).slice(0, most * 4).map(e => [at.get(e.from), at.get(e.to), e.weight]);
  const kinds = {};
  for (const s of records.values()) kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
  // The sources followed hour by hour (the flow follow-sources keeps them): what is on, the last look, the last arrival.
  const followed = readJsonOr(join(home, "state/follow.json"), undefined)?.sources;
  const follow = followed && typeof followed === "object" ? ["plaud", "claude-code", "inbox"].filter(id => followed[id]).map(id => { const f = followed[id]; return [id, f.on === true, f.checked ?? "", f.arrived ?? "", Number(f.kept) || 0, Number(f.waiting) || 0, clip(f.problem, 200)]; }) : [];
  return { follow, language: graph.language, at: graph.at ?? now(), wiki: "wiki", nodes, edges, sources: list,
    questions: questions(home).slice(0, 50).map(q => [clip(q.statement, 240), clip(q.why, 500)]), counts: { ...graph.counts, kinds } };
}

/**
 * Writes `memory.html` and `memory.json`; returns { bytes, pages } or { why } when the page could not be written. The
 * page stays under the size a dashboard may have: when the memory is larger, fewer moments of each path are written,
 * then fewer pages (the ones with the most moments are kept); the wiki holds everything.
 */
export function writeDashboard(input, home) {
  const graph = readJsonOr(join(home, "state/graph.json"), undefined);
  if (!graph) return { why: "the graph is not written" };
  let template;
  try { template = readFileSync(TEMPLATE, "utf8"); } catch { return { why: "the page's template is not there" }; }
  for (const [most, steps] of [[1500, 40], [1500, 16], [1000, 9], [600, 6], [300, 4], [120, 3]]) {
    const data = dataOf(home, graph, most, steps);
    // Inside a script element: no "<" as written, so no text of the memory closes it or opens another.
    const html = template.replace("/*DATA*/", () => JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, " "));
    if (Buffer.byteLength(html) > MAX) continue;
    const dir = dashboardsHome(input);
    writeText(join(dir, "memory.html"), html);
    writeJson(join(dir, "memory.json"), { schema: "alta.dashboard/0.1", title: { en: "Memory", fr: "Mémoire" }, agent: "memory-wiki/archivist", updatedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z") });
    return { bytes: Buffer.byteLength(html), pages: data.nodes.length };
  }
  return { why: "the memory does not fit in a page" };
}
