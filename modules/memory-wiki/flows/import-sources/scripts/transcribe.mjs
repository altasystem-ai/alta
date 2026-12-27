// Turns the recordings and the videos of the archive into text. The step `transcribe` of the import does it on this
// machine (whisper-cli and the model of the chart local-transcription), after taking the transcripts the owner left
// beside a recording, then the transcripts of the owner's Plaud account when Plaud's program is connected; the step `transcribe-cloud` of the flow transcribe-elevenlabs sends
// the sound to ElevenLabs, which tells the voices apart. A recording that cannot be read now waits for the next run;
// the step stops taking new ones after its time, so a long archive is transcribed over several runs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { done, folder, lengthOf, localMissing, markdown, memoryHome, plaudMatch, plaudRecordings, readJsonOr, recordPath, saveSource, sources, step, transcribeElevenLabs, transcribeLocal, transcribePlaud, writeJson, writeText } from "./lib.mjs";

const input = step();
const cloud = input.step === "transcribe-cloud";
const out = folder(input.writes[cloud ? "heard" : "transcribed"]);
const home = memoryHome(input);
/** Minutes this step keeps starting new recordings (FLOW_TRANSCRIBE_MINUTES): 300 by default. */
const budget = (Number(process.env.FLOW_TRANSCRIBE_MINUTES) || 300) * 60_000;
const started = Date.now();

const waiting = sources(home).filter(s => (s.kind === "audio" || s.kind === "video") && !s.text && s.file);
const missing = cloud ? undefined : localMissing();
// What Plaud already transcribed is taken before this machine listens: its account is read once, when recordings wait.
const account = !cloud && waiting.some(s => !s.beside) ? plaudRecordings() : { recordings: [] };
const did = [], failed = [];
let later = 0;

/** Another run (the import, or the one that sends the sound) gave this recording its words since this step started. */
const heardSince = s => !!readJsonOr(recordPath(home, s), {}).text;

for (const s of waiting) {
  if (Date.now() - started > budget) { later++; continue; }
  if (heardSince(s)) continue;
  let t;
  if (!cloud && s.beside) t = { text: readFileSync(join(home, s.beside), "utf8").trim(), engine: "beside", speakers: 1 };
  else if (cloud) t = await transcribeElevenLabs(join(home, s.file), out, s.id);
  else {
    const there = plaudMatch(account.recordings ?? [], s.name ?? s.title, lengthOf(join(home, s.file)));
    const heard = there ? transcribePlaud(there) : undefined;
    if (heard?.text) t = heard;
    else if (missing) { later++; continue; }
    else t = transcribeLocal(join(home, s.file), out, s.id);
  }
  if (!t?.text) { failed.push({ id: s.id, why: t?.why?.en ?? "no word was heard" }); continue; }
  if (heardSince(s)) continue;
  s.text = s.file.replace(/\.[^.]+$/, ".md");
  s.transcriber = t.engine;
  s.speakers = t.speakers;
  s.chars = t.text.length;
  s.state = "texted";
  writeText(join(home, s.text), markdown({ title: s.title, type: "source", source: s.kind, date: s.created, id: s.id, transcriber: t.engine }, `# ${s.title}\n\n${t.text}`));
  saveSource(home, s);
  did.push({ id: s.id, engine: t.engine, speakers: t.speakers });
}

const by = {};
for (const d of did) by[d.engine] = (by[d.engine] ?? 0) + 1;
const engines = Object.entries(by).map(([e, n]) => `${n} ${e}`).join(", ");
writeJson(join(out, "transcribed.json"), { transcribed: did, failed, later, by, ...(missing ? { missing: missing.en } : {}), ...(account.why ? { plaud: account.why.en } : {}) });
done(`${did.length} transcribed${engines ? ` (${engines})` : ""}${failed.length ? `, ${failed.length} failed` : ""}${later ? `, ${later} wait for the next run` : ""}${missing && later ? ` (no words on this machine: ${missing.en})` : ""}`,
  `${did.length} transcrits${engines ? ` (${engines})` : ""}${failed.length ? `, ${failed.length} en échec` : ""}${later ? `, ${later} attendent la prochaine exécution` : ""}${missing && later ? ` (pas de paroles sur cette machine : ${missing.fr})` : ""}`);
