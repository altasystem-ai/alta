// Keeps what the agents read: each source's reading is checked and kept in the memory (state/extractions/), the text
// an agent read on a photo becomes that photo's text in the archive, and the source is marked as read. Then the names
// the memory does not know yet are listed for the next step, the most spoken-of first, with the names that look alike.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { done, entities, extractionProblems, folder, line, locked, markdown, memoryHome, momentsOf, norm, now, questions, readJsonOr, rules, saveSource, sources, step, writeJson, writeText } from "./lib.mjs";

const input = step();
const out = folder(input.writes.mentions);
const home = memoryHome(input);
const lotsDir = input.reads.lots, read = input.reads.extracted ?? {};

/** The words of a source that may be quoted as the owner's: the whole text, and in a conversation only what the owner wrote. */
function ownWords(kind, text) {
  if (kind !== "chatgpt" && kind !== "claude") return norm(text.replace(/^\[\d{2,}:\d{2}\] (Voice \d+: )?/gm, ""));
  let mine = false;
  return norm(text.split("\n").filter(l => { const who = /^\*\*(Me|ChatGPT|Claude):\*\* /.exec(l); if (who) mine = who[1] === "Me"; return mine && !/^## \d{4}-\d{2}-\d{2}$/.test(l); }).map(l => l.replace(/^\*\*Me:\*\* /, "")).join("\n"));
}
/** A quote is kept only when its words are in the source, in that order; an ellipsis may join two passages. */
const isQuote = (quote, words) => { const parts = quote.split(/…|\.{3}/).map(norm).filter(Boolean); return parts.length > 0 && parts.every(p => ` ${words} `.includes(` ${p} `)); };

const { kept, refused, unquoted } = await locked(home, () => {
  const records = new Map(sources(home).map(s => [s.id, s]));
  let kept = 0, unquoted = 0;
  const refused = [];
  for (const [lot, dir] of Object.entries(read)) {
    const asked = new Set((readJsonOr(join(lotsDir, lot, "lot.json"), { sources: [] }).sources ?? []).map(s => s.id));
    const x = readJsonOr(join(dir, "extract.json"), undefined);
    if (!Array.isArray(x?.sources)) { refused.push(`${lot}: extract.json holds no list of sources`); continue; }
    for (const s of x.sources) {
      const record = records.get(s?.id);
      if (!record || !asked.has(s.id)) { refused.push(`${lot}: ${line(s?.id, 40)} is not a source of this lot`); continue; }
      const problems = extractionProblems(s);
      if (problems.length) { refused.push(`${s.id}: ${problems[0]}`); continue; }
      if (record.kind === "photo") {
        const t = join(dir, "transcripts", `${s.id}.md`);
        const text = existsSync(t) ? readFileSync(t, "utf8").trim() : "";
        if (!text) { refused.push(`${s.id}: the text of the photo was not written`); continue; }
        record.text = record.file.replace(/\.[^.]+$/, ".md");
        record.transcriber = "agent";
        record.chars = text.length;
        writeText(join(home, record.text), markdown({ title: record.title, type: "source", source: "photo", date: s.date ?? record.created, id: record.id }, `# ${record.title}\n\n${text}`));
      }
      const words = ownWords(record.kind, readFileSync(join(home, record.text), "utf8"));
      // A day the source itself states is better than the day its file changed.
      if (s.date && record.dated === "file") { record.said = s.date; }
      writeJson(join(home, "state/extractions", `${s.id}.json`), { schema: "memory-wiki.extraction/1", id: s.id, summary: line(s.summary, 600), ...(s.date ? { date: s.date } : {}),
        mentions: s.mentions.map(m => {
          const quoted = m.quote?.trim() && isQuote(m.quote, words);
          if (m.quote?.trim() && !quoted) unquoted++;
          return { name: line(m.name, 80), kind: m.kind, said: line(m.said, 400), ...(quoted ? { quote: line(m.quote, 300) } : {}), ...(m.date ? { date: m.date } : {}) };
        }), at: now() });
      record.state = "extracted";
      record.extracted = now();
      saveSource(home, record);
      kept++;
    }
  }
  return { kept, refused, unquoted };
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
writeJson(join(out, "gather.json"), { kept, refused: refused.slice(0, 200), unquoted, names: names.length, left: Object.keys(input.left ?? {}) });
// Every unknown name by its key, for the next script: the agent places the first 300, the script the others.
writeJson(join(out, "all-names.json"), { names: names.map(({ key, name, kind, count }) => ({ key, name, kind, count })) });
done(`${kept} sources read${refused.length ? `, ${refused.length} readings refused` : ""}${unquoted ? `, ${unquoted} quotes not in their source left out` : ""}, ${names.length} new names`);
// `norm` is how a name is compared everywhere in this chart.
void norm;
