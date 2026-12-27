// Keeps every new source of the folder in the memory's archive (raw/), as it came: each conversation of a ChatGPT or
// Claude export as one text, each recording, video, photo and note as its own file, each with a record that says where
// it comes from, the day it is about and the day it was archived. A source already kept is recognised (the id of a
// conversation, the content of a file) and left alone; a conversation that went on since is written again. The folder
// is only read: nothing in it is moved or changed.
import { createHash } from "node:crypto";
import { closeSync, constants, copyFileSync, existsSync, lstatSync, openSync, readdirSync, readFileSync, readSync, rmSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { closedFolder } from "./access.mjs";
import { chatgptMessages, claudeMessages, eachOfArray } from "./exports.mjs";
import {
  AUDIO, NOTE, PHOTO, VIDEO, dayOf, done, extOf, fail, folder, line, markdown, memoryHome, now, ownerFolder, run, saveSource, sha, sources, step, tool, writeJson, writeText,
} from "./lib.mjs";

const input = step();
const out = folder(input.writes.archive);
const home = folder(memoryHome(input));
const inbox = folder(join(home, "inbox"));
const given = typeof input.inputs?.folder === "string" && input.inputs.folder.trim() ? ownerFolder(input.inputs.folder, "folder to import") : { path: inbox };
if (given.why) fail(given.why);
const closed = await closedFolder(given.path);
if (closed) fail(closed);

const known = new Map(sources(home).map(s => [s.id, s]));
const added = {}, problems = [];
let same = 0;
const count = kind => { added[kind] = (added[kind] ?? 0) + 1; };

/** The files of the folder, six levels deep at most; no hidden file, no link. */
function files(dir, depth = 6, acc = []) {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
    const p = join(dir, e.name);
    if (e.isDirectory() && depth > 0) files(p, depth - 1, acc);
    else if (e.isFile()) acc.push(p);
  }
  return acc;
}

/** The SHA-256 of a file, read by pieces: a video of several gigabytes is never held whole. */
function fileSha(path) {
  const h = createHash("sha256"), buf = Buffer.alloc(4 * 1024 * 1024), fd = openSync(path, "r");
  try { for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0;) h.update(buf.subarray(0, n)); } finally { closeSync(fd); }
  return h.digest("hex");
}

/** When a conversation was last changed, in milliseconds: ChatGPT says seconds, Claude an ISO text; 0 when it does not say. */
const changedAt = u => (/^[\d.]+$/.test(u) ? Number(u) * 1000 : Date.parse(u)) || 0;

/** One conversation of an export, kept: its text and its record. */
function keepConversation(c, origin) {
  const kind = c.mapping ? "chatgpt" : Array.isArray(c.chat_messages) ? "claude" : undefined;
  if (!kind) return;
  const key = String(c.conversation_id ?? c.id ?? c.uuid ?? "");
  const messages = kind === "chatgpt" ? chatgptMessages(c) : claudeMessages(c);
  if (!key || !messages.length) return;
  const created = dayOf(c.create_time ?? c.created_at) ?? messages.find(m => m.at)?.at;
  if (!created) { problems.push(`${origin}: a conversation with no date was left out`); return; }
  const updated = String(c.update_time ?? c.updated_at ?? "");
  const id = `${kind}-${sha(key).slice(0, 10)}`;
  const before = known.get(id);
  // An older export left beside a newer one takes nothing back.
  if (before && changedAt(updated) <= changedAt(before.updated)) { same++; return; }
  const title = line(c.title ?? c.name ?? "", 120) || line(messages[0].text, 60);
  const other = kind === "chatgpt" ? "ChatGPT" : "Claude";
  let day = "";
  const body = [`# ${title}`, ""];
  for (const m of messages) {
    if (m.at && m.at !== day) { day = m.at; body.push(`## ${day}`, ""); }
    body.push(`**${m.who === "human" ? "Me" : other}:** ${m.text}`, "");
  }
  const text = `raw/${kind}/${created.slice(0, 4)}/${id}.md`;
  const page = markdown({ title, type: "source", source: kind, date: created, id }, body.join("\n"));
  // The day changed and not a word (a conversation moved, archived): it is not read again.
  if (before?.text === text && existsSync(join(home, text)) && readFileSync(join(home, text), "utf8") === page) { saveSource(home, Object.assign(before, { updated })); same++; return; }
  writeText(join(home, text), page);
  const record = { schema: "memory-wiki.source/1", id, kind, title, created, dated: "source", archived: before?.archived ?? now(), origin, key, updated, text, chars: body.join("\n").length, state: "texted" };
  saveSource(home, record);
  known.set(id, record);
  count(kind);
}

/** The files of an export that hold conversations: conversations.json, or conversations-000.json and the next ones. */
const CONVERSATIONS = /(^|\/)conversations(-\d+)?\.json$/;
/** The export a conversations.json is, kept conversation by conversation. */
function keepExport(json, origin) {
  const r = eachOfArray(json, c => keepConversation(c, origin));
  if (r.bad) problems.push(`${origin}: ${r.bad} conversations could not be read`);
}

