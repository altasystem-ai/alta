// The cut list (video-editor.cut/1) the agent writes, its checks, and what the render makes of it: the subtitles
// (ASS) from the words of the kept ranges, and ffmpeg's argv. Pure functions: nothing here runs a program.
//
//   { "schema": "video-editor.cut/1",
//     "title": "Stop doing burpees like this",          optional, one line, 80 characters: shown over the hook
//     "captions": true,                                  the words of the kept ranges, burnt in
//     "music": { "file": "calm.mp3", "volume": 0.15 },   optional: a file of the music folder, under the voices
//     "clips": [ { "file": "IMG_4412.MOV", "in": 41.2, "out": 44.0, "role": "hook", "text": "fault 1: the back" } ] }
//
// `file` is a rush as the catalog names it (its path in the rushes folder); `in` and `out` are seconds of that rush;
// `role` is hook, body or end: the first clip is the hook, an end comes last; `text`, optional, is written over the clip.
import { ENCODE, LOUDNORM, assColor, round } from "./lib.mjs";

export const CUT_SCHEMA = "video-editor.cut/1";
export const LIMITS = { clips: 40, minClip: 0.3, maxTotal: 180, minTotal: 3, text: 120, title: 80 };
const ROLES = new Set(["hook", "body", "end"]);
const CLIP_KEYS = new Set(["file", "in", "out", "role", "text"]);
const KEYS = new Set(["schema", "title", "captions", "music", "clips", "$comment"]);

const oneLine = (s, max) => typeof s === "string" && s.trim().length > 0 && s.length <= max && !/[\r\n\t]/.test(s);

/**
 * What is wrong with a cut list, given the rushes it may use (`rushes`: name → { duration }) and the music files
 * (`music`: names). An empty list when it can be rendered.
 */
export function cutProblems(cut, rushes, music = []) {
  const p = [];
  if (!cut || typeof cut !== "object" || Array.isArray(cut)) return ["the cut list is not a JSON object"];
  for (const k of Object.keys(cut)) if (!KEYS.has(k)) p.push(`unknown key ${k}`);
  if (cut.schema !== CUT_SCHEMA) p.push(`schema must be ${CUT_SCHEMA}`);
  if (typeof cut.captions !== "boolean") p.push("captions must be true or false");
  if (cut.title !== undefined && !oneLine(cut.title, LIMITS.title)) p.push(`title: one line of ${LIMITS.title} characters at most`);
  if (cut.music !== undefined) {
    const m = cut.music;
    if (!m || typeof m !== "object" || typeof m.file !== "string" || !music.includes(m.file)) p.push("music.file: a file of the music folder, as the catalog lists it");
    if (m && m.volume !== undefined && !(typeof m.volume === "number" && m.volume > 0 && m.volume <= 1)) p.push("music.volume: a number above 0, at most 1");
  }
  if (!Array.isArray(cut.clips) || cut.clips.length === 0 || cut.clips.length > LIMITS.clips) { p.push(`clips: 1 to ${LIMITS.clips} clips`); return p; }
  let total = 0;
  cut.clips.forEach((c, i) => {
    const at = `clips[${i}]`;
    if (!c || typeof c !== "object" || Array.isArray(c)) { p.push(`${at}: not an object`); return; }
    for (const k of Object.keys(c)) if (!CLIP_KEYS.has(k)) p.push(`${at}: unknown key ${k}`);
    const r = typeof c.file === "string" ? rushes[c.file] : undefined;
    if (!r) p.push(`${at}.file: not a rush of the catalog: ${String(c.file).slice(0, 80)}`);
    if (!(typeof c.in === "number" && c.in >= 0)) p.push(`${at}.in: a number of seconds, 0 or more`);
    if (!(typeof c.out === "number" && c.out > c.in)) p.push(`${at}.out: a number of seconds after in`);
    else if (c.out - c.in < LIMITS.minClip) p.push(`${at}: shorter than ${LIMITS.minClip} s`);
    if (r && typeof c.out === "number" && c.out > r.duration + 0.05) p.push(`${at}.out: after the end of the rush (${r.duration} s)`);
    if (!ROLES.has(c.role)) p.push(`${at}.role: hook, body or end`);
    if (c.text !== undefined && !oneLine(c.text, LIMITS.text)) p.push(`${at}.text: one line of ${LIMITS.text} characters at most`);
    if (typeof c.in === "number" && typeof c.out === "number" && c.out > c.in) total += c.out - c.in;
  });
  const roles = cut.clips.map(c => c?.role);
  if (roles[0] !== "hook") p.push("the first clip is the hook (role hook)");
  const firstEnd = roles.indexOf("end");
  if (firstEnd >= 0 && roles.slice(firstEnd).some(r => r !== "end")) p.push("the end clips come last");
  if (roles.lastIndexOf("hook") > 0 && roles.slice(0, roles.lastIndexOf("hook")).some(r => r !== "hook")) p.push("the hook clips come first");
  if (total > LIMITS.maxTotal) p.push(`the video lasts ${round(total, 1)} s, more than ${LIMITS.maxTotal} s`);
  if (total > 0 && total < LIMITS.minTotal) p.push(`the video lasts ${round(total, 1)} s, less than ${LIMITS.minTotal} s`);
  return p;
}

