// What the scripts of the chart video-editor share: the step's input, files, the programs they run (ffmpeg, ffprobe,
// whisper-cli, always with a constant argv, never a shell), the settings the agent copied from the blocks of the
// space, the instance's own folder, and the event said to the owner's server.
// A flow is copied alone onto the machine, so each flow of the chart carries the same copy of this file
// (tests/video-editor.test.ts checks they stay the same).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, extname, isAbsolute, join, relative, sep } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }
export const sha = s => createHash("sha256").update(String(s)).digest("hex");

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

/** A file of a folder a step wrote, by name, or undefined. */
export function fileIn(dir, name) {
  const p = dir ? join(dir, name) : "";
  return p && existsSync(p) ? p : undefined;
}

/** The video files a rushes folder may hold, by extension (lower case). */
export const VIDEO = new Set(["mp4", "mov", "m4v", "mkv", "avi", "mts", "webm"]);
/** The music files a music folder may hold. */
export const AUDIO = new Set(["mp3", "m4a", "aac", "wav", "flac", "ogg"]);
export const extOf = p => extname(p).slice(1).toLowerCase();

// ---- Programs ----

/** Homebrew's ffmpeg-full is kept apart from the plain formula (which may lack libass and freetype): it comes first. */
const FFMPEG_FULL = ["/opt/homebrew/opt/ffmpeg-full/bin", "/usr/local/opt/ffmpeg-full/bin"];

/** Where a program is: the PATH first, then the places Homebrew and the owner's own bin put it (an engine's PATH is short). */
export function tool(name) {
  const dirs = [...(name === "ffmpeg" || name === "ffprobe" ? FFMPEG_FULL : []), ...String(process.env.PATH ?? "").split(delimiter).filter(Boolean), join(homedir(), ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"];
  for (const d of dirs) {
    const p = join(d, name);
    try { if (statSync(p).isFile()) return p; } catch { /* next */ }
  }
  return undefined;
}

/** Runs a program with a constant argv; returns { code, out, err }. Never a shell. */
export function run(bin, args, { timeout = 30 * 60_000, cwd } = {}) {
  const r = spawnSync(bin, args, {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout, cwd,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: "C" },
  });
  if (r.error) return { code: 127, out: "", err: `${bin} did not run (${r.error.code ?? r.error.message})` };
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
}

/** ffmpeg and ffprobe, or the step fails saying what is missing. */
export function ffmpegTools() {
  const ffmpeg = tool("ffmpeg"), ffprobe = tool("ffprobe");
  if (!ffmpeg || !ffprobe) fail(`${!ffmpeg ? "ffmpeg" : "ffprobe"} is not installed on this machine (Homebrew: brew install ffmpeg-full).`, `${!ffmpeg ? "ffmpeg" : "ffprobe"} n'est pas installé sur cette machine (Homebrew : brew install ffmpeg-full).`);
  return { ffmpeg, ffprobe };
}

/** The filters of `names` this ffmpeg lacks (ass needs libass, drawtext needs freetype). */
export function missingFilters(ffmpeg, names) {
  const r = run(ffmpeg, ["-hide_banner", "-filters"], { timeout: 30_000 });
  const have = new Set(r.out.split("\n").map(l => l.trim().split(/\s+/)[1]).filter(Boolean));
  return names.filter(n => !have.has(n));
}

/** Fails the step when ffmpeg lacks a filter the render needs. */
export function needFilters(ffmpeg, names) {
  const missing = missingFilters(ffmpeg, names);
  if (missing.length) fail(`This ffmpeg has no filter ${missing.join(", ")}: install an ffmpeg built with libass and freetype (Homebrew: brew install ffmpeg-full).`, `Ce ffmpeg n'a pas le filtre ${missing.join(", ")} : installer un ffmpeg avec libass et freetype (Homebrew : brew install ffmpeg-full).`);
}

/** What ffprobe says of a media file: duration, displayed size, rotation, frame rate, audio. Undefined when it is not one. */
export function probe(ffprobe, file) {
  const r = run(ffprobe, ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file], { timeout: 120_000 });
  if (r.code !== 0) return undefined;
  let j;
  try { j = JSON.parse(r.out); } catch { return undefined; }
  const v = (j.streams ?? []).find(s => s.codec_type === "video" && s.disposition?.attached_pic !== 1);
  const a = (j.streams ?? []).find(s => s.codec_type === "audio");
  const duration = Number(j.format?.duration ?? v?.duration ?? a?.duration);
  if (!Number.isFinite(duration) || duration <= 0) return undefined;
  const side = (v?.side_data_list ?? []).find(s => s.rotation !== undefined);
  const rotation = ((Math.round(Number(side?.rotation ?? v?.tags?.rotate ?? 0)) % 360) + 360) % 360;
  const [n, d] = String(v?.avg_frame_rate ?? v?.r_frame_rate ?? "0/1").split("/").map(Number);
  const turned = rotation === 90 || rotation === 270;
  return {
    duration: round(duration),
    video: !!v, audio: !!a,
    width: v ? (turned ? v.height : v.width) : 0,
    height: v ? (turned ? v.width : v.height) : 0,
    rotation,
    fps: d ? round(n / d, 2) : 0,
    ...(j.format?.tags?.creation_time ? { created: String(j.format.tags.creation_time).slice(0, 25) } : {}),
  };
}