/** The day a file is about: a date in its name, else what the recording says of itself, else the day the file changed. */
function dayOfFile(path, kind) {
  const m = basename(path).match(/(20\d{2}|19\d{2})[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])/);
  if (m && dayOf(`${m[1]}-${m[2]}-${m[3]}`)) return { created: `${m[1]}-${m[2]}-${m[3]}`, dated: "source" };
  const ffprobe = (kind === "audio" || kind === "video") && tool("ffprobe");
  if (ffprobe) {
    const r = run(ffprobe, ["-v", "error", "-print_format", "json", "-show_format", path], { timeout: 120_000 });
    try { const d = dayOf(JSON.parse(r.out).format?.tags?.creation_time); if (d) return { created: d, dated: "source" }; } catch { /* below */ }
  }
  return { created: dayOf(statSync(path).mtimeMs) ?? now().slice(0, 10), dated: "file" };
}

/** A recording, a video, a photo or a note, kept: a copy of the file, and its record. */
function keepFile(path, kind, beside) {
  const digest = fileSha(path), id = `${kind}-${digest.slice(0, 10)}`;
  if (known.has(id)) { same++; return; }
  const { created, dated } = dayOfFile(path, kind), dir = `raw/${kind}/${created.slice(0, 4)}`, ext = extOf(path);
  folder(join(home, dir));
  const title = line(basename(path, extname(path)).replace(/[_-]+/g, " "), 120);
  const record = { schema: "memory-wiki.source/1", id, kind, title, created, dated, archived: now(), origin: path, sha256: digest, state: "archived" };
  if (kind === "note") {
    const body = readFileSync(path, "utf8").replace(/^---\n[\s\S]*?\n---\n/, "").trim();
    if (!body) return;
    record.text = `${dir}/${id}.md`;
    record.chars = body.length;
    record.state = "texted";
    // A note is the owner's words only when the import was told so: a folder may hold texts an AI wrote.
    if (input.inputs?.notes === "owner") record.author = "owner";
    writeText(join(home, record.text), markdown({ title, type: "source", source: kind, date: created, id }, body));
  } else {
    record.file = `${dir}/${id}.${ext}`;
    // A clone where the disk can make one (APFS): a video kept twice takes its place once.
    copyFileSync(path, join(home, record.file), constants.COPYFILE_FICLONE);
    if (beside) { record.beside = `${dir}/${id}.beside${extname(beside) || ".txt"}`; copyFileSync(beside, join(home, record.beside)); }
  }
  saveSource(home, record);
  known.set(id, record);
  count(kind);
}

const all = files(given.path);
const there = new Set(all);
const media = new Set(all.filter(p => AUDIO.has(extOf(p)) || VIDEO.has(extOf(p))).map(p => p.slice(0, p.length - extname(p).length)));
/** A text beside a recording, with the same name, is its transcript, not a note. */
const besideOf = p => { const base = p.slice(0, p.length - extname(p).length); return [".plaud.txt", ".txt", ".srt", ".vtt", ".md"].map(e => `${base}${e}`).find(f => there.has(f)); };
const isBeside = p => media.has(p.slice(0, p.length - extname(p).length).replace(/\.plaud$/, ""));

for (const p of all) {
  const ext = extOf(p), name = basename(p);
  try {
    if (ext === "zip") {
      const unzip = tool("unzip");
      if (!unzip) { problems.push(`${name}: unzip is not installed, the export was left out`); continue; }
      const list = run(unzip, ["-Z1", p], { timeout: 120_000 });
      if (!list.out.split("\n").some(l => CONVERSATIONS.test(l.trim()))) { problems.push(`${name}: not an export of conversations (no conversations.json)`); continue; }
      const dir = folder(join(out, `unzipped-${sha(p).slice(0, 8)}`));
      try {
        // Constant patterns, never a name the archive gives. 11: one of the patterns matched nothing.
        const r = run(unzip, ["-o", "-q", p, "conversations.json", "*/conversations.json", "conversations-*.json", "*/conversations-*.json", "-d", dir], { timeout: 30 * 60_000 });
        const got = files(dir).filter(f => CONVERSATIONS.test(f));
        if (![0, 1, 11].includes(r.code) || !got.length) { problems.push(`${name}: could not be opened`); continue; }
        for (const f of got) keepExport(f, name);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    } else if (CONVERSATIONS.test(name)) keepExport(p, name);
    else if (AUDIO.has(ext)) keepFile(p, "audio", besideOf(p));
    else if (VIDEO.has(ext)) keepFile(p, "video", besideOf(p));
    else if (PHOTO.has(ext)) keepFile(p, "photo");
    else if (NOTE.has(ext) && !isBeside(p)) {
      if (lstatSync(p).size > 2 * 1024 * 1024) problems.push(`${name}: a note of more than 2 MB was left out`);
      else keepFile(p, "note");
    }
  } catch (e) {
    problems.push(`${name}: ${e.code ?? e.name}`);
  }
}

const total = Object.values(added).reduce((a, b) => a + b, 0);
writeJson(join(out, "archive.json"), { folder: given.path, added, same, problems: problems.slice(0, 200), at: now() });
const KIND_FR = { video: "vidéo" };
const kinds = name => Object.entries(added).map(([k, n]) => `${n} ${name(k)}`).join(", ");
done(`${total} new sources (${kinds(k => k) || "none"}), ${same} already kept${problems.length ? `, ${problems.length} left out` : ""}`, `${total} nouvelles sources (${kinds(k => KIND_FR[k] ?? k) || "aucune"}), ${same} déjà gardées${problems.length ? `, ${problems.length} laissées de côté` : ""}`);