/** The clips laid end to end: each with its start in the video. */
export function timeline(cut) {
  let at = 0;
  return cut.clips.map(c => { const d = c.out - c.in; const x = { ...c, start: round(at), duration: round(d) }; at += d; return x; });
}
export const totalOf = cut => round(cut.clips.reduce((s, c) => s + (c.out - c.in), 0));

/**
 * The captions: the words of each kept range (`words`: name → [[word, start, end]]), moved to the video's time, in
 * chunks of three words or 22 characters at most; a pause of 0.5 s or the end of a sentence ends a chunk.
 * Returns [{ start, end, text }].
 */
export function captionsOf(cut, words) {
  const chunks = [];
  for (const c of timeline(cut)) {
    // A "word" with no letter or digit (whisper hears a lone "." in a tone or a silence) is never shown.
    const kept = (words[c.file] ?? []).filter(([w, s, e]) => /[\p{L}\p{N}]/u.test(w) && e > c.in + 0.05 && s < c.out - 0.05)
      .map(([w, s, e]) => [w, round(Math.max(s, c.in) - c.in + c.start), round(Math.min(e, c.out) - c.in + c.start)]);
    let cur = [];
    const flush = () => { if (cur.length) chunks.push({ start: cur[0][1], end: cur[cur.length - 1][2], text: cur.map(x => x[0]).join(" ") }); cur = []; };
    for (const [i, w] of kept.entries()) {
      const text = [...cur.map(x => x[0]), w[0]].join(" ");
      if (cur.length && (cur.length >= 3 || text.length > 22)) flush();
      cur.push(w);
      const next = kept[i + 1];
      if (!next || next[1] - w[2] > 0.5 || /[.!?…,;:]$/.test(w[0])) flush();
    }
  }
  // A chunk stays until the next one when the gap is short, so the captions do not blink.
  for (let i = 0; i + 1 < chunks.length; i++) if (chunks[i + 1].start - chunks[i].end < 0.3) chunks[i].end = chunks[i + 1].start;
  for (const ch of chunks) if (ch.end - ch.start < 0.2) ch.end = round(ch.start + 0.2);
  return chunks;
}

/** A text as ASS shows it: no override block, no backslash, no line break. */
export const assText = s => String(s).replace(/[{}]/g, m => (m === "{" ? "(" : ")")).replace(/\\/g, "/").replace(/[\r\n\t]+/g, " ").trim();
const assTime = t => {
  const cs = Math.max(0, Math.round(t * 100));
  const h = Math.floor(cs / 360000), m = Math.floor(cs / 6000) % 60, s = Math.floor(cs / 100) % 60, c = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
};

