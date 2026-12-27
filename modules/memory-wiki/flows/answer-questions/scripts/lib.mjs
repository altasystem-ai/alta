// What the scripts of the chart memory-wiki share: the step's input, files, the programs they run (always with a
// constant argv, never a shell), the memory's folder and what it keeps (sources, extractions, entities, rules), the
// pages written from them, and the event said to the owner's server.
// A flow is copied alone onto the machine, so each flow of the chart carries the same copy of this file
// (tests/memory-wiki.test.ts checks they stay the same).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, extname, isAbsolute, join, relative, sep } from "node:path";

// What the memory holds is the owner's alone: no other account of the machine reads a file or a folder made here.
process.umask(0o077);

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
/** A JSON file, or `otherwise` when it is missing or not JSON. */
export function readJsonOr(file, otherwise) { try { return readJson(file); } catch { return otherwise; } }
/** Written whole, then renamed: a reader never meets half a file. */
export function writeText(file, text) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}
export function writeJson(file, value) { writeText(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }
export const sha = s => createHash("sha256").update(s).digest("hex");
export const extOf = p => extname(p).slice(1).toLowerCase();

/** Words in the two languages; one text is the same in both (a name, what a program answered). 300 characters each. */
const both = (en, fr = en) => (typeof en === "object" ? both(en.en, en.fr) : { en: String(en).slice(0, 300), fr: String(fr).slice(0, 300) });

/** Ends the step with a failure, its reason on the last line, in English and in French. */
export function fail(en, fr) {
  process.stdout.write(`${JSON.stringify({ error: both(en, fr) })}\n`);
  process.exit(1);
}

/** Ends the step with a short note shown to people, in English and in French. */
export function done(en, fr) {
  process.stdout.write(`${JSON.stringify({ note: both(en, fr) })}\n`);
  process.exit(0);
}

// ---- Programs ----

/** Where programs of the machine live besides the PATH a step is given: the owner's own, Bun's (gbrain), Homebrew's. */
const MORE_BINS = () => [join(homedir(), ".local/bin"), join(homedir(), ".bun/bin"), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];

/** Where a program is: the PATH first, then the places Homebrew and the owner's own bin put it (an engine's PATH is short). */
export function tool(name) {
  const dirs = [...String(process.env.PATH ?? "").split(delimiter).filter(Boolean), ...MORE_BINS()];
  for (const d of dirs) {
    const p = join(d, name);
    try { if (statSync(p).isFile()) return p; } catch { /* next */ }
  }
  return undefined;
}

/** Runs a program with a constant argv; returns { code, out, err }. Never a shell. */
export function run(bin, args, { timeout = 30 * 60_000, cwd, maxBuffer = 64 * 1024 * 1024, env = {}, input } = {}) {
  const r = spawnSync(bin, args, {
    encoding: "utf8", maxBuffer, timeout, cwd, ...(input !== undefined ? { input } : {}),
    // A program may start another by name (gbrain starts bun): the folders where `tool` looks are on its PATH too.
    env: { PATH: [...new Set([...String(process.env.PATH ?? "").split(delimiter).filter(Boolean), ...MORE_BINS()])].join(delimiter), HOME: process.env.HOME, LANG: "C", ...env },
  });
  if (r.error) return { code: 127, out: "", err: `${bin} did not run (${r.error.code ?? r.error.message})` };
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
}

// ---- Places ----

/** The run's space: the step's `space`, else ALTA_SPACE, else default. */
export function spaceOf(input) {
  const s = input?.space ?? process.env.ALTA_SPACE ?? "default";
  if (typeof s !== "string" || !/^[a-z][a-z0-9-]{0,39}$/.test(s)) fail(`Not a space id: ${s}`, `Pas un identifiant d'espace : ${s}`);
  return s;
}

/**
 * The memory's folder, which the owner can open: `~/Alta Memory/` for the default space, `~/Alta Memory (<space>)/` for
 * another one, beside it and never inside: what covers one memory covers no other (FLOW_MEMORY_HOME names another place). It holds inbox/ (what is dropped), raw/ (every source, kept as
 * it came, with its text), brain/ (the pages, written by gbrain) and state/ (what the scripts keep between runs).
 */
export function memoryHome(input) {
  const given = process.env.FLOW_MEMORY_HOME;
  if (given) { if (!isAbsolute(given)) fail(`FLOW_MEMORY_HOME must be an absolute path: ${given}`, `FLOW_MEMORY_HOME doit être un chemin absolu : ${given}`); return given; }
  const space = spaceOf(input);
  return space === "default" ? join(homedir(), "Alta Memory") : join(homedir(), `Alta Memory (${space})`);
}

/**
 * A folder the owner named, checked: an absolute path (~ allowed), a folder that exists, in the home but not a hidden
 * folder of it, or on an external drive. Its real path, or a reason.
 */
export function ownerFolder(raw, what) {
  const no = (en, fr) => ({ why: { en, fr } });
  if (typeof raw !== "string" || !raw.trim()) return no(`No ${what.en} was named.`, `Aucun ${what.fr} n'est nommé.`);
  const given = raw.trim().replace(/^~(?=\/|$)/, homedir());
  if (!isAbsolute(given)) return no(`The ${what.en} must be an absolute path: ${given}`, `Le ${what.fr} doit être un chemin absolu : ${given}`);
  let real;
  try { real = realpathSync(given); } catch { return no(`The ${what.en} does not exist (an external drive not plugged in?): ${given}`, `Le ${what.fr} n'existe pas (un disque externe non branché ?) : ${given}`); }
  if (!statSync(real).isDirectory()) return no(`The ${what.en} is not a folder: ${given}`, `Le ${what.fr} n'est pas un dossier : ${given}`);
  const home = realpathSync(homedir());
  const rel = relative(home, real);
  const inHome = rel && !rel.startsWith("..") && !isAbsolute(rel);
  if (inHome) {
    if (rel.split(sep)[0].startsWith(".")) return no(`The ${what.en} is in a hidden folder of the home: ${given}`, `Le ${what.fr} est dans un dossier caché du dossier personnel : ${given}`);
    return { path: real };
  }
  if (/^\/(Volumes|media|mnt|run\/media)\/[^/]+/.test(real) || process.env.FLOW_MEMORY_HOME) return { path: real };
  return no(`The ${what.en} must be inside the home folder or on an external drive: ${given}`, `Le ${what.fr} doit être dans le dossier personnel ou sur un disque externe : ${given}`);
}

/**
 * One writer of the memory at a time: `fn` runs while this process holds state/.lock (a lock older than two hours is
 * a run that died, and is taken).
 */
export async function locked(home, fn) {
  const file = join(folder(join(home, "state")), ".lock");
  for (let i = 0; ; i++) {
    try { closeSync(openSync(file, "wx")); break; } catch {
      try { if (Date.now() - statSync(file).mtimeMs > 2 * 60 * 60_000) rmSync(file, { force: true }); } catch { /* gone: try again */ }
      if (i > 1800) fail("The memory is held by another run for more than an hour.", "La mémoire est tenue par une autre exécution depuis plus d'une heure.");
      await new Promise(r => setTimeout(r, 2000));
    }
  }
  // A step that ends inside (fail, done) still gives the memory back.
  const free = () => rmSync(file, { force: true });
  process.once("exit", free);
  try { return await fn(); } finally { free(); process.off("exit", free); }
}

// ---- Words ----

/** A name as it is compared, in any script: lower case, no accent, no punctuation, one space. */
export const norm = s => String(s ?? "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
/** A file name made from a title: `faire-disparaitre-les-douleurs`; one with no Latin letter is named by its hash. */
export const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+/, "").slice(0, 60).replace(/-+$/, "") || `page-${sha(norm(s)).slice(0, 8)}`;
/** One line, cut at `max` characters. */
export const line = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export const KINDS = ["idea", "project", "person", "experience", "book"];
/** What a source is. */
export const SOURCE_KINDS = ["chatgpt", "claude", "audio", "video", "photo", "note"];

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A day as YYYY-MM-DD, from a number of seconds or milliseconds, an ISO text or a Date; undefined when it is none. */
export function dayOf(value) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "string" && DAY.test(value)) return value;
  const d = typeof value === "number" ? new Date(value < 1e11 ? value * 1000 : value) : new Date(value);
  const t = d.getTime();
  if (!Number.isFinite(t) || t < Date.UTC(1990, 0, 1) || t > Date.now() + 86_400_000) return undefined;
  return d.toISOString().slice(0, 10);
}
export const isDay = s => typeof s === "string" && DAY.test(s) && dayOf(s) === s;
export const now = () => new Date().toISOString();

// ---- The sources (raw/) ----

