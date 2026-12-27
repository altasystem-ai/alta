// Chooses the older sources to read again. A subject moved when its page gained a moment from a source read since the
// last look (never from a source that was itself read again: one look does not start the next). For each such
// subject, the sources already read whose text holds one of its names and that gave its page nothing are marked to
// read again, the newest first, 10 at most a subject, within a quarter of what a day may read. A source is marked
// once for a subject (state/reread.json). The import then reads them, after everything that was never read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { budget, done, emit, entities, folder, locked, memoryHome, momentsOf, norm, now, readJsonOr, saveSource, sources, spaceOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.picked);
const home = memoryHome(input);

const PER_SUBJECT = 10, SHARE = 4, NO_LIMIT_CHARS = 300_000, MIN_NAME = 4, FIRST_LOOK_HOURS = 36;
const file = join(home, "state/reread.json");

const r = await locked(home, () => {
  const state = readJsonOr(file, { schema: "memory-wiki.reread/1", done: {} });
  const since = typeof state.last === "string" ? state.last : new Date(Date.now() - FIRST_LOOK_HOURS * 3_600_000).toISOString();
  const today = budget(home, input);
  let left = Math.min(today.left, Number.isFinite(today.limit) ? Math.floor(today.limit / SHARE) : NO_LIMIT_CHARS);
  // Nothing may be read today (reading stopped, never chosen, or the day's limit reached): the look is not made, so
  // the subjects that moved are still seen at the first look that may read.
  if (today.left <= 0) return { moved: 0, subjects: 0, sources: 0, waits: today.choice };

  const all = entities(home), { moments } = momentsOf(home, all);
  const records = sources(home), byId = new Map(records.map(s => [s.id, s]));
  const fresh = new Set(records.filter(s => s.state === "extracted" && !s.reread && typeof s.extracted === "string" && s.extracted >= since).map(s => s.id));
  const moved = Object.values(all).filter(e => !e.held).map(e => ({ e, gained: (moments[e.id] ?? []).filter(m => fresh.has(m.source)).length }))
    .filter(x => x.gained > 0).sort((a, b) => b.gained - a.gained || a.e.id.localeCompare(b.e.id));

  // The older sources, the newest first, each text compared as a name is.
  const older = records.filter(s => s.state === "extracted" && s.text && !fresh.has(s.id)).sort((a, b) => b.created.localeCompare(a.created) || a.id.localeCompare(b.id));
  const words = new Map();
  const textOf = s => { if (!words.has(s.id)) { let t = ""; try { t = readFileSync(join(home, s.text), "utf8"); } catch { /* a text gone: nothing to read again */ } words.set(s.id, ` ${norm(t)} `); } return words.get(s.id); };

  const chosen = new Map();
  let subjects = 0;
  for (const { e } of moved) {
    if (left <= 0) break;
    const names = [...new Set([norm(e.title), ...(e.names ?? [])])].filter(n => n.length >= MIN_NAME);
    if (!names.length) continue;
    const has = new Set((moments[e.id] ?? []).map(m => m.source)), seen = new Set(state.done[e.id] ?? []);
    let taken = 0;
    for (const s of older) {
      if (taken >= PER_SUBJECT || left <= 0) break;
      if (has.has(s.id) || seen.has(s.id)) continue;
      if (!names.some(n => textOf(s).includes(` ${n} `))) continue;
      const c = chosen.get(s.id) ?? { for: [] };
      if (!chosen.has(s.id)) left -= s.chars ?? 0;
      c.for.push(e.title);
      chosen.set(s.id, c);
      (state.done[e.id] ??= []).push(s.id);
      taken++;
    }
    if (taken) subjects++;
  }
  // Marked: the import takes a source that is not `extracted`. What was read in it stays in the memory until the new reading is kept.
  for (const [id, c] of chosen) saveSource(home, { ...byId.get(id), state: "texted", reread: { for: c.for.slice(0, 8), at: now() } });
  writeJson(file, { ...state, schema: "memory-wiki.reread/1", last: now() });
  return { moved: moved.length, subjects, sources: chosen.size };
});

let asked = { en: "", fr: "" };
if (r.sources) {
  const e = await emit("chart.memory-wiki.sources.arrived", { count: r.sources }, { space: input.space ? spaceOf(input) : undefined });
  asked = e.ok ? { en: "; the import was asked for", fr: " ; l'import a été demandé" }
    : { en: `; the import was not asked for, it reads them at its next run: ${e.error.en}`, fr: ` ; l'import n'a pas été demandé, il les lira à sa prochaine exécution : ${e.error.fr}` };
}
writeJson(join(out, "pick.json"), r);
if (r.waits) done(...(r.waits === "stop" ? ["nothing is read: reading is stopped until the owner chooses how much is read in a day", "rien n'est lu : la lecture est arrêtée tant que le propriétaire n'a pas choisi combien lire par jour"]
  : ["nothing more is read today: the limit of the day is reached", "rien de plus n'est lu aujourd'hui : la limite du jour est atteinte"]));
done(`${r.moved} subjects moved, ${r.sources} older sources to read again for ${r.subjects} of them${asked.en}`, `${r.moved} sujets ont bougé, ${r.sources} sources plus anciennes à relire pour ${r.subjects} d'entre eux${asked.fr}`);