/**
 * The subtitles file (ASS, 1080x1920): the captions at the bottom third, each clip's text at the top on a band of the
 * main colour, the title in the middle over the hook (three seconds at most). Undefined when there is nothing to show.
 */
export function assOf(cut, captions, look) {
  const events = [];
  const tl = timeline(cut);
  if (cut.title) {
    const hookEnd = tl.filter(c => c.role === "hook").reduce((e, c) => c.start + c.duration, 0) || tl[0].duration;
    events.push(["Title", 0, Math.min(3, hookEnd), cut.title]);
  }
  for (const c of tl) if (c.text) events.push(["Band", c.start, c.start + c.duration, c.text]);
  if (cut.captions) for (const ch of captions) events.push(["Caption", ch.start, ch.end, ch.text]);
  if (!events.length) return undefined;
  const font = look.fontName;
  const white = assColor(look.colors.text), black = "&H00000000", main = assColor(look.colors.primary), shade = "&H80000000";
  return [
    "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Caption,${font},76,${white},${white},${black},${shade},-1,0,0,0,100,100,0,0,1,6,0,2,90,90,460,1`,
    `Style: Band,${font},60,${white},${white},${main},${main},-1,0,0,0,100,100,0,0,3,18,0,8,90,90,260,1`,
    `Style: Title,${font},96,${white},${white},${black},${shade},-1,0,0,0,100,100,0,0,1,7,0,5,80,80,0,1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...events.map(([style, s, e, text]) => `Dialogue: 0,${assTime(s)},${assTime(e)},${style},,0,0,0,,${assText(text)}`),
    "",
  ].join("\n");
}

/**
 * ffmpeg's argv for a cut list, run in the folder `cwd` that holds `subs.ass` and `fonts/` when `subs` is true:
 * each clip read from its rush (`paths`: name → file, `audio`: name → has sound), scaled and cropped to fill 1080x1920,
 * laid end to end, the subtitles burnt, the music under the voices, the loudness made even, H.264 and AAC.
 */
export function renderArgs(cut, { paths, audio, subs, music, out }) {
  const args = ["-hide_banner", "-nostats", "-y"];
  const tl = timeline(cut);
  tl.forEach(c => args.push("-ss", String(c.in), "-t", String(c.duration), "-i", paths[c.file]));
  const graph = [];
  tl.forEach((c, i) => {
    graph.push(`[${i}:v:0]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,fps=30,format=yuv420p,trim=duration=${c.duration},setpts=PTS-STARTPTS[v${i}]`);
    graph.push(audio[c.file]
      ? `[${i}:a:0]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=duration=${c.duration},asetpts=PTS-STARTPTS[a${i}]`
      : `anullsrc=r=48000:cl=stereo,atrim=duration=${c.duration}[a${i}]`);
  });
  graph.push(`${tl.map((_, i) => `[v${i}][a${i}]`).join("")}concat=n=${tl.length}:v=1:a=1[vc][ac]`);
  graph.push(subs ? "[vc]ass=filename=subs.ass:fontsdir=fonts[vout]" : "[vc]null[vout]");
  const total = totalOf(cut);
  let voice = "[ac]";
  if (music) {
    const m = tl.length;
    args.push("-stream_loop", "-1", "-i", music.path);
    graph.push(`[${m}:a:0]aresample=48000,aformat=channel_layouts=stereo,volume=${music.volume},atrim=duration=${total},afade=t=out:st=${round(Math.max(0, total - 1.5))}:d=1.5[mus]`);
    graph.push("[ac][mus]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[mix]");
    voice = "[mix]";
  }
  graph.push(`${voice}${LOUDNORM},aresample=48000[aout]`);
  args.push("-filter_complex", graph.join(";"), "-map", "[vout]", "-map", "[aout]", ...ENCODE, "-t", String(total), out);
  return args;
}
