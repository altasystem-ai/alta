// The store of the skills made on this machine (docs/standards/alta-skill-0.1.md, RFC 0025):
//
//   ~/.local/share/alta/skills/<slug>/skill.json            alta.skill/0.1: its revisions, the one in use, who has it
//   ~/.local/share/alta/skills/<slug>/revisions/<n>/        the skill folder of revision n (SKILL.md and its text files)
//
// A folder is checked by the pure rules (core/skills/store.ts) before it is copied, and a revision is never changed
// or deleted here. Everything is read and written at once: both flow engines call `keepSkill` when a run ends.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";

const S = await core("skills/store.ts");
export { S };

export const skillsRoot = () => join(HOME, ".local/share/alta/skills");
const folderOf = slug => join(skillsRoot(), slug);
const docFile = slug => join(folderOf(slug), "skill.json");
/** The folder of a revision of a skill, whether it is there or not; null for a malformed name. */
export const revisionDir = (slug, n) => (S.SKILL_SLUG.test(String(slug)) && Number.isInteger(n) && n > 0 ? join(folderOf(slug), "revisions", String(n)) : null);

/** Every file and folder under `dir`, as the pure rules read them. */
export function entriesOf(dir) {
  const out = [];
  const walk = (d, rel) => {
    for (const name of readdirSync(d).sort()) {
      if (out.length > S.MAX_SKILL_FILES * 4) return;
      const at = join(d, name), path = rel ? `${rel}/${name}` : name;
      const st = lstatSync(at);
      const kind = st.isSymbolicLink() ? "link" : st.isDirectory() ? "dir" : st.isFile() ? "file" : "other";
      out.push({ path, bytes: kind === "file" ? st.size : 0, kind });
      if (kind === "dir") walk(at, path);
    }
  };
  walk(dir, "");
  return out;
}

/** What a folder holds, as one text: two folders with the same files have the same. */
function digestOf(dir) {
  const h = createHash("sha256");
  for (const e of entriesOf(dir)) if (e.kind === "file") h.update(`${e.path}\0${e.bytes}\0`).update(readFileSync(join(dir, e.path)));
  return h.digest("hex");
}

/** The document of a skill of the store; null when there is none or it is not one. */
export function readSkill(slug) {
  if (!S.SKILL_SLUG.test(String(slug))) return null;
  try {
    const doc = JSON.parse(readFileSync(docFile(slug), "utf8"));
    return S.skillDocProblems(doc).length || doc.slug !== slug ? null : doc;
  } catch { return null; }
}

/** The skills of the store, by name. */
export function listSkills() {
  let names;
  try { names = readdirSync(skillsRoot()).sort(); } catch { return []; }
  return names.map(readSkill).filter(Boolean);
}

function writeDoc(doc) {
  const file = docFile(doc.slug), tmp = `${file}.${process.pid}.tmp`;
  mkdirSync(folderOf(doc.slug), { recursive: true, mode: 0o700 });
  writeFileSync(tmp, JSON.stringify(doc, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
  return doc;
}

/**
 * Keeps the skill folder `from` as a new revision: { ok: true, slug, revision, added } or { ok: false, error }. The
 * skill's name is the `name` of its SKILL.md. The same run never adds two revisions (`added: false` the second time).
 * A skill an agent learned (`runtime`, `agent`) is not kept twice with the same files: the revision that holds them
 * is the one it reads.
 * @param {string} from
 * @param {{ flow?: string, run?: string, runtime?: string, agent?: string, space?: string, at?: string }} [opts]
 */
export function keepSkill(from, { at = new Date().toISOString(), ...by } = {}) {
  const learned = by.runtime !== undefined;
  let entries, text;
  try {
    if (!lstatSync(from).isDirectory()) return { ok: false, error: "not a folder" };
    entries = entriesOf(from);
    text = existsSync(join(from, S.SKILL_FILE)) && lstatSync(join(from, S.SKILL_FILE)).isFile() ? readFileSync(join(from, S.SKILL_FILE), "utf8") : undefined;
  } catch { return { ok: false, error: "no skill folder" }; }
  const problems = S.skillFolderProblems(entries, text, { learned });
  if (problems.length) return { ok: false, error: problems.slice(0, 3).join("; ") };
  const { name: slug, description } = S.skillFront(text);
  if (existsSync(docFile(slug)) && !readSkill(slug)) return { ok: false, error: `the store's ${slug}/skill.json is not readable: nothing was changed` };
  const before = readSkill(slug);
  if (learned && before) {
    const digest = digestOf(from);
    const same = before.revisions.findLast(r => r.space === by.space && (() => { try { return digestOf(revisionDir(slug, r.n)) === digest; } catch { return false; } })());
    if (same) {
      if (before.current !== same.n) writeDoc(S.backTo(before, same.n));
      return { ok: true, slug, revision: same.n, added: false };
    }
  }
  const { doc, n, added } = S.withRevision(before, slug, description, { at, ...by });
  if (!added) return { ok: true, slug, revision: n, added: false };
  const to = revisionDir(slug, n), tmp = `${to}.${process.pid}.tmp`;
  mkdirSync(join(folderOf(slug), "revisions"), { recursive: true, mode: 0o700 });
  rmSync(tmp, { recursive: true, force: true });
  cpSync(from, tmp, { recursive: true, dereference: false });
  rmSync(to, { recursive: true, force: true });   // a folder left by a write that never reached skill.json
  renameSync(tmp, to);
  writeDoc(doc);
  return { ok: true, slug, revision: n, added: true };
}

/** Notes that `agent` has `revision` of the skill; the document, or null when the skill or the revision is unknown. */
export function noteGiven(slug, agent, revision, at = new Date().toISOString()) {
  const doc = readSkill(slug);
  return doc && doc.revisions.some(r => r.n === revision) ? writeDoc(S.withGiven(doc, agent, revision, at)) : null;
}

/** Notes that `agent` no longer has the skill. */
export function noteTaken(slug, agent) {
  const doc = readSkill(slug);
  return doc ? writeDoc(S.withoutGiven(doc, agent)) : null;
}

/** Makes `revision` the one agents get; the document, or null when unknown. */
export function setCurrent(slug, revision) {
  const doc = readSkill(slug);
  const next = doc ? S.withCurrent(doc, revision) : null;
  return next ? writeDoc(next) : null;
}
