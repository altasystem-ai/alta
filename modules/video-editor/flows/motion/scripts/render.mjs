// Renders a template of the chart filled with the agent's values: checks the values against the template (never a
// template the chart does not ship: it is read from this flow's own folder, not from what the agent wrote), runs
// ffmpeg once (colour cards, text, boxes, transitions, the music if one is chosen), checks what it made, and takes a
// frame for the review. The video is marked as made with AI.
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { motionArgs, templateProblems, valuesProblems } from "./motion.mjs";
import {
  done, fail, ffmpegTools, fileIn, folder, fontFile, inside, musicFiles, needFilters, readJson, renderedProblem, run, settingsOf, step, writeJson,
} from "./lib.mjs";

const input = step();
const out = folder(input.writes.video);
const settings = settingsOf(input.reads.settings, "look");
const { ffmpeg, ffprobe } = ffmpegTools();
needFilters(ffmpeg, ["drawtext", "drawbox", "xfade", "loudnorm"]);

let values;
try { values = readJson(fileIn(input.reads.values, "values.json") ?? fail("values.json is missing: the agent filled in no template.", "values.json manque : l'agent n'a rempli aucun modèle.")); } catch { fail("values.json is not JSON.", "values.json n'est pas du JSON."); }
const id = typeof values?.template === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(values.template) ? values.template : "";
const tfile = fileURLToPath(new URL(`../templates/${id || "none"}.json`, import.meta.url));
const template = id && existsSync(tfile) ? readJson(tfile) : undefined;
if (template && templateProblems(template).length) fail(`The template ${id} is not valid.`, `Le modèle ${id} n'est pas valide.`);
const music = settings.music ? musicFiles(settings.music) : [];
const problems = valuesProblems(values, template, music);
if (problems.length) fail(`The values cannot be rendered: ${problems.slice(0, 4).join("; ")}`, `Les valeurs ne peuvent pas être rendues : ${problems.slice(0, 4).join("; ")}`);

const fontSrc = fontFile(settings);
const font = `font${extname(fontSrc).toLowerCase()}`;
copyFileSync(fontSrc, join(out, font));
const file = join(out, "video.mp4");
const { args, files, total } = motionArgs(template, values, {
  colors: settings.colors, font, out: file,
  music: values.music ? { path: inside(settings.music, values.music.file), volume: values.music.volume ?? 0.6 } : undefined,
});
for (const [name, text] of Object.entries(files)) writeFileSync(join(out, name), text);
const started = Date.now();
const r = run(ffmpeg, args, { cwd: out, timeout: 30 * 60_000 });
if (r.code !== 0) fail(`ffmpeg failed: ${r.err.trim().split("\n").slice(-2).join(" ").slice(0, 240)}`, `ffmpeg a échoué : ${r.err.trim().split("\n").slice(-2).join(" ").slice(0, 240)}`);
const wrong = renderedProblem(ffprobe, file, total);
if (wrong) fail(`The render is not right: ${wrong.en}`, `Le rendu n'est pas bon : ${wrong.fr}`);
run(ffmpeg, ["-hide_banner", "-nostats", "-y", "-ss", String(Math.min(1.5, total / 2)), "-i", file, "-frames:v", "1", join(out, "frame.png")], { timeout: 120_000 });
writeJson(join(out, "render.json"), {
  file: "video.mp4", frame: "frame.png", duration: total, width: 1080, height: 1920, captions: false, aiMade: true, kind: "motion",
  template: template.id, seconds: Math.round((Date.now() - started) / 1000),
});
done(`${total} s, 1080x1920, template ${template.id}, made with AI, rendered in ${Math.round((Date.now() - started) / 1000)} s`, `${total} s, 1080x1920, modèle ${template.id}, fait avec l'IA, rendu en ${Math.round((Date.now() - started) / 1000)} s`);