export const round = (x, p = 3) => Math.round(x * 10 ** p) / 10 ** p;

// ---- Places ----

/** The run's space: the step's `space`, else ALTA_SPACE, else default. */
export function spaceOf(input) {
  const s = input?.space ?? process.env.ALTA_SPACE ?? "default";
  if (typeof s !== "string" || !/^[a-z][a-z0-9-]{0,39}$/.test(s)) fail(`Not a space id: ${s}`, `Pas un identifiant d'espace : ${s}`);
  return s;
}

/**
 * The instance's own folder, where its scripts keep what outlives a run: the index of the rushes (rushes/<id>.json) and
 * the videos the owner kept (videos/). ~/.local/share/alta/spaces/<space>/charts/video-editor/.
 */
export function instanceHome(input) {
  return join(homedir(), ".local/share/alta/spaces", spaceOf(input), "charts/video-editor");
}

/**
 * A folder the owner named in a block, checked: an absolute path (~ allowed), a folder that exists, in the home but
 * not a hidden folder of it, or on an external drive (/Volumes/<drive>, /media, /mnt, /run/media). Its real path, or a
 * reason.
 */
export function ownerFolder(raw, what) {
  const no = (en, fr) => ({ why: { en, fr } });
  if (typeof raw !== "string" || !raw.trim()) return no(`The block names no ${what.en}.`, `Le bloc ne nomme pas de ${what.fr}.`);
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
  if (/^\/(Volumes|media|mnt|run\/media)\/[^/]+/.test(real)) return { path: real };
  return no(`The ${what.en} must be inside the home folder or on an external drive: ${given}`, `Le ${what.fr} doit être dans le dossier personnel ou sur un disque externe : ${given}`);
}

/** A path inside a folder (no way out), or undefined. */
export function inside(root, rel) {
  if (typeof rel !== "string" || !rel || isAbsolute(rel) || rel.split(/[\\/]/).includes("..")) return undefined;
  const p = join(root, rel);
  const r = relative(root, p);
  return r && !r.startsWith("..") && !isAbsolute(r) ? p : undefined;
}

/**
 * The rushes the index kept (rushes/<id>.json of the instance's folder) that are still in the rushes folder `root`,
 * unchanged: the same file, the same size. Written by the index script only, never by the agent.
 */
export function storedRushes(input, root) {
  const dir = join(instanceHome(input), "rushes");
  let names = [];
  try { names = readdirSync(dir).filter(n => /^r-[0-9a-f]{10}\.json$/.test(n)).sort(); } catch { return []; }
  const out = [];
  for (const n of names) {
    let r;
    try { r = readJson(join(dir, n)); } catch { continue; }
    if (r?.schema !== "video-editor.rush/1" || typeof r.file !== "string" || !r.file.startsWith(root + sep)) continue;
    try { if (statSync(r.file).size !== r.size) continue; } catch { continue; }
    out.push(r);
  }
  return out;
}

/** The music files of a music folder, two levels deep: their paths in it. */
export function musicFiles(root) {
  const acc = [];
  const walk = (dir, depth) => {
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
      const p = join(dir, e.name);
      if (e.isDirectory() && depth > 0) walk(p, depth - 1);
      else if (e.isFile() && AUDIO.has(extOf(e.name))) acc.push(relative(root, p));
    }
  };
  if (root) walk(root, 1);
  return acc.slice(0, 200);
}

// ---- The settings the agent copied from the blocks rushes and brand ----

const HEX = /^#[0-9a-fA-F]{6}$/;
export const DEFAULT_COLORS = { primary: "#111111", secondary: "#F2C14E", text: "#FFFFFF" };

/**
 * settings.json, checked. `need`: "rushes" (the rushes folder must be there) or "look" (colours and font only).
 * Returns { rushes?, music?, colors, font?, fontName, duration } or fails the step.
 */
