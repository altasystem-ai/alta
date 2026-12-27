// What the library already holds on the subject: the books noted in earlier runs, their notes, and the skill as it
// stands. The steps after read it, so a subject learned again adds to what is there.
import { cpSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { booksIn, done, folder, learnedSkill, libraryRoot, ownFolder, readJson, slugOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.known);
const topic = String(input.inputs.topic ?? "").trim();
const slug = slugOf(topic, 63);   // the skill's name (alta-skill-0.1 §1)
const root = libraryRoot();
const topicFile = join(root, "topics", slug, "topic.json");
const before = existsSync(topicFile) ? readJson(topicFile) : { books: [] };

const books = [];
folder(join(out, "notes"));
for (const b of before.books ?? []) {
  const note = join(root, "books", b.id, "notes", `${slug}.md`);
  if (!existsSync(note)) continue;
  cpSync(note, join(out, "notes", `${b.id}.md`));
  books.push(b);
}
// The skill as it stands is the machine's (the engine kept it when an earlier run ended), under the subject's name.
const skill = learnedSkill(slug);
if (skill) cpSync(skill.dir, join(out, "skill"), { recursive: true });
const inbox = existsSync(join(root, "inbox")) ? readdirSync(join(root, "inbox")).filter(f => /\.(epub|pdf|docx|txt)$/i.test(f)) : [];

// The kinds of source chosen last time are used again until others are chosen.
const KINDS = ["articles", "books", "podcasts", "videos"], prefs = join(root, "preferences.json");
const asked = (Array.isArray(input.inputs.sources) ? input.inputs.sources : []).filter(k => KINDS.includes(k));
let kept = [];
try { kept = (readJson(prefs).sources ?? []).filter(k => KINDS.includes(k)); } catch { /* none chosen yet */ }
if (asked.length) { folder(root); writeJson(prefs, { sources: asked }); }
const sources = asked.length ? asked : kept.length ? kept : ["articles", "books", "podcasts"];

// The owner's folder of books is only looked at: its files are listed by name, and stay where they are.
const own = String(input.inputs.folder ?? "").trim() ? booksIn(ownFolder(input.inputs.folder)) : { files: [], unread: [] };

writeJson(join(out, "known.json"), { topic, slug, sources, revision: skill?.revision ?? 0, books, inbox, folder: own.files, unread: own.unread });
done(...(books.length ? [`${books.length} books already noted, skill at revision ${skill?.revision ?? 0}`, `${books.length} livres déjà notés, compétence à la révision ${skill?.revision ?? 0}`] : ["nothing yet on this subject", "rien encore sur ce sujet"]));
