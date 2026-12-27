// Indexes the new rushes of the rushes folder: for each video file not indexed yet, what ffprobe says of it (duration,
// displayed size, rotation, frame rate, sound), its shots (ffmpeg's scene detection), and its words with their times
// (whisper-cli and the model of the chart local-transcription, on this machine, when they are there). Each rush is kept
// as rushes/<id>.json in the instance's folder, which the other flows of the chart read; the text of its document is
// written in docs/<id>.md for the next step. A rush indexed while no transcription was installed is read again once it
// is there; a transcription that failed is tried three times. A rush whose document was not recorded (the run stopped
// before) is given again, as it was read: the step settle says which ones were. The rushes folder is only read: nothing
// is written in it.
import { readdirSync, rmSync, statSync, writeFileSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
import {
  VIDEO, done, extOf, fail, ffmpegTools, folder, instanceHome, probe, readJson, round, run, settingsOf, sha, step, tool, writeJson,
} from "./lib.mjs";

/** At most this many rushes per run; the others wait for the next one. A file that cannot be read takes no place. */
const PER_RUN = 12;
/** How many times the words of a rush are tried. */
const TRIES = 3;
const MODEL = join(homedir(), ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");

const input = step();
const out = folder(input.writes.index);
const docs = folder(join(out, "docs"));
const settings = settingsOf(input.reads.settings, "rushes");
const { ffmpeg, ffprobe } = ffmpegTools();
const store = folder(join(instanceHome(input), "rushes"));

/** The video files of the folder, four levels deep at most; no hidden file, no link. */
function videos(dir, depth = 4, acc = []) {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
    const p = join(dir, e.name);
    if (e.isDirectory() && depth > 0) videos(p, depth - 1, acc);
    else if (e.isFile() && VIDEO.has(extOf(e.name))) acc.push(p);
  }
  return acc;
}

/** The id of a rush: its path, size and time of change (a file replaced is a new rush). */
const idOf = (path, st) => `r-${sha(`${path}\n${st.size}\n${Math.round(st.mtimeMs)}`).slice(0, 10)}`;

/** The shots: the times ffmpeg sees a change of scene, as [start, end] pairs; a shot of less than half a second joins the one before. */
function shots(file, duration) {
  const r = run(ffmpeg, ["-hide_banner", "-nostats", "-i", file, "-map", "0:v:0", "-an", "-vf", "scale=320:-2,select='gt(scene,0.3)',showinfo", "-f", "null", "-"], { timeout: 60 * 60_000 });
  const cuts = [...r.err.matchAll(/pts_time:([0-9.]+)/g)].map(m => Number(m[1])).filter(t => t > 0 && t < duration);
  const marks = [0];
  for (const t of cuts) if (t - marks[marks.length - 1] >= 0.5) marks.push(round(t, 2));
  if (duration - marks[marks.length - 1] < 0.5 && marks.length > 1) marks.pop();
  return marks.map((s, i) => [s, i + 1 < marks.length ? marks[i + 1] : round(duration, 2)]);
}

/** Why the words cannot be transcribed on this machine, or undefined. */
function transcriptionMissing() {
  if (!tool("whisper-cli")) return { en: "whisper-cli is not installed (the machine part of Alta OS installs it)", fr: "whisper-cli n'est pas installé (la partie machine d'Alta OS l'installe)" };
  try { if (!statSync(MODEL).isFile()) throw new Error(); } catch { return { en: "the voice model is not there (install the chart local-transcription)", fr: "le modèle de voix n'est pas là (installer le chart local-transcription)" }; }
  return undefined;
}

/** The words of a rush with their times, by whisper-cli (one word a segment): { words: [[word, start, end]], lang } or { why }. */
function words(file, id) {
  const wav = join(out, `${id}.wav`), base = join(out, id);
  try {
    const a = run(ffmpeg, ["-hide_banner", "-nostats", "-y", "-i", file, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", wav]);
    if (a.code !== 0) return { why: "its sound could not be read" };
    const w = run(tool("whisper-cli"), ["-m", MODEL, "-f", wav, "-l", "auto", "-ml", "1", "-sow", "-oj", "-of", base, "-np"], { timeout: 2 * 60 * 60_000 });
    if (w.code !== 0) return { why: `whisper-cli failed (${w.err.trim().split("\n").pop()?.slice(0, 120) ?? w.code})` };
    const j = readJson(`${base}.json`);
    const list = [];
    for (const seg of j.transcription ?? []) {
      const text = String(seg.text ?? "").trim();
      if (!text || /^\[.*\]$|^\(.*\)$/.test(text)) continue;
      const s = Number(seg.offsets?.from) / 1000, e = Number(seg.offsets?.to) / 1000;
      if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) continue;
      list.push([text, round(s, 2), round(e, 2)]);
    }
    return { words: list, lang: typeof j.result?.language === "string" ? j.result.language : undefined };
  } catch (e) {
    return { why: `the transcription could not be read (${e.name})` };
  } finally {
    rmSync(wav, { force: true });
    rmSync(`${base}.json`, { force: true });
  }
}

const mmss = t => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** The words grouped in lines: a pause of 0.8 s, the end of a sentence or 12 words ends a line. */
export function linesOf(list) {
  const lines = [];
  let cur = [];
  for (const [i, w] of list.entries()) {
    cur.push(w);
    const next = list[i + 1];
    if (!next || next[1] - w[2] > 0.8 || /[.!?…]$/.test(w[0]) || cur.length >= 12) {
      lines.push({ start: cur[0][1], end: cur[cur.length - 1][2], text: cur.map(x => x[0]).join(" ") });
      cur = [];
    }
  }
  return lines;
}

/** The text of the rush's document: what it is, its shots, its words with their times. 48 KB at most. */
function docOf(r) {
  const head = [
    `- File: \`${r.name}\` (in the rushes folder)`,
    `- Duration: ${r.duration} s · ${r.width}x${r.height}${r.rotation ? ` (turned ${r.rotation}°)` : ""} · ${r.fps} fps · ${r.audio ? "with sound" : "no sound"}`,
    ...(r.created ? [`- Filmed: ${r.created}`] : []),
    `- Rush id: \`${r.id}\``,
    "",
    `## Shots (${r.shots.length})`,
    "",
    ...r.shots.map(([s, e], i) => `${i + 1}. ${mmss(s)} → ${mmss(e)} (${round(e - s, 1)} s)`),
    "",
    "## Words",
    "",
  ];
  const body = r.transcribed ? (r.words.length ? linesOf(r.words).map(l => `- [${mmss(l.start)}–${mmss(l.end)}] ${l.text}`) : ["No words were heard."]) : [`Not transcribed: ${r.why}.`];
  let text = [...head, ...body].join("\n");
  if (text.length > 48_000) text = `${text.slice(0, 48_000)}\n\n(the rest of the words is cut here)`;
  return `${text}\n`;
}

/** What the index kept of a rush, or undefined (none, or a file that cannot be read: the rush is indexed again). */
function keptOf(id) {
  try { return readJson(join(store, `${id}.json`)); } catch { return undefined; }
}

const missing = transcriptionMissing();
const all = videos(settings.rushes);
const todo = [];
for (const p of all) {
  const st = lstatSync(p);
  const id = idOf(p, st);
  const kept = keptOf(id);
  const hear = !!kept && !missing && !kept.transcribed && (kept.tries ?? 0) < TRIES;
  if (!kept || hear || kept.unrecorded) todo.push({ p, st, id, kept, hear });
}
const indexed = [], unreadable = [], failed = [];
let waiting = 0, taken = 0;

/** The words of a rush put in its record, or why there are none. */
function hearWords(rec) {
  if (missing) { rec.why = missing.en; return; }
  const w = words(rec.file, rec.id);
  if (w.why) { rec.why = w.why; rec.tries = (rec.tries ?? 0) + 1; failed.push(rec.name); return; }
  delete rec.why;
  rec.transcribed = true;
  rec.words = w.words;
  if (w.lang) rec.lang = w.lang;
}
/** The rush given to the next step: kept as not recorded until the step settle has seen its document. */
function give(rec, again) {
  rec.unrecorded = true;
  writeJson(join(store, `${rec.id}.json`), rec);
  writeFileSync(join(docs, `${rec.id}.md`), docOf(rec));
  indexed.push({ id: rec.id, name: rec.name, title: `Rush ${rec.name}`, duration: rec.duration, shots: rec.shots.length, words: rec.words.length, transcribed: rec.transcribed, ...(again ? { again: true } : {}), doc: `docs/${rec.id}.md` });
}

for (const { p, st, id, kept, hear } of todo) {
  if (taken >= PER_RUN) { waiting++; continue; }
  if (kept) {
    // Known already: what it is does not change, only its words may come.
    taken++;
    if (hear) hearWords(kept);
    if (kept.transcribed || kept.unrecorded) give(kept, true);
    else writeJson(join(store, `${id}.json`), kept);
    continue;
  }
  const info = probe(ffprobe, p);
  const name = relative(settings.rushes, p);
  if (!info || !info.video) { unreadable.push(name); continue; }
  const rec = {
    schema: "video-editor.rush/1", id, name, file: p, size: st.size, mtime: new Date(st.mtimeMs).toISOString(), indexedAt: new Date().toISOString(),
    duration: info.duration, width: info.width, height: info.height, rotation: info.rotation, fps: info.fps, audio: info.audio,
    ...(info.created ? { created: info.created } : {}),
    shots: shots(p, info.duration), transcribed: false, words: [],
  };
  taken++;
  if (info.audio) hearWords(rec); else rec.transcribed = true;
  give(rec, false);
}
writeJson(join(out, "index.json"), {
  folder: settings.rushes, indexed, unreadable, failed, waiting, known: all.length - todo.length,
  transcription: missing ? { available: false, why: missing.en } : { available: true },
});
const redone = indexed.filter(r => r.again).length;
const fresh = indexed.length - redone, parts = [];
const say = (en, fr) => parts.push({ en, fr });
say(`${fresh} new rushes indexed`, `${fresh} nouveaux rushes indexés`);
if (redone) say(`${redone} given again`, `${redone} donnés à nouveau`);
if (failed.length) say(`the words of ${failed.length} could not be transcribed`, `les paroles de ${failed.length} n'ont pas pu être transcrites`);
if (waiting) say(`${waiting} wait for the next run`, `${waiting} attendent la prochaine exécution`);
if (unreadable.length) say(`${unreadable.length} not readable`, `${unreadable.length} illisibles`);
if (missing && indexed.length) say(`no words: ${missing.en}`, `pas de paroles : ${missing.fr}`);
done(parts.map(p => p.en).join(", "), parts.map(p => p.fr).join(", "));
