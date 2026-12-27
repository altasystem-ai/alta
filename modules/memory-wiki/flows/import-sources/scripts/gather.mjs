// Keeps what the agents read: each source's reading is checked and kept in the memory (state/extractions/), the text
// an agent read on a photo becomes that photo's text in the archive, and the source is marked as read. Then the names
// the memory does not know yet are listed for the next step, the most spoken-of first, with the names that look alike.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BRIEF_VERSION, budget, OWNED_KINDS, addedClaims, addedMentions, toldAbout, focusOf, done, entities, extraction, extractionProblems, keptClaims, turnOfQuote, turnsOfSource, folder, line, locked, markdown, memoryHome, ownerVoices, momentsOf, norm, now, questions, readJsonOr, rules, saveSource, sources, spend, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.mentions);
const home = memoryHome(input);
const lotsDir = input.reads.lots, read = input.reads.extracted ?? {};

/**
 * Whose a project or a book is, as the reader says the source says it (`whose`), kept as the scripts can check it: the
 * owner's only when the mention quotes the owner's own turn; a person's with the name given, unless that name is a
 * label of the owner's own voice (`own`, normalized); else not known.
 */
const whose = (m, turn, own) => {
  if (!OWNED_KINDS.includes(m.kind)) return {};
  // The owner under the name of their own voice is the owner, not another person: proven or not known, as above.
  if (m.whose === "owner" || (m.whose === "person" && own.includes(norm(m.person)))) return { whose: turn?.speaker === "owner" ? "owner" : "unknown" };
  if (m.whose === "person" && line(m.person, 80)) return { whose: "person", person: line(m.person, 80) };
  return { whose: "unknown" };
};

const { kept, refused, unquoted, claimed } = await locked(home, () => {
  const records = new Map(sources(home).map(s => [s.id, s]));
  // The voice of a recording the owner said is theirs: { "<source id>": { "owner": "<voice as written>" }, "*": { "owner": ["<a name the owner gave their own voice, in every recording>"] } }.
  const voices = readJsonOr(join(home, "state/voices.json"), {});
  let kept = 0, unquoted = 0, claimed = 0, readChars = 0;
  const refused = [];
  // A long source is read in parts, maybe in several lots: its reading is kept once every part was read.
  const readings = new Map();
  for (const [lot, dir] of Object.entries(read)) {
    const listed = new Map((readJsonOr(join(lotsDir, lot, "lot.json"), { sources: [] }).sources ?? []).map(s => [s.id, s]));
    const x = readJsonOr(join(dir, "extract.json"), undefined);
    if (!Array.isArray(x?.sources)) { refused.push(`${lot}: extract.json holds no list of sources`); continue; }
    for (const s of x.sources) {
      const entry = listed.get(s?.id), record = entry && records.get(entry.of ?? entry.id);
      if (!record) { refused.push(`${lot}: ${line(s?.id, 40)} is not a source of this lot`); continue; }
      const problems = extractionProblems(s);
      if (problems.length) { refused.push(`${s.id}: ${problems[0]}`); continue; }
      const r = readings.get(record.id) ?? { parts: new Map(), total: entry.parts ?? 1 };
      r.parts.set(entry.part ?? 1, { s, dir, model: line(x.reader?.model, 80) });
      readings.set(record.id, r);
    }
  }
  for (const [id, r] of readings) {
    const record = records.get(id);
    if (r.parts.size < r.total) { refused.push(`${id}: ${r.parts.size} of its ${r.total} parts were read, it waits for the next run`); continue; }
    const parts = [...r.parts].sort((a, b) => a[0] - b[0]).map(p => p[1]), first = parts[0].s;
    if (record.kind === "photo") {
      const t = join(parts[0].dir, "transcripts", `${first.id}.md`);
      const text = existsSync(t) ? readFileSync(t, "utf8").trim() : "";
      if (!text) { refused.push(`${id}: the text of the photo was not written`); continue; }
      record.text = record.file.replace(/\.[^.]+$/, ".md");
      record.transcriber = "agent";
      record.chars = text.length;
      writeText(join(home, record.text), markdown({ title: record.title, type: "source", source: "photo", date: first.date ?? record.created, id: record.id }, `# ${record.title}\n\n${text}`));
    }
    // Whose words a text is: the voice the owner named in a recording; a photo of a page, or a note the import was told the owner wrote.
    const turns = turnsOfSource(home, record, voices);
    const own = ownerVoices(record, voices).map(norm);
    const date = parts.map(p => p.s.date).find(Boolean);
    // A day the source itself states is better than the day its file changed.
    if (date && record.dated === "file") { record.said = date; }
    // A source read before (read again for a subject, or a conversation that went on): what was kept of it stays, with
    // what a second reading and the owner said of it, and the new reading adds to it.
    const before = extraction(home, id), again = before && record.reread;
    // Of a source read again for some subjects, only what it says of them counts.
    const said = again ? focusOf(record.reread.for, { mentions: parts.flatMap(p => p.s.mentions), claims: parts.flatMap(p => p.s.claims ?? []) })
      : { mentions: parts.flatMap(p => p.s.mentions), claims: parts.flatMap(p => p.s.claims ?? []) };
    const read = said.mentions.map(m => {
        // A quote is kept only when its words are in the source, in a turn that is not an assistant's; it carries who says it.
        const turn = m.quote?.trim() ? turnOfQuote(turns, m.quote, ["owner", "unknown"]) : undefined;
        if (m.quote?.trim() && !turn) unquoted++;
        return { name: line(m.name, 80), kind: m.kind, said: line(m.said, 400), ...(turn ? { quote: line(m.quote, 300), speaker: turn.speaker, ...(turn.voice ? { voice: line(turn.voice, 40) } : {}) } : {}), ...(m.date ? { date: m.date } : {}), ...whose(m, turn, own) };
      });
    const mentions = before ? addedMentions(before.mentions, read) : read;
    writeJson(join(home, "state/extractions", `${id}.json`), { schema: "memory-wiki.extraction/1", id, summary: again ? before.summary : line(parts.map(p => p.s.summary).join(" "), parts.length > 1 ? 1500 : 600), ...(before?.date ?? date ? { date: before?.date ?? date } : {}),
      mentions, at: now() });
    // The claims of the reading, each with its origin as the scripts could check it (memory-wiki.claim/1).
    const reader = { model: parts[0].model || "unknown", brief: BRIEF_VERSION };
    // Of a source read again, a claim is added only with words of the source: one with no quote found says again, in
    // other words, what was understood before.
    const found = keptClaims(id, turns, said.claims, reader).filter(c => !before || c.quote);
    const kept0 = before ? readJsonOr(join(home, "state/claims", `${id}.json`), undefined) : undefined;
    // Read again: every claim kept stays as it is, with what a second reading and the owner said of it; what is new
    // about the subjects is added, never what says a kept claim again.
    const old = kept0?.schema === "memory-wiki.claims/1" && Array.isArray(kept0.claims) ? kept0.claims : undefined;
    const list = old ? [...toldAbout(old, found), ...addedClaims(old, found)] : found;
    writeJson(join(home, "state/claims", `${id}.json`), { ...(old ? kept0 : { schema: "memory-wiki.claims/1", source: id, reader }), claims: list, at: now() });
    claimed += old ? list.length - old.length : list.length;
    record.state = "extracted";
    record.extracted = now();
    saveSource(home, record);
    kept++;
    readChars += record.kind === "photo" ? 2_000 : record.chars ?? 0;
  }
  // What today read, for the limit of the day (the import and the nightly look share it).
  if (readChars) spend(home, readChars);
  return { kept, refused, unquoted, claimed };
});

