// Renders the cut list the agent wrote: checks it against the index (never a file the index did not keep), writes the
// subtitles from the words of the kept ranges, runs ffmpeg once (trim, 1080x1920, subtitles, music, loudness, H.264 and
// AAC), checks what it made, and takes a frame for the review. The agent writes no code and runs nothing: only values.
import { copyFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { assOf, captionsOf, cutProblems, renderArgs, totalOf } from "./cut.mjs";
import {
  done, fail, ffmpegTools, fileIn, folder, fontFile, inside, musicFiles, needFilters, readJson, renderedProblem, run, settingsOf, step, storedRushes, writeJson,
} from "./lib.mjs";

const input = step();
const out = folder(input.writes.video);
const settings = settingsOf(input.reads.settings, "rushes");
const { ffmpeg, ffprobe } = ffmpegTools();

let cut;
try { cut = readJson(fileIn(input.reads.cut, "cut.json") ?? fail("cut.json is missing: the agent wrote no cut list.", "cut.json manque : l'agent n'a écrit aucune liste de coupes.")); } catch { fail("cut.json is not JSON.", "cut.json n'est pas du JSON."); }
const stored = storedRushes(input, settings.rushes);
const byName = Object.fromEntries(stored.map(r => [r.name, r]));
const music = settings.music ? musicFiles(settings.music) : [];
const problems = cutProblems(cut, byName, music);
if (problems.length) fail(`The cut list cannot be rendered: ${problems.slice(0, 4).join("; ")}`, `La liste de coupes ne peut pas être rendue : ${problems.slice(0, 4).join("; ")}`);

const words = Object.fromEntries(stored.map(r => [r.name, r.words]));
const captions = cut.captions ? captionsOf(cut, words) : [];
const ass = assOf(cut, captions, settings);
// libass only when there is text to burn in: a cut without title, bands or captions renders with the plain filters.
needFilters(ffmpeg, ["loudnorm", "amix", ...(ass ? ["ass"] : [])]);
const fonts = folder(join(out, "fonts"));
if (ass) {
  writeFileSync(join(out, "subs.ass"), ass);
  if (settings.font) copyFileSync(settings.font, join(fonts, basename(settings.font)));
  else copyFileSync(fontFile(settings), join(fonts, basename(fontFile(settings))));
}
const file = join(out, "video.mp4");
const args = renderArgs(cut, {
  paths: Object.fromEntries(stored.map(r => [r.name, r.file])),
  audio: Object.fromEntries(stored.map(r => [r.name, r.audio])),
  subs: !!ass,
  music: cut.music ? { path: inside(settings.music, cut.music.file), volume: cut.music.volume ?? 0.15 } : undefined,
  out: file,
});
const started = Date.now();
const r = run(ffmpeg, args, { cwd: out, timeout: 60 * 60_000 });
if (r.code !== 0) fail(`ffmpeg failed: ${r.err.trim().split("\n").slice(-2).join(" ").slice(0, 240)}`, `ffmpeg a échoué : ${r.err.trim().split("\n").slice(-2).join(" ").slice(0, 240)}`);
const total = totalOf(cut);
const wrong = renderedProblem(ffprobe, file, total);
if (wrong) fail(`The render is not right: ${wrong.en}`, `Le rendu n'est pas bon : ${wrong.fr}`);
const at = Math.min(total / 2, 1.5);
run(ffmpeg, ["-hide_banner", "-nostats", "-y", "-ss", String(at), "-i", file, "-frames:v", "1", join(out, "frame.png")], { timeout: 120_000 });
writeJson(join(out, "render.json"), {
  file: "video.mp4", frame: "frame.png", duration: total, width: 1080, height: 1920, captions: !!cut.captions && captions.length > 0,
  aiMade: false, kind: "rushes", clips: cut.clips.length, words: captions.length, seconds: Math.round((Date.now() - started) / 1000),
  rushes: [...new Set(cut.clips.map(c => c.file))],
});
done(`${total} s, 1080x1920, ${cut.clips.length} clips${cut.captions ? `, ${captions.length} captions` : ""}, rendered in ${Math.round((Date.now() - started) / 1000)} s`, `${total} s, 1080x1920, ${cut.clips.length} plans${cut.captions ? `, ${captions.length} sous-titres` : ""}, rendu en ${Math.round((Date.now() - started) / 1000)} s`);
