// Writes what the readings keep of each source (state/claims) in the brain of this machine (gbrain), as takes: on
// the page of the source, and on the page the claim is about (a person, a project, an idea…) when the memory has
// one. Who holds each take, how firmly. Run after the pages are written and after each reading (a second one, a
// third one, the owner's word), it writes only what changed: a new claim is added, a claim whose weight alone
// changed is updated, a claim said otherwise or held by someone else is struck and written again, a claim that gives
// no take any more is removed. Each claim keeps where its takes are (`takes: [{ page, row, … }]`). Constant
// arguments, one command per take; a run writes 400 takes at most and says what waits. The readings are the only
// way a claim of a source enters the brain: a take of a source's page that no claim of the memory wrote (the
// brain's own background work, an agent) is counted and said, never removed; so are the takes the brain proposes
// by itself on these pages, which wait for somebody's word and which nothing here accepts.
import { join } from "node:path";
import { OWNER_HOLDER, brainSlug, brainSource, done, entities, folder, inert, locked, memoryHome, nameIndex, norm, readJsonOr, run, sourceSlug, sources, spaceOf, step, takeOf, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.takes);
const home = memoryHome(input);
const MAX_WRITES = 400;

const finish = (note, r = {}) => { writeJson(join(out, "takes.json"), r); done(note); };
const gbrain = tool("gbrain");
if (!gbrain) finish("gbrain is not installed on this machine: no take was written in its brain; the claims are kept in the memory");
const source = brainSource(spaceOf(input));
const inBrain = readJsonOr(join(home, "state/brain.json"), undefined);
const pages = inBrain?.schema === "memory-wiki.brain/1" && inBrain.source === source && inBrain.pages ? inBrain.pages : {};
if (!Object.keys(pages).length) finish("no page of the memory is in the brain yet: no take was written");

// The page a name leads to, when the memory has one in the brain: of a person (who may hold a take), of anything a
// claim is about.
const all = entities(home), names = nameIndex(all);
const pageOf = name => { const e = all[names.get(norm(name))]; return e && pages[brainSlug(e)] ? { slug: brainSlug(e), kind: e.kind } : undefined; };
const personSlug = name => { const p = pageOf(name); return p?.kind === "person" ? p.slug : undefined; };

const records = new Map(sources(home).map(s => [s.id, s]));
const answer = r => { try { return JSON.parse(r.out); } catch { return undefined; } };
const last = r => ((r.err.trim() || r.out.trim()).split("\n").pop() ?? String(r.code)).slice(0, 200);
/** One write of a take: the answer of gbrain, or the reason it refused. */
const write = args => {
  const r = run(gbrain, ["takes", ...args, "--source-id", source, "--json"], { timeout: 5 * 60_000 }), j = answer(r);
  return j && !j.error && r.code === 0 ? { ok: j } : { no: j?.error ? String(j.message ?? j.error).slice(0, 200) : last(r) };
};
/** A claim's words as one cell of a table: nothing in them makes a link or a heading (gbrain escapes the bars). */
const cell = s => inert(s);

let added = 0, updated = 0, replaced = 0, removed = 0, same = 0, none = 0, waiting = 0, writes = 0, foreign = 0, absent = 0, pageless = 0, unheld = 0;
const failed = [], strangers = [];

/**
 * One take of a claim on one page, brought to what it must be. `had`: where it was (`{ page, row, claim, kind, who,
 * weight }`), `want`: what it must be now. Returns where it is after, undefined when the page holds none.
 */
function settle(page, had, want, since, from) {
  if (!want && !had) return undefined;
  if (want && had && had.claim === want.claim && had.kind === want.kind && had.who === want.who && had.weight === want.weight) { same++; return had; }
  if (writes >= MAX_WRITES) { waiting++; return had; }
  writes++;
  if (!want) {
    const r = write(["remove", page, "--row", String(had.row)]);
    // A row that replaced another cannot be removed, and a row already gone is gone: the claim keeps no take there.
    if (r.no && !/replaces row|not found/i.test(r.no)) { failed.push(`${page}#${had.row}: ${r.no}`); return had; }
    removed++;
    return undefined;
  }
  if (!had) {
    const r = write(["add", page, "--claim", cell(want.claim), "--kind", want.kind, "--who", want.who, "--weight", String(want.weight), "--since", since, "--source", from]);
    if (r.no || !Number.isInteger(r.ok.row_num)) { failed.push(`${page}: ${r.no ?? "gbrain did not say which row it wrote"}`); return undefined; }
    added++;
    return { page, row: r.ok.row_num, ...want };
  }
  if (had.claim === want.claim && had.kind === want.kind && had.who === want.who) {
    const r = write(["update", page, "--row", String(had.row), "--weight", String(want.weight)]);
    if (r.no) { failed.push(`${page}#${had.row}: ${r.no}`); return had; }
    updated++;
    return { ...had, ...want };
  }
  const r = write(["supersede", page, "--row", String(had.row), "--claim", cell(want.claim), "--kind", want.kind, "--who", want.who, "--weight", String(want.weight), "--source", from]);
  if (r.no || !Number.isInteger(r.ok.new_row)) { failed.push(`${page}#${had.row}: ${r.no ?? "gbrain did not say which row it wrote"}`); return had; }
  // gbrain dates the new row today: the take is as old as what was said.
  const dated = write(["update", page, "--row", String(r.ok.new_row), "--since", since]);
  if (dated.no) failed.push(`${page}#${r.ok.new_row}: ${dated.no}`);
  replaced++;
  return { page, row: r.ok.new_row, ...want };
}