// The names nobody placed yet. A name a question already asks about waits for its answer and is not listed again.
const all = entities(home), { unknown } = momentsOf(home, all);
const asked = new Set(questions(home).flatMap(q => q.names ?? []));
const names = [...unknown].filter(([n]) => !asked.has(n)).map(([n, list]) => {
  const spell = new Map(), kinds = new Map();
  for (const m of list) { spell.set(m.name, (spell.get(m.name) ?? 0) + 1); kinds.set(m.as, (kinds.get(m.as) ?? 0) + 1); }
  const dates = list.map(m => m.date).sort();
  const top = map => [...map].sort((a, b) => b[1] - a[1])[0][0];
  return { key: n, name: top(spell), kind: top(kinds), count: list.length, first: dates[0], last: dates.at(-1),
    samples: [list[0], list[Math.floor(list.length / 2)], list.at(-1)].filter((m, i, a) => a.indexOf(m) === i).map(m => ({ source: m.source, date: m.date, said: line(m.said, 200) })),
    sources: list.length <= 60 ? list.map(m => ({ source: m.source, date: m.date, said: line(m.said, 120) })) : undefined };
}).sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));

/** Two names look alike: one holds the other as whole words, or they differ by a letter or two. */
const alike = (a, b) => {
  if (a === b) return false;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  if (s.length >= 4 && ` ${l} `.includes(` ${s} `)) return true;
  if (Math.abs(a.length - b.length) > 2 || s.length < 5) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length] <= 2;
};
const shown = names.slice(0, 300);
const knownNames = Object.values(all).flatMap(e => (e.names ?? []).map(n => [n, e]));
const similar = [];
for (let i = 0; i < shown.length && similar.length < 200; i++) {
  const others = shown.slice(i + 1).filter(o => alike(shown[i].key, o.key)).map(o => o.name);
  const known = knownNames.filter(([n]) => alike(shown[i].key, n)).map(([, e]) => ({ id: e.id, title: e.title }));
  if (others.length || known.length) similar.push({ name: shown[i].name, ...(others.length ? { names: others.slice(0, 8) } : {}), ...(known.length ? { known: known.slice(0, 4) } : {}) });
}

writeJson(join(out, "names.json"), { names: shown, similar, more: names.length - shown.length });
writeJson(join(out, "known.json"), { known: Object.values(all).map(e => ({ id: e.id, title: e.title, kind: e.kind, about: e.about ?? "" })).slice(0, 600) });
writeJson(join(out, "rules.json"), { rules: rules(home).map(r => ({ kind: r.kind, statement: r.statement, decision: r.decision, ...(r.comment ? { comment: r.comment } : {}) })) });
writeJson(join(out, "gather.json"), { kept, refused: refused.slice(0, 200), unquoted, claims: claimed, names: names.length, left: Object.keys(input.left ?? {}) });
// Every unknown name by its key, for the next script: the agent places the first 300, the script the others.
// The agent that groups the names is asked only when there are names to place and reading is not stopped.
writeJson(join(out, "items.json"), { items: names.length && budget(home).choice !== "stop" ? [{ id: "names", title: `${names.length} new names`, file: "names.json" }] : [] });
writeJson(join(out, "all-names.json"), { names: names.map(({ key, name, kind, count }) => ({ key, name, kind, count })) });
done(`${kept} sources read${refused.length ? `, ${refused.length} readings refused` : ""}${unquoted ? `, ${unquoted} quotes not in their source left out` : ""}, ${claimed} claims kept with their origin, ${names.length} new names`, `${kept} sources lues${refused.length ? `, ${refused.length} lectures refusées` : ""}${unquoted ? `, ${unquoted} citations absentes de leur source laissées de côté` : ""}, ${claimed} affirmations gardées avec leur origine, ${names.length} nouveaux noms`);
// `norm` is how a name is compared everywhere in this chart.
void norm;
