// The templates of motion design (video-editor.template/1, the files of templates/), the values the agent fills in
// (video-editor.values/1), their checks, and ffmpeg's argv that renders them: colour sources, text drawn with drawtext,
// boxes with drawbox, scenes joined with xfade. Pure functions: nothing here runs a program, and nothing of a template
// or of the values is code: a template is data the chart ships, the values are words.
//
// Template { schema: "video-editor.template/1", id, title: { en, fr }, summary: { en, fr },
//   fields: { <name>: { label: { en, fr }, max: 10…200, required?: boolean } },
//   transition: { type: "fade" | "slideleft" | "slideup" | "wipeleft", duration: 0.2…1 },
//   scenes: [ { id, duration: 1…10, background: Colour, when?: <field>,           a scene with `when` shows only when that field is filled
//               items: [ { type: "bar", x, y, w, h: 0…1 of the frame, color: Colour, delay?: 0…5 }
//                      | { type: "text", field: <name>, size: 36…160, y: 0…1, color: Colour, delay?: 0…5, wrap?: 8…40 } ] } ] }
// Colour: "primary" | "secondary" | "text", the colours of the block brand.
// Values { schema: "video-editor.values/1", template: <id>, fields: { <name>: string }, music?: { file, volume? } }
import { ENCODE, LOUDNORM, ffColor, round } from "./lib.mjs";

export const TEMPLATE_SCHEMA = "video-editor.template/1";
export const VALUES_SCHEMA = "video-editor.values/1";
const COLOURS = new Set(["primary", "secondary", "text"]);
const TRANSITIONS = new Set(["fade", "slideleft", "slideup", "wipeleft"]);
const ID = /^[a-z][a-z0-9-]{0,31}$/;
const num = (x, lo, hi) => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
const text2 = t => t && typeof t === "object" && typeof t.en === "string" && t.en && typeof t.fr === "string" && t.fr;

/** What is wrong with a template; an empty list when it is one. */
export function templateProblems(t) {
  const p = [];
  if (!t || typeof t !== "object") return ["not an object"];
  if (t.schema !== TEMPLATE_SCHEMA) p.push(`schema must be ${TEMPLATE_SCHEMA}`);
  if (!ID.test(t.id ?? "")) p.push("id: lower case words and dashes");
  if (!text2(t.title) || !text2(t.summary)) p.push("title and summary in en and fr");
  const fields = t.fields && typeof t.fields === "object" ? t.fields : {};
  if (!Object.keys(fields).length || Object.keys(fields).length > 12) p.push("fields: 1 to 12");
  for (const [k, f] of Object.entries(fields)) {
    if (!ID.test(k)) p.push(`fields.${k}: not a name`);
    if (!text2(f?.label) || !num(f?.max, 10, 200) || (f.required !== undefined && typeof f.required !== "boolean")) p.push(`fields.${k}: label en and fr, max 10 to 200, required true or false`);
  }
  if (!TRANSITIONS.has(t.transition?.type) || !num(t.transition?.duration, 0.2, 1)) p.push("transition: a type of the list and a duration of 0.2 to 1 s");
  if (!Array.isArray(t.scenes) || !t.scenes.length || t.scenes.length > 12) { p.push("scenes: 1 to 12"); return p; }
  t.scenes.forEach((s, i) => {
    const at = `scenes[${i}]`;
    if (!ID.test(s?.id ?? "") || !num(s?.duration, 1, 10) || !COLOURS.has(s?.background)) p.push(`${at}: id, duration 1 to 10 s, background a colour of the brand`);
    if (s?.duration !== undefined && t.transition && s.duration <= (t.transition.duration ?? 0) + 0.2) p.push(`${at}: longer than its transition`);
    if (s?.when !== undefined && !fields[s.when]) p.push(`${at}.when: not a field`);
    if (!Array.isArray(s?.items) || s.items.length > 12) { p.push(`${at}.items: 0 to 12`); return; }
    s.items.forEach((it, j) => {
      const iat = `${at}.items[${j}]`;
      if (!COLOURS.has(it?.color) || (it.delay !== undefined && !num(it.delay, 0, 5))) p.push(`${iat}: color of the brand, delay 0 to 5 s`);
      if (it?.type === "bar") { if (!["x", "y", "w", "h"].every(k => num(it[k], 0, 1))) p.push(`${iat}: x, y, w, h from 0 to 1`); }
      else if (it?.type === "text") {
        if (!fields[it.field]) p.push(`${iat}.field: not a field of the template`);
        if (!num(it.size, 36, 160) || !num(it.y, 0, 1) || (it.wrap !== undefined && !num(it.wrap, 8, 40))) p.push(`${iat}: size 36 to 160, y 0 to 1, wrap 8 to 40`);
      } else p.push(`${iat}.type: bar or text`);
    });
  });
  return p;
}

