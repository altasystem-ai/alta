// Transcribes each voice note on the machine with whisper.cpp (the model the chart local-transcription installs) and
// writes transcripts/<note>.txt. Nothing leaves the machine. Formats whisper-cli cannot read are converted with ffmpeg.
import { readFileSync, writeFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, extname, join } from "node:path";
import { tmpdir } from "node:os";

const step = JSON.parse(readFileSync(0, "utf8"));
const notes = [step.reads.notes].flat().filter(Boolean);
const out = step.writes.transcripts;
const home = process.env.HOME ?? "";
const model = process.env.FLOW_WHISPER_MODEL ?? join(home, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");
const whisper = process.env.FLOW_WHISPER_BIN ?? "whisper-cli";
const ffmpeg = process.env.FLOW_FFMPEG_BIN ?? "ffmpeg";
const language = process.env.FLOW_WHISPER_LANGUAGE ?? "auto";

if (!existsSync(model)) {
  console.error(`no whisper model at ${model}: install the chart local-transcription`);
  process.exit(2);
}

const run = (bin, args) => spawnSync(bin, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const tmp = mkdtempSync(join(tmpdir(), "voice-tasks-"));
let done = 0;
try {
  for (const note of notes) {
    const name = basename(note, extname(note));
    let wav = note;
    if (extname(note).toLowerCase() !== ".wav") {
      wav = join(tmp, `${name}.wav`);
      const c = run(ffmpeg, ["-nostdin", "-loglevel", "error", "-y", "-i", note, "-ar", "16000", "-ac", "1", wav]);
      if (c.error || c.status !== 0) { console.error(`${basename(note)}: ffmpeg could not read it`); process.exit(1); }
    }
    const prefix = join(tmp, name);
    const r = run(whisper, ["-m", model, "-l", language, "-nt", "-otxt", "-of", prefix, "-f", wav]);
    if (r.error || r.status !== 0) { console.error(`${basename(note)}: whisper-cli failed`); process.exit(1); }
    const text = existsSync(`${prefix}.txt`) ? readFileSync(`${prefix}.txt`, "utf8").trim() : r.stdout.trim();
    writeFileSync(join(out, `${basename(note)}.txt`), text + "\n");
    done++;
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
console.log(JSON.stringify({ note: `${done} transcribed` }));
