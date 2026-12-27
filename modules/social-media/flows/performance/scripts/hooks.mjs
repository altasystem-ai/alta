// The hook of each own video: its first 3 seconds, cut by ffmpeg and transcribed on this machine by whisper-cli with
// the model of the module local-transcription (nothing said leaves the machine). Constant argv; at most 20 videos.
// When ffmpeg, whisper-cli or the model is missing, hooks.json says so and the report goes on without the words.
import { spawnSync } from "node:child_process";
import { accessSync, constants, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { done, fail, fileIn, folder, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.hooks);
const videos = (readJson(fileIn(input.reads.videos, "videos.json") ?? fail("videos.json is missing.", "videos.json manque.")).videos ?? []).filter(v => v.file).slice(0, 20);
const HOME = process.env.HOME ?? "";
const MODEL = join(HOME, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");

/** A program on the PATH, else in ~/.local/bin, else null. */
function program(name) {
  for (const d of [...String(process.env.PATH ?? "").split(delimiter), join(HOME, ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin"].filter(Boolean)) {
    const p = join(d, name);
    try { accessSync(p, constants.X_OK); return p; } catch {}
  }
  return null;
}
const ffmpeg = program("ffmpeg"), whisper = program("whisper-cli");
const missing = [
  !ffmpeg && { en: "ffmpeg", fr: "ffmpeg" }, !whisper && { en: "whisper-cli", fr: "whisper-cli" },
  !existsSync(MODEL) && { en: "the whisper model (module local-transcription)", fr: "le modèle whisper (module local-transcription)" },
].filter(Boolean);
if (missing.length) {
  writeJson(join(out, "hooks.json"), { available: false, why: `not on this machine: ${missing.map(m => m.en).join(", ")}`, hooks: [] });
  done(`hooks not transcribed: ${missing.map(m => m.en).join(", ")} missing`, `accroches non transcrites : il manque ${missing.map(m => m.fr).join(", ")}`);
}
const tmp = mkdtempSync(join(tmpdir(), "alta-hooks-"));
const hooks = [];
try {
  for (const [i, v] of videos.entries()) {
    if (!existsSync(v.file)) { hooks.push({ run: v.run, network: v.network, handle: v.handle, error: "the video is no longer on the machine" }); continue; }
    const wav = join(tmp, `${i}.wav`);
    const cut = spawnSync(ffmpeg, ["-nostdin", "-y", "-v", "error", "-t", "3", "-i", v.file, "-vn", "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], { encoding: "utf8", timeout: 60_000 });
    if (cut.status !== 0) { hooks.push({ run: v.run, network: v.network, handle: v.handle, error: "ffmpeg could not cut the first 3 seconds" }); continue; }
    const heard = spawnSync(whisper, ["-m", MODEL, "-f", wav, "-l", "auto", "-nt", "-np"], { encoding: "utf8", timeout: 120_000 });
    if (heard.status !== 0) { hooks.push({ run: v.run, network: v.network, handle: v.handle, error: "whisper-cli could not transcribe" }); continue; }
    hooks.push({ run: v.run, network: v.network, handle: v.handle, at: v.at, ...(v.link ? { link: v.link } : {}), words: String(heard.stdout).replace(/\s+/g, " ").trim().slice(0, 400) });
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
writeJson(join(out, "hooks.json"), { available: true, hooks });
done(`${hooks.filter(h => h.words !== undefined).length} hooks transcribed of ${videos.length} videos`, `${hooks.filter(h => h.words !== undefined).length} accroches transcrites sur ${videos.length} vidéos`);
