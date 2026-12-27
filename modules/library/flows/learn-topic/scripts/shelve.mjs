// The run's work goes to the library, where the next run and the agents find it: each note beside its book, the
// subject's list of books and its map. The skill itself is not kept here: the flow names it in `skills`, so the
// engine keeps it in the machine's store of skills, as a new revision, when the run ends. Nothing is deleted.
import { cpSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, folder, libraryRoot, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.shelf);
const known = readJson(join(input.reads.known, "known.json"));
const { items } = readJson(join(input.reads.list, "items.json"));
const root = libraryRoot();

// The skill is what it must be before anything is written: a SKILL.md with a name (the subject's) and a description.
const skillDir = input.reads.skill;
const skillFile = join(skillDir, "SKILL.md");
if (!existsSync(skillFile)) fail("the skill has no SKILL.md", "la compétence n'a pas de SKILL.md");
const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(skillFile, "utf8"))?.[1] ?? "";
const field = name => new RegExp(`^${name}:\\s*(.+)$`, "m").exec(front)?.[1]?.trim().replace(/^["']|["']$/g, "");
if (!field("name") || !field("description")) fail("SKILL.md starts with a front matter that gives name and description", "SKILL.md commence par un en-tête qui donne name et description");
if (field("name") !== known.slug) fail(`the skill's name is the subject's: ${known.slug} (SKILL.md says ${field("name")})`, `la compétence porte le nom du sujet : ${known.slug} (SKILL.md dit ${field("name")})`);

const books = [...known.books];
const left = Object.entries(input.left ?? {}).map(([id, why]) => ({ id, why }));   // the sources whose steps failed
let added = 0;
for (const item of items) {
  const note = join(input.reads.notes?.[item.id] ?? "", "note.md");
  if (!existsSync(note)) continue;
  cpSync(note, join(folder(join(root, "books", item.id, "notes")), `${known.slug}.md`));
  const source = existsSync(join(input.reads.source?.[item.id] ?? "", "source.json")) ? readJson(join(input.reads.source[item.id], "source.json")) : {};
  // What was read is what the checked note says, never more than what the source allows.
  const said = /^basis:\s*(text|page|public)\s*$/m.exec(readFileSync(note, "utf8"))?.[1];
  const basis = said && said === source.state ? said : "public";
  const row = { id: item.id, title: item.title ?? item.id, author: item.author ?? "", basis, ...(source.url ? { url: source.url, by: source.by } : {}), run: input.run };
  added++;
  const at = books.findIndex(b => b.id === item.id);
  if (at >= 0) books[at] = row; else books.push(row);
}

const synthesis = join(input.reads.synthesis, "synthesis.md");
if (existsSync(synthesis)) cpSync(synthesis, join(folder(join(root, "topics", known.slug)), "synthesis.md"));
const at = new Date().toISOString();
writeJson(join(root, "topics", known.slug, "topic.json"), { topic: known.topic, slug: known.slug, at, books });
writeJson(join(out, "shelf.json"), { topic: known.topic, slug: known.slug, skill: field("name"), books: books.length, added, ...(left.length ? { left } : {}) });
done(`${books.length} sources noted on ${known.topic}${left.length ? `, ${left.length} not read (their steps failed)` : ""}; the skill ${field("name")} goes to the machine's skills`, `${books.length} sources notées sur ${known.topic}${left.length ? `, ${left.length} non lues (leurs étapes ont échoué)` : ""} ; la compétence ${field("name")} rejoint celles de la machine`);