for (const id of [...records.keys()].sort()) {
  const record = records.get(id), page = sourceSlug(record), file = join(home, "state/claims", `${id}.json`);
  if (!pages[page]) {
    // A source that has no page in the brain: its claims are kept in the memory, and said.
    const kept = readJsonOr(file, undefined), n = kept?.schema === "memory-wiki.claims/1" && Array.isArray(kept.claims) ? kept.claims.length : 0;
    if (n) { absent += n; pageless++; }
    continue;
  }
  await locked(home, () => {
    const kept = readJsonOr(file, undefined);
    if (kept?.schema !== "memory-wiki.claims/1" || !Array.isArray(kept.claims)) return;
    const claims = kept.claims.map(c => {
      const want = takeOf(c, personSlug), since = c.date ?? record.created, was = Array.isArray(c.takes) ? c.takes : [];
      // The page of the source, and the page the claim is about when the memory has one.
      const about = c.about ? pageOf(c.about)?.slug : undefined;
      const on = [page, ...(about && about !== page ? [about] : [])];
      // A take left on a page the claim no longer goes to (two names became one page) is taken away.
      const now = [...on.map(p => settle(p, was.find(t => t.page === p), want, since, page)), ...was.filter(t => !on.includes(t.page)).map(t => settle(t.page, t, undefined, since, page))].filter(Boolean);
      // Said word for word by a voice nobody named, or by a person who has no page: nobody holds it, by no guess.
      if (!want && c.basis === "stated" && c.review !== "refuted" && c.review !== "rejected") unheld++;
      if (!now.length && !was.length) { none++; return c; }
      const { takes, ...rest } = c;
      void takes;
      return now.length ? { ...rest, takes: now } : rest;
    });
    if (JSON.stringify(claims) !== JSON.stringify(kept.claims)) writeJson(file, { ...kept, claims });
    // The rows of the source's page no claim of the memory holds: written by something else than the readings.
    const ours = new Set(claims.flatMap(c => (c.takes ?? []).filter(t => t.page === page).map(t => t.row)));
    if (!ours.size) return;
    const listed = answer(run(gbrain, ["takes", page, "--source-id", source, "--json"], { timeout: 5 * 60_000 }));
    if (!Array.isArray(listed)) return;
    const others = listed.filter(t => t.active !== false && Number.isInteger(t.row_num) && !ours.has(t.row_num)).length;
    if (others) { foreign += others; strangers.push(page); }
  });
}

// What the brain proposes by itself on the pages of the memory (its own cycle): listed for the source named in the
// environment (the command reads no --source-id), only those that wait.
const offered = answer(run(gbrain, ["takes", "propose", "--limit", "5000", "--json"], { timeout: 5 * 60_000, env: { GBRAIN_SOURCE: source } }));
const proposedOn = new Set((Array.isArray(offered) ? offered : []).filter(t => t?.source_id === source && typeof t.page_slug === "string" && pages[t.page_slug]).map(t => `${t.page_slug}\n${t.id}`));
const proposed = proposedOn.size, proposedPages = new Set([...proposedOn].map(k => k.split("\n")[0])).size;

const r = { source, owner: OWNER_HOLDER, added, updated, replaced, removed, same, none, unheld, absent, pageless, waiting, foreign, proposed, strangers: strangers.slice(0, 200), failed: failed.slice(0, 200) };
finish(`in the source ${source} of the brain: ${added} takes added, ${updated} weights changed, ${replaced} written again, ${removed} removed, ${same} unchanged; ${none} claims give no take${unheld ? ` (${unheld} held by nobody)` : ""}${absent ? `; ${absent} claims of ${pageless} sources that have no page in the brain are not written` : ""}${waiting ? `; ${waiting} wait for the next run` : ""}${foreign ? `; ${foreign} takes on ${strangers.length} of these pages come from no reading` : ""}${proposed ? `; the brain proposes ${proposed} takes of its own on ${proposedPages} pages, not accepted here` : ""}${failed.length ? `; ${failed.length} refused (${failed[0]})` : ""}`, r);