export function settingsOf(dir, need) {
  const file = fileIn(dir, "settings.json") ?? fail("settings.json is missing: the step locate wrote nothing.", "settings.json manque : l'étape locate n'a rien écrit.");
  let s;
  try { s = readJson(file); } catch { fail("settings.json is not JSON.", "settings.json n'est pas du JSON."); }
  const out = { colors: { ...DEFAULT_COLORS }, fontName: "Arial", duration: 30 };
  if (need === "rushes" || s.rushes !== undefined) {
    const r = ownerFolder(s.rushes, { en: "rushes folder", fr: "dossier des rushes" });
    if (r.why) { if (need === "rushes") fail(r.why); }
    else out.rushes = r.path;
  }
  if (s.music !== undefined && s.music !== null && s.music !== "") {
    const m = ownerFolder(s.music, { en: "music folder", fr: "dossier des musiques" });
    if (m.path) out.music = m.path;
  }
  for (const k of ["primary", "secondary", "text"]) {
    const c = s.colors?.[k];
    if (c !== undefined) { if (!HEX.test(String(c))) fail(`The colour ${k} is not #RRGGBB: ${c}`, `La couleur ${k} n'est pas de la forme #RRGGBB : ${c}`); out.colors[k] = String(c).toUpperCase(); }
  }
  if (typeof s.fontName === "string" && /^[\w .-]{1,60}$/.test(s.fontName.trim())) out.fontName = s.fontName.trim();
  if (s.font !== undefined && s.font !== null && s.font !== "") {
    const f = String(s.font).replace(/^~(?=\/|$)/, homedir());
    if (!isAbsolute(f) || !["ttf", "otf", "ttc"].includes(extOf(f)) || !existsSync(f)) fail(`The font file is not a .ttf, .otf or .ttc file that exists: ${s.font}`, `Le fichier de police n'est pas un fichier .ttf, .otf ou .ttc qui existe : ${s.font}`);
    out.font = f;
  }
  const d = Number(s.duration);
  if (s.duration !== undefined) { if (!Number.isFinite(d) || d < 3 || d > 180) fail(`The duration must be 3 to 180 seconds: ${s.duration}`, `La durée doit être de 3 à 180 secondes : ${s.duration}`); out.duration = d; }
  return out;
}

/** A font file to draw text with: the block's, else a bold font of the system. */
export function fontFile(settings) {
  if (settings.font) return settings.font;
  const candidates = [
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial Bold.ttf", "/System/Library/Fonts/Helvetica.ttc",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf", "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
  ];
  return candidates.find(f => existsSync(f)) ?? fail("No font to draw text with: name a font file in the block brand.", "Aucune police pour écrire le texte : nommer un fichier de police dans le bloc brand.");
}

/** #RRGGBB as ffmpeg writes a colour (0xRRGGBB). */
export const ffColor = hex => `0x${hex.slice(1).toUpperCase()}`;
/** #RRGGBB as ASS writes a colour (&HAABBGGRR), with an alpha 00 (opaque) to FF. */
export const assColor = (hex, alpha = "00") => `&H${alpha}${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`.toUpperCase();

/** The output every video shares: 1080x1920, 30 fps, H.264 and AAC, the index at the start for the networks. */
export const ENCODE = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30",
  "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart"];
/** The loudness of the networks: -14 LUFS, true peak -1.5 dB. */
export const LOUDNORM = "loudnorm=I=-14:TP=-1.5:LRA=11";

/** Checks a rendered video: 1080x1920, its duration near the expected one, with sound. A reason in the two languages, or undefined. */
export function renderedProblem(ffprobe, file, expected) {
  const p = probe(ffprobe, file);
  if (!p) return { en: "the render wrote no readable video", fr: "le rendu n'a écrit aucune vidéo lisible" };
  if (p.width !== 1080 || p.height !== 1920) return { en: `the render is ${p.width}x${p.height}, not 1080x1920`, fr: `le rendu fait ${p.width}x${p.height}, pas 1080x1920` };
  if (!p.audio) return { en: "the render has no sound track", fr: "le rendu n'a pas de piste son" };
  if (Math.abs(p.duration - expected) > 0.25) return { en: `the render lasts ${p.duration} s, not ${round(expected, 2)} s`, fr: `le rendu dure ${p.duration} s, pas ${round(expected, 2)} s` };
  return undefined;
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

/** An event that could not be said: `error` for the files of the run, `said` for the people, in the two languages. */
const unsaid = (en, fr) => ({ error: en, said: { en, fr } });

/**
 * Says a chart's event: `POST /api/events`, the token in a header, never in the address. Returns { ok, id? , error? };
 * never throws. Facts only: a path, a number, an id, never a text of the work.
 */
export async function emit(name, data, { id, space } = {}) {
  const s = server();
  if (!s) return { ok: false, ...unsaid("no server of this machine is running", "aucun serveur de cette machine ne tourne") };
  try {
    const r = await fetch(`${s.url}/api/events`, {
      method: "POST", signal: AbortSignal.timeout(30_000),
      headers: { "X-Alta-Token": s.token, Origin: s.url, "Content-Type": "application/json" },
      body: JSON.stringify({ name, data, source: "video-editor", ...(id ? { id } : {}), ...(space ? { space } : {}) }),
    });
    let body = {};
    try { body = await r.json(); } catch { /* none */ }
    if (r.status === 201) return { ok: true, id: body.event?.id };
    const answer = `${r.status}${body.error ? `: ${String(body.error).slice(0, 160)}` : ""}${body.problems ? ` (${body.problems.join("; ").slice(0, 200)})` : ""}`;
    return { ok: false, ...unsaid(`the server answered ${answer}`, `le serveur a répondu ${answer}`) };
  } catch (e) {
    return { ok: false, ...unsaid(`the server of this machine does not answer (${e.name})`, `le serveur de cette machine ne répond pas (${e.name})`) };
  }
}

/** Today, as YYYY-MM-DD in UTC. */
export const today = () => new Date().toISOString().slice(0, 10);
