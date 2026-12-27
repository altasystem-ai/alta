// Writes what the readings keep of each source (state/claims) in the brain of this machine (gbrain), as facts: one
// per claim, on the page the claim is about (a person, a project, an idea…) when the memory has one, on the page of
// its source otherwise. Each fact says in its own words who said it and whether it was said, understood or contested
// (`factOf`), because the words are what an agent receives. Run after the pages are written and after each reading
// (a second one, a third one, the owner's word), it writes only what changed: a new claim is remembered, a claim
// whose words, kind or standing changed replaces its fact, a claim that gives no fact any more is forgotten. Each
// claim keeps its fact (`fact: { page, id, text, kind, provenance }`): the register is the only place that knows
// which fact is which claim. Constant arguments; new facts go by 20; a run writes 400 facts at most and says what
// waits. Nothing else is touched: a fact of these pages that no claim gave (an agent's, the owner's) stays.
import { join } from "node:path";
import { brainSlug, brainSource, done, enders, entities, factOf, folder, languageOf, locked, memoryHome, nameIndex, norm, readJsonOr, run, sourceSlug, sources, spaceOf, step, tool, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.facts);
const home = memoryHome(input);
const MAX_WRITES = 400, BATCH = 20;

const finish = (en, fr, r = {}) => { writeJson(join(out, "facts.json"), r); done(en, fr); };
const gbrain = tool("gbrain");
if (!gbrain) finish("gbrain is not installed on this machine: no fact was written in its brain; the claims are kept in the memory", "gbrain n'est pas installé sur cette machine : aucun fait n'a été écrit dans son cerveau ; les affirmations sont gardées dans la mémoire");
const source = brainSource(spaceOf(input));
const inBrain = readJsonOr(join(home, "state/brain.json"), undefined);
const pages = inBrain?.schema === "memory-wiki.brain/1" && inBrain.source === source && inBrain.pages ? inBrain.pages : {};
if (!Object.keys(pages).length) finish("no page of the memory is in the brain yet: no fact was written", "aucune page de la mémoire n'est encore dans le cerveau : aucun fait n'a été écrit");
const lang = languageOf(input);

// The page a name leads to, when the memory has one in the brain: of a person (named in a fact's provenance), of
// anything a claim is about.
const all = entities(home), names = nameIndex(all);
const pageOf = name => { const e = all[names.get(norm(name))]; return e && pages[brainSlug(e)] ? { slug: brainSlug(e), kind: e.kind } : undefined; };
const personSlug = name => { const p = pageOf(name); return p?.kind === "person" ? p.slug : undefined; };

// gbrain answers JSON, then at times a word for the agent that reads it.
const answer = r => { try { return JSON.parse(r.out.split("\n[AGENT]")[0]); } catch { return undefined; } };
const last = r => ((r.err.trim() || r.out.trim()).split("\n").pop() ?? String(r.code)).slice(0, 200);
const call = (op, args) => {
  const r = run(gbrain, ["call", op, JSON.stringify({ ...args, source_id: source })], { timeout: 10 * 60_000 }), j = answer(r);
  return j && !j.error && r.code === 0 ? { ok: j } : { no: j?.error ? String(j.message ?? j.error).slice(0, 200) : last(r) };
};
/** A fact as gbrain takes it: its words, the page it is about, when it was said. */
const item = (w, since) => ({ fact: w.text, entity: w.page, kind: w.kind, provenance: w.provenance, content_origin: w.origin, valid_from: since });
/** The id gbrain gave a fact it wrote on its page, or why it is not kept. */
const final = j => /^(inserted|duplicate|superseded)$/.test(j?.status ?? "");
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
/**
 * What gbrain ended up doing with one write. An answer that is not final yet (the write is accepted and still on
 * its way) names its request: its receipt is asked again, for a minute at most, until it says what was done.
 */
const settled = j => {
  if (!j || final(j) || j.error) return j;
  const request = j.request_id ?? j.write_request?.request_id;
  if (typeof request !== "string") return j;
  for (let n = 0; n < 12; n++) {
    const r = call("get_write_request", { request_id: request });
    if (r.no) return j;
    if (final(r.ok.outcome)) return r.ok.outcome;
    if (r.ok.state !== undefined && !/^(pending|accepted|queued|running)$/.test(r.ok.state)) return r.ok.outcome ?? j;
    pause(Math.min(Math.max(Number(r.ok.retry_after_ms) || 2000, 500), 5000));
  }
  return j;
};
const idOf = j => (!j || !final(j) ? j?.message ?? j?.error ?? (j?.status ? `gbrain answered "${String(j.status).slice(0, 40)}", not that it kept the fact` : "gbrain did not say it kept the fact") : j.write_through?.written === false && j.status !== "duplicate" ? "the page of the fact is not in the brain" : String(j.id ?? "") || "gbrain did not say which fact it wrote");
const kept = id => /^[0-9]+$/.test(id);

