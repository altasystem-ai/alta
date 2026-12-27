// Listens to the recordings of the archive on this machine, to know in which passages the owner speaks (the program
// owner-voice, of the module of that name), and keeps the verdict of each passage in state/heard/. First, while the
// voiceprint holds few recordings, it is completed with those where the owner named their own voice (state/voices.json);
// a voiceprint starts with a take of the microphone, never with a label. The sound of a Plaud recording is taken from
// the account, listened to and deleted; it goes nowhere else. What was already read of a recording is put right, and the
// event `sources.arrived` is said: the import reads what waited and writes the pages again. A recording that cannot be
// listened to is said once, with its reason; one the network refused is tried at the next run.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { done, emit, folder, hasSound, lengthOf, linesOf, locked, memoryHome, now, ownerVoices, placeSegments, plaud, plaudOrigin, plaudSegments, readJsonOr, reattribute, run, sources, spaceOf, step, tool, voiceKept, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.heard);
const home = folder(memoryHome(input));
const file = join(home, "state/hearing.json");
/** Minutes this step keeps starting new recordings (FLOW_HEAR_MINUTES), and the recordings that complete a voiceprint. */
const budget = (Number(process.env.FLOW_HEAR_MINUTES) || 45) * 60_000, ENOUGH = 6, TRIES = 12;
const started = Date.now();

const state = readJsonOr(file, undefined) ?? { schema: "memory-wiki.hearing/1" };
const keep = () => { state.at = now(); writeJson(file, state); };
// No voice to look for: the step says so and is done, with its answer written as at any run (a step that writes nothing fails).
if (!voiceKept()?.takes && voiceKept()?.state !== "ready") {
  const why = tool("owner-voice") ? "no-voice" : "no-module";
  writeJson(join(out, "heard.json"), { heard: 0, why, at: now() });
  done(...(why === "no-voice" ? ["The owner's voice is not recorded yet: nothing to listen for", "La voix du propriétaire n'est pas encore enregistrée : rien à écouter"]
    : ["The module owner-voice is not installed: nothing is listened to", "Le module owner-voice n'est pas installé : rien n'est écouté"]));
}

const follow = Object.keys(readJsonOr(join(home, "state/follow.json"), {}).plaud ?? {});
const all = sources(home).filter(s => hasSound(home, s, follow));
const heardFile = s => join(home, "state/heard", `${s.id}.json`);
const left = () => all.filter(s => !existsSync(heardFile(s)));

/** One command of the program: its answer, or `{ ok: false, error }`. */
function voice(args) {
  const r = run(tool("owner-voice"), args, { timeout: 60 * 60_000 });
  try { return JSON.parse(r.out.trim().split("\n").pop()); } catch { return { ok: false, error: "the program that knows the voice did not answer" }; }
}

const seconds = at => at.split(":").reduce((n, x) => n * 60 + Number(x), 0);
/** The passages of a recording: `{ lines, segments }`, or `{ why }` (for good) or `{ later }` (this time). */
function passagesOf(s) {
  const lines = linesOf(readFileSync(join(home, s.text), "utf8"));
  if (!lines.length) return { why: { en: "its text has no times", fr: "son texte ne donne pas d'heures" } };
  const id = plaudOrigin(home, s, follow);
  if (!id) {
    // A file of the archive: each line is a passage, up to the next one.
    const end = lengthOf(join(home, s.file)) / 1000;
    if (!end) return { why: { en: "its sound cannot be read", fr: "son contenu sonore ne peut pas être lu" } };
    return { lines, segments: lines.map((l, i) => ({ line: i, chars: l.text.length, from: seconds(l.at), to: Math.max(seconds(l.at), lines[i + 1] ? seconds(lines[i + 1].at) : end), voice: l.label })) };
  }
  const got = plaudSegments(id);
  if (got.why) return /NOT_FOUND|no transcript/.test(got.why.en) ? { why: got.why } : { later: got.why };
  // Plaud's own segments, shorter than the lines of the text: a line may hold several persons.
  const segments = placeSegments(lines, got.items.map(x => ({ from: (Number(x.start_time) || 0) / 1000, to: (Number(x.end_time) || 0) / 1000, voice: String(x.speaker ?? x.original_speaker ?? "").trim(), text: x.content })));
  if (!segments) return { why: { en: "its transcript changed in Plaud since it was kept", fr: "sa transcription a changé dans Plaud depuis qu'elle est gardée" } };
  return got.sound ? { lines, segments, id, sound: got.sound } : { why: { en: "Plaud gives no sound of this recording", fr: "Plaud ne donne pas le son de cet enregistrement" } };
}