/** What is wrong with the values the agent filled in for a template; an empty list when they can be rendered. */
export function valuesProblems(v, t, music = []) {
  const p = [];
  if (!v || typeof v !== "object" || Array.isArray(v)) return ["the values are not a JSON object"];
  for (const k of Object.keys(v)) if (!["schema", "template", "fields", "music", "$comment"].includes(k)) p.push(`unknown key ${k}`);
  if (v.schema !== VALUES_SCHEMA) p.push(`schema must be ${VALUES_SCHEMA}`);
  if (!t || v.template !== t.id) p.push(`template: not a template of the chart: ${String(v.template).slice(0, 40)}`);
  const f = v.fields && typeof v.fields === "object" && !Array.isArray(v.fields) ? v.fields : (p.push("fields: an object"), {});
  for (const [k, x] of Object.entries(f)) {
    const def = t?.fields?.[k];
    if (!def) { p.push(`fields.${k}: not a field of the template`); continue; }
    if (typeof x !== "string" || /[\r\n\t]/.test(x)) p.push(`fields.${k}: one line of text`);
    else if (x.trim().length > def.max) p.push(`fields.${k}: ${def.max} characters at most`);
  }
  for (const [k, def] of Object.entries(t?.fields ?? {})) if (def.required && !(typeof f[k] === "string" && f[k].trim())) p.push(`fields.${k}: required`);
  if (v.music !== undefined) {
    if (!v.music || typeof v.music.file !== "string" || !music.includes(v.music.file)) p.push("music.file: a file of the music folder, as the catalog lists it");
    if (v.music && v.music.volume !== undefined && !num(v.music.volume, 0.01, 1)) p.push("music.volume: above 0, at most 1");
  }
  return p;
}

/** The scenes shown: those without `when`, and those whose field is filled. */
export const scenesOf = (t, v) => t.scenes.filter(s => !s.when || (typeof v.fields?.[s.when] === "string" && v.fields[s.when].trim()));
/** How long the video lasts: the scenes, less the time their transitions overlap. */
export const motionTotal = (t, v) => { const s = scenesOf(t, v); return round(s.reduce((a, x) => a + x.duration, 0) - (s.length - 1) * t.transition.duration); };

/** A text in lines of `wrap` characters at most, cut at spaces. */
export function wrapText(s, wrap) {
  const lines = [];
  let cur = "";
  for (const w of s.trim().split(/\s+/)) {
    if (cur && `${cur} ${w}`.length > wrap) { lines.push(cur); cur = w; }
    else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * ffmpeg's argv and the text files it reads, for a template filled with values, run in a folder that holds `font`
 * (the font file's name there) and the text files. `colors`: the brand's. `music`: { path, volume } or undefined.
 * Returns { args, files: { <name>: text }, total }.
 */
export function motionArgs(t, v, { colors, font, music, out }) {
  const scenes = scenesOf(t, v);
  const td = t.transition.duration;
  const total = motionTotal(t, v);
  const args = ["-hide_banner", "-nostats", "-y"];
  const files = {};
  scenes.forEach(s => args.push("-f", "lavfi", "-i", `color=c=${ffColor(colors[s.background])}:s=1080x1920:r=30:d=${s.duration}`));
  const graph = [];
  scenes.forEach((s, i) => {
    const chain = ["format=yuv420p"];
    s.items.forEach((it, j) => {
      const fade = d => `'min(1,max(0,(t-${d})/0.3))'`;
      if (it.type === "bar") {
        chain.push(`drawbox=x=${Math.round(it.x * 1080)}:y=${Math.round(it.y * 1920)}:w=${Math.round(it.w * 1080)}:h=${Math.round(it.h * 1920)}:color=${ffColor(colors[it.color])}:t=fill:enable='gte(t,${it.delay ?? 0})'`);
        return;
      }
      const value = (v.fields?.[it.field] ?? "").trim();
      if (!value) return;
      const lines = wrapText(value, it.wrap ?? Math.max(8, Math.floor(920 / (it.size * 0.55))));
      const lh = Math.round(it.size * 1.2);
      const top = Math.round(it.y * 1920 - (lines.length * lh) / 2);
      lines.forEach((line, k) => {
        const name = `t${i}-${j}-${k}.txt`;
        files[name] = line;
        chain.push(`drawtext=fontfile=${font}:textfile=${name}:expansion=none:fontsize=${it.size}:fontcolor=${ffColor(colors[it.color])}:x=(w-text_w)/2:y=${top + k * lh}:alpha=${fade(it.delay ?? 0)}`);
      });
    });
    graph.push(`[${i}:v]${chain.join(",")},settb=AVTB,setpts=PTS-STARTPTS[s${i}]`);
  });
  let last = "[s0]", at = 0;
  for (let i = 1; i < scenes.length; i++) {
    at += scenes[i - 1].duration - td;
    graph.push(`${last}[s${i}]xfade=transition=${t.transition.type}:duration=${td}:offset=${round(at)}[x${i}]`);
    last = `[x${i}]`;
  }
  graph.push(`${last}null[vout]`);
  const a = scenes.length;
  if (music) {
    args.push("-stream_loop", "-1", "-i", music.path);
    graph.push(`[${a}:a:0]aresample=48000,aformat=channel_layouts=stereo,volume=${music.volume},atrim=duration=${total},afade=t=out:st=${round(Math.max(0, total - 1.5))}:d=1.5,${LOUDNORM},aresample=48000[aout]`);
  } else {
    args.push("-f", "lavfi", "-t", String(total), "-i", "anullsrc=r=48000:cl=stereo");
    graph.push(`[${a}:a]anull[aout]`);
  }
  args.push("-filter_complex", graph.join(";"), "-map", "[vout]", "-map", "[aout]", ...ENCODE, "-t", String(total), out);
  return { args, files, total };
}
