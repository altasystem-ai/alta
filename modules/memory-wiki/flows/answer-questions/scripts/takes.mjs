// Writes what the readings keep of each source (state/claims) in the brain of this machine (gbrain), as the takes of
// that source's page: who holds each one, how firmly. Run after a page is written and after each reading (a second
// one, a third one, the owner's word), it writes only what changed: a new claim is added, a claim whose weight alone
// changed is updated, a claim said otherwise or held by someone else is struck and written again, a claim that gives
// no take any more is removed. Each claim keeps where its take is (`take: { page, row, … }`). Constant arguments,
// one command per take; a run writes 400 takes at most and says what waits. The readings are the only way a claim of
// a source enters the brain: a take of a source's page that no claim of the memory wrote (the brain's own background
// work, an agent) is counted and said, never removed.
import { join } from "node:path";
import { OWNER_HOLDER, brainSlug, brainSource, done, entities, folder, inert, locked, memoryHome, norm, readJsonOr, run, sourceSlug, sources, spaceOf, step, takeOf, tool, writeJson } from "./lib.mjs";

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

// A person the memory has a page for, by any of their names.
const people = new Map();
for (const e of Object.values(entities(home))) if (e.kind === "person" && pages[brainSlug(e)]) for (const n of [e.title, ...(e.names ?? [])]) people.set(norm(n), brainSlug(e));
const personSlug = name => people.get(norm(name));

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

let added = 0, updated = 0, replaced = 0, removed = 0, same = 0, none = 0, waiting = 0, writes = 0, foreign = 0;
const strangers = [];
const failed = [];
for (const id of [...records.keys()].sort()) {
  const record = records.get(id), page = sourceSlug(record), file = join(home, "state/claims", `${id}.json`);
  if (!pages[page]) continue;
  await locked(home, () => {
    const kept = readJsonOr(file, undefined);
    if (kept?.schema !== "memory-wiki.claims/1" || !Array.isArray(kept.claims)) return;
    let changed = false;
    const claims = kept.claims.map(c => {
      const want = takeOf(c, personSlug), had = c.take?.page === page ? c.take : undefined;
      const since = c.date ?? record.created;
      if (!want && !had) { none++; return c; }
      if (want && had && had.claim === want.claim && had.kind === want.kind && had.who === want.who && had.weight === want.weight) { same++; return c; }
      if (writes >= MAX_WRITES) { waiting++; return c; }
      writes++;
      const { take, ...rest } = c;
      void take;
      if (!want) {
        const r = write(["remove", page, "--row", String(had.row)]);
        // A row that replaced another cannot be removed, and a row already gone is gone: the claim keeps no take.
        if (r.no && !/replaces row|not found/i.test(r.no)) { failed.push(`${page}#${had.row}: ${r.no}`); return c; }
        removed++; changed = true;
        return rest;
      }
      if (!had) {
        const r = write(["add", page, "--claim", cell(want.claim), "--kind", want.kind, "--who", want.who, "--weight", String(want.weight), "--since", since, "--source", page]);
        if (r.no || !Number.isInteger(r.ok.row_num)) { failed.push(`${page}: ${r.no ?? "gbrain did not say which row it wrote"}`); return c; }
        added++; changed = true;
        return { ...rest, take: { page, row: r.ok.row_num, ...want } };
      }
      if (had.claim === want.claim && had.kind === want.kind && had.who === want.who) {
        const r = write(["update", page, "--row", String(had.row), "--weight", String(want.weight)]);
        if (r.no) { failed.push(`${page}#${had.row}: ${r.no}`); return c; }
        updated++; changed = true;
        return { ...rest, take: { ...had, ...want } };
      }
      const r = write(["supersede", page, "--row", String(had.row), "--claim", cell(want.claim), "--kind", want.kind, "--who", want.who, "--weight", String(want.weight), "--source", page]);
      if (r.no || !Number.isInteger(r.ok.new_row)) { failed.push(`${page}#${had.row}: ${r.no ?? "gbrain did not say which row it wrote"}`); return c; }
      // gbrain dates the new row today: the take is as old as what was said.
      const dated = write(["update", page, "--row", String(r.ok.new_row), "--since", since]);
      if (dated.no) failed.push(`${page}#${r.ok.new_row}: ${dated.no}`);
      replaced++; changed = true;
      return { ...rest, take: { page, row: r.ok.new_row, ...want } };
    });
    if (changed) writeJson(file, { ...kept, claims });
    // The rows of this page no claim of the memory holds: written by something else than the readings.
    if (!claims.some(c => c.take?.page === page)) return;
    const listed = answer(run(gbrain, ["takes", page, "--source-id", source, "--json"], { timeout: 5 * 60_000 }));
    if (!Array.isArray(listed)) return;
    const ours = new Set(claims.filter(c => c.take?.page === page).map(c => c.take.row));
    const others = listed.filter(t => t.active !== false && Number.isInteger(t.row_num) && !ours.has(t.row_num)).length;
    if (others) { foreign += others; strangers.push(page); }
  });
}

const r = { source, owner: OWNER_HOLDER, added, updated, replaced, removed, same, none, waiting, foreign, strangers: strangers.slice(0, 200), failed: failed.slice(0, 200) };
finish(`in the source ${source} of the brain: ${added} takes added, ${updated} weights changed, ${replaced} written again, ${removed} removed, ${same} unchanged; ${none} claims give no take${waiting ? `; ${waiting} wait for the next run` : ""}${foreign ? `; ${foreign} takes on ${strangers.length} of these pages come from no reading` : ""}${failed.length ? `; ${failed.length} refused (${failed[0]})` : ""}`, r);