/** Does something with the sound of a recording; what was taken from Plaud is deleted right after. */
function withSound(s, p, fn) {
  if (!p.id) return fn(join(home, s.file), out);
  const dir = mkdtempSync(join(out, "sound-"));
  try {
    const sound = join(dir, "sound"), r = plaud(["recordings", "get", p.id, "--output", sound, "--object-id", p.sound], 15 * 60_000);
    return r.why ? { later: r.why } : fn(sound, dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const ask = (command, s, sound, dir, segments) => {
  const lines = join(dir, `${s.id}.lines.json`);
  writeJson(lines, { id: s.id, lines: segments.map((x, i) => ({ at: String(i), from: x.from, to: x.to, voice: x.voice })) });
  try { return voice([command, sound, lines]); } finally { rmSync(lines, { force: true }); }
};

// ---- The voiceprint, completed by the recordings where the owner named their voice ----
const voices = readJsonOr(join(home, "state/voices.json"), {});
if (!voiceKept().recordings) state.learnt = {};
state.learnt ??= {};
let learnt = 0, problem;
if (voiceKept().takes > 0 && voiceKept().recordings < ENOUGH) {
  const own = all.filter(s => ownerVoices(s, voices).length && !state.learnt[s.id])
    .filter(s => linesOf(readFileSync(join(home, s.text), "utf8")).filter(l => ownerVoices(s, voices).includes(l.label)).reduce((n, l) => n + l.text.length, 0) >= 900)
    .sort((a, b) => a.created.localeCompare(b.created) || a.id.localeCompare(b.id));
  // Spread over the years: a voice, a room and a microphone change.
  const most = Math.max(0, TRIES - Object.keys(state.learnt).length);
  const spread = own.length <= most ? own : Array.from({ length: most }, (_, i) => own[Math.floor((i * own.length) / most)]);
  const known = () => voiceKept().recordings, open = () => !problem && known() < ENOUGH && Date.now() - started < budget;
  const learnFrom = s => {
    const p = passagesOf(s), names = ownerVoices(s, voices);
    const mine = p.segments?.filter(x => names.includes(x.voice.replace(/[:\n]/g, " ").trim()));
    const r = p.segments ? withSound(s, p, (sound, dir) => ask("learn-from", s, sound, dir, mine)) : p;
    if (r.later) { problem = r.later; return; }
    state.learnt[s.id] = r.kept ? { kept: true } : { kept: false, why: r.why?.en ?? r.why ?? r.error ?? "refused", known: known() };
    if (r.kept) learnt++;
    keep();
  };
  for (const s of spread) if (open()) learnFrom(s);
  // One take of the microphone may be far from the voice of another room: what was refused as another voice is tried
  // again once the voiceprint holds more recordings than it did then.
  for (const s of all) { const t = state.learnt[s.id]; if (t?.why === "voices" && t.known < known() && open()) learnFrom(s); }
}

// ---- Who speaks, passage by passage: what was never read first, then the newest ----
let count = 0, changed = 0, owner = 0;
const refused = [];
const ready = voiceKept()?.state === "ready";
if (ready && !problem) {
  // Said before the first one: the import leaves to later what is about to be listened to.
  delete state.problem;
  state.waiting = left().length;
  keep();
  const unread = s => (s.state === "extracted" ? 1 : 0);
  for (const s of left().sort((a, b) => unread(a) - unread(b) || b.created.localeCompare(a.created) || a.id.localeCompare(b.id))) {
    if (Date.now() - started > budget) break;
    const p = passagesOf(s), r = p.segments ? withSound(s, p, (sound, dir) => ask("hear", s, sound, dir, p.segments)) : p;
    if (r.later) { problem = r.later; break; }
    const kept = { schema: "memory-wiki.heard/1", source: s.id, at: now() };
    if (!r.ok || r.lines?.length !== p.segments.length) { kept.why = r.why?.en ?? r.why ?? r.error ?? "the program answered for other passages"; refused.push(s.id); }
    else {
      kept.model = r.model;
      kept.print = r.print;
      kept.lines = p.lines.map(l => ({ at: l.at, runs: [] }));
      p.segments.forEach((x, i) => {
        const runs = kept.lines[x.line].runs, who = ["owner", "other"].includes(r.lines[i].who) ? r.lines[i].who : "unsure";
        if (runs.at(-1)?.[0] === who) runs.at(-1)[1] += x.chars; else runs.push([who, x.chars]);
      });
      count++;
      if (r.lines.some(l => l.who === "owner")) owner++;
    }
    await locked(home, () => {
      writeJson(heardFile(s), kept);
      const record = kept.lines && sources(home).find(x => x.id === s.id);
      if (record) changed += reattribute(home, record);
    });
  }
}
state.waiting = left().length;
if (problem) state.problem = problem.en; else delete state.problem;

let asked = { en: "", fr: "" };
if (count || refused.length || state.owed) {
  const e = await emit("chart.memory-wiki.sources.arrived", { count: count + refused.length }, { space: input.space ? spaceOf(input) : undefined });
  if (e.ok) delete state.owed; else state.owed = true;
  asked = e.ok ? { en: "; the import was asked for", fr: " ; l'import a été demandé" }
    : { en: `; the import was not asked for, it will be at the next run: ${e.error.en}`, fr: ` ; l'import n'a pas été demandé, il le sera à la prochaine exécution : ${e.error.fr}` };
}
keep();
writeJson(join(out, "heard.json"), { heard: count, owner, refused, changed, learnt, waiting: state.waiting, ...(problem ? { problem: problem.en } : {}), at: now() });
const known = voiceKept()?.state === "ready";
done(`${known ? `${count} recordings listened to, the owner speaks in ${owner}` : "The voice is not known well enough yet: another take of the microphone is needed"}${learnt ? `; the voiceprint learnt from ${learnt} recordings` : ""}${refused.length ? `; ${refused.length} could not be listened to` : ""}${changed ? `; ${changed} attributions put right` : ""}${state.waiting ? `; ${state.waiting} wait for the next run` : ""}${problem ? `; ${problem.en}` : ""}${asked.en}`,
  `${known ? `${count} enregistrements écoutés, le propriétaire parle dans ${owner}` : "La voix n'est pas encore assez connue : il faut un autre enregistrement au micro"}${learnt ? ` ; empreinte de la voix apprise de ${learnt} enregistrements` : ""}${refused.length ? ` ; ${refused.length} n'ont pas pu être écoutés` : ""}${changed ? ` ; ${changed} attributions corrigées` : ""}${state.waiting ? ` ; ${state.waiting} attendent la prochaine exécution` : ""}${problem ? ` ; ${problem.fr}` : ""}${asked.fr}`);
