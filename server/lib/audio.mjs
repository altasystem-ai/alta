// Sound on the player's own machine (the voice executors and the capture route): what the game page recorded, and what
// a voice said for the page to play. Local only: a hosted machine never gets here (`needs: audio`, refused before).
//
//   recordings   a WAV file the page recorded (PCM, mono or stereo, 8 to 48 kHz), 2 MB and 30 s at most, checked by its
//                header before it is written; one 0600 file in a 0700 folder of this process, deleted after the run
//                that uses it, when its plan expires, or when the server stops.
//   said         a line a voice said (voice.say): the page fetches it once, then it is deleted (5 minutes at most).
//
// Neither is ever logged, saved, or kept beyond that. What a recording says is never written anywhere by the game.

import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const MAX_BYTES = 2 * 1024 * 1024;
export const MAX_SECONDS = 30;
export const MIN_SECONDS = 0.3;
/** How long a file may wait for its run, or a said line for the page: the life of a plan, and a minute more. */
export const KEEP_MS = 6 * 60 * 1000;

let dir = null;
/** This process's own folder (0700), made the first time it is needed and removed when the process exits. */
export function audioDir() {
  if (!dir) {
    dir = mkdtempSync(join(tmpdir(), "alta-audio-"));
    process.once("exit", () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* the process ends anyway: the temporary folder is left */ } });
  }
  return dir;
}

/** What a WAV header says, or the problem in words. Only PCM (1) and float (3), with their real sizes. */
export function wavInfo(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 44) return { problem: "not a WAV recording" };
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return { problem: "not a WAV recording" };
  let at = 12, fmt = null, data = null;
  while (at + 8 <= buf.length) {
    const id = buf.toString("ascii", at, at + 4), size = buf.readUInt32LE(at + 4), body = at + 8;
    if (id === "fmt " && size >= 16 && body + 16 <= buf.length) {
      fmt = { format: buf.readUInt16LE(body), channels: buf.readUInt16LE(body + 2), rate: buf.readUInt32LE(body + 4), byteRate: buf.readUInt32LE(body + 8), bits: buf.readUInt16LE(body + 14) };
    } else if (id === "data") { data = Math.min(size, buf.length - body); break; }
    at = body + size + (size % 2);
  }
  if (!fmt || data === null) return { problem: "not a WAV recording" };
  if (![1, 3].includes(fmt.format) || fmt.channels < 1 || fmt.channels > 2 || fmt.rate < 8000 || fmt.rate > 48000 || ![16, 32].includes(fmt.bits)) return { problem: "this kind of WAV is not taken (PCM, mono or stereo, 8 to 48 kHz)" };
  if (fmt.byteRate !== fmt.rate * fmt.channels * fmt.bits / 8) return { problem: "not a WAV recording" };
  return { seconds: data / fmt.byteRate, rate: fmt.rate, channels: fmt.channels, bits: fmt.bits };
}

/** Checks a recording against the limits; the problem in words, or null. */
export function recordingProblem(buf, info = wavInfo(buf)) {
  if (buf.length > MAX_BYTES) return `the recording is larger than ${MAX_BYTES / 1024 / 1024} MB`;
  if (info.problem) return info.problem;
  if (info.seconds > MAX_SECONDS + 0.05) return `the recording is longer than ${MAX_SECONDS} s`;
  if (info.seconds < MIN_SECONDS) return "the recording is too short";
  return null;
}

/** Writes a checked recording to this process's folder (0600); deleted at the latest after KEEP_MS. */
export async function keepRecording(buf, info) {
  const file = join(audioDir(), `rec-${randomBytes(12).toString("hex")}.wav`);
  await writeFile(file, buf, { mode: 0o600, flag: "wx" });
  setTimeout(() => { void rm(file, { force: true }); }, KEEP_MS).unref();
  return { file, bytes: buf.length, seconds: Math.round(info.seconds * 10) / 10 };
}

export const discard = async capture => { if (capture?.file) await rm(capture.file, { force: true }).catch(() => {}); };

// Lines said by a voice, waiting for the page to fetch them once.
const said = new Map();
/** A new file path for a said line, and its id (the page fetches /api/capture/said/<id>). */
export function saidFile() {
  const id = randomBytes(12).toString("hex");
  const file = join(audioDir(), `said-${id}.wav`);
  said.set(id, file);
  setTimeout(() => { said.delete(id); void rm(file, { force: true }); }, KEEP_MS).unref();
  return { id, file };
}
/** The said line, once: read, then deleted. */
export async function takeSaid(id) {
  const file = said.get(id);
  if (!file) return null;
  said.delete(id);
  try { return await readFile(file); } catch { return null; } finally { await rm(file, { force: true }).catch(() => {}); }
}