let added = 0, replaced = 0, forgotten = 0, same = 0, none = 0, unheld = 0, absent = 0, pageless = 0, waiting = 0, writes = 0;
const failed = [];
const records = new Map(sources(home).map(s => [s.id, s]));
// The claims that end another one: an ended claim is told as what was said before, while the one that ended it holds.
const ending = enders(home);
const forget = had => {
  const r = call("forget_fact", { id: Number(had.id) });
  // A fact already gone is gone: the claim keeps none.
  if (r.no && !/not found|already|expired/i.test(r.no)) { failed.push(`${had.page}#${had.id}: ${r.no}`); return false; }
  return true;
};

for (const id of [...records.keys()].sort()) {
  const record = records.get(id), page = sourceSlug(record), file = join(home, "state/claims", `${id}.json`);
  if (!pages[page]) {
    // A source that has no page in the brain: its claims are kept in the memory, and said.
    const k = readJsonOr(file, undefined), n = k?.schema === "memory-wiki.claims/1" && Array.isArray(k.claims) ? k.claims.length : 0;
    if (n) { absent += n; pageless++; }
    continue;
  }
  await locked(home, () => {
    const k = readJsonOr(file, undefined);
    if (k?.schema !== "memory-wiki.claims/1" || !Array.isArray(k.claims)) return;
    const fresh = [];
    const claims = k.claims.map((c, i) => {
      const f = factOf(c, page, personSlug, lang, c.ended ? ending.get(c.ended.by) : undefined), since = c.date ?? record.created, had = c.fact;
      // On the page the claim is about when the memory has one, on the page of its source otherwise.
      const want = f ? { page: (c.about ? pageOf(c.about)?.slug : undefined) ?? page, ...f } : undefined;
      // Said word for word by a voice nobody named: nobody holds it, by no guess.
      if (!want && c.basis === "stated" && c.review !== "refuted" && c.review !== "rejected") unheld++;
      if (!want && !had) { none++; return c; }
      if (want && had && had.page === want.page && had.text === want.text && had.kind === want.kind && had.provenance === want.provenance) { same++; return c; }
      if (writes >= MAX_WRITES) { waiting++; return c; }
      writes++;
      const { fact, ...rest } = c;
      void fact;
      if (!want) { if (!forget(had)) return c; forgotten++; return rest; }
      if (!had) { fresh.push({ i, want, since }); return c; }
      // The same page: the new fact takes the place of the old one. Another page: the old one is forgotten there.
      if (had.page !== want.page) { if (!forget(had)) return c; forgotten++; fresh.push({ i, want, since }); return rest; }
      const r = call("remember", { ...item(want, since), replaces: String(had.id) }), fid = r.no ?? idOf(settled(r.ok.write_request ?? r.ok));
      if (!kept(fid)) { failed.push(`${want.page}#${had.id}: ${fid}`); return c; }
      replaced++;
      return { ...rest, fact: { page: want.page, id: fid, text: want.text, kind: want.kind, provenance: want.provenance } };
    });
    // The new facts, by 20: gbrain answers each one by its place in what was sent.
    for (let at = 0; at < fresh.length; at += BATCH) {
      const part = fresh.slice(at, at + BATCH), r = call("remember", { items: part.map(x => item(x.want, x.since)) });
      const said = r.ok && Array.isArray(r.ok.items) ? r.ok.items : [];
      part.forEach((x, n) => {
        // By its place in what was sent: the index gbrain gives, or its place in the answer when it gives none.
        const fid = r.no ?? idOf(settled(said.find(a => a.index === n) ?? (said.some(a => Number.isInteger(a?.index)) ? undefined : said[n])));
        if (!kept(fid)) { failed.push(`${x.want.page}: ${fid}`); return; }
        added++;
        const { want } = x;
        claims[x.i] = { ...claims[x.i], fact: { page: want.page, id: fid, text: want.text, kind: want.kind, provenance: want.provenance } };
      });
    }
    if (JSON.stringify(claims) !== JSON.stringify(k.claims)) writeJson(file, { ...k, claims });
  });
}

const r = { source, added, replaced, forgotten, same, none, unheld, absent, pageless, waiting, failed: failed.slice(0, 200) };
finish(`in the source ${source} of the brain: ${added} facts added, ${replaced} written again, ${forgotten} forgotten, ${same} unchanged; ${none} claims give no fact${unheld ? ` (${unheld} said by a voice nobody named)` : ""}${absent ? `; ${absent} claims of ${pageless} sources that have no page in the brain are not written` : ""}${waiting ? `; ${waiting} wait for the next run` : ""}${failed.length ? `; ${failed.length} refused (${failed[0]})` : ""}`,
  `dans la source ${source} du cerveau : ${added} faits ajoutés, ${replaced} réécrits, ${forgotten} oubliés, ${same} inchangés ; ${none} affirmations ne donnent aucun fait${unheld ? ` (${unheld} dites par une voix que personne n'a nommée)` : ""}${absent ? ` ; ${absent} affirmations de ${pageless} sources sans page dans le cerveau ne sont pas écrites` : ""}${waiting ? ` ; ${waiting} attendent la prochaine exécution` : ""}${failed.length ? ` ; ${failed.length} refusés (${failed[0]})` : ""}`, r);
