// Transcribes the samples with one engine, one text per sample. The step `local` does it on this machine (whisper-cli),
// the step `elevenlabs` sends the sound to ElevenLabs, the step `plaud` reads the transcript the owner's Plaud account
// has of the same recording (same name, same length), the step `given` takes the transcripts the owner made elsewhere
// (Plaud, or any other app) and gave with the samples: the one whose name is the sample's. A sample an engine could
// not read gets a text that says why, so the comparison names it.
import { readFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { done, folder, lengthOf, plaudMatch, plaudRecordings, step, transcribeElevenLabs, transcribeLocal, transcribePlaud, writeJson, writeText } from "./lib.mjs";

const input = step();
const engine = input.step;
const out = folder(input.writes[engine]);
const samples = [input.reads.samples ?? []].flat();
const stem = p => basename(p, extname(p)).replace(/\.plaud$/, "");
const given = new Map([input.reads.transcripts ?? []].flat().map(p => [stem(p), p]));

const account = engine === "plaud" ? plaudRecordings() : undefined;
const results = [];
for (const file of samples) {
  const name = stem(file), started = Date.now();
  let t;
  if (engine === "given") t = given.has(name) ? { text: readFileSync(given.get(name), "utf8").trim(), speakers: 0 } : { why: "no transcript with this sample's name was given" };
  else if (engine === "elevenlabs") t = await transcribeElevenLabs(file, out, name);
  else if (engine === "plaud") { const there = account.why ? undefined : plaudMatch(account.recordings, name, lengthOf(file)); t = account.why ? { why: account.why } : there ? transcribePlaud(there) : { why: "the Plaud account has no recording with this sample's name and length" }; }
  else t = transcribeLocal(file, out, name);
  const seconds = Math.round((Date.now() - started) / 1000);
  writeText(join(out, `${name}.md`), t.text ? `${t.text}\n` : `(not transcribed: ${t.why})\n`);
  results.push({ sample: name, ok: !!t.text, ...(t.text ? { characters: t.text.length, voices: t.speakers, seconds } : { why: t.why }) });
}
writeJson(join(out, "results.json"), { engine, results });
const ok = results.filter(r => r.ok).length;
done(`${engine}: ${ok} of ${results.length} samples transcribed${ok < results.length ? ` (${results.find(r => !r.ok).why})` : ""}`);
