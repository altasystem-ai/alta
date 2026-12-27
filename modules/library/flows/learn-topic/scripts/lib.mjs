// What the scripts of this flow share: the step's input, the library's folder, the names of things.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, sep } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

/** The command `alta-library`: on the PATH, else where the package library-tools links it. */
export function libraryCommand() {
  const linked = join(homedir(), ".local/bin/alta-library");
  return existsSync(linked) ? linked : "alta-library";
}

/** Runs `alta-library` with a constant argv; returns { code, out }. Never a shell. */
export function library(...args) {
  const r = spawnSync(libraryCommand(), args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (r.error) return { code: 127, out: `alta-library did not start (${r.error.code ?? r.error.message}): the package library-tools installs it` };
  return { code: r.status ?? 1, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

/** The library's folder on this machine. */
export function libraryRoot() {
  const r = library("root");
  if (r.code !== 0) fail(r.out.trim());
  return r.out.trim().split("\n").pop();
}

/** The first characters of a content's fingerprint, to tell apart two things of the same name. */
export const mark = content => createHash("sha256").update(content).digest("hex").slice(0, 6);

/**
 * A name made of a few words: lower case, a-z 0-9 and dashes, a letter first, `max` characters at most. When letters or
 * digits do not fit in it (another alphabet, a number first, a long title), it ends with a mark of the whole words, so
 * that two different titles never get the same name.
 */
export function slugOf(words, max = 32) {
  const plain = String(words ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const all = plain.replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "").replace(/-+$/, "");
  const letters = plain.replace(/[^\p{L}\p{N}]/gu, "");
  if (all && all.length <= max && all.replaceAll("-", "") === letters) return all;
  return letters ? `${all.slice(0, max - 7).replace(/-+$/, "") || "topic"}-${mark(String(words).normalize("NFC").toLowerCase())}` : "topic";
}

/**
 * A skill of the machine's store of skills (alta.skill/0.1), where the engine keeps what this flow delivers: its
 * current revision and that revision's folder; null when the machine has none of that name.
 */
export function learnedSkill(name) {
  const at = join(homedir(), ".local/share/alta/skills", name);
  try {
    const doc = JSON.parse(readFileSync(join(at, "skill.json"), "utf8"));
    const dir = join(at, "revisions", String(doc.current));
    return Number.isInteger(doc.current) && existsSync(join(dir, "SKILL.md")) ? { revision: doc.current, dir } : null;
  } catch { return null; }
}

/** An address of the public web (https, a host name, no account in it), or null. */
export function publicUrl(value) {
  let u;
  try { u = new URL(String(value ?? "")); } catch { return null; }
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" || u.username || u.password || u.port || !host.includes(".") || host.startsWith("[")) return null;
  if (/^[0-9.]+$/.test(host) || /\.(local|internal|localhost|lan)$/.test(host) || host.endsWith(".home.arpa")) return null;
  return u.href;
}

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }

/** Words in the two languages; one text is the same in both (a name, what a program answered). 300 characters each. */
const both = (en, fr = en) => (typeof en === "object" ? both(en.en, en.fr) : { en: String(en).slice(0, 300), fr: String(fr).slice(0, 300) });
/** The last line a step prints is its outcome: a short note shown to people, in English and in French. */
export const done = (en, fr) => { console.log(JSON.stringify({ note: both(en, fr) })); };
/** The step failed: a last line that says why, in English and in French, and a non-zero exit. */
export function fail(en, fr) { console.log(JSON.stringify({ error: both(en, fr) })); process.exit(1); }

/** The owner's folder of books (the input `folder`), as its real path. Fails when it is not a folder that can be read. */
export function ownFolder(words) {
  const said = String(words ?? "").trim(), path = said === "~" || said.startsWith("~/") ? join(homedir(), said.slice(1)) : said;
  if (!isAbsolute(path)) fail(`the folder of books is given by its full path: ${said}`, `le dossier des livres se donne par son chemin complet : ${said}`);
  try {
    const real = realpathSync(path);
    if (statSync(real).isDirectory()) return real;
  } catch { /* said below */ }
  fail(`no folder ${said} on this machine`, `pas de dossier ${said} sur cette machine`);
}

/**
 * The books of a folder, by their path inside it: `files` that can be read (epub, pdf, docx, txt) and `unread`, books in
 * another format, to say so rather than pass over them. Four folders deep, 2000 at most. Nothing
 * hidden is listed and no link is followed, so what is read stays in the folder the owner named.
 */
export function booksIn(dir) {
  const files = [], unread = [];
  const walk = (at, deep) => {
    let entries = [];
    try { entries = readdirSync(join(dir, at), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)); } catch { return; }
    for (const e of entries) {
      if (files.length === 2000) return;
      if (e.name.startsWith(".") || /[\u0000-\u001f\u007f]/.test(e.name)) continue;
      const rel = at ? `${at}/${e.name}` : e.name;
      if (e.isFile() && /\.(epub|pdf|docx|txt)$/i.test(e.name)) files.push(rel);
      else if (e.isFile() && /\.(mobi|azw3?|kfx|acsm|djvu?|doc|rtf|odt|fb2|cbz|cbr|lit|pages)$/i.test(e.name) && unread.length < 200) unread.push(rel);
      else if (e.isDirectory() && deep < 4 && !/\.(app|epub|photoslibrary)$/i.test(e.name)) walk(rel, deep + 1);
    }
  };
  walk("", 0);
  return { files, unread };
}

/** The path of a book the owner has: a file of `folder`, or one of the library's inbox. Null when it is not there. */
export function ownCopy(copy, folderPath) {
  const base = copy.from === "folder" ? ownFolder(folderPath) : join(libraryRoot(), "inbox");
  try {
    const root = realpathSync(base), real = realpathSync(join(root, copy.name));
    return real.startsWith(root + sep) && statSync(real).isFile() ? real : null;
  } catch { return null; }
}