/** Every source the memory keeps: the records raw/<kind>/<year>/<id>.json, sorted by id. */
export function sources(home) {
  const out = [];
  for (const kind of SOURCE_KINDS) {
    let years = [];
    try { years = readdirSync(join(home, "raw", kind)); } catch { continue; }
    for (const y of years) {
      let names = [];
      try { names = readdirSync(join(home, "raw", kind, y)); } catch { continue; }
      for (const n of names) {
        if (!n.endsWith(".json")) continue;
        const r = readJsonOr(join(home, "raw", kind, y, n), undefined);
        if (r?.schema === "memory-wiki.source/1" && typeof r.id === "string") out.push(r);
      }
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
/** Where a source's record is. */
export const recordPath = (home, s) => join(home, "raw", s.kind, s.created.slice(0, 4), `${s.id}.json`);
export function saveSource(home, s) { writeJson(recordPath(home, s), s); }

/** A Markdown text with its header: what `gbrain import` and the pages read. */
export function markdown(meta, body) {
  const head = Object.entries(meta).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}: ${typeof v === "string" ? JSON.stringify(v) : v}`).join("\n");
  return `---\n${head}\n---\n\n${String(body).trim()}\n`;
}

// ---- What the memory knows (state/) ----

/** The entities: `{ <id>: { id, kind, title, about, names: [normalized names], held?: <question id> } }`. */
export function entities(home) {
  const j = readJsonOr(join(home, "state/entities.json"), undefined);
  return j?.schema === "memory-wiki.entities/1" && j.entities && typeof j.entities === "object" ? j.entities : {};
}
export function saveEntities(home, all) { writeJson(join(home, "state/entities.json"), { schema: "memory-wiki.entities/1", entities: all }); }
/** The entity each normalized name leads to. */
export function nameIndex(all) {
  const index = new Map();
  for (const e of Object.values(all)) for (const n of e.names ?? []) if (!index.has(n)) index.set(n, e.id);
  return index;
}
/** A new entity id from a title: its slug, with a number when it is taken. */
export function entityId(all, title) {
  const base = slug(title);
  let id = base;
  for (let i = 2; all[id]; i++) id = `${base}-${i}`;
  return id;
}

/** The owner's answers, kept so that a question is asked once: `[ { key, kind, statement, decision, at, comment? } ]`. */
export function rules(home) {
  const j = readJsonOr(join(home, "state/rules.json"), undefined);
  return Array.isArray(j?.rules) ? j.rules : [];
}
export function saveRules(home, list) { writeJson(join(home, "state/rules.json"), { schema: "memory-wiki.rules/1", rules: list }); }

/** The questions that wait for the owner: `[ { id, key, kind, statement, why, names, senses? } ]`. */
export function questions(home) {
  const j = readJsonOr(join(home, "state/questions.json"), undefined);
  return Array.isArray(j?.questions) ? j.questions : [];
}
export function saveQuestions(home, list) { writeJson(join(home, "state/questions.json"), { schema: "memory-wiki.questions/1", questions: list }); }

/** A source of a split name given to one of its senses: `{ "<source id>\n<normalized name>": <entity id> }`. */
export function assigned(home) { return readJsonOr(join(home, "state/assigned.json"), {}); }
export function saveAssigned(home, map) { writeJson(join(home, "state/assigned.json"), map); }

/** What was read in a source, or undefined: state/extractions/<id>.json. */
export function extraction(home, id) {
  const j = readJsonOr(join(home, "state/extractions", `${id}.json`), undefined);
  return j?.schema === "memory-wiki.extraction/1" ? j : undefined;
}

/**
 * The mentions of a source after it was read again: every mention kept before stays, and a new one is added when it
 * names something the first reading did not name, or quotes words the first reading did not quote for that name. A
 * mention said again in other words adds nothing: a page never says a thing twice.
 */
export function addedMentions(before, read) {
  const names = new Set(before.map(m => norm(m.name))), quotes = new Set(before.filter(m => m.quote).map(m => `${norm(m.name)}\n${norm(m.quote)}`));
  const more = [];
  for (const m of read) {
    const n = norm(m.name), q = m.quote ? `${n}\n${norm(m.quote)}` : undefined;
    if (names.has(n) && (!q || quotes.has(q))) continue;
    if (q) quotes.add(q);
    more.push(m);
  }
  for (const m of more) names.add(norm(m.name));
  return [...before, ...more];
}

/**
 * The claims a source read again adds to the ones kept (`old`): only the ones the reader says are about a subject the
 * source is read again for (`about` in the reading, see `focusOf`), and never one that says again what is kept: the
 * same words quoted, words inside a quote kept or holding one, or the same sentence.
 */
/** The claims kept of a source, each one a new reading found again taking what that reading says it is about. */
export function toldAbout(old, found) {
  const about = new Map(found.filter(c => c.about).map(c => [c.id, c.about]));
  return old.map(c => !c.about && about.has(c.id) ? { ...c, about: about.get(c.id) } : c);
}
export function addedClaims(old, found) {
  const ids = new Set(old.map(c => c.id)), quotes = old.filter(c => c.quote).map(c => norm(c.quote)), texts = new Set(old.map(c => norm(c.text)));
  const more = [];
  for (const c of found) {
    const q = c.quote ? norm(c.quote) : "", t = norm(c.text);
    if (ids.has(c.id) || texts.has(t) || (q && quotes.some(o => o.includes(q) || q.includes(o)))) continue;
    ids.add(c.id); texts.add(t); if (q) quotes.push(q);
    more.push({ ...c, found: "reread" });
  }
  return more;
}

/** What a reading says of the subjects a source is read again for: the mentions that name one, the claims `about` one. */
export function focusOf(focus, read) {
  const titles = new Set((focus ?? []).map(norm));
  return { mentions: (read.mentions ?? []).filter(m => titles.has(norm(m.name))), claims: (read.claims ?? []).filter(c => titles.has(norm(c.about))) };
}

/** What one source's reading must look like; the reasons it does not. */
export function extractionProblems(x) {
  const p = [];
  if (!x || typeof x !== "object") return ["not an object"];
  if (typeof x.id !== "string") p.push("id is missing");
  if (typeof x.summary !== "string" || !x.summary.trim()) p.push("summary is missing");
  if (x.date !== undefined && !isDay(x.date)) p.push(`date is not YYYY-MM-DD: ${x.date}`);
  if (!Array.isArray(x.mentions)) return [...p, "mentions is not a list"];
  if (x.mentions.length > 12) p.push("more than 12 mentions");
  x.mentions.forEach((m, i) => {
    if (typeof m?.name !== "string" || !norm(m.name)) p.push(`mentions[${i}].name is missing`);
    if (!KINDS.includes(m?.kind)) p.push(`mentions[${i}].kind is not one of ${KINDS.join(", ")}`);
    if (typeof m?.said !== "string" || !m.said.trim()) p.push(`mentions[${i}].said is missing`);
    if (m?.whose !== undefined && !WHOSE.includes(m.whose)) p.push(`mentions[${i}].whose is not one of ${WHOSE.join(", ")}`);
    if (m?.quote !== undefined && typeof m.quote !== "string") p.push(`mentions[${i}].quote is not a text`);
    if (m?.date !== undefined && !isDay(m.date)) p.push(`mentions[${i}].date is not YYYY-MM-DD`);
  });
  if (x.claims !== undefined) {
    if (!Array.isArray(x.claims)) p.push("claims is not a list");
    else { if (x.claims.length > 40) p.push("more than 40 claims"); x.claims.forEach((c, i) => p.push(...claimProblems(c, i))); }
  }
  return p;
}

// ---- The origin of a fact (memory-wiki.claim/1) ----
// A reading says claims: one sentence each, with who says it and whether it is said (quoted) or interpreted. The
// scripts, not the agent, decide what may be kept as said: the quote must be found word for word in a turn of that
// same speaker. Who the owner is in a recording is never guessed: a voice is the owner's only when state/voices.json
// says so (the owner's own answer).

export const CLAIM_KINDS = ["decision", "commitment", "preference", "belief", "fact", "event", "idea"];
export const SPEAKERS = ["owner", "person", "assistant", "unknown"];
export const BRIEF_VERSION = "extract/5";

/**
 * The turns of a source's text: `[{ speaker: "owner" | "assistant" | "unknown", voice?, at, words }]`. A conversation
 * (lines that start with **Me:** or **<assistant>:**) has the owner's turns and the assistant's; a transcript (lines
 * that start with [mm:ss]) has voices, each unknown unless `ownerVoice` (one voice or a list) names it (a transcript with one unnamed voice:
 * the voice ""); any other text is one turn, the owner's only when `author` is "owner" (a note the memory was told the
 * owner wrote, a photo of a handwritten page): a text nobody vouched for may have been written by an AI. `recording`:
 * the text is the transcript of a recording or a video. `heard`: what the sound says of each line (memory-wiki.heard/1,
 * `state/heard/<id>.json`). What was heard goes before any label: a passage heard as the owner's is theirs, one heard
 * as somebody else's or `unsure` is not, even under a name the owner gave their own voice. The turn then says it
 * (`heard`); a passage that holds several verdicts is there in pieces, then whole, as nobody's.
 */
export function turnsOf(text, { ownerVoice, author, recording, heard } = {}) {
  const owners = (Array.isArray(ownerVoice) ? ownerVoice : [ownerVoice]).filter(v => typeof v === "string");
  const body = String(text).replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n");
  if (lines.some(l => /^\*\*Me:\*\* /.test(l))) {
    const turns = [];
    for (const l of lines) {
      const who = /^\*\*([^*:]{1,40}):\*\* (.*)$/.exec(l);
      if (who) turns.push({ speaker: who[1] === "Me" ? "owner" : "assistant", at: String(turns.length + 1), raw: [who[2]] });
      else if (turns.length && !/^## \d{4}-\d{2}-\d{2}$/.test(l) && !/^# /.test(l)) turns.at(-1).raw.push(l);
    }
    return turns.map(({ raw, ...t }) => ({ ...t, words: norm(raw.join(" ")) }));
  }
  const timed = lines.filter(l => /^\[\d{2,}:\d{2}(?::\d{2})?\] /.test(l));
  // A transcript has a head (a title, a description, the voices named) and then its timed lines: what counts is what
  // comes from the first timed line on, so a recording of one sentence is one too, whatever the kind of its record (a
  // followed recording arrives as a note). A text that only quotes a timed line among its own is not. A record known
  // as a recording is a transcript from its first timed line.
  const TIMED = /^\[\d{2,}:\d{2}(?::\d{2})?\] /, from = lines.findIndex(l => TIMED.test(l)), rest = from < 0 ? [] : lines.slice(from).filter(l => l.trim());
  if (timed.length >= 1 && (recording || timed.length >= rest.length / 2)) {
    const turns = [], LINE = /^\[(\d{2,}:\d{2}(?::\d{2})?)\] (?:([^:\n]{1,40}): )?(.*)$/;
    // A few words before a colon are a voice only when they are a label: a made-up one ("Speaker 2"), one the note
    // says was named by hand, or one that comes back on another line. Else they are words that were said.
    const seen = new Map();
    for (const l of lines) { const v = LINE.exec(l)?.[2]?.trim(); if (v) seen.set(v, (seen.get(v) ?? 0) + 1); }
    const namedLine = /^Voices named in Plaud: (.*)\.$/m.exec(body)?.[1] ?? "";
    const named = new Set(namedLine.split(/\), /).map(x => x.replace(/ \([^()]*\)?$/, "").trim()).filter(Boolean));
    const isVoice = v => /^(speaker|voice|voix|intervenant|locuteur)\s*\d+$/i.test(v) || named.has(v) || seen.get(v) >= 2 || owners.includes(v);
    for (const l of lines) {
      const m = LINE.exec(l);
      if (m) {
        const label = (m[2] ?? "").trim(), voice = label && isVoice(label) ? label : "";
        turns.push({ speaker: owners.includes(voice) ? "owner" : "unknown", voice, at: m[1], raw: [label && !voice ? `${m[2]}: ${m[3]}` : m[3]] });
      }
      else if (turns.length) turns.at(-1).raw.push(l);
    }
    if (heard) return heardTurns(turns, linesOf(body), heard);
    // Words said across two lines of the same voice are one passage: a quote may run over them.
    const joined = [];
    for (const t of turns) { const last = joined.at(-1); if (last && last.voice === t.voice) last.raw.push(...t.raw); else joined.push({ ...t, raw: [...t.raw] }); }
    return joined.map(({ raw, ...t }) => ({ ...t, words: norm(raw.join(" ")) }));
  }
  return [{ speaker: author === "owner" ? "owner" : "unknown", at: "1", words: norm(body) }];
}

/** The timed lines of a transcript: `[{ at, label, text }]`, a line that goes on counted with the one it follows. */
export function linesOf(text) {
  const out = [];
  for (const l of String(text).replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    const m = /^\[(\d{2,}:\d{2}(?::\d{2})?)\] (?:([^:\n]{1,40}): )?(.*)$/.exec(l);
    if (m) out.push({ at: m[1], label: (m[2] ?? "").trim(), text: m[3] });
    else if (out.length) out.at(-1).text += ` ${l}`;
  }
  return out.map(l => ({ ...l, text: flat(l.text) }));
}
const flat = s => String(s ?? "").replace(/\s+/g, " ").trim();

/** The turns of a transcript cut where the voice heard changes. `turns`: one a line, as `linesOf` counts them. */
function heardTurns(turns, lines, heard) {
  const pieces = [];
  turns.forEach(({ raw, ...t }, i) => {
    const said = flat(raw.join(" ")), l = heard.lines?.[i], runs = Array.isArray(l?.runs) ? l.runs : [];
    // The verdicts were given on these very words, or on none: a line that is not the one heard is nobody's.
    const long = runs.reduce((n, r) => n + r[1], 0), start = l?.at === t.at && lines[i]?.at === t.at ? said.length - long : -1;
    if (long < 1 || start < 0 || (start > 0 && long !== lines[i].text.length)) { pieces.push({ ...t, who: "unsure", said }); return; }
    let from = 0, to = start;
    for (const [who, chars] of runs) { to += chars; pieces.push({ ...t, who, said: said.slice(from, to) }); from = to; }
  });
  const speaker = who => (who === "owner" ? "owner" : "unknown");
  const joined = [], whole = [];
  for (const p of pieces) {
    const a = joined.at(-1), b = whole.at(-1);
    if (a && a.voice === p.voice && a.who === p.who) a.said += ` ${p.said}`; else joined.push({ ...p });
    if (b && b.voice === p.voice) { b.said += ` ${p.said}`; b.mixed ||= b.who !== p.who; } else whole.push({ ...p });
  }
  return [...joined, ...whole.filter(w => w.mixed).map(w => ({ ...w, who: "unsure" }))]
    .map(({ who, said, mixed: _m, ...t }) => ({ ...t, speaker: speaker(who), heard: who, words: norm(said) }));
}

/**
 * The turns of a source the memory keeps, with what the owner said of it: the voice named as theirs in this recording
 * or in every one (state/voices.json), a note the import was told the owner wrote, a photo of a page.
 */
export function turnsOfSource(home, record, voices = readJsonOr(join(home, "state/voices.json"), {})) {
  return turnsOf(readFileSync(join(home, record.text), "utf8"), { ownerVoice: ownerVoices(record, voices), author: record.kind === "photo" ? "owner" : record.author, recording: record.kind === "audio" || record.kind === "video", heard: heardOf(home, record.id) });
}
/** What the sound of a recording says of who speaks, line by line, or undefined when it was not listened to. */
export function heardOf(home, id) {
  const h = readJsonOr(join(home, "state/heard", `${id}.json`), undefined);
  return h?.schema === "memory-wiki.heard/1" && Array.isArray(h.lines) ? h : undefined;
}
/** The labels the owner said are their own voice: in this recording, and in every one (state/voices.json). */
export const ownerVoices = (record, voices) => [voices[record.id]?.owner, ...(Array.isArray(voices["*"]?.owner) ? voices["*"].owner : [])].filter(v => typeof v === "string" && v.trim());

/** A long text in parts of `max` characters at most, each cut at the end of a line and every one read: nothing of a source is left out. */
export function partsOf(body, max) {
  if (body.length <= max) return [body];
  const parts = [];
  let part = "";
  for (const l of body.split("\n")) {
    // A line longer than a part (a text with no line break) is cut where it must.
    for (let rest = l; rest.length > 0 || rest === l; rest = rest.slice(max)) {
      const piece = rest.slice(0, max);
      if (part && part.length + piece.length + 1 > max) { parts.push(part); part = ""; }
      part += (part ? "\n" : "") + piece;
      if (rest.length <= max) break;
    }
  }
  if (part.trim()) parts.push(part);
  return parts;
}

/** The turn that holds a quote, word for word (an ellipsis may join two passages of the same turn), among the turns of these speakers. */
export function turnOfQuote(turns, quote, speakers) {
  const parts = String(quote ?? "").split(/…|\.{3}/).map(norm).filter(Boolean);
  if (!parts.length) return undefined;
  return turns.find(t => speakers.includes(t.speaker) && parts.every(p => ` ${t.words} `.includes(` ${p} `)));
}

/** What one claim of a reading must look like; the reasons it does not. */
export function claimProblems(c, i) {
  const p = [];
  if (!c || typeof c !== "object") return [`claims[${i}] is not an object`];
  if (typeof c.text !== "string" || !c.text.trim()) p.push(`claims[${i}].text is missing`);
  if (!CLAIM_KINDS.includes(c.kind)) p.push(`claims[${i}].kind is not one of ${CLAIM_KINDS.join(", ")}`);
  if (!SPEAKERS.includes(c.speaker)) p.push(`claims[${i}].speaker is not one of ${SPEAKERS.join(", ")}`);
  if (c.basis !== "stated" && c.basis !== "interpreted") p.push(`claims[${i}].basis is not stated or interpreted`);
  if (c.quote !== undefined && typeof c.quote !== "string") p.push(`claims[${i}].quote is not a text`);
  if (c.date !== undefined && !isDay(c.date)) p.push(`claims[${i}].date is not YYYY-MM-DD`);
  if (c.about !== undefined && typeof c.about !== "string") p.push(`claims[${i}].about is not a text`);
  return p;
}

/**
 * The claims of a reading, as they may be kept (rules 1 to 4 of the origin of a fact): a claim is `stated` only when
 * its quote is in a turn of its speaker; a quote found nowhere, or only in another speaker's turn, makes it an
 * interpretation of the reader; in a recording the owner is a voice only when the memory was told which; what is
 * interpreted is always the reader's (`speaker: assistant`), whoever it is about, so a decision, a commitment or a
 * preference is the owner's only as owner + stated; an agreement (`accepts`) is kept only with the owner's own words.
 * `reader` is who read: `{ model, brief }`.
 */
export function keptClaims(source, turns, claims, reader) {
  const out = [], seen = new Set();
  for (const c of claims) {
    let speaker = c.speaker, basis = c.basis, quote = line(c.quote, 400), at = line(c.at, 20);
    // Whose turn holds the quote decides who says it, not the reader: in a recording nobody told the owner's voice
    // of, what was read as the owner's is a voice not known; a voice the memory knows as the owner's is the owner.
    const turn = quote ? turnOfQuote(turns, quote, speaker === "assistant" ? ["assistant"] : ["owner", "unknown"]) : undefined;
    if (turn?.speaker === "owner") speaker = "owner";
    else if (turn && speaker === "owner") speaker = "unknown";
    if (basis === "stated" && !turn) basis = "interpreted";
    if (turn) at = turn.at;
    // What a reader understood is the reader's: nobody said it in these words.
    if (basis === "interpreted") speaker = "assistant";
    const agreed = c.accepts?.quote ? turnOfQuote(turns, c.accepts.quote, ["owner"]) : undefined;
    const id = sha(`${source}\n${speaker}\n${norm(quote || c.text)}`).slice(0, 16);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, source, ...(at ? { at } : {}), ...(c.date ? { date: c.date } : {}), text: line(c.text, 400), kind: c.kind, speaker,
      ...(speaker === "person" && c.person ? { person: line(c.person, 80) } : {}), ...(turn?.voice ? { voice: turn.voice } : {}), basis,
      ...(quote && (basis === "stated" || turn) ? { quote } : {}), ...(agreed ? { accepts: { quote: line(c.accepts.quote, 300), at: agreed.at } } : {}),
      // What the claim is about, as the reader named it: a name of the source, placed like any name when it is used.
      ...(typeof c.about === "string" && c.about.trim() ? { about: line(c.about, 120) } : {}),
      reader, review: "none" });
  }
  return out;
}

/**
 * What was kept of a source, put right after its sound was listened to: whose words each quote is. What was said, and
 * the id of a claim, stay as they are; a claim the owner confirmed or refuted is not touched, nor what a reader
 * understood. Returns how many claims and mentions changed.
 */
export function reattribute(home, record) {
  const turns = turnsOfSource(home, record);
  let changed = 0;
  const put = (x, turn) => {
    const { voice: _v, ...rest } = x, next = { ...rest, speaker: turn.speaker === "owner" ? "owner" : x.speaker === "owner" ? "unknown" : x.speaker ?? "unknown", ...(turn.voice ? { voice: line(turn.voice, 40) } : {}) };
    if (next.speaker !== "person") delete next.person;
    if (next.speaker !== x.speaker) changed++;
    return next;
  };
  const claimsFile = join(home, "state/claims", `${record.id}.json`), kept = readJsonOr(claimsFile, undefined);
  if (kept?.schema === "memory-wiki.claims/1" && Array.isArray(kept.claims)) {
    writeJson(claimsFile, { ...kept, claims: kept.claims.map(c => {
      if (c.review === "confirmed" || c.review === "refuted") return c;
      const { accepts, ...rest } = c, agreed = accepts && !turnOfQuote(turns, accepts.quote, ["owner"]) ? (changed++, rest) : c;
      const turn = c.basis === "stated" && c.speaker !== "assistant" ? turnOfQuote(turns, c.quote, ["owner", "unknown"]) : undefined;
      return turn ? put(agreed, turn) : agreed;
    }) });
  }
  const read = extraction(home, record.id);
  if (read) {
    writeJson(join(home, "state/extractions", `${record.id}.json`), { ...read, mentions: read.mentions.map(m => {
      const turn = m.quote ? turnOfQuote(turns, m.quote, ["owner", "unknown"]) : undefined;
      if (!turn) return m;
      // Whose a project is was read from who speaks: said to be the owner's in words that are not theirs, it is not known.
      const person = m.person, next = put(m, turn);
      return { ...next, ...(person ? { person } : {}), ...(m.whose === "owner" && next.speaker !== "owner" ? { whose: "unknown" } : {}) };
    }) });
  }
  return changed;
}

// ---- A second reading (memory-wiki.review/1) ----
// Another model than the one that read a source says, claim by claim, whether the source says it. It decides nothing
// alone: a claim both agree on is `agreed`, the other is `disputed` and waits for a third word. What it found that the
// first reading missed goes through the same check of the quote as any claim.

export const REVIEW_VERSION = "review/1";
export const VERDICTS = ["agreed", "disputed"];
/** Why a claim is disputed. */
export const DISPUTES = ["not-said", "more-than-quote", "wrong-speaker", "wrong-kind", "wrong-date", "other"];

/** What one source's review must look like; the reasons it does not. */
export function reviewProblems(x) {
  const p = [];
  if (!x || typeof x !== "object") return ["not an object"];
  if (typeof x.id !== "string") p.push("id is missing");
  if (!Array.isArray(x.verdicts)) return [...p, "verdicts is not a list"];
  x.verdicts.forEach((v, i) => {
    if (typeof v?.claim !== "string") p.push(`verdicts[${i}].claim is missing`);
    if (!VERDICTS.includes(v?.verdict)) p.push(`verdicts[${i}].verdict is not one of ${VERDICTS.join(", ")}`);
    if (v?.verdict === "disputed" && !DISPUTES.includes(v?.why)) p.push(`verdicts[${i}].why is not one of ${DISPUTES.join(", ")}`);
  });
  if (x.missed !== undefined) {
    if (!Array.isArray(x.missed)) p.push("missed is not a list");
    else { if (x.missed.length > 20) p.push("more than 20 missed claims"); x.missed.forEach((c, i) => p.push(...claimProblems(c, i))); }
  }
  return p;
}

/** Two names of a model are the same reader when they are the same words, whatever the case and the signs. */
const sameReader = (a, b) => norm(a ?? "") !== "" && norm(a ?? "") === norm(b ?? "");

/**
 * The claims of a source after a second reading: each verdict is kept with who gave it (`reviews`), and `review`
 * becomes `agreed` or `disputed` when the reviewer is another model than the reader, and the owner did not settle it
 * (`confirmed`, `refuted`); a claim already disputed stays so. What the reviewer found (`missed`, already checked
 * against the source) is added with `found: "review"`; when it is the same words of the same speaker as a claim
 * the reviewer disputes, it is kept on that claim as `proposed`. Returns `{ claims, agreed, disputed, added, proposed, same }`.
 */
export function reviewedClaims(list, verdicts, missed, reviewer) {
  const by = new Map(verdicts.map(v => [v.claim, v]));
  let agreed = 0, disputed = 0, same = 0;
  const out = list.map(c => {
    const v = by.get(c.id);
    if (!v) return c;
    const mine = sameReader(c.reader?.model, reviewer.model);
    if (mine) same++;
    const reviews = [...(c.reviews ?? []), { by: reviewer.model, verdict: v.verdict, ...(v.verdict === "disputed" ? { why: v.why } : {}), ...(v.note ? { note: line(v.note, 300) } : {}) }];
    const settled = c.review === "confirmed" || c.review === "refuted" || c.review === "disputed" || c.review === "rejected";
    const review = mine || settled ? c.review : v.verdict;
    if (!mine && !settled) { if (v.verdict === "agreed") agreed++; else disputed++; }
    return { ...c, reviews, review };
  });
  // The same words of the same speaker, said otherwise: the reviewer's version of a claim it disputes. It is kept
  // beside the claim (`proposed`), which stays as the first reader wrote it until a third word settles it.
  const at = new Map(out.map((c, i) => [c.id, i]));
  let proposed = 0;
  const more = [];
  for (const c of missed) {
    const i = at.get(c.id);
    if (i === undefined) { more.push({ ...c, found: "review" }); continue; }
    const first = out[i], v = by.get(first.id);
    if (v?.verdict !== "disputed" || sameReader(first.reader?.model, reviewer.model) || first.review === "confirmed" || first.review === "refuted") continue;
    out[i] = { ...first, proposed: { by: reviewer.model, text: c.text, kind: c.kind, ...(c.date ? { date: c.date } : {}) } };
    proposed++;
  }
  return { claims: [...out, ...more], agreed, disputed, added: more.length, proposed, same };
}

// ---- A third reading (memory-wiki.arbitration/1) ----
// A third model, another than the reader and than the reviewer, reads the source again for the claims the two do not
// agree on. It is given the claim alone, never the objection nor who said what, among claims both agreed on (the
// controls), so that it judges the source and not the quarrel. It judges what is affirmed, not the words: a claim
// whose meaning is in the source is `agreed`, with better words beside it when it gives some; a claim that affirms
// what the source does not is `rejected`. The owner's word stays above both.

export const ARBITRATION_VERSION = "arbitrate/2";

/** What one source's third reading must look like; the reasons it does not. */
export function arbitrationProblems(x) {
  const p = [];
  if (!x || typeof x !== "object") return ["not an object"];
  if (typeof x.id !== "string") p.push("id is missing");
  if (!Array.isArray(x.verdicts)) return [...p, "verdicts is not a list"];
  x.verdicts.forEach((v, i) => {
    if (typeof v?.claim !== "string") p.push(`verdicts[${i}].claim is missing`);
    if (!VERDICTS.includes(v?.verdict)) p.push(`verdicts[${i}].verdict is not one of ${VERDICTS.join(", ")}`);
    if (v?.verdict === "disputed" && !DISPUTES.includes(v?.why)) p.push(`verdicts[${i}].why is not one of ${DISPUTES.join(", ")}`);
    if (v?.right !== undefined && (typeof v.right?.text !== "string" || !v.right.text.trim() || !CLAIM_KINDS.includes(v.right?.kind))) p.push(`verdicts[${i}].right is not a text and a kind`);
  });
  return p;
}

/**
 * The claims of a source after a third reading. Only a `disputed` claim is touched, and only by a model that neither
 * read the source nor reviewed that claim: its verdict is kept (`reviews`, `as: "third"`), and `review` becomes
 * `agreed` (what the claim affirms is in the source) or `rejected`, with the third reader's version as `proposed`
 * when it gave one: better words for a claim that stands, what the source does say for one that does not. A verdict
 * about a claim both readings agreed on is a control: it changes nothing and is counted (`controls`, and `strict`,
 * those the third reader disputes), which tells how severe that reader is.
 * Returns `{ claims, upheld, reworded, rejected, same, settled, controls, strict }`.
 */
export function arbitratedClaims(list, verdicts, arbiter) {
  const by = new Map(verdicts.map(v => [v.claim, v]));
  let upheld = 0, reworded = 0, rejected = 0, same = 0, settled = 0, controls = 0, strict = 0;
  const claims = list.map(c => {
    const v = by.get(c.id);
    if (!v) return c;
    if (c.review !== "disputed" && c.review !== "agreed") { settled++; return c; }
    if (sameReader(c.reader?.model, arbiter.model) || (c.reviews ?? []).some(r => sameReader(r.by, arbiter.model))) { same++; return c; }
    if (c.review === "agreed") { controls++; if (v.verdict === "disputed") strict++; return c; }
    const reviews = [...(c.reviews ?? []), { by: arbiter.model, as: "third", verdict: v.verdict, ...(v.verdict === "disputed" ? { why: v.why } : {}), ...(v.note ? { note: line(v.note, 300) } : {}) }];
    const better = v.right ? { proposed: { by: arbiter.model, text: line(v.right.text, 400), kind: v.right.kind } } : {};
    if (v.verdict === "agreed") { upheld++; if (v.right) reworded++; const { proposed, ...rest } = c; void proposed; return { ...rest, reviews, review: "agreed", ...better }; }
    rejected++;
    return { ...c, reviews, review: "rejected", ...better };
  });
  return { claims, upheld, reworded, rejected, same, settled, controls, strict };
}

/**
 * Which part of a source read in parts a claim goes with: the part that holds its quote; else the part its place
 * (`at`) is in, the time of a line of a recording or the number of a turn of a conversation; else the first.
 */
export function partOfClaim(parts) {
  const words = parts.map(p => ` ${norm(p)} `);
  const seconds = t => String(t).split(":").reduce((n, x) => n * 60 + Number(x), 0);
  let turn = 1;
  const starts = parts.map(p => {
    const time = /^\[(\d{2,}:\d{2}(?::\d{2})?)\] /m.exec(p)?.[1], from = turn;
    turn += (p.match(/^\*\*[^*:\n]{1,40}:\*\* /gm) ?? []).length;
    return { time: time === undefined ? undefined : seconds(time), turn: from };
  });
  const placed = c => {
    const at = String(c.at ?? "").trim();
    const key = /^\d{2,}:\d{2}(?::\d{2})?$/.test(at) ? "time" : /^\d+$/.test(at) ? "turn" : undefined;
    if (!key) return 0;
    const v = key === "time" ? seconds(at) : Number(at);
    let i = 0;
    starts.forEach((s, j) => { if (s[key] !== undefined && s[key] <= v) i = j; });
    return i;
  };
  return c => { const first = norm(String(c.quote ?? "").split(/…|\.{3}/)[0]); const i = first ? words.findIndex(w => w.includes(` ${first} `)) : -1; return i < 0 ? placed(c) : i; };
}

// ---- The owner's word on a claim, and the measure it gives (memory-wiki.measure/1) ----
// Only the owner makes a claim `confirmed` or `refuted`. Each word is also one measured point: of the claims the owner
// looked at, how many were right, counted for the whole and for what matters most (what is kept as the owner's own
// decision, commitment or preference), and by what the second reading had said of them.

/**
 * The owner's word on the claim that gave one fact of a page of the brain (`{ page, text }`: the page and the words
 * of the fact, as the claim keeps them in `fact`): `keep` confirms it, `drop` refutes it, `correct` keeps the owner's
 * own words in its place (the first words stay in `corrected.from`). The owner's last word wins over an earlier one.
 * Returns `{ source, id, review }`, or `{ problem }` and nothing is changed: no claim gave that fact (written by
 * something else than the readings), or the words are missing. To run under the lock of the memory.
 */
export function settleFact(home, { page, text, decision, said }, at) {
  if (!["keep", "drop", "correct"].includes(decision)) return { problem: { en: "the decision is not keep, drop or correct", fr: "la décision n'est pas keep, drop ou correct" } };
  // The words the owner gives are the claim: words of the memory that say who speaks, left before it, are not part of it.
  const words = bare(line(said ?? "", 500)).slice(0, 400);
  if (decision === "correct" && !words) return { problem: { en: "the words to keep in its place are missing", fr: "les mots à garder à sa place manquent" } };
  for (const f of claimFiles(home)) {
    const i = f.claims.findIndex(c => c.fact?.page === page && norm(c.fact.text) === norm(text));
    if (i < 0) continue;
    const c = f.claims[i], word = decision === "keep" ? "confirmed" : decision === "drop" ? "refuted" : "corrected";
    // What the owner said is false stays so: only the owner's own words in its place change it. Kept, it would be
    // told as true; left out, the text of the page would say it again with nothing against it.
    if (c.review === "refuted" && decision !== "correct") return { problem: { en: "the owner said this is false: only words to keep in its place change it", fr: "le propriétaire a dit que ceci est faux : seuls des mots à garder à sa place le changent" } };
    // Kept or said again by the owner, a claim a reading had ended holds again: the owner's word is the last one.
    const { ended: _ended, ...held } = c;
    const next = { ...(decision === "drop" ? c : held), ...(decision === "correct" ? { text: words, corrected: { from: c.corrected?.from ?? c.text, at } } : {}),
      review: decision === "drop" ? "refuted" : "confirmed", reviews: [...(c.reviews ?? []), { by: "owner", verdict: word, at }] };
    writeJson(join(home, "state/claims", `${f.id}.json`), { ...f.file, claims: f.claims.map((x, j) => j === i ? next : x) });
    return { source: f.id, id: c.id, review: next.review };
  }
  return { unclaimed: true, problem: { en: "no claim of the memory gave this fact", fr: "aucune affirmation de la mémoire n'a donné ce fait" } };
}

/** A claim kept as the owner's own decision, commitment or preference. */
export const ownerDecision = c => c.speaker === "owner" && ["decision", "commitment", "preference"].includes(c.kind);

/** Every claims file of the memory: `[{ id, file, claims }]`. */
export function claimFiles(home) {
  const dir = join(home, "state/claims");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(f => f.endsWith(".json")).sort().map(f => ({ id: f.slice(0, -5), file: readJsonOr(join(dir, f), undefined) }))
    .filter(x => x.file?.schema === "memory-wiki.claims/1" && Array.isArray(x.file.claims)).map(x => ({ ...x, claims: x.file.claims }));
}

/**
 * The measure of the memory, from the claims the owner settled: `{ all, owner, agreed, disputed, unreviewed, said,
 * interpreted }`, each `{ asked, right }`. `owner`: the claims kept as the owner's decisions; `agreed`, `disputed`,
 * `unreviewed`: by what the last reading before the owner's word had said (the second, or the third when there was one).
 */
export function measureOf(home) {
  const groups = ["all", "owner", "agreed", "disputed", "unreviewed", "said", "interpreted"];
  const m = Object.fromEntries(groups.map(g => [g, { asked: 0, right: 0 }]));
  for (const f of claimFiles(home)) for (const c of f.claims) {
    if (c.review !== "confirmed" && c.review !== "refuted") continue;
    const before = (c.reviews ?? []).filter(r => r.by !== "owner").at(-1)?.verdict;
    const into = ["all", ...(ownerDecision(c) ? ["owner"] : []), before === "agreed" ? "agreed" : before === "disputed" ? "disputed" : "unreviewed", c.basis === "stated" ? "said" : "interpreted"];
    // A claim the owner had to say again was not right as it was written.
    for (const g of into) { m[g].asked++; if (c.review === "confirmed" && !c.corrected) m[g].right++; }
  }
  return m;
}

/** The claims kept of one source (state/claims/<id>.json), or none. */
export function claims(home, id) {
  const j = readJsonOr(join(home, "state/claims", `${id}.json`), undefined);
  return j?.schema === "memory-wiki.claims/1" && Array.isArray(j.claims) ? j.claims : [];
}

// ---- Whose a project or a book is ----
// A recording holds several voices: a project spoken of in it is not the owner's for that. Each mention of a project or
// a book says whose the source says it is (`whose`: `owner`, `person` with the name, `unknown`), and `owner` is kept
// only when the mention quotes the owner's own turn. A page is the owner's only by such words or by the owner's answer.

export const WHOSE = ["owner", "person", "unknown"];
/** The kinds that are someone's: what is built, written or run by a person. */
export const OWNED_KINDS = ["project", "book"];

/**
 * Whose an entity is, from the owner's answer or else from its moments: `{ is, person?, by, sure }`. `is`: `owner`,
 * `person` (with `person`, the name the sources give), `other` (not the owner's, nobody named) or `unknown`. `by`:
 * `owner` (the owner's answer), `words` (the owner's own quoted words), `reading` (what a reader understood of the
 * sources), `none`. `sure` only for the first two: a reading never settles it, and sources that disagree settle nothing.
 */
export function whoseOf(e, list = []) {
  if (!OWNED_KINDS.includes(e?.kind)) return undefined;
  if (e.whose?.by === "owner" && ["owner", "person", "other"].includes(e.whose.is)) return { is: e.whose.is, ...(e.whose.person ? { person: e.whose.person } : {}), by: "owner", sure: true };
  const mine = list.filter(m => m.whose === "owner").length;
  const people = new Map();
  for (const m of list) if (m.whose === "person" && m.person) { const k = norm(m.person); if (k) people.set(k, { name: m.person, count: (people.get(k)?.count ?? 0) + 1 }); }
  if (mine && !people.size) return { is: "owner", by: "words", sure: true };
  if (!mine && people.size === 1) return { is: "person", person: [...people.values()][0].name, by: "reading", sure: false };
  return { is: "unknown", by: mine || people.size ? "reading" : "none", sure: false };
}

/**
 * Every moment of the memory, by entity: each mention of each source that was read, given to the entity its name
 * leads to (a split name: the sense its source was given). `{ moments: { <entity id>: Moment[] }, unknown: Map<name,
 * Mention[]> }`, the moments sorted by date. A moment: `{ source, kind, title, date, dated, said, quote?, speaker?, name, whose?, person? }`
 * (`speaker`: who says the quote, `owner` or `unknown`: a voice of a recording nobody named; `whose`: whose thing the
 * source says it is, see `whoseOf`).
 */
export function momentsOf(home, all = entities(home)) {
  const index = nameIndex(all), given = assigned(home);
  const moments = {}, unknown = new Map();
  for (const s of sources(home)) {
    const x = extraction(home, s.id);
    if (!x) continue;
    for (const m of x.mentions) {
      const n = norm(m.name);
      const moment = { source: s.id, kind: s.kind, title: s.title, date: m.date ?? x.date ?? s.created, dated: m.date || x.date ? "source" : s.dated, said: m.said, ...(m.quote ? { quote: m.quote, speaker: m.speaker ?? "unknown", ...(m.voice ? { voice: m.voice } : {}) } : {}), name: m.name, as: m.kind, ...(m.whose ? { whose: m.whose, ...(m.whose === "person" && m.person ? { person: m.person } : {}) } : {}) };
      const id = given[`${s.id}\n${n}`] ?? index.get(n);
      if (id && all[id]) (moments[id] ??= []).push(moment);
      else { if (!unknown.has(n)) unknown.set(n, []); unknown.get(n).push(moment); }
    }
  }
  for (const list of Object.values(moments)) list.sort((a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source));
  return { moments, unknown };
}

/** The synthesis an agent wrote of an entity, or undefined: `{ today, evolution, changes: { <source>: text }, moments, at }`. */
export function synthesis(home, id) {
  const j = readJsonOr(join(home, "state/syntheses", `${id}.json`), undefined);
  return j && typeof j.today === "string" ? j : undefined;
}

/** What an agent's synthesis must look like; the reasons it does not. */
export function synthesisProblems(x) {
  const p = [];
  if (!x || typeof x !== "object") return ["not an object"];
  if (typeof x.today !== "string" || !x.today.trim()) p.push("today is missing");
  if (x.today?.length > 1500) p.push("today is longer than 1500 characters");
  if (x.evolution !== undefined && typeof x.evolution !== "string") p.push("evolution is not a text");
  if (x.evolution?.length > 2500) p.push("evolution is longer than 2500 characters");
  if (x.changes !== undefined && (typeof x.changes !== "object" || Array.isArray(x.changes) || Object.values(x.changes).some(v => typeof v !== "string"))) p.push("changes is not { <source id>: text }");
  if (x.ended !== undefined && (typeof x.ended !== "object" || x.ended === null || Array.isArray(x.ended) || Object.values(x.ended).some(v => typeof v !== "string"))) p.push("ended is not { <claim>: <claim> }");
  return p;
}

// ---- What is read in a day ----
// Reading costs the owner's model: the import and the nightly look share one count of the characters given to the
// agents in a day (state/budget.json), and stop at the limit the owner chose (state/settings.json, `daily`).

/**
 * The characters a day may give to the agents, by the owner's choice, named by the hours of recordings they are
 * (an hour of recording is about 25,000 characters of transcript, measured on a whole account); `none` is no limit,
 * `stop` is nothing: no agent reads, whatever starts the flow (an arrival, the hour, the night, a person).
 */
export const DAILY = { stop: 0, h6: 150_000, h20: 500_000, h60: 1_500_000, h100: 2_500_000, h200: 5_000_000, none: Infinity };
/**
 * The choice in force: the one of this run (kept for the next ones), else the one kept, else `stop`. A memory whose
 * owner never chose reads nothing: reading spends the owner's model, so it starts with a choice, never by itself.
 */
export function dailyChoice(home, input) {
  const settings = readJsonOr(join(home, "state/settings.json"), {});
  const asked = input?.inputs?.daily;
  if (Object.hasOwn(DAILY, asked ?? "") && settings.daily !== asked) writeJson(join(home, "state/settings.json"), { ...settings, daily: asked });
  return Object.hasOwn(DAILY, asked ?? "") ? asked : Object.hasOwn(DAILY, settings.daily ?? "") ? settings.daily : "stop";
}
/** The day of this machine, `YYYY-MM-DD`: a day's count starts again at its midnight. */
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** What today may still read: `{ choice, limit, spent, left }`, in characters. */
export function budget(home, input) {
  const choice = dailyChoice(home, input), limit = DAILY[choice];
  const b = readJsonOr(join(home, "state/budget.json"), {}), spent = b.day === localDay() && Number.isFinite(b.chars) ? b.chars : 0;
  return { choice, limit, spent, left: Math.max(0, limit - spent) };
}
/** Counts characters the agents read today: what was read to the end, not what was only handed out. */
export function spend(home, chars) {
  const b = readJsonOr(join(home, "state/budget.json"), {}), day = localDay();
  writeJson(join(home, "state/budget.json"), { day, chars: (b.day === day && Number.isFinite(b.chars) ? b.chars : 0) + Math.max(0, Math.round(chars)) });
}

// ---- The words of the pages ----

const WORDS = {
  en: { undated: "date of the file, not of what is said", byAgent: "Written by an AI from the path below. Only the quotes of the path are words that were said.",
    whose: { owner: "The owner's own.", person: n => `Of ${n}, not the owner's.`, other: "Not the owner's.", unknown: "Whose it is is not known. What is said about it here, by the owner or by anyone, does not make it theirs.", reading: "Understood by an AI from the sources, not confirmed." } },
  fr: { undated: "date du fichier, pas de ce qui est dit", byAgent: "Écrit par une IA à partir du cheminement ci-dessous. Seules les citations du cheminement sont des paroles dites.",
    whose: { owner: "Au propriétaire.", person: n => `De ${n}, pas du propriétaire.`, other: "Pas au propriétaire.", unknown: "À qui c'est n'est pas connu. Ce qui en est dit ici, par le propriétaire ou par un autre, n'en fait pas le sien.", reading: "Compris par une IA à partir des sources, non confirmé." } },
};
const SOURCE_WORDS = { en: { chatgpt: "ChatGPT conversation", claude: "Claude conversation", audio: "Audio note", video: "Video", photo: "Photo of a note", note: "Note" },
  fr: { chatgpt: "Conversation ChatGPT", claude: "Conversation Claude", audio: "Note audio", video: "Vidéo", photo: "Photo de note", note: "Note" } };
export const languageOf = input => (input?.inputs?.language === "en" ? "en" : input?.inputs?.language === "fr" ? "fr" : readJsonOr(join(memoryHome(input), "state/settings.json"), {}).language === "en" ? "en" : "fr");

/**
 * A text of a source or of an agent, as plain words in a page: no link, no image, no HTML, no code block and no heading
 * of its own. A page opened by the owner asks nothing of the network, whatever a source says.
 */
export const inert = s => String(s ?? "").replace(/[\\`~<[\]]/g, "\\$&").replace(/^(\s*)#/gm, "$1\\#");

/** An entity has a page of its own when it is more than one passing mention: two moments, or not an idea. */
export const hasPage = (e, list) => !e.held && list.length > 0 && (list.length >= 2 || e.kind !== "idea");
/** What the memory holds once the names are placed: `{ pages, entities, moments }`, counted. */
export function memoryCounts(home) {
  const all = entities(home), { moments } = momentsOf(home, all);
  return { pages: Object.values(all).filter(e => hasPage(e, moments[e.id] ?? [])).length, entities: Object.keys(all).length, moments: Object.values(moments).reduce((n, l) => n + l.length, 0) };
}

// ---- The pages in the brain (gbrain) ----
// The brain of the machine is where the memory lives: one page per idea, project, person, experience and book, and
// one per source that was read, in a source of the brain that is the memory's own. A page is gbrain's own shape: what
// it is now above `<!-- timeline -->`, its dated moments below, each with a link to the page of its source (the link
// is what draws the graph: two pages are linked when a source speaks of both). The tables of facts and of takes of a
// page are gbrain's and the owner's: this script never writes them, and keeps them when it writes a page again.
// Every page says `facts_backstop: false`: the brain does not read a page of the memory to make facts of its own from
// it (a fact a model understood, with no source and no one who said it). What a source says enters the brain by the
// facts of the memory and by the words of the owner, each with where it comes from.

/** The folder and the type of gbrain for each kind of page. */
export const BRAIN_FOLDER = { idea: "ideas", project: "projects", person: "people", experience: "experiences", book: "media/books" };
export const BRAIN_TYPE = { idea: "concept", project: "project", person: "person", experience: "note", book: "media" };
const BRAIN_SUBTYPE = { experience: "experience", book: "book" };
/** One segment of a slug of the brain: lower case letters, digits and "-". An id that is not one keeps a mark of itself. */
const segment = id => (/^[a-z0-9][a-z0-9-]{0,79}$/.test(id) && !id.endsWith("-") ? id : `${slug(id).slice(0, 40)}-${sha(id).slice(0, 8)}`);
/** The slug of an entity's page, and of a source's page, in the brain. */
export const brainSlug = e => `${BRAIN_FOLDER[e.kind]}/${segment(e.id)}`;
export const sourceSlug = s => `sources/${s.kind}/${s.created.slice(0, 4)}/${segment(s.id)}`;

/**
 * The id of the memory's source for a space. gbrain takes 1 to 32 characters (a-z, 0-9, "-", none at an end): a space
 * whose name does not fit keeps its first letters and a mark of its whole name, so two spaces never share a source.
 */
export function brainSource(space) {
  if (space === "default") return "alta-memory";
  const whole = `alta-memory-${space}`;
  if (whole.length <= 32 && !whole.endsWith("-")) return whole;
  return `alta-memory-${space.slice(0, 11).replace(/-+$/, "")}-${sha(space).slice(0, 8)}`;
}

// ---- The claims as facts of the brain (gbrain) ----
// What the readings keep of a source (state/claims) is written in the brain as facts (`remember`), one per claim, on
// the page the claim is about when the memory has one, on the page of its source otherwise. An agent that asks the
// brain receives the words of a fact before anything else: so each fact says in its own words who said it, and
// whether it was said, understood by a reader, or contested. The register stays the fine record (the quote, who
// read, who reviewed) and the only place that knows which fact is which claim. Nobody is given words by guess: what a
// voice nobody named said is not written, nor what two readings of three rejected. What the owner refuted is written
// as the owner's word that it is false: the text of a page or of a source may still say it, and an agent reads both.

/** The seven kinds of a claim in the five of a fact of the brain. What a reader understood is always a belief. */
export const FACT_KIND = { fact: "fact", event: "event", decision: "commitment", commitment: "commitment", preference: "preference", belief: "belief", idea: "belief" };
/** How a fact says who speaks, in the language of the memory. */
const SAYS = {
  en: { owner: "The owner said: ", person: n => `${n} said: `, understood: "Understood by an AI from a source, said by no one: ", contested: "Contested, two readings disagree: ", confirmed: "The owner confirmed: ", refuted: "The owner said this is false: ",
    ended: (day, by) => `No longer current since ${day}, ended by: ${by} Before: ` },
  fr: { owner: "Le propriétaire a dit : ", person: n => `${n} a dit : `, understood: "Compris par une IA à partir d'une source, dit par personne : ", contested: "Contesté, deux lectures ne s'accordent pas : ", confirmed: "Le propriétaire a confirmé : ", refuted: "Le propriétaire a dit que ceci est faux : ",
    ended: (day, by) => `Plus d'actualité depuis le ${day}, terminé par : ${by} Avant : ` },
};
const ENDED_LEADS = Object.values(SAYS).map(says => new RegExp(`^${says.ended("\u0001", "\u0002").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace("\u0001", ".{0,40}?").replace("\u0002", ".{0,220}?")}`));
/** A sentence without the words of the memory that say who speaks, when it begins with them (not a person's name: a name is part of what is said). */
export function bare(text) {
  let t = String(text ?? "");
  for (let again = true; again;) {
    again = false;
    // "No longer current since <day>, ended by: <a sentence> Before: ", before the fact that was ended.
    for (const lead of ENDED_LEADS) { const m = lead.exec(t); if (m) { t = t.slice(m[0].length).trimStart(); again = true; } }
    for (const says of Object.values(SAYS)) for (const lead of [says.contested, says.owner, says.understood, says.confirmed, says.refuted]) if (t.startsWith(lead)) { t = t.slice(lead.length).trimStart(); again = true; }
  }
  return t;
}
/** What the owner typed or confirmed: the only facts whose provenance is this word alone. */
export const OWNER_SAID = "user_said";
/** What the owner said is false: the owner's word too, and told apart, since it is not kept or left out like another. */
export const OWNER_SAID_FALSE = `${OWNER_SAID} · false`;

/**
 * The fact a claim gives: `{ text, kind, provenance, origin }`, or undefined when it gives none. `source`: the slug
 * of the page of the claim's source; `personSlug(name)`: the page of a person the memory knows, or undefined.
 * - the words: who speaks, then the claim. The owner's own words (or an AI's proposal the owner accepted in their
 *   words), a person by their name, "understood by an AI" for what a reader understood, "contested" before any of
 *   them while two readings disagree, "the owner confirmed" once the owner said it is true; the owner's correction
 *   is the owner's own words.
 * - provenance: `<source> · <owner | people/<slug> | none> · <said | understood | contested>`; `user_said` alone once
 *   the owner confirmed or corrected.
 * - kind: what was understood, or is contested, is a belief, whatever the reader called it.
 * - refuted by the owner: the owner's word that it is false ("the owner said this is false"), `user_said`, a fact.
 * - none: rejected by two readings of three, said by a voice nobody named, an AI's own words
 *   the owner did not accept.
 */
export function factOf(c, source, personSlug = () => undefined, lang = "en", ender) {
  const says = SAYS[lang] ?? SAYS.en, kind = FACT_KIND[c.kind], words = line(c.text, 400);
  if (!kind || !words || c.review === "rejected") return undefined;
  if (c.review === "refuted") return { text: `${says.refuted}${words}`, kind: "fact", provenance: OWNER_SAID_FALSE, origin: "user_said" };
  // Ended by a later claim: still told, as what was said before, with what ended it and since when.
  const past = f => (ender ? { ...f, text: `${says.ended(ender.date, plainEnd(ender.text))}${f.text}`, provenance: `${f.provenance.replace(/ · (said|understood|contested)$/, "")} · ended` } : f);
  if (c.review === "confirmed") return past({ text: `${c.corrected ? says.owner : says.confirmed}${words}`, kind, provenance: OWNER_SAID, origin: "user_said" });
  const who = saidBy(c);
  if (c.basis === "stated" && !who) return undefined;
  const person = who === "person" ? line(c.person, 80) : "";
  const holder = who === "owner" ? "owner" : person ? personSlug(person) ?? "none" : "none";
  const state = c.review === "disputed" ? "contested" : c.basis === "stated" ? "said" : "understood";
  return past({ text: `${state === "contested" ? says.contested : ""}${who === "owner" ? says.owner : person ? says.person(person) : says.understood}${words}`, kind: state === "said" ? kind : "belief", provenance: `${source} · ${holder} · ${state}`, origin: "tool_output" });
}
/** Who said a claim word for word: `owner` (their words, or an AI's the owner accepted), `person` (a named one), or nobody (``). */
export const saidBy = c => (c.basis !== "stated" ? "" : c.speaker === "owner" || (c.speaker === "assistant" && Boolean(c.accepts)) ? "owner" : c.speaker === "person" && c.person ? "person" : "");
/** The words of the claim that ended another, inside the fact of the one it ended: short, one sentence closed. */
const plainEnd = t => { const w = line(t, 200).replace(/[.…!?\s]+$/, ""); return `${w}.`; };
/** The name of a claim across the memory: its source and its id. */
export const claimRef = (source, id) => `${source}/${id}`;

/**
 * The claims that end another one, by their name: `Map<ref, { text, date }>`. A claim ends another only while it
 * holds: said word for word by the owner or a named person, and neither rejected nor said false since.
 */
export function enders(home) {
  const days = new Map(sources(home).map(s => [s.id, s.created])), out = new Map();
  for (const f of claimFiles(home)) for (const c of f.claims) if (canEnd(c)) out.set(claimRef(f.id, c.id), { text: c.text, date: c.date ?? days.get(f.id) ?? "" });
  return out;
}
const canEnd = c => c.review !== "rejected" && c.review !== "refuted" && Boolean(line(c.text ?? "", 400)) && (c.review === "confirmed" || Boolean(saidBy(c)));
const ownerWord = c => c.review === "confirmed" || saidBy(c) === "owner";

/**
 * The claims about each page, as given to the agent that writes its synthesis, to say which one ends another:
 * `Map<entity id, [{ id, date, who, text }]>`, the 150 latest of a page. Only the claims that are told (neither
 * rejected nor said false) and not ended yet; `who`: `owner`, a person's name, or `nobody` (understood by a reader).
 */
export function pageClaims(home, all = entities(home)) {
  const names = nameIndex(all), days = new Map(sources(home).map(s => [s.id, s.created])), out = new Map();
  for (const f of claimFiles(home)) for (const c of f.claims) {
    const e = c.about ? all[names.get(norm(c.about))] : undefined;
    if (!e || c.review === "rejected" || c.review === "refuted" || c.ended || !FACT_KIND[c.kind] || !line(c.text ?? "", 400)) continue;
    if (!out.has(e.id)) out.set(e.id, []);
    const who = saidBy(c);
    out.get(e.id).push({ id: claimRef(f.id, c.id), date: c.date ?? days.get(f.id) ?? "", who: ownerWord(c) ? "owner" : who === "person" ? line(c.person, 80) : "nobody", text: line(c.text, 400) });
  }
  for (const [id, list] of out) out.set(id, list.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).slice(-150));
  return out;
}

/**
 * Keeps what the agent that wrote a page said of its claims: `ended` is `{ <older claim>: <the later claim that ends
 * it> }`, by the names given in the page's file. Kept only when both were given, the later one is not earlier in
 * time, it was said word for word by the owner or a named person (what a reader understood ends nothing), and it
 * does not end the owner's own word with somebody else's. The older claim keeps `ended: { by, at }`. Returns how
 * many were kept and how many left out. To run under the lock of the memory.
 */
export function keepEndings(home, given, ended, at = now()) {
  if (!ended || typeof ended !== "object" || Array.isArray(ended)) return { kept: 0, left: 0 };
  const known = new Map((Array.isArray(given) ? given : []).map(c => [c.id, c])), files = new Map(claimFiles(home).map(f => [f.id, f]));
  const find = ref => { const cut = String(ref).lastIndexOf("/"), f = files.get(String(ref).slice(0, cut)); return f ? { f, i: f.claims.findIndex(c => c.id === String(ref).slice(cut + 1)) } : undefined; };
  let kept = 0, left = 0;
  for (const [older, later] of Object.entries(ended).slice(0, 20)) {
    const a = known.get(older), b = known.get(later), x = a && b && older !== later ? find(older) : undefined, y = x ? find(later) : undefined;
    const old = x?.f.claims[x.i], next = y?.f.claims[y.i];
    if (!old || !next || old.ended || next.ended?.by === older || b.date < a.date || !canEnd(next) || (ownerWord(old) && !ownerWord(next))) { left++; continue; }
    x.f.claims[x.i] = { ...old, ended: { by: later, at } };
    writeJson(join(home, "state/claims", `${x.f.id}.json`), { ...x.f.file, claims: x.f.claims });
    kept++;
  }
  return { kept, left };
}

/** The rows of the table of facts of a page of the brain: `[{ row, text, active, source }]` (a row struck is not active; `source`: where the fact comes from). */
export function factRows(content) {
  const m = /<!--- gbrain:facts:begin -->([\s\S]*?)<!--- gbrain:facts:end -->/.exec(String(content ?? ""));
  if (!m) return [];
  return m[1].split("\n").filter(l => /^\| \d+ \|/.test(l)).map(l => l.split(/(?<!\\)\|/).slice(1, -1).map(x => x.trim().replace(/\\\|/g, "|")))
    .map(cells => ({ row: Number(cells[0]), text: cells[1].replace(/^~~([\s\S]*)~~$/, "$1"), active: !cells[1].startsWith("~~") && !cells[7], source: cells[8] ?? "" }));
}

/** One line of plain words: what a source or an agent says never makes a link, a heading or a table of the page. */
const plain = (s, max) => inert(line(s, max)).replace(/\|/g, "\\|");
/** A header of a page (YAML): strings quoted, lists of strings. */
function header(meta) {
  const value = v => (Array.isArray(v) ? `[${v.map(x => JSON.stringify(x)).join(", ")}]` : typeof v === "string" ? JSON.stringify(v) : String(v));
  return `---\n${Object.entries(meta).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)).map(([k, v]) => `${k}: ${value(v)}`).join("\n")}\n---\n`;
}

/**
 * Every page the memory gives to the brain, from what it holds: `[{ slug, kind, title, content, origin? }]`. First the
 * sources that feed a page (their text, as it was said: `origin: "tool_output"`), then the pages. Nothing is read
 * from the brain and nothing is written.
 */
const FALSE_HEADING = "## Said false by the owner", SOURCE_TEXT_HEADING = "## The source, as it was said";
export function brainPages(home, lang) {
  const w = WORDS[lang], sw = SOURCE_WORDS[lang];
  const all = entities(home), { moments } = momentsOf(home, all);
  const records = new Map(sources(home).map(s => [s.id, s]));
  const paged = Object.values(all).filter(e => hasPage(e, moments[e.id] ?? [])).sort((a, b) => a.id.localeCompare(b.id));
  const out = [], fed = new Set();
  for (const e of paged) for (const m of moments[e.id]) if (records.has(m.source)) fed.add(m.source);
  // What the owner said is false, on the page of its source and on the page it is about: said before the text, which
  // may still say it.
  const names = nameIndex(all), falseOn = new Map(), says = SAYS[lang] ?? SAYS.en;
  const isFalse = (key, words) => { if (!falseOn.has(key)) falseOn.set(key, []); if (!falseOn.get(key).includes(words) && falseOn.get(key).length < 50) falseOn.get(key).push(words); };
  for (const f of claimFiles(home)) for (const c of f.claims) {
    if (c.review !== "refuted" || !line(c.text, 400)) continue;
    isFalse(`source:${f.id}`, line(c.text, 400));
    const e = c.about ? all[names.get(norm(c.about))] : undefined;
    if (e) isFalse(`page:${e.id}`, line(c.text, 400));
  }
  const falseLines = key => (falseOn.get(key) ?? []).map(t => `- ${says.refuted}${plain(t, 400)}`);
  for (const id of [...fed].sort()) {
    const s = records.get(id);
    let text = "";
    try { text = readFileSync(join(home, s.text ?? s.file), "utf8").replace(/^---\n[\s\S]*?\n---\n/, ""); } catch { /* a photo, a sound: its page says what it is */ }
    out.push({ slug: sourceSlug(s), kind: "source", title: s.title, origin: "tool_output",
      content: `${header({ type: "source", title: line(s.title, 200) || s.id, alta_kind: "source", facts_backstop: false, kind: s.kind, date: s.created, dated: s.dated, raw: s.text ?? s.file })}\n${falseLines(`source:${id}`).length ? `${FALSE_HEADING}\n\n${falseLines(`source:${id}`).join("\n")}\n\n${SOURCE_TEXT_HEADING}\n\n` : ""}${text.trim() || sw[s.kind]}\n` });
  }
  for (const e of paged) {
    const list = moments[e.id], syn = synthesis(home, e.id), mine = whoseOf(e, list);
    const aliases = [...new Set((e.names ?? []).filter(n => n && n !== norm(e.title)))].slice(0, 20);
    const parts = [header({ type: BRAIN_TYPE[e.kind], subtype: BRAIN_SUBTYPE[e.kind], title: line(e.title, 200), aliases, alta_kind: e.kind, facts_backstop: false,
      ...(mine ? { whose: mine.is, whose_person: mine.person ? line(mine.person, 80) : undefined, whose_by: mine.by } : {}) }), ""];
    if (e.about) parts.push(plain(e.about, 400), "");
    if (mine) parts.push(`*${mine.is === "person" ? w.whose.person(plain(mine.person, 80)) : w.whose[mine.is]}${mine.by === "reading" && mine.is !== "unknown" ? ` ${w.whose.reading}` : ""}*`, "");
    if (falseLines(`page:${e.id}`).length) parts.push(FALSE_HEADING, "", ...falseLines(`page:${e.id}`), "");
    if (syn) {
      parts.push("## Executive Summary", "", `*${w.byAgent}*`, "", inert(syn.today.trim()), "");
      if (syn.evolution?.trim()) parts.push("## How it changed", "", inert(syn.evolution.trim()), "");
    }
    parts.push("<!-- timeline -->", "", "## Timeline", "");
    // The newest moment first, as the brain writes its own.
    for (const m of [...list].reverse()) {
      const s = records.get(m.source);
      parts.push(`- **${m.date}** | ${s ? `[[${sourceSlug(s)}]]` : sw[m.kind] ?? m.kind} — ${plain(m.said, 400) || "…"}${m.dated === "file" ? ` (${w.undated})` : ""}`);
      if (m.quote) parts.push(`  « ${plain(m.quote, 400)} » (${m.speaker === "owner" ? "owner" : m.voice ? plain(m.voice, 40) : "?"})`);
      if (syn?.changes?.[m.source]) parts.push(`  Change: ${plain(syn.changes[m.source], 400)}`);
    }
    out.push({ slug: brainSlug(e), kind: e.kind, title: e.title, content: `${parts.join("\n").trim()}\n` });
  }
  return out;
}

const FENCES = ["facts", "takes"];
/** The headings this script writes above the timeline, and the one of the table of facts. */
const OURS = new Set(["executive summary", "how it changed", "facts", "said false by the owner", "the source, as it was said"]);
const MOMENT = /^- \*\*(\d{4}-\d{2}-\d{2})\*\*/;
/** The moments of a text of timeline: `[{ date, text, ours }]`, each a line and the indented lines under it. `ours`: its source is a page of a source of the memory. */
function momentsIn(text) {
  const out = [];
  for (const l of String(text ?? "").split("\n")) {
    const m = MOMENT.exec(l);
    if (m) out.push({ date: m[1], text: l, ours: /^- \*\*[\d-]+\*\* \| \[\[sources\//.test(l) });
    else if (out.length && /^\s+\S/.test(l)) out.at(-1).text += `\n${l}`;
  }
  return out;
}
/**
 * What a page of the brain holds that this script did not write, to keep when the page is written again:
 * `{ facts?, takes?, sections: [text], moments: [{ date, text }] }`. The tables of facts and of takes with their
 * heading; the sections above the timeline under another heading than ours (what an agent or the owner added: a
 * state, open threads); the moments of the timeline whose source is not a page of a source of the memory.
 */
export function fencesOf(content) {
  let text = String(content ?? "").replace(/^---\n[\s\S]*?\n---\n/, "");
  const out = { sections: [], moments: [] };
  for (const k of FENCES) {
    const m = new RegExp(`(?:^|\\n)(## [^\\n]*\\n\\s*)?<!--- gbrain:${k}:begin -->[\\s\\S]*?<!--- gbrain:${k}:end -->`).exec(text);
    if (m) { out[k] = m[0].trim(); text = text.replace(m[0], "\n"); }
  }
  const [above, below = ""] = text.split("<!-- timeline -->");
  for (const part of above.split(/\n(?=## )/).slice(1)) if (!OURS.has(norm(part.split("\n")[0].slice(3))) && part.trim().includes("\n")) out.sections.push(part.trim());
  out.moments = momentsIn(below).filter(m => !m.ours).map(({ date, text: t }) => ({ date, text: t }));
  return out;
}
/** A page written again, with what the brain held beside it: the other sections and the facts above the timeline, the other moments in their place by date, the takes at the end. */
export function withFences(content, kept) {
  let text = content;
  const above = [...(kept.sections ?? []), ...(kept.facts ? [kept.facts] : [])];
  // A page with no timeline (the page of a source) keeps them at its end, where the brain writes them.
  if (above.length) text = text.includes("<!-- timeline -->") ? text.replace("<!-- timeline -->", `${above.join("\n\n")}\n\n<!-- timeline -->`) : `${text.trim()}\n\n${above.join("\n\n")}\n`;
  if (kept.moments?.length) {
    const at = text.indexOf("## Timeline"), ours = momentsIn(text.slice(at));
    // The newest first; on the same day, the memory's own moment before the one added.
    const all = [...ours, ...kept.moments].map((m, i) => ({ ...m, i })).sort((a, b) => b.date.localeCompare(a.date) || a.i - b.i);
    text = `${text.slice(0, at)}## Timeline\n\n${all.map(m => m.text).join("\n")}\n`;
  }
  if (kept.takes) text = `${text.trim()}\n\n${kept.takes}\n`;
  return text;
}

/** A line added to state/log.md: what a run did, and when. */
export function logLine(home, text) {
  const file = join(home, "state/log.md");
  writeText(file, `${existsSync(file) ? readFileSync(file, "utf8") : ""}- ${now().slice(0, 16).replace("T", " ")} · ${text}\n`);
}

/**
 * What names what a synthesis was written from: its moments and what the owner said is false about the page. A source
 * that says something else since, or a word of the owner since, makes it due again.
 */
const momentsKey = (list, e, saidFalse = []) => sha(JSON.stringify([list.map(m => [m.source, m.date, m.said, m.speaker ?? "", m.whose ?? "", m.person ?? ""]), whoseOf(e, list) ?? "", ...(saidFalse.length ? [saidFalse] : [])]));

/**
 * What the owner said is false, by page: `Map<entity id, [words]>`, thirty a page at most. A refuted claim counts for
 * the page it is `about`; one that is about no page of the memory counts for every page its source speaks of, since
 * nothing says which one it meant.
 */
export function falseByPage(home, all = entities(home), moments = momentsOf(home, all).moments) {
  const names = nameIndex(all), fedBy = new Map(), out = new Map();
  for (const [id, list] of Object.entries(moments)) for (const m of list) { if (!fedBy.has(m.source)) fedBy.set(m.source, new Set()); fedBy.get(m.source).add(id); }
  for (const f of claimFiles(home)) for (const c of f.claims) {
    const words = line(c.text ?? "", 400);
    if (c.review !== "refuted" || !words) continue;
    const e = c.about ? all[names.get(norm(c.about))] : undefined;
    for (const id of e ? [e.id] : fedBy.get(f.id) ?? []) { if (!out.has(id)) out.set(id, []); if (!out.get(id).includes(words)) out.get(id).push(words); }
  }
  for (const [id, list] of out) out.set(id, list.sort().slice(0, 30));
  return out;
}

/**
 * The pages an agent writes the synthesis of in this run: the entities with a page whose moments changed since their
 * synthesis, the ones with the most new moments first, 100 at most (the others wait for the next run). Each gets a
 * file `<id>.json` in `out` with its moments, and `out/items.json` lists them. `only`: a set of entity ids, or all.
 * While reading is stopped (`daily`: `stop`, or never chosen) no page is given to an agent: they stay due.
 */
export function planPages(home, out, only) {
  if (budget(home).choice === "stop") { writeJson(join(out, "items.json"), { items: [] }); return { items: 0, waiting: 0, stopped: true }; }
  const all = entities(home), { moments } = momentsOf(home, all);
  const records = new Map(sources(home).map(s => [s.id, s]));
  const saidFalse = falseByPage(home, all, moments), told = pageClaims(home, all), due = [];
  for (const e of Object.values(all)) {
    const list = moments[e.id] ?? [];
    if (!hasPage(e, list) || (only && !only.has(e.id))) continue;
    const syn = synthesis(home, e.id);
    const no = saidFalse.get(e.id) ?? [];
    if (syn?.of !== momentsKey(list, e, no)) due.push({ e, list, syn, no, fresh: list.length - (syn?.moments ?? 0) });
  }
  due.sort((a, b) => b.fresh - a.fresh || a.e.id.localeCompare(b.e.id));
  const items = [];
  for (const { e, list, syn, no } of due.slice(0, 100)) {
    // A path longer than 150 moments is given by its first 50 and its last 100: the start, and what is new.
    const shown = list.length > 150 ? [...list.slice(0, 50), ...list.slice(-100)] : list;
    const mine = whoseOf(e, list);
    writeJson(join(out, `${e.id}.json`), { id: e.id, kind: e.kind, title: e.title, about: e.about ?? "", ...(mine ? { whose: mine } : {}), moments: list.length, shown: shown.length,
      path: shown.map(m => ({ source: m.source, what: records.get(m.source)?.kind, date: m.date, said: m.said, ...(m.quote ? { quote: m.quote, speaker: m.speaker ?? "unknown", ...(m.voice ? { voice: m.voice } : {}) } : {}),
        ...(m.whose ? { whose: m.whose, ...(m.person ? { person: m.person } : {}) } : {}) })),
      ...(no.length ? { false: no } : {}), ...((told.get(e.id)?.length ?? 0) > 1 ? { claims: told.get(e.id) } : {}), ...(syn ? { before: { today: syn.today, evolution: syn.evolution ?? "" } } : {}) });
    items.push({ id: itemId(e.id), title: line(e.title, 120), file: `${e.id}.json`, entity: e.id, moments: list.length, of: momentsKey(list, e, no) });
  }
  writeJson(join(out, "items.json"), { items });
  return { items: items.length, waiting: Math.max(0, due.length - 100) };
}
/** An item id of a list (^[a-z][a-z0-9-]{0,31}$) from an entity id, which may be longer or start with a digit. */
export const itemId = id => (/^[a-z][a-z0-9-]{0,31}$/.test(id) ? id : `p-${sha(id).slice(0, 12)}`);

/** Keeps the syntheses the agents wrote in this run (`folders`: { <item>: folder }); returns { kept, refused: [why] }. */
export function keepSyntheses(home, listDir, folders) {
  const items = readJsonOr(join(listDir ?? "", "items.json"), { items: [] }).items ?? [];
  let kept = 0, ended = 0;
  const refused = [];
  for (const it of items) {
    const dir = folders?.[it.id];
    if (!dir) continue;
    const x = readJsonOr(join(dir, "synthesis.json"), undefined);
    const problems = synthesisProblems(x);
    if (problems.length) { refused.push(`${it.entity}: ${problems[0]}`); continue; }
    const ends = keepEndings(home, readJsonOr(join(listDir ?? "", it.file ?? ""), {}).claims, x.ended);
    ended += ends.kept;
    writeJson(join(home, "state/syntheses", `${it.entity}.json`), { today: x.today.trim(), evolution: (x.evolution ?? "").trim(), changes: x.changes ?? {}, moments: it.moments, of: it.of, at: now() });
    kept++;
  }
  return { kept, refused, ended };
}

// ---- The event, said to the owner's server (alta-event-0.1 §6) ----

const LOOPBACK = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;

/** The owner's server: ALTA_SERVER and ALTA_TOKEN, else ~/.local/share/alta/server.json (loopback only). */
function server() {
  const { ALTA_SERVER: url, ALTA_TOKEN: token } = process.env;
  if (url && token) {
    try { const u = new URL(url); if (u.protocol === "http:" || u.protocol === "https:") return { url: u.origin, token }; } catch { /* below */ }
  }
  try {
    const j = readJson(join(homedir(), ".local/share/alta/server.json"));
    if (j.schema === "alta.server/0.1" && typeof j.url === "string" && LOOPBACK.test(j.url) && typeof j.token === "string" && j.token) return { url: j.url, token: j.token };
  } catch { /* below */ }
  return undefined;
}

/**
 * Says a chart's event: `POST /api/events`, the token in a header, never in the address. Returns { ok, id?, error? };
 * never throws. Facts only: a number, an id, never a text of the memory.
 */
export async function emit(name, data, { id, space } = {}) {
  const s = server();
  if (!s) return { ok: false, error: { en: "no server of this machine is running", fr: "aucun serveur de cette machine ne tourne" } };
  try {
    const r = await fetch(`${s.url}/api/events`, {
      method: "POST", signal: AbortSignal.timeout(30_000),
      headers: { "X-Alta-Token": s.token, Origin: s.url, "Content-Type": "application/json" },
      body: JSON.stringify({ name, data, source: "memory-wiki", ...(id ? { id } : {}), ...(space ? { space } : {}) }),
    });
    let body = {};
    try { body = await r.json(); } catch { /* none */ }
    if (r.status === 201) return { ok: true, id: body.event?.id };
    const answer = `${r.status}${body.error ? `: ${String(body.error).slice(0, 160)}` : ""}`;
    return { ok: false, error: { en: `the server answered ${answer}`, fr: `le serveur a répondu ${answer}` } };
  } catch (e) {
    return { ok: false, error: { en: `the server of this machine does not answer (${e.name})`, fr: `le serveur de cette machine ne répond pas (${e.name})` } };
  }
}

// ---- Speech to text ----

export const AUDIO = new Set(["mp3", "m4a", "aac", "wav", "flac", "ogg", "opus", "aiff", "wma"]);
export const VIDEO = new Set(["mp4", "mov", "m4v", "mkv", "avi", "mts", "webm"]);
export const PHOTO = new Set(["jpg", "jpeg", "png", "webp", "heic", "gif"]);
export const NOTE = new Set(["md", "txt"]);
export const WHISPER_MODEL = () => process.env.FLOW_WHISPER_MODEL ?? join(homedir(), ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");

const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Why the words cannot be transcribed on this machine, or undefined. */
export function localMissing() {
  if (!tool("ffmpeg")) return { en: "ffmpeg is not installed (Homebrew: brew install ffmpeg)", fr: "ffmpeg n'est pas installé (Homebrew : brew install ffmpeg)" };
  if (!tool("whisper-cli")) return { en: "whisper-cli is not installed (the machine part of Alta OS installs it)", fr: "whisper-cli n'est pas installé (la partie machine d'Alta OS l'installe)" };
  try { if (!statSync(WHISPER_MODEL()).isFile()) throw new Error(); } catch { return { en: "the voice model is not there (install the chart local-transcription)", fr: "le modèle de voix n'est pas là (installer le chart local-transcription)" }; }
  return undefined;
}

/** The sound of a file as a 16 kHz mono wav in `dir`; its path, or { why }. */
export function wavOf(file, dir, name) {
  const wav = join(dir, `${name}.wav`);
  const r = run(tool("ffmpeg") ?? "ffmpeg", ["-hide_banner", "-nostats", "-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav], { timeout: 60 * 60_000 });
  return r.code === 0 ? { wav } : { why: { en: "its sound could not be read", fr: "son contenu sonore n'a pas pu être lu" } };
}

/**
 * The words of a recording, on this machine (whisper-cli): `{ text, speakers: 1, engine: "local" }` or `{ why }`. One
 * paragraph a segment, its time in front. It does not tell voices apart.
 */
export function transcribeLocal(file, dir, name) {
  const missing = localMissing();
  if (missing) return { why: missing };
  const a = wavOf(file, dir, name);
  if (a.why) return a;
  const base = join(dir, name);
  try {
    const w = run(tool("whisper-cli"), ["-m", WHISPER_MODEL(), "-f", a.wav, "-l", "auto", "-oj", "-of", base, "-np"], { timeout: 6 * 60 * 60_000 });
    if (w.code !== 0) {
      const last = w.err.trim().split("\n").pop()?.slice(0, 120) ?? w.code;
      return { why: { en: `whisper-cli failed (${last})`, fr: `whisper-cli a échoué (${last})` } };
    }
    const j = readJson(`${base}.json`);
    const lines = [];
    for (const seg of j.transcription ?? []) {
      const text = String(seg.text ?? "").trim();
      if (!text || /^\[.*\]$|^\(.*\)$/.test(text)) continue;
      lines.push(`[${clock(Number(seg.offsets?.from ?? 0) / 1000)}] ${text}`);
    }
    return { text: lines.join("\n"), speakers: 1, engine: "local", ...(typeof j.result?.language === "string" ? { language: j.result.language } : {}) };
  } catch (e) {
    return { why: { en: `the transcription could not be read (${e.name})`, fr: `la transcription n'a pas pu être lue (${e.name})` } };
  } finally {
    rmSync(a.wav, { force: true });
    rmSync(`${base}.json`, { force: true });
  }
}

/** What ElevenLabs answered, as a text: one paragraph each time the voice changes, its time and its speaker in front. */
export function scribeText(answer) {
  const words = Array.isArray(answer?.words) ? answer.words : [];
  const turns = [];
  for (const w of words) {
    if (w.type === "audio_event") continue;
    const who = typeof w.speaker_id === "string" ? w.speaker_id : "speaker_0";
    const last = turns.at(-1);
    if (!last || last.who !== who || (Number(w.start) - last.end > 20 && w.type !== "spacing")) turns.push({ who, start: Number(w.start) || 0, end: Number(w.end) || 0, text: String(w.text ?? "") });
    else { last.text += String(w.text ?? ""); last.end = Number(w.end) || last.end; }
  }
  const speakers = new Set(turns.map(t => t.who));
  const names = new Map([...speakers].sort().map((s, i) => [s, `Voice ${i + 1}`]));
  const text = turns.map(t => `[${clock(t.start)}] ${speakers.size > 1 ? `${names.get(t.who)}: ` : ""}${t.text.trim()}`).filter(l => !/\]\s*(Voice \d+:)?\s*$/.test(l)).join("\n");
  return { text: text || String(answer?.text ?? "").trim(), speakers: Math.max(1, speakers.size) };
}

/**
 * The words of a recording, by ElevenLabs (the file leaves the machine): `{ text, speakers, engine: "elevenlabs" }` or
 * `{ why }`. The key is the step's secret ELEVENLABS_API_KEY, sent in a header only.
 */
export async function transcribeElevenLabs(file, dir, name) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return { why: { en: "the secret ELEVENLABS_API_KEY is not set", fr: "le secret ELEVENLABS_API_KEY manque" } };
  // The sound alone is sent, as a small file: a video's picture never leaves the machine.
  const small = join(dir, `${name}.m4a`);
  const r = run(tool("ffmpeg") ?? "ffmpeg", ["-hide_banner", "-nostats", "-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "aac", "-b:a", "48k", small], { timeout: 60 * 60_000 });
  if (r.code !== 0) return { why: { en: "its sound could not be read", fr: "son contenu sonore n'a pas pu être lu" } };
  try {
    const form = new FormData();
    form.append("model_id", process.env.FLOW_SCRIBE_MODEL ?? "scribe_v2");
    form.append("diarize", "true");
    form.append("tag_audio_events", "false");
    form.append("timestamps_granularity", "word");
    form.append("file", new Blob([readFileSync(small)]), `${name}.m4a`);
    const res = await fetch(`${process.env.FLOW_ELEVENLABS_URL ?? "https://api.elevenlabs.io"}/v1/speech-to-text`, { method: "POST", headers: { "xi-api-key": key }, body: form, signal: AbortSignal.timeout(2 * 60 * 60_000) });
    if (!res.ok) return { why: { en: `ElevenLabs answered ${res.status}`, fr: `ElevenLabs a répondu ${res.status}` } };
    const j = await res.json();
    return { ...scribeText(j), engine: "elevenlabs", ...(typeof j.language_code === "string" ? { language: j.language_code } : {}) };
  } catch (e) {
    return { why: { en: `ElevenLabs did not answer (${e.name})`, fr: `ElevenLabs n'a pas répondu (${e.name})` } };
  } finally {
    rmSync(small, { force: true });
  }
}

// ---- Plaud: the transcripts of the owner's Plaud account, read with Plaud's own program ----
//
// `plaud` (@plaud-ai/cli) is signed in by the owner once (`plaud login`, a page of Plaud where they agree); it keeps
// its session itself. It reads the account: nothing is sent to Plaud from here. A recording of the archive is the
// account's recording that has its name and its length; the day cannot tell them apart (Plaud keeps the day a file was
// sent, not the day it was recorded).

// Plaud refuses a reading when too many came in a short time, and its service is at times out of reach: both pass, so
// the reading is tried again after a wait (the one Plaud asks for, 2 s at least; 5 tries). `FLOW_PLAUD_WAIT_MS` is the
// shortest wait (the tests shorten it). `{ json }` or `{ why }`.
export const plaud = (args, timeout = 120_000) => {
  const bin = tool("plaud");
  if (!bin) return { why: { en: "Plaud's program (plaud) is not installed", fr: "le programme de Plaud (plaud) n'est pas installé" } };
  const least = Number(process.env.FLOW_PLAUD_WAIT_MS ?? 2000) || 0;
  let r;
  for (let turn = 0; turn < 5; turn++) {
    r = run(bin, [...args, "--json"], { timeout, env: { PLAUD_TELEMETRY_DISABLED: "1" } });
    const said = r.err + r.out;
    if (r.code === 0 || !/\[(RATE_LIMITED|UNREACHABLE)\]/.test(said)) break;
    const asked = Number(/retry after (\d+)\s*s/i.exec(said)?.[1]) || 0;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.max(asked * 1000, least) * (turn + 1));
  }
  if (r.code !== 0) {
    // What Plaud says of the failure is its line with a code in brackets (a mark may stand before it), not the id of the request that ends its answer.
    const lines = (r.err || r.out).trim().split("\n"), said = (lines.find(l => /^[^\[\w]*\[[A-Z_]+\]/.test(l)) ?? lines.pop()).replace(/^[^\[\w]+/, "");
    const signedOut = /\[AUTH\]/.test(r.err + r.out) || (!/\[[A-Z_]+\]/.test(r.err + r.out) && /login|logged|auth|token|session/i.test(r.err + r.out));
    if (signedOut) return { why: { en: "Plaud is not connected (plaud login)", fr: "Plaud n'est pas connecté (plaud login)" } };
    const command = `plaud ${args.slice(0, 2).join(" ")}`;
    return { why: { en: `${command} failed: ${line(said, 160)}`, fr: `${command} a échoué : ${line(said, 160)}` } };
  }
  try { return { json: JSON.parse(r.out) }; } catch { return { why: { en: `plaud ${args.slice(0, 2).join(" ")} did not answer JSON`, fr: `plaud ${args.slice(0, 2).join(" ")} n'a pas répondu en JSON` } }; }
};

/** The recordings of the account whose transcript is ready: `{ recordings: [{ id, key, ms }] }` or `{ why }`. 5000 at most. Plaud gives a state to few recordings (1: done, another number: at work or failed) and none to most, which have their transcript: only another number is not ready. */
export function plaudRecordings() {
  const recordings = [];
  let cursor;
  for (let page = 0; page < 50; page++) {
    const r = plaud(["recordings", "list", "--limit", "100", ...(cursor ? ["--cursor", String(cursor)] : [])]);
    if (r.why) return { why: r.why };
    for (const x of Array.isArray(r.json.recordings) ? r.json.recordings : []) {
      if (typeof x?.file_id === "string" && typeof x.name === "string") recordings.push({ id: x.file_id, key: norm(x.name), ms: Number(x.duration_ms) || 0, ready: x.file_task_status === 1 || x.file_task_status == null });
    }
    cursor = r.json.next_cursor;
    if (!cursor) break;
  }
  return { recordings };
}

/** The length of a recording in milliseconds (ffprobe), or 0 when it cannot be read. */
export function lengthOf(file) {
  const r = run(tool("ffprobe") ?? "ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", file], { timeout: 120_000 });
  return r.code === 0 ? Math.round((Number(r.out.trim()) || 0) * 1000) : 0;
}

/**
 * The account's recording that is this file: the same name and the same length, within 2 s. Undefined when
 * none is, when two are, or when a length is not known: the name alone would give another recording's words.
 */
export function plaudMatch(recordings, name, ms) {
  const key = norm(name);
  const same = recordings.filter(r => r.key === key && ms > 0 && r.ms > 0 && Math.abs(r.ms - ms) <= 2000);
  return same.length === 1 ? same[0] : undefined;
}

/**
 * What Plaud's segments say, one paragraph a turn: `{ text, speakers, renamed }`. A voice keeps the label Plaud gives
 * it, as written, alone or not. `renamed`: the voices somebody named by hand in Plaud, `{ "<label>": "<the label Plaud
 * first gave>" }`: a name that was typed, never one that was guessed.
 */
export function plaudText(items) {
  const turns = [], renamed = {};
  for (const it of Array.isArray(items) ? items : []) {
    const said = String(it?.content ?? "").trim();
    if (!said) continue;
    const label = String(it.speaker ?? "").trim(), first = String(it.original_speaker ?? "").trim();
    const who = label || first, last = turns.at(-1);
    if (label && first && label !== first) renamed[label] = first;
    if (last && last.who === who && (Number(it.start_time) || 0) - last.end < 20_000) { last.text += ` ${said}`; last.end = Number(it.end_time) || last.end; }
    else turns.push({ who, start: Number(it.start_time) || 0, end: Number(it.end_time) || 0, text: said });
  }
  const speakers = new Set(turns.map(t => t.who));
  return { text: turns.map(t => `[${clock(t.start / 1000)}] ${t.who ? `${t.who.replace(/[:\n]/g, " ")}: ` : ""}${t.text}`).join("\n"), speakers: Math.max(1, speakers.size), renamed };
}

/** The segments of the transcript Plaud made of one recording, and its sound's id: `{ items, sound? }` or `{ why }`. */
export function plaudSegments(id) {
  const got = plaud(["recordings", "get", id, "--download-links"]);
  if (got.why) return { why: got.why };
  const contents = Array.isArray(got.json.contents) ? got.json.contents : [];
  const part = contents.find(c => c?.content_type === "TRANSCRIPT" && typeof c.content_id === "string");
  if (!part) return { why: { en: "Plaud has no transcript of this recording", fr: "Plaud n'a pas de transcription de cet enregistrement" } };
  const items = [];
  let cursor;
  for (let page = 0; page < 200; page++) {
    const r = plaud(["recordings", "content", id, "--content-id", part.content_id, "--limit", "500", ...(cursor ? ["--cursor", String(cursor)] : [])]);
    if (r.why) return { why: r.why };
    items.push(...(Array.isArray(r.json.items) ? r.json.items : []));
    cursor = r.json.next_cursor;
    if (!cursor || r.json.complete === true) break;
  }
  const sound = contents.find(c => c?.content_type === "AUDIO" && c.download_available === true && typeof c.object_id === "string")?.object_id;
  return { items, ...(sound ? { sound } : {}) };
}

/** The transcript Plaud made of one recording of the account: `{ text, speakers, engine: "plaud" }` or `{ why }`. */
export function transcribePlaud(recording) {
  if (!recording.ready) return { why: { en: "Plaud has not finished its transcript", fr: "Plaud n'a pas fini sa transcription" } };
  const got = plaudSegments(recording.id);
  if (got.why) return got;
  const t = plaudText(got.items);
  return t.text ? { ...t, engine: "plaud" } : { why: { en: "Plaud heard no word", fr: "Plaud n'a entendu aucune parole" } };
}

// ---- Who speaks: the sound of a recording, listened to on this machine (the module owner-voice) ----

/** What this machine knows of the owner's voice: the module's own counts, never the voiceprint. */
export const voiceKept = () => (tool("owner-voice") ? readJsonOr(join(homedir(), ".local/share/alta/owner-voice/state.json"), undefined) : undefined);

/** The recording of the Plaud account a followed note was made from, or undefined. `ids`: the ids of state/follow.json. */
export function plaudOrigin(home, record, ids = Object.keys(readJsonOr(join(home, "state/follow.json"), {}).plaud ?? {})) {
  const mark = record.kind === "note" && new RegExp(`\\${sep}plaud\\${sep}[^\\${sep}]* ([0-9a-f]{6})\\.md$`).exec(String(record.origin ?? ""))?.[1];
  return mark ? ids.find(id => sha(id).slice(0, 6) === mark) : undefined;
}

/** A recording in words whose sound can be listened to: a file of the archive, or a recording of the Plaud account. */
export const hasSound = (home, record, ids) => !!record.text && (((record.kind === "audio" || record.kind === "video") && !!record.file) || !!plaudOrigin(home, record, ids));

/**
 * The sources to read later: the recordings whose sound is about to be listened to, so that who speaks is known when
 * they are read. None when the voice is not known, or when the listening has not run for a day or cannot go on.
 */
export function awaitsHearing(home) {
  const h = readJsonOr(join(home, "state/hearing.json"), undefined);
  if (voiceKept()?.state !== "ready" || !h || h.problem || Date.now() - Date.parse(h.at) > 24 * 60 * 60_000) return () => false;
  const ids = Object.keys(readJsonOr(join(home, "state/follow.json"), {}).plaud ?? {});
  return s => hasSound(home, s, ids) && !existsSync(join(home, "state/heard", `${s.id}.json`));
}

/**
 * Where each segment of a transcript stands in the lines of its text: `[{ line, chars, from, to, voice }]`, or undefined
 * when they are not the same words (the transcript was changed since). Segments: `{ from, to, voice, text }`, in seconds.
 */
export function placeSegments(said, segments) {
  const out = [], lines = [...said];
  let i = 0, pos = 0;
  for (const s of segments) {
    const t = flat(s.text);
    if (!t) continue;
    if (lines[i] && pos >= lines[i].text.length) { i++; pos = 0; }
    // Words before a colon that were said, not a voice: the line holds them too.
    if (lines[i] && pos === 0 && !lines[i].text.startsWith(t) && lines[i].label && !s.voice) lines[i] = { ...lines[i], label: "", text: `${lines[i].label}: ${lines[i].text}` };
    if (!lines[i]?.text.startsWith(t, pos)) return undefined;
    const end = pos + t.length, next = lines[i].text[end] === " " ? end + 1 : end;
    if (next === end && end < lines[i].text.length) return undefined;
    out.push({ line: i, chars: next - pos, from: s.from, to: s.to, voice: s.voice });
    pos = next;
  }
  return lines.length && i === lines.length - 1 && pos === lines[i].text.length ? out : undefined;
}

/**
 * A transcript the owner made elsewhere (Plaud, or any other app) and left beside the recording: the same name with
 * .txt, .srt, .md or .vtt, or `<name>.plaud.txt`. `{ text, engine: "beside" }`, or undefined.
 */
export function transcriptBeside(file) {
  const base = file.slice(0, file.length - extname(file).length);
  for (const ext of [".plaud.txt", ".txt", ".srt", ".vtt", ".md"]) {
    const p = `${base}${ext}`;
    try {
      if (!statSync(p).isFile()) continue;
      const text = readFileSync(p, "utf8").trim();
      if (text) return { text, speakers: /^(speaker|voix|voice|intervenant)\s*\d+/im.test(text) ? 2 : 1, engine: "beside", from: p };
    } catch { /* next */ }
  }
  return undefined;
}
