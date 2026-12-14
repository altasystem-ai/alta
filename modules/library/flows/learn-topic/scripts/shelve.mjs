// The run's work goes to the library, where the next run and the agents find it: each note beside its book, the
// subject's list of books, and the skill as a new revision (the earlier ones are kept). Nothing is deleted.
import { cpSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, libraryRoot, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.shelf);
const known = readJson(join(input.reads.known, "known.json"));
const { items } = readJson(join(input.reads.list, "items.json"));
const root = libraryRoot();

// The skill is what it must be before anything is written: a SKILL.md with a name and a description.
const skillDir = input.reads.skill;
const skillFile = join(skillDir, "SKILL.md");
if (!existsSync(skillFile)) fail("the skill has no SKILL.md");
const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(skillFile, "utf8"))?.[1] ?? "";
const field = name => new RegExp(`^${name}:\\s*(.+)$`, "m").exec(front)?.[1]?.trim().replace(/^["']|["']$/g, "");
if (!field("name") || !field("description")) fail("SKILL.md starts with a front matter that gives name and description");

const books = [...known.books];
for (const item of items) {
  const note = join(input.reads.notes?.[item.id] ?? "", "note.md");
  if (!existsSync(note)) continue;
  cpSync(note, join(folder(join(root, "books", item.id, "notes")), `${known.slug}.md`));
  const source = existsSync(join(input.reads.source?.[item.id] ?? "", "source.json")) ? readJson(join(input.reads.source[item.id], "source.json")) : {};
  const row = { id: item.id, title: item.title ?? item.id, author: item.author ?? "", basis: source.state === "text" ? "text" : "public", run: input.run };
  const at = books.findIndex(b => b.id === item.id);
  if (at >= 0) books[at] = row; else books.push(row);
}

const revision = (known.revision ?? 0) + 1;
const kept = folder(join(root, "skills", known.slug, "revisions", String(revision)));
cpSync(skillDir, kept, { recursive: true });
const synthesis = join(input.reads.synthesis, "synthesis.md");
if (existsSync(synthesis)) cpSync(synthesis, join(folder(join(root, "topics", known.slug)), "synthesis.md"));
const at = new Date().toISOString();
writeJson(join(kept, "revision.json"), { topic: known.topic, slug: known.slug, revision, at, run: input.run, books: books.map(b => ({ id: b.id, basis: b.basis })) });
writeJson(join(root, "topics", known.slug, "topic.json"), { topic: known.topic, slug: known.slug, revision, at, books });
writeJson(join(out, "shelf.json"), {
  topic: known.topic, slug: known.slug, revision, books: books.length, added: items.length,
  skill: kept, files: readdirSync(kept, { recursive: true }).map(String).sort(),
});
done(`skill ${field("name")} at revision ${revision}, from ${books.length} books`);
