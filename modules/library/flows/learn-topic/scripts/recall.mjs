// What the library already holds on the subject: the books noted in earlier runs, their notes, and the skill as it
// stands. The steps after read it, so a subject learned again adds to what is there.
import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { done, folder, libraryRoot, readJson, slugOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.known);
const topic = String(input.inputs.topic ?? "").trim();
const slug = slugOf(topic);
const root = libraryRoot();
const topicFile = join(root, "topics", slug, "topic.json");
const before = existsSync(topicFile) ? readJson(topicFile) : { books: [], revision: 0 };

const books = [];
folder(join(out, "notes"));
for (const b of before.books ?? []) {
  const note = join(root, "books", b.id, "notes", `${slug}.md`);
  if (!existsSync(note)) continue;
  cpSync(note, join(out, "notes", `${b.id}.md`));
  books.push(b);
}
const current = join(root, "skills", slug, "revisions", String(before.revision ?? 0));
const hasSkill = (before.revision ?? 0) > 0 && existsSync(join(current, "SKILL.md"));
if (hasSkill) cpSync(current, join(out, "skill"), { recursive: true });
const inbox = existsSync(join(root, "inbox")) ? readdirSync(join(root, "inbox")).filter(f => /\.(epub|pdf|txt)$/i.test(f)) : [];

writeJson(join(out, "known.json"), { topic, slug, revision: hasSkill ? before.revision : 0, books, inbox });
done(books.length ? `${books.length} books already noted, skill at revision ${hasSkill ? before.revision : 0}` : "nothing yet on this subject");
