// The chart memory-wiki (modules/memory-wiki): the owner's memory as a wiki. Its lint, its guard rails (the agent only
// reads and writes files, the questions never hold an import, each answer is kept), and its scripts run for real as
// the engine runs them, in a temporary home: an export of ChatGPT in a zip, an export of Claude, a note, a recording
// with a transcript beside it and a photo are archived, read (the agent's answers are written by the test), placed,
// written as pages, then in the brain (the fake gbrain of tests/fakes); then the question the import kept is answered.
import { spawn, spawnSync } from "node:child_process";
import { brainPage } from "../core/memory/brain";
import { checkMemory } from "../core/memory/memory";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { itemsProblems } from "../core/flows/pick";
import { chartProblems, type Chart } from "../core/charts/chart";
import { signinTool } from "../core/runs/signin";
import { chartToQuests } from "../core/quests/from-chart";
import { REF_HOSTS } from "../core/platform/platform";
import "../core/os/extension";
import { checkFlow, type Flow } from "../core/flows/flow";
import { readChartFolder } from "../packages/sdk/src/node";
// @ts-expect-error a script of the chart, plain JavaScript
import { chatgptMessages, claudeMessages, eachOfArray } from "../modules/memory-wiki/flows/import-sources/scripts/exports.mjs";
// @ts-expect-error a script of the chart, plain JavaScript
import { brainPages, dayOf, entityId, extractionProblems, inert, memoryHome, norm, plaudMatch, planPages, keepSyntheses, scribeText, settleFact, slug, synthesisProblems } from "../modules/memory-wiki/flows/import-sources/scripts/lib.mjs";
import { chartAt } from "./helpers/charts";
import { errorOf, noteOf, saidEnOf } from "./helpers/said-en";

const ROOT = join(import.meta.dirname, "..");
const MODULE = join(ROOT, "modules/memory-wiki");
const FLOWS = ["import-sources", "answer-questions", "compare-transcripts", "transcribe-elevenlabs", "follow-sources", "review-claims", "check-claims", "reread-topics", "hear-voices", "arbitrate-claims", "settle-fact", "note-page"];
const chart = () => chartAt(join(MODULE, "chart.json")) as Chart & Record<string, any>;
const flowOf = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8")) as Flow;
const script = (flow: string, name: string) => readFileSync(join(MODULE, "flows", flow, "scripts", name), "utf8");
const which = (bin: string) => { const r = spawnSync("which", [bin], { encoding: "utf8" }); return r.status === 0 ? r.stdout.trim() : undefined; };
const FFMPEG = which("ffmpeg"), ZIP = which("zip"), UNZIP = which("unzip");

describe("the chart passes alta lint --strict", () => {
  it("no error and no warning, with its files", () => {
    const problems = chartProblems(chart(), { files: readChartFolder(MODULE), folder: "memory-wiki" } as never);
    expect(problems.map(p => `${p.level ?? "error"} ${p.rule} ${p.field}: ${p.msg}`)).toEqual([]);
  });
  it("every flow passes, with its files and the chart's agent", () => {
    for (const id of FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      const flow = flowOf(id);
      expect(flow.id, id).toBe(id);
      expect(flow.chart, id).toBe("memory-wiki");
      expect(checkFlow(flow, { files, agents: ["archivist", "memory-reviewer", "memory-arbiter"] }), id).toEqual([]);
    }
  });
  it("alta lint --strict modules/memory-wiki: no error, no warning", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "lint", "--strict", "modules/memory-wiki"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/0 errors, 0 warnings/);
  });
  it("each flow carries the same copy of the shared scripts (a flow is copied alone onto the machine)", () => {
    for (const f of FLOWS) expect(script(f, "lib.mjs"), f).toBe(script("import-sources", "lib.mjs"));
    for (const n of ["answers.mjs", "publish.mjs", "brain.mjs", "view.mjs"]) expect(script("answer-questions", n), n).toBe(script("import-sources", n));
    // Where the owner says a claim is false, the pages are written again before the facts: they say it before their text.
    for (const f of ["check-claims", "settle-fact"]) for (const n of ["brain.mjs", "view.mjs"]) expect(script(f, n), `${f} ${n}`).toBe(script("import-sources", n));
    expect(script("settle-fact", "publish.mjs")).toBe(script("import-sources", "publish.mjs"));
    for (const f of ["answer-questions", "settle-fact"]) expect(readFileSync(join(MODULE, "flows", f, "briefs/synthesize.md"), "utf8"), f).toBe(readFileSync(join(MODULE, "flows/import-sources/briefs/synthesize.md"), "utf8"));
    for (const f of ["answer-questions", "review-claims", "arbitrate-claims", "check-claims", "settle-fact"]) expect(script(f, "facts.mjs"), f).toBe(script("import-sources", "facts.mjs"));
    expect(script("follow-sources", "view.mjs")).toBe(script("import-sources", "view.mjs"));
    for (const n of ["access.mjs", "archive.mjs", "exports.mjs", "transcribe.mjs"]) expect(script("transcribe-elevenlabs", n), n).toBe(script("import-sources", n));
    // The flow that follows the sources and the flow that imports them say and hear the same event.
    expect(script("follow-sources", "follow.mjs")).toContain('emit("chart.memory-wiki.sources.arrived"');
    expect(flowOf("import-sources").on).toEqual([{ event: "chart.memory-wiki.sources.arrived", quiet: "60s" }]);
    expect(flowOf("follow-sources").on).toEqual([{ schedule: "7 * * * *" }]);
    expect(readFileSync(join(MODULE, "flows/answer-questions/briefs/synthesize.md"), "utf8")).toBe(readFileSync(join(MODULE, "flows/import-sources/briefs/synthesize.md"), "utf8"));
  });
});

describe("the day a Plaud recording was made", () => {
  it("a whole date in the name, a month and a day with the year it reached the account or the one before, else unsure", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { madeOn } = await import("../modules/memory-wiki/flows/follow-sources/scripts/plaud-day.mjs");
    expect(madeOn("2025-03-04 10:22:33", "2026-04-12")).toEqual({ day: "2025-03-04", sure: true });
    expect(madeOn("20250304 talk", "2026-04-12")).toEqual({ day: "2025-03-04", sure: true });
    expect(madeOn("03-04 Meeting about the garden", "2026-04-12")).toEqual({ day: "2026-03-04", sure: true });
    expect(madeOn("11-20 Walk", "2026-04-12")).toEqual({ day: "2025-11-20", sure: true });
    expect(madeOn("A walk", "2026-04-12")).toEqual({ day: "2026-04-12", sure: false });
    // A date later than the day it reached the account, or one that does not exist, is not the day it was made.
    expect(madeOn("2027-01-01 plan", "2026-04-12")).toEqual({ day: "2026-04-12", sure: false });
    expect(madeOn("02-30 nothing", "2026-04-12")).toEqual({ day: "2026-04-12", sure: false });
    expect(madeOn("Room 12-30", "2026-04-12")).toEqual({ day: "2025-12-30", sure: true });
  });
});

describe("a folder macOS holds or refuses", () => {
  it("is said with what to do, in the two languages, instead of an import that waits or finds nothing", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { closedFolder } = await import("../modules/memory-wiki/flows/import-sources/scripts/access.mjs");
    const dir = mkdtempSync(join(tmpdir(), "alta-memory-access-")), held = join(dir, "held");
    writeFileSync(held, "#!/bin/sh\nexec sleep 20\n"); chmodSync(held, 0o755);
    expect(await closedFolder(dir)).toBeUndefined();
    expect((await closedFolder(join(dir, "gone"))).fr).toMatch(/^macOS ne donne pas accès à ce dossier\. Autoriser Alta OS/);
    expect((await closedFolder(dir, { bin: held, wait: 200 })).en).toMatch(/^macOS asks for access to this folder and got no answer\. Allow Alta OS/);
    rmSync(dir, { recursive: true });
  });
});

describe("the state of the page Memory", () => {
  it("a note that holds the transcript of a recording is shown as a recording, another note as a note", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { viewOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/view.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-kinds-")), dir = join(home, "raw/note/2024");
    mkdirSync(dir, { recursive: true });
    for (const [id, body] of [["note-1", "# A walk\n\nA recording of 2024-06-01, 2 min, 1 voice, put into words by Plaud.\n\n[00:00] Speaker 1: Good idea."], ["note-2", "# A list\n\nBread, milk."]]) {
      writeFileSync(join(dir, `${id}.md`), `---\ntitle: x\n---\n\n${body}\n`);
      writeFileSync(join(dir, `${id}.json`), JSON.stringify({ schema: "memory-wiki.source/1", id, kind: "note", title: id, created: "2024-06-01", state: "texted", text: `raw/note/2024/${id}.md` }));
    }
    const view = viewOf(home);
    expect(checkMemory(view)).toEqual([]);
    expect(view.counts).toEqual({ sources: 2, read: 0, kinds: [["audio", 1], ["note", 1]] });
    expect(view.source).toBeUndefined();
    mkdirSync(join(home, "state"), { recursive: true });
    writeFileSync(join(home, "state/brain.json"), JSON.stringify({ source: "alta-memory" }));
    expect(viewOf(home).source).toBe("alta-memory");
    rmSync(home, { recursive: true });
  });
});

describe("the sources followed, on the page Memory", () => {
  it("what was taken from each is a part of what is kept, whatever the marks of the looks say", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { viewOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/view.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-taken-")), dir = join(home, "raw/note/2024");
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(home, "state"));
    const from = [join(home, "inbox/plaud/a.md"), join(home, "inbox/plaud/b.md"), join(home, "inbox/claude-code/c.md"), join(home, "inbox/d.md"), "/elsewhere/inbox/plaud/e.md"];
    from.forEach((origin, i) => writeFileSync(join(dir, `note-${i}.json`), JSON.stringify({ schema: "memory-wiki.source/1", id: `note-${i}`, kind: "note", title: "x", created: "2024-06-01", state: "texted", origin })));
    // The marks count one recording kept twice and days too short to be notes.
    writeFileSync(join(home, "state/follow.json"), JSON.stringify({ sources: { plaud: { on: true, kept: 3, waiting: 1 }, "claude-code": { on: true, kept: 9 }, inbox: { on: true } } }));
    const view = viewOf(home);
    expect(checkMemory(view)).toEqual([]);
    expect(view.counts.sources).toBe(5);
    expect(view.followed.map((f: any) => [f.id, f.taken, f.waiting])).toEqual([["plaud", 2, 1], ["claude-code", 1, 0], ["inbox", 1, 0]]);
    rmSync(home, { recursive: true });
  });
});

describe("the origin of a fact: what a reading claims is checked against the source", () => {
  it("stated means quoted in a turn of that speaker; the owner is never a voice by guess; a decision is the owner's only in the owner's words", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { keptClaims, turnsOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const reader = { model: "m", brief: "extract/2" };
    const talk = turnsOf("# A talk\n\n## 2024-01-02\n\n**Me:** I think I should stop the newsletter.\n\n**ChatGPT:** You decided to stop the newsletter and to write a book.\n\n**Me:** Yes, do that for the newsletter.\n");
    expect(talk.map((t: any) => t.speaker)).toEqual(["owner", "assistant", "owner"]);
    const c = keptClaims("chatgpt-1", talk, [
      { text: "The owner thinks of stopping the newsletter.", kind: "belief", speaker: "owner", basis: "stated", quote: "I think I should stop the newsletter" },
      // The assistant's words given as the owner's decision: not found in a turn of the owner.
      { text: "The owner decided to write a book.", kind: "decision", speaker: "owner", basis: "stated", quote: "You decided to stop the newsletter and to write a book" },
      { text: "The assistant proposed to stop the newsletter; the owner agreed.", kind: "decision", speaker: "assistant", basis: "stated", quote: "You decided to stop the newsletter", accepts: { quote: "Yes, do that for the newsletter" } },
      { text: "The owner prefers short texts.", kind: "preference", speaker: "owner", basis: "interpreted" },
      { text: "An agreement that was never said.", kind: "idea", speaker: "assistant", basis: "interpreted", accepts: { quote: "ok great" } },
    ], reader);
    expect(c.map((x: any) => [x.speaker, x.basis, x.at ?? "", !!x.accepts])).toEqual([["owner", "stated", "1", false], ["assistant", "interpreted", "", false], ["assistant", "stated", "2", true], ["assistant", "interpreted", "", false], ["assistant", "interpreted", "", false]]);
    // What a claim is about is kept as the reading named it; a claim kept before takes it from a later reading.
    // @ts-expect-error a script of the chart, plain JavaScript
    const { claimProblems, toldAbout } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const stop = { text: "The newsletter stops.", kind: "belief", speaker: "owner", basis: "stated", quote: "I think I should stop the newsletter" };
    expect(keptClaims("chatgpt-1", talk, [{ ...stop, about: " The newsletter " }, { ...stop, text: "Short texts.", quote: "Yes, do that for the newsletter", about: "" }], reader).map((x: any) => x.about)).toEqual(["The newsletter", undefined]);
    expect(claimProblems({ ...stop, about: 3 }, 0)).toEqual(["claims[0].about is not a text"]);
    const readAgain = keptClaims("chatgpt-1", talk, [{ ...stop, about: "The newsletter" }], reader);
    expect(toldAbout([{ ...c[0] }, { ...c[2], about: "A book" }], [...readAgain, { ...c[2], about: "Else" }]).map((x: any) => x.about)).toEqual(["The newsletter", "A book"]);
    expect(c[2].accepts).toEqual({ quote: "Yes, do that for the newsletter", at: "3" });
    expect(c.every((x: any) => /^[0-9a-f]{16}$/.test(x.id) && x.review === "none" && x.reader === reader)).toBe(true);
    // A recording: a voice is unknown, alone or not, until the memory was told which one is the owner.
    const rec = "# A walk\n\nA recording of 2024-06-01, 2 min, 2 voices, put into words by Plaud.\n\n[00:00] Speaker 1: I will call the bank on Monday.\n[00:05] Speaker 2: Good idea.\n[00:09] Speaker 2: I would wait.";
    const said = [{ text: "A call to the bank on Monday.", kind: "commitment", speaker: "owner", basis: "stated", quote: "I will call the bank on Monday" }, { text: "Waiting is advised.", kind: "idea", speaker: "person", person: "Claire", basis: "stated", quote: "Good idea … I would wait" }];
    expect(keptClaims("note-1", turnsOf(rec), said, reader).map((x: any) => [x.speaker, x.basis, x.voice, x.at])).toEqual([["unknown", "stated", "Speaker 1", "00:00"], ["person", "stated", "Speaker 2", "00:05"]]);
    expect(keptClaims("note-1", turnsOf(rec, { ownerVoice: [undefined, "Speaker 1"] }), said, reader).map((x: any) => [x.speaker, x.basis])).toEqual([["owner", "stated"], ["person", "stated"]]);
    // The turn decides: a reader that names the owner's voice as another person is corrected.
    expect(keptClaims("note-1", turnsOf(rec, { ownerVoice: "Speaker 2" }), said, reader).map((x: any) => [x.speaker, x.basis])).toEqual([["unknown", "stated"], ["owner", "stated"]]);
    // Words before a colon are a voice only when they are a label: made up, named by hand in the note, or seen twice.
    const one = turnsOf("# A memo\n\n[00:00] Three things today: the bank, the car.\n[00:09] Then the bank: on Monday.");
    expect(one.map((t: any) => t.voice)).toEqual([""]);
    expect(one[0].words).toContain("three things today the bank");
    expect(turnsOf("# A talk\n\nVoices named in Plaud: Claire D (Speaker 2), Marc (Speaker 3).\n\n[00:00] Claire D: Hello.\n[00:03] Speaker 1: Hi.\n[00:05] Marc: Yes.").map((t: any) => t.voice)).toEqual(["Claire D", "Speaker 1", "Marc"]);
    // A note is the owner's turn only when the memory was told the owner wrote it: an AI may have written a text.
    expect(keptClaims("note-2", turnsOf("I stop coffee in March."), [{ text: "No more coffee from March.", kind: "decision", speaker: "owner", basis: "stated", quote: "I stop coffee in March" }], reader)[0]).toMatchObject({ speaker: "unknown", basis: "stated" });
    expect(keptClaims("note-2", turnsOf("I stop coffee in March.", { author: "owner" }), [{ text: "No more coffee from March.", kind: "decision", speaker: "owner", basis: "stated", quote: "I stop coffee in March" }], reader)[0]).toMatchObject({ speaker: "owner", basis: "stated", kind: "decision" });
  });
});

describe("who speaks in a recording, heard and not guessed", () => {
  it("a verdict goes before the label; a line that is not the one heard is nobody's; words cut between two verdicts are nobody's", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { turnsOf, turnOfQuote, placeSegments, linesOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const text = "# T\n\n[00:00] Ada: Yes I go. No I stay.\n[00:09] Ada: Then we eat.\n[00:12] Speaker 2: My turn.";
    const seg = (from: number, voice: string, text: string) => ({ from, to: from + 2, voice, text });
    expect(placeSegments(linesOf(text), [seg(0, "Ada", "Yes I go."), seg(3, "Ada", "No I  stay."), seg(9, "Ada", "Then we eat."), seg(12, "B", "My turn.")])?.map((s: any) => [s.line, s.chars])).toEqual([[0, 10], [0, 10], [1, 12], [2, 8]]);
    expect(placeSegments(linesOf(text), [seg(0, "Ada", "Yes I go."), seg(3, "Ada", "No we stay.")])).toBeUndefined();
    expect(placeSegments(linesOf(text), [seg(0, "Ada", "Yes I go.")])).toBeUndefined();
    const heard = { lines: [{ at: "00:00", runs: [["owner", 10], ["other", 10]] }, { at: "00:09", runs: [["other", 12]] }, { at: "00:12", runs: [["owner", 8]] }] };
    const turns = turnsOf(text, { ownerVoice: ["Ada"], heard }), of = (q: string) => { const t = turnOfQuote(turns, q, ["owner", "unknown"]); return [t?.speaker, t?.heard]; };
    expect(of("yes I go")).toEqual(["owner", "owner"]);
    expect(of("I stay. Then we eat")).toEqual(["unknown", "other"]);
    expect(of("go. No I")).toEqual(["unknown", "unsure"]);
    expect(of("my turn")).toEqual(["owner", "owner"]);
    // Other words under the same time: the verdict was not given on them.
    expect(turnsOf(text.replace("Then we eat.", "Then we eat a lot."), { ownerVoice: ["Ada"], heard: { lines: [heard.lines[0], { at: "00:09", runs: [["owner", 12]] }, heard.lines[2]] } }).find((t: any) => t.words.startsWith("then"))).toMatchObject({ speaker: "unknown", heard: "unsure" });
    // Never listened to: the label the owner named, as before.
    expect(turnsOf(text, { ownerVoice: ["Ada"] })[0]).toMatchObject({ speaker: "owner" });
    expect(turnsOf(text, { ownerVoice: ["Ada"] })[0].heard).toBeUndefined();
  });
});

describe("what is read in a day", () => {
  it("a day's count is kept, the choice of a run is kept for the next ones, and nothing is left once the limit is reached", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { budget, spend, DAILY } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-budget-"));
    // Never chosen: nothing is read. Reading starts with the owner's choice, never by itself.
    expect(budget(home, {})).toMatchObject({ choice: "stop", limit: 0, spent: 0, left: 0 });
    expect(existsSync(join(home, "state/settings.json"))).toBe(false);
    expect(budget(home, { inputs: { daily: "none" } })).toMatchObject({ choice: "none", left: Infinity });
    // Stopped by the owner: kept in the memory, so a run that names nothing (an arrival, the hour, the night, a chart updated) reads nothing.
    expect(budget(home, { inputs: { daily: "stop" } })).toMatchObject({ choice: "stop", left: 0 });
    expect(JSON.parse(readFileSync(join(home, "state/settings.json"), "utf8")).daily).toBe("stop");
    expect(budget(home, {})).toMatchObject({ choice: "stop", left: 0 });
    expect(budget(home, { inputs: { daily: "h6" } })).toMatchObject({ choice: "h6", limit: DAILY["h6"], spent: 0, left: DAILY["h6"] });
    spend(home, 100_000);
    // The next run names nothing: the choice kept applies, and today's count goes on.
    expect(budget(home, {})).toMatchObject({ choice: "h6", spent: 100_000, left: 50_000 });
    spend(home, 90_000);
    expect(budget(home, {}).left).toBe(0);
    // Another day starts from nothing.
    writeFileSync(join(home, "state/budget.json"), JSON.stringify({ day: "2000-01-01", chars: 999_999_999 }));
    expect(budget(home, { inputs: { daily: "nonsense" } })).toMatchObject({ choice: "h6", spent: 0 });
    rmSync(home, { recursive: true, force: true });
  });
});

describe("a third reading: another model settles what the first two do not agree on", () => {
  const stepOf = (home: string, work: string, flow: string, file: string, id: string, io: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, unknown> }) => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, id, n)]));
    const r = spawnSync(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000,
      input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0005", flow: { id: flow, version: "0.1.0" }, step: id, round: 1, inputs: { daily: "none", ...io.inputs }, reads: io.reads ?? {}, writes, comments: [], dir: work }),
      env: { PATH: process.env.PATH ?? "", HOME: home, LANG: "C", FLOW_MEMORY_HOME: join(home, "Alta Memory") } });
    const last = r.stdout.trim().split("\n").pop() ?? "";
    const note = noteOf(last);
    return { code: r.status, note, last: last + r.stderr, out: writes };
  };
  it("pick gives the claims alone among claims agreed on, settle keeps what two of three say and the better words, and a model does not arbitrate its own reading", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { keptClaims, turnsOf, reviewedClaims } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-third-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    mkdirSync(work, { recursive: true });
    const text = "# A walk\n\n[00:00] Speaker 1: I will call the bank on Monday.\n[00:05] Speaker 2: Maybe we sell the car in March.\n[00:09] Speaker 1: The garden is done.\n";
    put(join(memory, "raw/note/2024/note-aaaa.md"), text);
    put(join(memory, "raw/note/2024/note-aaaa.json"), { schema: "memory-wiki.source/1", id: "note-aaaa", kind: "note", title: "A walk", created: "2024-06-01", dated: "source", text: "raw/note/2024/note-aaaa.md", chars: text.length, state: "extracted" });
    const first = keptClaims("note-aaaa", turnsOf(text), [
      { text: "A call to the bank on Monday.", kind: "commitment", speaker: "unknown", basis: "stated", quote: "I will call the bank on Monday" },
      { text: "The car is sold in March.", kind: "decision", speaker: "unknown", basis: "stated", quote: "Maybe we sell the car in March" },
      { text: "The garden is done.", kind: "fact", speaker: "unknown", basis: "stated", quote: "The garden is done" },
    ], { model: "First Model 1", brief: "extract/3" });
    const second = reviewedClaims(first, [{ claim: first[0].id, verdict: "disputed", why: "wrong-kind", note: "Only a plan." }, { claim: first[1].id, verdict: "disputed", why: "not-said", note: "Said as a possibility." }, { claim: first[2].id, verdict: "agreed" }],
      [{ ...first[1], text: "Selling the car in March is considered.", kind: "idea" }], { model: "Second Model 2", brief: "review/1" });
    put(join(memory, "state/claims/note-aaaa.json"), { schema: "memory-wiki.claims/1", source: "note-aaaa", reader: first[0].reader, claims: second.claims, reviews: [{ model: "Second Model 2", brief: "review/1", at: "2026-01-01T00:00:00.000Z" }] });

    // Nothing is read a third time while the owner never chose how much is read in a day.
    expect(stepOf(home, work, "arbitrate-claims", "pick.mjs", "pick0", { writes: ["lots"], inputs: { daily: "" } }).note).toBe("0 lots, 0 disputed claims of 0 sources to read a third time; 1 sources wait for another day (what a day may read is reached)");
    const picked = stepOf(home, work, "arbitrate-claims", "pick.mjs", "pick", { writes: ["lots"] });
    expect(picked.code, picked.last).toBe(0);
    expect(picked.note).toBe("1 lots, 2 disputed claims of 1 sources to read a third time");
    const given = json(join(picked.out.lots, "lot-001/note-aaaa.claims.json")).claims;
    // The arbiter is given the claims alone, with a claim both agreed on among them: no objection, no other version,
    // nothing that tells which ones are in question, nor who read or reviewed.
    expect(given.map((c: any) => c.text).sort()).toEqual(["A call to the bank on Monday.", "The car is sold in March.", "The garden is done."]);
    expect(given.map((c: any) => c.id)).toEqual(given.map((c: any) => c.id).sort());
    expect(JSON.stringify(given)).not.toMatch(/Model|objection|other|review|considered|wrong-kind|not-said|Only a plan/);

    const answer = (model: string) => ({ reader: { model }, sources: [{ id: "note-aaaa", verdicts: [
      { claim: first[0].id, verdict: "agreed", note: "The speaker commits; the words can be closer.", right: { text: "The bank will be called on Monday.", kind: "commitment" } },
      { claim: first[1].id, verdict: "disputed", why: "not-said", note: "A possibility.", right: { text: "Selling the car in March is considered.", kind: "idea" } },
      { claim: first[2].id, verdict: "disputed", why: "other", note: "Not asked." }, { claim: "0000000000000000", verdict: "agreed" }] }] });
    const settle = (id: string, model: string) => {
      put(join(work, id, "agent/lot-001/arbitration.json"), answer(model));
      return stepOf(home, work, "arbitrate-claims", "settle.mjs", id, { writes: ["settled"], reads: { lots: picked.out.lots, arbitrated: { "lot-001": join(work, id, "agent/lot-001") } } });
    };
    // The model that reviewed the claims counts for nothing as a third reader.
    const own = settle("own", "second model-2");
    expect(own.code, own.last).toBe(0);
    expect(own.note).toBe("1 sources read a third time: 0 claims agreed, 0 rejected; 3 verdicts by a model that read or reviewed them, not counted; 1 verdicts about no claim left out");
    expect(json(join(memory, "state/claims/note-aaaa.json")).claims.map((c: any) => c.review)).toEqual(["disputed", "disputed", "agreed"]);

    const settled = settle("third", "Third Model 3");
    expect(settled.code, settled.last).toBe(0);
    expect(settled.note).toBe("1 sources read a third time: 1 claims agreed (1 with better words), 1 rejected; of 1 claims both readings agreed on, 1 disputed by the third; 1 verdicts about no claim left out");
    const kept = json(join(memory, "state/claims/note-aaaa.json")).claims;
    expect(kept.map((c: any) => [c.review, c.reviews.at(-1).by, c.reviews.at(-1).as ?? "", c.proposed?.text ?? "", c.proposed?.by ?? ""])).toEqual([
      ["agreed", "Third Model 3", "third", "The bank will be called on Monday.", "Third Model 3"], ["rejected", "Third Model 3", "third", "Selling the car in March is considered.", "Third Model 3"], ["agreed", "Second Model 2", "", "", ""]]);
    // The text and the origin of a claim never change.
    expect(kept.map((c: any) => [c.id, c.text, c.quote])).toEqual(first.map((c: any) => [c.id, c.text, c.quote]));
    // Nothing waits for a third reading any more.
    expect(stepOf(home, work, "arbitrate-claims", "pick.mjs", "pick2", { writes: ["lots"] }).note).toBe("0 lots, 0 disputed claims of 0 sources to read a third time");
    // The owner is shown first what the readings did not settle cleanly: the claim rejected, and the one kept with
    // other words; the claim nobody questioned comes last.
    const shown = stepOf(home, work, "check-claims", "sample.mjs", "sample", { writes: ["shown"], inputs: { language: "en" } });
    expect(shown.code, shown.last).toBe(0);
    expect(json(join(shown.out.shown, "items.json")).items.map((i: any) => i.title).at(-1)).toBe("The garden is done.");
    rmSync(home, { recursive: true, force: true });
  });
});

describe("whose a project is: never the owner's by guess", () => {
  it("a project a voice speaks of is not the owner's; the owner's own words or answer make it so, and the rest is asked", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const lib = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    // @ts-expect-error a script of the chart, plain JavaScript
    const { applyAnswer } = await import("../modules/memory-wiki/flows/import-sources/scripts/answers.mjs");
    const project = { id: "lumen", kind: "project", title: "Lumen", names: ["lumen"] };
    const said = (whose?: string, person?: string, speaker?: string) => ({ source: "s", date: "2026-01-01", said: "x", ...(speaker ? { quote: "q", speaker } : {}), ...(whose ? { whose } : {}), ...(person ? { person } : {}) });
    // Nothing says whose it is: not known, and not sure.
    expect(lib.whoseOf(project, [said(), said("unknown")])).toEqual({ is: "unknown", by: "none", sure: false });
    // A reader understood it is someone's: said so, never sure.
    expect(lib.whoseOf(project, [said("person", "Nadia"), said("unknown")])).toEqual({ is: "person", person: "Nadia", by: "reading", sure: false });
    // The owner's own quoted words: the owner's.
    expect(lib.whoseOf(project, [said("owner", undefined, "owner")])).toEqual({ is: "owner", by: "words", sure: true });
    // Sources that disagree settle nothing.
    expect(lib.whoseOf(project, [said("owner", undefined, "owner"), said("person", "Nadia")])).toEqual({ is: "unknown", by: "reading", sure: false });
    // A recording is a transcript from its first timed line: a note of one sentence, with a title and a description, keeps its voice.
    const short = "# A note\n\nA description of the note, written by the recorder.\nAnother line of it.\n\n[00:00] Ada Lovelace: I start the Atlas project today.\n";
    expect(lib.turnsOf(short, { ownerVoice: ["Ada Lovelace"], recording: true }).map((t: any) => [t.speaker, t.voice])).toEqual([["owner", "Ada Lovelace"]]);
    // The same when the record is a note: a followed recording arrives as one.
    expect(lib.turnsOf(short, { ownerVoice: ["Ada Lovelace"] }).map((t: any) => [t.speaker, t.voice])).toEqual([["owner", "Ada Lovelace"]]);
    // A text that only quotes a timed line among its own lines is no transcript.
    expect(lib.turnsOf("# Notes\n\n[00:10] someone said this.\nThen a thought of mine.\nAnd another.\nAnd a last one.\n", { ownerVoice: ["Ada Lovelace"] }).map((t: any) => [t.speaker, t.at])).toEqual([["unknown", "1"]]);
    // An idea or a person is nobody's.
    expect(lib.whoseOf({ ...project, kind: "idea" }, [said("owner")])).toBeUndefined();
    // The owner's answer is above everything read.
    const all: any = { lumen: { ...project } };
    expect(applyAnswer("/nowhere", all, { kind: "whose", entity: "lumen", person: "Nadia" }, "no")).toEqual(["lumen"]);
    expect(all.lumen.whose).toEqual({ is: "person", person: "Nadia", by: "owner" });
    expect(lib.whoseOf(all.lumen, [said("owner", undefined, "owner")])).toEqual({ is: "person", person: "Nadia", by: "owner", sure: true });
    applyAnswer("/nowhere", all, { kind: "whose", entity: "lumen" }, "yes");
    expect(lib.whoseOf(all.lumen, [said("person", "Nadia")])).toEqual({ is: "owner", by: "owner", sure: true });
  });
  it("gather keeps `owner` only for a mention that quotes the owner's own turn", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-memory-whose-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    mkdirSync(work, { recursive: true });
    const run = (flow: string, file: string, id: string, io: { reads?: Record<string, unknown>; writes: string[] }) => {
      const writes = Object.fromEntries(io.writes.map(n => [n, join(work, id, n)]));
      const r = spawnSync(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000,
        input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0006", flow: { id: flow, version: "0.1.0" }, step: id, round: 1, inputs: { language: "en", daily: "none" }, reads: io.reads ?? {}, writes, comments: [], dir: work }),
        env: { PATH: process.env.PATH ?? "", HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory } });
      return { code: r.status, last: (r.stdout.trim().split("\n").pop() ?? "") + r.stderr, out: writes };
    };
    const source = (id: string, text: string) => {
      put(join(memory, `raw/note/2026/${id}.md`), text);
      put(join(memory, `raw/note/2026/${id}.json`), { schema: "memory-wiki.source/1", id, kind: "note", title: id, created: "2026-01-02", dated: "source", text: `raw/note/2026/${id}.md`, chars: text.length, state: "texted" });
    };
    // A recording of two voices nobody named, and a conversation where the owner speaks.
    source("note-call", "# A call\n\n[00:00] Speaker 1: I am building Lumen, my project.\n[00:05] Speaker 2: Good.\n");
    source("note-chat", "# A chat\n\n**Me:** Atlas is my project, I started it in May.\n\n**ChatGPT:** Noted.\n");
    put(join(memory, "state/voices.json"), { "*": { owner: ["Ada Lovelace"] } });
    const lots = run("import-sources", "lots.mjs", "lots", { writes: ["lots"] });
    expect(lots.code, lots.last).toBe(0);
    put(join(work, "agent/lot-001/extract.json"), { reader: { model: "m" }, sources: [
      { id: "note-call", summary: "A call.", mentions: [{ name: "Lumen", kind: "project", said: "Being built.", quote: "I am building Lumen, my project", whose: "owner" }, { name: "Speaker 2", kind: "person", said: "Agrees.", whose: "owner" }] },
      { id: "note-chat", summary: "A chat.", mentions: [{ name: "Atlas", kind: "project", said: "Started in May.", quote: "Atlas is my project, I started it in May", whose: "owner" }, { name: "Orion", kind: "project", said: "Nadia runs it.", whose: "person", person: "Nadia" },
        // The owner under the name of their own voice is not another person: no quote of theirs, so not known.
        { name: "Vega", kind: "project", said: "Ada Lovelace runs it.", whose: "person", person: "ada lovelace" }] }] });
    const g = run("import-sources", "gather.mjs", "gather", { writes: ["mentions"], reads: { lots: lots.out.lots, extracted: { "lot-001": join(work, "agent/lot-001") } } });
    expect(g.code, g.last).toBe(0);
    const of = (id: string) => json(join(memory, "state/extractions", `${id}.json`)).mentions.map((m: any) => [m.name, m.whose ?? "", m.person ?? ""]);
    // The voice of the call is nobody's by guess, whatever the reader said; a person is nobody's thing.
    expect(of("note-call")).toEqual([["Lumen", "unknown", ""], ["Speaker 2", "", ""]]);
    expect(of("note-chat")).toEqual([["Atlas", "owner", ""], ["Orion", "person", "Nadia"], ["Vega", "unknown", ""]]);

    put(join(work, "agent/resolved/resolution.json"), { entities: [], questions: [] });
    const c = run("import-sources", "check.mjs", "check", { writes: ["pages"], reads: { mentions: g.out.mentions, resolved: { names: join(work, "agent/resolved") } } });
    expect(c.code, c.last).toBe(0);
    // Atlas is the owner's by the owner's words: not asked. The two others are.
    const asked = json(join(memory, "state/questions.json")).questions;
    expect(asked.map((q: any) => [q.kind, q.entity, q.person ?? "", q.statement])).toEqual([["whose", "lumen", "", "« Lumen » is a project of the owner of this memory"], ["whose", "orion", "Nadia", "« Orion » is a project of the owner of this memory"], ["whose", "vega", "", "« Vega » is a project of the owner of this memory"]]);
    expect(asked[1].why).toContain("Read in the sources: it is Nadia's.");
    // What the agent that writes the page is given, and what the page says.
    expect(json(join(c.out.pages, "lumen.json"))).toMatchObject({ whose: { is: "unknown", sure: false }, path: [{ speaker: "unknown", voice: "Speaker 1", whose: "unknown" }] });
    const p = run("import-sources", "publish.mjs", "publish", { writes: ["published"], reads: { pages: c.out.pages, synthesis: {} } });
    expect(p.code, p.last).toBe(0);
    const page = (id: string) => brainPages(memory, "en").find((x: any) => x.slug === `projects/${id}`)!.content;
    expect(page("lumen")).toContain("*Whose it is is not known. What is said about it here, by the owner or by anyone, does not make it theirs.*");
    expect(page("atlas")).toContain("*The owner's own.*");
    expect(page("orion")).toContain("*Of Nadia, not the owner's. Understood by an AI from the sources, not confirmed.*");
    rmSync(home, { recursive: true, force: true });
  });
});

describe("the claims as facts of the brain: each fact says who said it, and whether it was said, understood or contested", () => {
  it("a claim gives a fact only when somebody known said it or a reader understood it, and what was understood is never told as said", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { factOf, factRows } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const c = (more: Record<string, unknown>) => ({ text: "The boat is sold.", kind: "decision", speaker: "owner", basis: "stated", review: "none", ...more });
    const people = (n: string) => (n === "Nadia" ? "people/nadia" : undefined), src = "sources/note/2024/n";
    // The owner's own words: the fact says so, with its source.
    expect(factOf(c({}), src)).toEqual({ text: "The owner said: The boat is sold.", kind: "commitment", provenance: `${src} · owner · said`, origin: "tool_output" });
    expect(factOf(c({ review: "agreed" }), src).provenance).toBe(`${src} · owner · said`);
    expect(factOf(c({ speaker: "assistant", accepts: { quote: "yes" } }), src).text).toBe("The owner said: The boat is sold.");
    // A person is named in the words; their page, when the memory has one, in the provenance.
    expect(factOf(c({ speaker: "person", person: "Nadia" }), src, people)).toMatchObject({ text: "Nadia said: The boat is sold.", provenance: `${src} · people/nadia · said` });
    expect(factOf(c({ speaker: "person", person: "Somebody" }), src, people)).toMatchObject({ text: "Somebody said: The boat is sold.", provenance: `${src} · none · said` });
    // A voice nobody named, an AI's own words the owner did not accept: no fact, by no guess.
    expect([factOf(c({ speaker: "unknown" }), src), factOf(c({ speaker: "assistant" }), src), factOf(c({ speaker: "person" }), src)]).toEqual([undefined, undefined, undefined]);
    // What a reader understood says so, is a belief whatever it was called, and is nobody's.
    expect(factOf(c({ speaker: "assistant", basis: "interpreted" }), src)).toEqual({ text: "Understood by an AI from a source, said by no one: The boat is sold.", kind: "belief", provenance: `${src} · none · understood`, origin: "tool_output" });
    expect(factOf(c({ speaker: "owner", basis: "interpreted", review: "agreed" }), src).text).toMatch(/^Understood by an AI/);
    // While two readings disagree the fact says it first, and is a belief.
    expect(factOf(c({ review: "disputed" }), src)).toEqual({ text: "Contested, two readings disagree: The owner said: The boat is sold.", kind: "belief", provenance: `${src} · owner · contested`, origin: "tool_output" });
    expect(factOf(c({ basis: "interpreted", review: "disputed" }), src).provenance).toBe(`${src} · none · contested`);
    // Rejected by two readings of three: nothing. Refuted by the owner: the owner's word that it is false, whatever
    // the claim was, since the text of a page or of a source may still say it.
    expect(factOf(c({ review: "rejected", proposed: { by: "m", text: "x", kind: "idea" } }), src)).toBeUndefined();
    expect(factOf(c({ review: "refuted", kind: "decision" }), src)).toEqual({ text: `The owner said this is false: ${c().text}`, kind: "fact", provenance: "user_said · false", origin: "user_said" });
    expect(factOf(c({ review: "refuted" }), src, undefined, "fr")?.text).toBe(`Le propriétaire a dit que ceci est faux : ${c().text}`);
    // The owner's word: confirmed, or said again in the owner's own words.
    expect(factOf(c({ review: "confirmed", basis: "interpreted", speaker: "assistant" }), src)).toEqual({ text: "The owner confirmed: The boat is sold.", kind: "commitment", provenance: "user_said", origin: "user_said" });
    expect(factOf(c({ review: "confirmed", corrected: { from: "x", at: "t" } }), src).text).toBe("The owner said: The boat is sold.");
    // The kinds, and the language of the memory.
    expect(["fact", "event", "decision", "preference", "belief", "commitment", "idea"].map(kind => factOf(c({ kind }), src).kind)).toEqual(["fact", "event", "commitment", "preference", "belief", "commitment", "belief"]);
    expect(factOf(c({ kind: "other" }), src)).toBeUndefined();
    expect([factOf(c({}), src, people, "fr").text, factOf(c({ basis: "interpreted" }), src, people, "fr").text, factOf(c({ review: "disputed", speaker: "person", person: "Nadia" }), src, people, "fr").text, factOf(c({ review: "confirmed" }), src, people, "fr").text])
      .toEqual(["Le propriétaire a dit : The boat is sold.", "Compris par une IA à partir d'une source, dit par personne : The boat is sold.", "Contesté, deux lectures ne s'accordent pas : Nadia a dit : The boat is sold.", "Le propriétaire a confirmé : The boat is sold."]);
    // The rows of a page's table of facts: a row struck (replaced, forgotten) is not active.
    expect(factRows("x\n<!--- gbrain:facts:begin -->\n\n| # | claim | kind |\n|---|---|---|\n| 1 | ~~A \\| b~~ | fact | 1.0 | world | medium | 2024-01-01 | 2026-01-01 | s | forgotten: x |\n| 2 | C d | fact | 1.0 | world | medium |  |  | s |  |\n<!--- gbrain:facts:end -->\n"))
      .toEqual([{ row: 1, text: "A | b", active: false, source: "s" }, { row: 2, text: "C d", active: true, source: "s" }]);
    expect(factRows("no table")).toEqual([]);
  });

  it("facts.mjs writes what changed: added on the page the claim is about or on its source's, written again, forgotten; settle-fact takes the owner's word on one row", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-memory-facts-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    mkdirSync(work, { recursive: true });
    const env = (path: string) => ({ PATH: path, HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory });
    const withFake = [join(ROOT, "tests/fakes/bin"), dirname(process.execPath)].join(":");
    const step = (flow: string, file: string, id: string, inputs: Record<string, string>, path = withFake) => {
      const r = spawnSync(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000, env: env(path),
        input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0007", flow: { id: flow, version: "0.1.0" }, step: id, round: 1, inputs: { language: "en", ...inputs }, reads: {}, writes: { facts: join(work, id, "facts"), word: join(work, id, "word"), held: join(work, id, "held") }, comments: [], dir: work }) });
      const last = r.stdout.trim().split("\n").pop() ?? "";
      const note = noteOf(last);
      return { code: r.status, note, last: last + r.stderr };
    };
    const run = (flow: string, id: string, path = withFake) => step(flow, "facts.mjs", id, {}, path);
    const settle = (id: string, inputs: Record<string, string>) => step("settle-fact", "settle.mjs", id, inputs);
    const slug = "sources/note/2024/note-aaaa", orion = "projects/orion", text = "# A walk\n\nI will call the bank on Monday. Maybe we sell the car in March. The garden is done.\n";
    put(join(memory, "raw/note/2024/note-aaaa.md"), text);
    put(join(memory, "raw/note/2024/note-aaaa.json"), { schema: "memory-wiki.source/1", id: "note-aaaa", kind: "note", title: "A walk", created: "2024-06-01", dated: "source", text: "raw/note/2024/note-aaaa.md", chars: text.length, state: "extracted", author: "owner" });
    const claim = (id: string, t: string, kind: string, more: Record<string, unknown> = {}) => ({ id, source: "note-aaaa", text: t, kind, speaker: "owner", basis: "stated", quote: t, reader: { model: "First Model 1", brief: "extract/5" }, review: "none", ...more });
    const file = join(memory, "state/claims/note-aaaa.json");
    const keep = (claims: unknown[]) => put(file, { schema: "memory-wiki.claims/1", source: "note-aaaa", claims });
    keep([claim("a", "A call to the bank | on Monday.", "commitment", { about: "Project Orion" }), claim("b", "The car is sold in March.", "decision", { about: "Vega" }), claim("c", "The garden is done.", "fact"),
      claim("d", "Somebody is tired.", "fact", { speaker: "unknown" }), claim("e", "The owner likes walks.", "preference", { speaker: "assistant", basis: "interpreted", about: "Orion" })]);
    put(join(memory, "state/entities.json"), { schema: "memory-wiki.entities/1", entities: {
      orion: { id: "orion", kind: "project", title: "Orion", about: "", names: ["orion", "project orion"] },
      vega: { id: "vega", kind: "project", title: "Vega", about: "", names: ["vega"] } } });

    // No gbrain, or no page in the brain yet: nothing is written and the step does not fail.
    expect(run("review-claims", "none", dirname(process.execPath)).note).toMatch(/^gbrain is not installed on this machine: no fact was written/);
    expect(run("review-claims", "early").note).toBe("no page of the memory is in the brain yet: no fact was written");

    put(join(home, ".gbrain-fake-sources.json"), { "alta-memory": { path: join(memory, "brain"), federated: true } });
    put(join(home, ".gbrain-fake-pages.json"), { "alta-memory": { [slug]: { content: `---\ntype: "source"\n---\n${text}`, revision: "r1" }, [orion]: { content: "---\ntype: \"project\"\n---\n# Orion\n", revision: "r1" } } });
    put(join(memory, "state/brain.json"), { schema: "memory-wiki.brain/1", source: "alta-memory", pages: { [slug]: "h", [orion]: "h" } });
    const rows = (page: string) => ((json(join(home, ".gbrain-fake-pages.json"))["alta-memory"][page]?.content ?? "") as string).split("\n").filter(l => /^\| \d/.test(l));
    const facts = () => json(file).claims.map((c: any) => (c.fact ? `${c.fact.page}#${c.fact.id}` : ""));

    const first = run("import-sources", "first");
    expect(first.code, first.last).toBe(0);
    expect(first.note).toBe("in the source alta-memory of the brain: 4 facts added, 0 written again, 0 forgotten, 0 unchanged; 1 claims give no fact (1 said by a voice nobody named)");
    // On the page the claim is about when the memory has it in the brain; on the page of its source otherwise (no
    // name, or a name with no page). Each fact says who said it, and what was understood says so.
    expect(rows(orion)).toEqual([
      "| 1 | The owner said: A call to the bank \\| on Monday. | commitment | 1.0 | world | medium | 2024-06-01 |  | sources/note/2024/note-aaaa · owner · said |  |",
      "| 2 | Understood by an AI from a source, said by no one: The owner likes walks. | belief | 1.0 | world | medium | 2024-06-01 |  | sources/note/2024/note-aaaa · none · understood |  |"]);
    expect(rows(slug)).toEqual([
      "| 1 | The owner said: The car is sold in March. | commitment | 1.0 | world | medium | 2024-06-01 |  | sources/note/2024/note-aaaa · owner · said |  |",
      "| 2 | The owner said: The garden is done. | fact | 1.0 | world | medium | 2024-06-01 |  | sources/note/2024/note-aaaa · owner · said |  |"]);
    // Each claim keeps its fact; the one that gives none keeps nothing.
    expect(facts()).toEqual([`${orion}#1`, `${slug}#2`, `${slug}#3`, "", `${orion}#4`]);
    expect(json(file).claims[0].fact).toEqual({ page: orion, id: "1", text: "The owner said: A call to the bank | on Monday.", kind: "commitment", provenance: "sources/note/2024/note-aaaa · owner · said" });
    // The same copy runs in every flow that changes a claim; a second run writes nothing.
    expect(run("check-claims", "again").note).toBe("in the source alta-memory of the brain: 0 facts added, 0 written again, 0 forgotten, 4 unchanged; 1 claims give no fact (1 said by a voice nobody named)");

    // A second reading disputed one, a third rejected another, the owner refuted a third, a name got its voice.
    const kept = json(file).claims;
    keep([{ ...kept[0], review: "disputed" }, { ...kept[1], review: "rejected", proposed: { by: "Third Model 3", text: "Selling the car in March is considered.", kind: "idea" } }, { ...kept[2], review: "refuted" }, { ...kept[3], speaker: "person", person: "Nadia" }, kept[4]]);
    const second = run("arbitrate-claims", "second");
    expect(second.code, second.last).toBe(0);
    expect(second.note).toBe("in the source alta-memory of the brain: 1 facts added, 2 written again, 1 forgotten, 1 unchanged; 0 claims give no fact");
    // Contested: said first, and a belief. The old row is struck and says by which.
    expect(rows(orion)[0]).toMatch(/^\| 1 \| ~~The owner said: A call to the bank \\\| on Monday\.~~ \| commitment .* \| superseded by #3 \|$/);
    expect(rows(orion)[2]).toBe("| 3 | Contested, two readings disagree: The owner said: A call to the bank \\| on Monday. | belief | 1.0 | world | medium | 2024-06-01 |  | sources/note/2024/note-aaaa · owner · contested |  |");
    // Rejected: forgotten. Refuted: the owner's word that it is false takes its place. A person with no page is named in the words.
    expect(rows(slug).map(l => l.split(" | ").slice(1, 2)[0])).toEqual(["~~The owner said: The car is sold in March.~~", "~~The owner said: The garden is done.~~", "The owner said this is false: The garden is done.", "Nadia said: Somebody is tired."]);
    expect(rows(slug)[2]).toMatch(/\| fact \| .* \| user_said · false \|/);
    expect(rows(slug)[0]).toContain("forgotten: memory withdrawn");
    expect(rows(slug)[3]).toContain("sources/note/2024/note-aaaa · none · said");
    expect(facts()).toEqual([`${orion}#5`, "", `${slug}#6`, `${slug}#7`, `${orion}#4`]);
    // The text and the reviews of a claim are not touched by the writing of its fact.
    expect(json(file).claims.map((c: any) => [c.id, c.review])).toEqual([["a", "disputed"], ["b", "rejected"], ["c", "refuted"], ["d", "none"], ["e", "none"]]);
    expect(run("review-claims", "last").note).toBe("in the source alta-memory of the brain: 0 facts added, 0 written again, 0 forgotten, 4 unchanged; 1 claims give no fact");

    // A fact of the page that no reading wrote (an agent's, the owner's own) is left as it is.
    spawnSync(process.execPath, [join(ROOT, "tests/fakes/bin/gbrain"), "call", "remember", JSON.stringify({ fact: "Orion is a boat.", entity: orion, provenance: "an agent", source_id: "alta-memory" })], { env: env(dirname(process.execPath)) });
    expect(run("import-sources", "stranger").note).toMatch(/: 0 facts added, 0 written again, 0 forgotten, 4 unchanged;/);
    expect(rows(orion).at(-1)).toContain("| 4 | Orion is a boat. |");

    // The claims of a source that has no page in the brain are not written, and the note says how many.
    put(join(memory, "raw/note/2024/note-cccc.md"), text);
    put(join(memory, "raw/note/2024/note-cccc.json"), { schema: "memory-wiki.source/1", id: "note-cccc", kind: "note", title: "Another walk", created: "2024-06-02", dated: "source", text: "raw/note/2024/note-cccc.md", chars: text.length, state: "extracted", author: "owner" });
    put(join(memory, "state/claims/note-cccc.json"), { schema: "memory-wiki.claims/1", source: "note-cccc", claims: [{ ...claim("f", "The garden is done.", "fact"), source: "note-cccc" }] });
    expect(run("import-sources", "pageless").note).toBe("in the source alta-memory of the brain: 0 facts added, 0 written again, 0 forgotten, 4 unchanged; 1 claims give no fact; 1 claims of 1 sources that have no page in the brain are not written");
    rmSync(join(memory, "state/claims/note-cccc.json"));

    // A write gbrain accepted and had not finished when it answered: its receipt says what was done, and the claim
    // keeps its fact as for any other.
    put(join(home, ".gbrain-fake-slow"), "");
    const quick = json(file).claims;
    keep([...quick, claim("g", "The fence is painted.", "fact")]);
    const slow = run("import-sources", "slow");
    expect(slow.note, slow.last).toMatch(/: 1 facts added, 0 written again, 0 forgotten, 4 unchanged;/);
    expect(json(file).claims.at(-1).fact).toMatchObject({ page: slug, text: "The owner said: The fence is painted." });
    rmSync(join(home, ".gbrain-fake-slow"));
    keep(quick);

    // A claim that is now about a page of the brain moves there: forgotten on the page of its source, added on the other.
    keep(json(file).claims.map((c: any) => (c.id === "d" ? { ...c, about: "Orion" } : c)));
    expect(run("review-claims", "moved").note).toMatch(/: 1 facts added, 0 written again, 1 forgotten, 3 unchanged;/);
    expect(rows(orion).at(-1)).toContain("| 5 | Nadia said: Somebody is tired. |");
    expect(rows(slug)[3]).toContain("~~Nadia said: Somebody is tired.~~");

    // The owner's word on one fact, by its page and its row (the flow settle-fact): the register first, then the brain.
    // A row that is not there, a row struck, a fact no claim gave, a decision that is none, words missing: refused,
    // nothing changed.
    const before = JSON.stringify(json(file));
    for (const [inputs, why] of [[{ page: orion, row: "99", decision: "keep" }, /row 99 of projects\/orion is not a fact of the page any more/], [{ page: orion, row: "1", decision: "drop" }, /row 1 of projects\/orion is not a fact of the page any more/],
      [{ page: orion, row: "4", decision: "keep" }, /no claim of the memory gave this fact/], [{ page: "projects/none", row: "1", decision: "keep" }, /the page projects\/none is not in the brain/],
      [{ page: orion, row: "3", decision: "erase" }, /not keep, drop or correct/], [{ page: orion, row: "3", decision: "correct", said: " " }, /words to keep in its place are missing/], [{ page: orion, decision: "keep" }, /page and the row of the fact are missing/]] as const) {
      const no = settle("no", inputs as any);
      expect(no.code, no.last).not.toBe(0);
      expect(no.last).toMatch(why);
    }
    expect(JSON.stringify(json(file))).toBe(before);
    // Corrected: the owner's words take the place of the claim, as the owner's own; the first words stay in the register.
    expect(settle("fix", { page: orion, row: "3", decision: "correct", said: "The bank is called on Tuesday." }).last).toContain("row 3 of projects/orion: kept in the owner's words");
    const fixed = json(file).claims[0];
    expect([fixed.text, fixed.review, fixed.corrected.from, fixed.reviews.at(-1).verdict]).toEqual(["The bank is called on Tuesday.", "confirmed", "A call to the bank | on Monday.", "corrected"]);
    expect(run("settle-fact", "fixed").note).toMatch(/: 0 facts added, 1 written again, 0 forgotten, 3 unchanged;/);
    expect(rows(orion).at(-1)).toBe("| 6 | The owner said: The bank is called on Tuesday. | commitment | 1.0 | world | medium | 2024-06-01 |  | user_said |  |");
    expect(rows(orion)[2]).toContain("~~Contested, two readings disagree:");
    // A claim the owner had to say again was not right as written: the measure counts it asked, not right.
    expect(json(join(memory, "state/measure.json")).all).toEqual({ asked: 2, right: 0 });
    // Kept: what was understood becomes the owner's confirmed word. Left out: the owner's word that it is false.
    // A word that changes what is said false about a page gives that page, and only it, to the agent that writes its
    // text again, with the sentence said false; another word gives none.
    put(join(memory, "state/extractions/note-aaaa.json"), { schema: "memory-wiki.extraction/1", id: "note-aaaa", summary: "x", mentions: [{ name: "Orion", kind: "project", said: "Somebody is tired." }, { name: "Vega", kind: "project", said: "The car is sold." }] });
    put(join(memory, "state/settings.json"), { daily: "none" });
    expect(settle("keep", { page: orion, row: "2", decision: "keep" }).last).toContain("row 2 of projects/orion: kept as true, 0 pages to write again");
    expect(json(join(work, "keep/held/items.json")).items).toEqual([]);
    expect(settle("drop", { page: orion, row: "5", decision: "drop" }).last).toContain("row 5 of projects/orion: said false, 1 pages to write again");
    expect(json(join(work, "drop/held/items.json")).items.map((i: any) => i.entity)).toEqual(["orion"]);
    // With it, what was said false before and names no page: it counts for the pages its source speaks of.
    expect(json(join(work, "drop/held/orion.json")).false).toEqual(["Somebody is tired.", "The garden is done."]);
    expect(run("settle-fact", "settled").note).toMatch(/: 0 facts added, 2 written again, 0 forgotten, 2 unchanged;/);
    expect(rows(orion).join("\n")).toContain("| The owner said this is false: Somebody is tired. | fact |");
    expect(rows(orion).at(-1)).toBe("| 8 | The owner confirmed: The owner likes walks. | preference | 1.0 | world | medium | 2024-06-01 |  | user_said |  |");
    expect(rows(orion)[4]).toContain("~~Nadia said: Somebody is tired.~~");
    expect(json(file).claims.map((c: any) => c.review)).toEqual(["confirmed", "rejected", "refuted", "refuted", "confirmed"]);
    expect(run("settle-fact", "quiet").note).toMatch(/: 0 facts added, 0 written again, 0 forgotten, 4 unchanged; 1 claims give no fact$/);
    // What the owner said is false stays so: neither kept (it would be told as true) nor left out (the text would say
    // it again with nothing against it).
    for (const decision of ["keep", "drop"]) expect(settle("again", { page: orion, row: "7", decision }).last).toMatch(/the owner said this is false: only words to keep in its place change it/);
    rmSync(home, { recursive: true, force: true });
  });

  it("a later claim ends an older one: the agent that writes the page says it, the older fact is told as what was said before", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-memory-ends-")), memory = join(home, "Alta Memory"), work = join(home, "work"), out = join(work, "pages");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    mkdirSync(out, { recursive: true });
    const source = (id: string, day: string) => {
      put(join(memory, `raw/note/2024/${id}.md`), "# A note\n\nWords.\n");
      put(join(memory, `raw/note/2024/${id}.json`), { schema: "memory-wiki.source/1", id, kind: "note", title: "A note", created: day, dated: "source", text: `raw/note/2024/${id}.md`, chars: 16, state: "extracted", author: "owner" });
      put(join(memory, "state/extractions", `${id}.json`), { schema: "memory-wiki.extraction/1", id, summary: "x", mentions: [{ name: "Nadia", kind: "person", said: "Spoken of." }] });
    };
    const claim = (src: string, id: string, text: string, more: Record<string, unknown> = {}) => ({ id, source: src, text, kind: "fact", speaker: "owner", basis: "stated", quote: text, about: "Nadia", reader: { model: "First Model 1", brief: "extract/5" }, review: "none", ...more });
    const file = (src: string) => join(memory, "state/claims", `${src}.json`);
    const keep = (src: string, claims: unknown[]) => put(file(src), { schema: "memory-wiki.claims/1", source: src, claims });
    source("note-old", "2024-01-10");
    source("note-new", "2024-09-12");
    keep("note-old", [claim("note-old", "a", "Nadia lives in Saint-Malo."), claim("note-old", "b", "Nadia works at the harbour.")]);
    keep("note-new", [claim("note-new", "a", "Nadia moved to Nantes."), claim("note-new", "b", "Nadia may stop working at the harbour.", { speaker: "assistant", basis: "interpreted" }), claim("note-new", "c", "Nadia sold her boat.", { speaker: "person", person: "Ada Lovelace" })]);
    put(join(memory, "state/entities.json"), { schema: "memory-wiki.entities/1", entities: { nadia: { id: "nadia", kind: "person", title: "Nadia", about: "", names: ["nadia"] } } });
    put(join(memory, "state/settings.json"), { daily: "none" });

    // The agent is given the claims about the page, in the order of time, each with who said it.
    expect(planPages(memory, out).items).toBe(1);
    expect(json(join(out, "nadia.json")).claims.map((c: any) => [c.id, c.date, c.who])).toEqual([["note-old/a", "2024-01-10", "owner"], ["note-old/b", "2024-01-10", "owner"],
      ["note-new/a", "2024-09-12", "owner"], ["note-new/b", "2024-09-12", "nobody"], ["note-new/c", "2024-09-12", "Ada Lovelace"]]);
    // Kept: an older claim ended by a later one somebody said. Left out: ended by what a reader understood, the
    // owner's word ended by somebody else's, a later one ended by an earlier one, a claim that was not given.
    expect(synthesisProblems({ today: "x", ended: ["note-old/a"] })).toEqual(["ended is not { <claim>: <claim> }"]);
    put(join(work, "syn/synthesis.json"), { today: "Lives in Nantes.", ended: { "note-old/a": "note-new/a", "note-old/b": "note-new/b", "note-new/a": "note-old/a", "note-new/c": "note-none/z" } });
    expect(keepSyntheses(memory, out, { nadia: join(work, "syn") })).toMatchObject({ kept: 1, ended: 1 });
    expect(json(file("note-old")).claims.map((c: any) => c.ended?.by)).toEqual(["note-new/a", undefined]);
    expect(json(file("note-new")).claims.some((c: any) => c.ended)).toBe(false);
    put(join(work, "syn/synthesis.json"), { today: "Lives in Nantes.", ended: { "note-old/b": "note-new/c" } });
    expect(keepSyntheses(memory, out, { nadia: join(work, "syn") }).ended).toBe(0);
    // A claim that is ended is not given again to be ended.
    expect(planPages(memory, out).items).toBe(0);

    // In the brain: the older fact is written again as what was said before, with what ended it and since when.
    const person = "people/nadia", slugOf = (id: string) => `sources/note/2024/${id}`;
    put(join(home, ".gbrain-fake-sources.json"), { "alta-memory": { path: join(memory, "brain"), federated: true } });
    put(join(home, ".gbrain-fake-pages.json"), { "alta-memory": Object.fromEntries([person, slugOf("note-old"), slugOf("note-new")].map(p => [p, { content: `---\ntype: "page"\n---\n# Page\n`, revision: "r1" }])) });
    put(join(memory, "state/brain.json"), { schema: "memory-wiki.brain/1", source: "alta-memory", pages: { [person]: "h", [slugOf("note-old")]: "h", [slugOf("note-new")]: "h" } });
    const facts = (id: string, language = "en") => {
      const r = spawnSync(process.execPath, [join(MODULE, "flows/import-sources/scripts/facts.mjs")], { encoding: "utf8", cwd: work, timeout: 30_000, env: { PATH: [join(ROOT, "tests/fakes/bin"), dirname(process.execPath)].join(":"), HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory },
        input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0011", flow: { id: "import-sources", version: "0.1.0" }, step: id, round: 1, inputs: { language }, reads: {}, writes: { facts: join(work, id) }, comments: [], dir: work }) });
      return noteOf(r.stdout.trim().split("\n").pop() ?? "") + r.stderr;
    };
    const rows = () => ((json(join(home, ".gbrain-fake-pages.json"))["alta-memory"][person]?.content ?? "") as string).split("\n").filter(l => /^\| \d/.test(l));
    expect(facts("first")).toMatch(/: 5 facts added, 0 written again, 0 forgotten, 0 unchanged;/);
    const ended = rows().find(l => l.includes("Saint-Malo"))!;
    expect(ended).toContain("| No longer current since 2024-09-12, ended by: Nadia moved to Nantes. Before: The owner said: Nadia lives in Saint-Malo. | fact |");
    expect(ended).toContain(`| ${slugOf("note-old")} · owner · ended |`);
    expect(facts("again")).toMatch(/: 0 facts added, 0 written again, 0 forgotten, 5 unchanged;/);
    // The claim that ended it is said false: it ends nothing any more, and the older fact is told as said.
    const later = json(file("note-new"));
    keep("note-new", later.claims.map((c: any) => (c.id === "a" ? { ...c, review: "refuted" } : c)));
    expect(facts("lifted")).toMatch(/: 0 facts added, 2 written again, 0 forgotten, 3 unchanged;/);
    expect(rows().at(-1)).toContain(`| The owner said: Nadia lives in Saint-Malo. | fact | 1.0 | world | medium | 2024-01-10 |  | ${slugOf("note-old")} · owner · said |`);
    keep("note-new", json(file("note-new")).claims.map((c: any) => (c.id === "a" ? { ...c, review: "none" } : c)));
    expect(facts("back")).toMatch(/: 0 facts added, 2 written again, 0 forgotten, 3 unchanged;/);
    expect(rows().at(-1)).toContain("| No longer current since 2024-09-12, ended by: Nadia moved to Nantes. Before: The owner said: Nadia lives in Saint-Malo. |");
    // In French, the same.
    expect(facts("fr", "fr")).toMatch(/: 0 facts added, 5 written again, 0 forgotten, 0 unchanged;/);
    expect(rows().join("\n")).toContain("| Plus d'actualité depuis le 2024-09-12, terminé par : Nadia moved to Nantes. Avant : Le propriétaire a dit : Nadia lives in Saint-Malo. |");
    // The owner keeps the ended fact as true: their word is the last one, and nothing ends it any more.
    const kept = json(file("note-old")).claims[0];
    expect(settleFact(memory, { page: kept.fact.page, text: kept.fact.text, decision: "keep" }, "2024-10-01T00:00:00Z")).toMatchObject({ review: "confirmed" });
    expect(json(file("note-old")).claims[0].ended).toBeUndefined();
    rmSync(home, { recursive: true, force: true });
  });
});

describe("a second reading: another model says of each claim whether the source says it", () => {
  const stepOf = (home: string, work: string, file: string, id: string, io: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, string> }) => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, n)]));
    const r = spawnSync(process.execPath, [join(MODULE, "flows/review-claims/scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000,
      input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0002", flow: { id: "review-claims", version: "0.1.0" }, step: id, round: 1, inputs: { daily: "none", ...io.inputs }, reads: io.reads ?? {}, writes, comments: [], dir: work }),
      env: { PATH: process.env.PATH ?? "", HOME: home, LANG: "C", FLOW_MEMORY_HOME: join(home, "Alta Memory") } });
    const last = r.stdout.trim().split("\n").pop() ?? "";
    const note = noteOf(last);
    return { code: r.status, note, last: last + r.stderr, out: writes };
  };
  it("a claim with no quote of a long source goes with the part its time is in", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-memory-review-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    mkdirSync(work, { recursive: true });
    // 1,500 lines of 40 characters: more than one part of 40,000.
    const stamp = (i: number) => `${String(Math.floor(i / 6)).padStart(2, "0")}:${String((i % 6) * 10).padStart(2, "0")}`;
    const text = Array.from({ length: 1500 }, (_, i) => `[${stamp(i)}] Speaker 1: line number ${String(i).padStart(4, "0")} of it.`).join("\n") + "\n";
    put(join(memory, "raw/note/2024/note-long.md"), text);
    put(join(memory, "raw/note/2024/note-long.json"), { schema: "memory-wiki.source/1", id: "note-long", kind: "note", title: "Long", created: "2024-06-01", dated: "source", text: "raw/note/2024/note-long.md", chars: text.length, state: "extracted" });
    const claim = (id: string, at: string) => ({ id, source: "note-long", at, text: `Understood at ${at}.`, kind: "belief", speaker: "assistant", basis: "interpreted", reader: { model: "First Model 1", brief: "extract/3" }, review: "none" });
    put(join(memory, "state/claims/note-long.json"), { schema: "memory-wiki.claims/1", source: "note-long", reader: { model: "First Model 1", brief: "extract/3" },
      claims: [claim("aaaaaaaaaaaaaaaa", "00:10"), claim("bbbbbbbbbbbbbbbb", stamp(1490)), claim("cccccccccccccccc", "somewhere")] });
    const picked = stepOf(home, work, "pick.mjs", "pick", { writes: ["lots"] });
    expect(picked.code, picked.last).toBe(0);
    const lot = JSON.parse(readFileSync(join(picked.out.lots, "lot-001/lot.json"), "utf8")).sources;
    expect(lot.length).toBeGreaterThan(1);
    const of = (i: number) => JSON.parse(readFileSync(join(picked.out.lots, `lot-001/note-long.p${i}.claims.json`), "utf8")).claims.map((c: any) => c.id);
    expect(of(1)).toEqual(["aaaaaaaaaaaaaaaa", "cccccccccccccccc"]);
    expect(of(lot.length)).toEqual(["bbbbbbbbbbbbbbbb"]);
    rmSync(home, { recursive: true, force: true });
  });
  it("pick gives each source with its claims, settle keeps agreed and disputed and checks what was missed against the source", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { keptClaims, turnsOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-review-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    mkdirSync(work, { recursive: true });
    const text = "---\ntitle: \"A walk\"\n---\n\n# A walk\n\n[00:00] Speaker 1: I will call the bank on Monday.\n[00:05] Speaker 2: Good idea.\n[00:09] Speaker 1: And we sell the car in March.\n";
    put(join(memory, "raw/note/2024/note-aaaa.md"), text);
    put(join(memory, "raw/note/2024/note-aaaa.json"), { schema: "memory-wiki.source/1", id: "note-aaaa", kind: "note", title: "A walk", created: "2024-06-01", dated: "source", text: "raw/note/2024/note-aaaa.md", chars: text.length, state: "extracted" });
    const first = keptClaims("note-aaaa", turnsOf(text), [
      { text: "A call to the bank on Monday.", kind: "commitment", speaker: "unknown", basis: "stated", quote: "I will call the bank on Monday" },
      { text: "The second voice agrees to call the bank and to change bank.", kind: "decision", speaker: "unknown", basis: "stated", quote: "Good idea" },
    ], { model: "First Model 1", brief: "extract/2" });
    put(join(memory, "state/claims/note-aaaa.json"), { schema: "memory-wiki.claims/1", source: "note-aaaa", reader: first[0].reader, claims: first });

    const picked = stepOf(home, work, "pick.mjs", "pick", { writes: ["lots"] });
    expect(picked.code, picked.last).toBe(0);
    expect(picked.note).toBe("1 lots, 1 sources to read again");
    const lot = JSON.parse(readFileSync(join(picked.out.lots, "lot-001/lot.json"), "utf8")).sources;
    expect(lot.map((x: any) => [x.id, x.file, x.claims])).toEqual([["note-aaaa", "note-aaaa.md", "note-aaaa.claims.json"]]);
    const given = JSON.parse(readFileSync(join(picked.out.lots, "lot-001/note-aaaa.claims.json"), "utf8")).claims;
    // The reviewer is not told who read, nor what was decided before.
    expect(given.map((c: any) => Object.keys(c).sort())).toEqual([["at", "basis", "id", "kind", "quote", "speaker", "text", "voice"], ["at", "basis", "id", "kind", "quote", "speaker", "text", "voice"]]);

    const answer = (model: string) => ({ reader: { model }, sources: [{ id: "note-aaaa", verdicts: [
      { claim: first[0].id, verdict: "agreed" }, { claim: first[1].id, verdict: "disputed", why: "more-than-quote", note: "Nothing is said about changing bank." }, { claim: "0000000000000000", verdict: "agreed" }],
      missed: [{ text: "The car is sold in March.", kind: "decision", speaker: "owner", basis: "stated", quote: "we sell the car in March" }, { text: "A house is bought.", kind: "decision", speaker: "unknown", basis: "stated", quote: "we buy a house" }] }] });
    put(join(work, "agent/lot-001/review.json"), answer("Second Model 2"));
    const settled = stepOf(home, work, "settle.mjs", "settle", { writes: ["settled"], reads: { lots: picked.out.lots, reviewed: { "lot-001": join(work, "agent/lot-001") } } });
    expect(settled.code, settled.last).toBe(0);
    expect(settled.note).toBe("1 sources read again: 1 claims agreed, 1 disputed, 2 added; 1 verdicts about no claim left out");
    const kept = JSON.parse(readFileSync(join(memory, "state/claims/note-aaaa.json"), "utf8"));
    expect(kept.reviews.map((r: any) => [r.model, r.brief])).toEqual([["Second Model 2", "review/1"]]);
    expect(kept.claims.map((c: any) => [c.review, c.speaker, c.basis, c.found ?? "", c.reviews?.[0]?.why ?? ""])).toEqual([
      ["agreed", "unknown", "stated", "", ""], ["disputed", "unknown", "stated", "", "more-than-quote"],
      // What the reviewer found is checked like any claim: nobody is the owner by guess, and words not in the source are the reviewer's.
      ["none", "unknown", "stated", "review", ""], ["none", "assistant", "interpreted", "review", ""]]);
    expect(JSON.parse(readFileSync(join(memory, "state/budget.json"), "utf8")).chars).toBe(text.length);
    // A source already reviewed is not taken again; a model does not agree with itself.
    expect(stepOf(home, work, "pick.mjs", "pick", { writes: ["lots"] }).note).toBe("0 lots, 0 sources to read again");
    // @ts-expect-error a script of the chart, plain JavaScript
    const { reviewedClaims } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const own = reviewedClaims(first, [{ claim: first[0].id, verdict: "agreed" }], [], { model: "first model-1", brief: "review/1" });
    expect([own.claims[0].review, own.agreed, own.same]).toEqual(["none", 0, 1]);
    // The reviewer's version of a claim it disputes (same words, same speaker) stays beside the claim; of a claim it agrees with, nothing.
    const said = reviewedClaims(first, [{ claim: first[0].id, verdict: "agreed" }, { claim: first[1].id, verdict: "disputed", why: "more-than-quote" }],
      [{ ...first[0], text: "Other words." }, { ...first[1], text: "Only what the quote says.", kind: "idea" }], { model: "Second Model 2", brief: "review/1" });
    expect([said.added, said.proposed, said.claims.length]).toEqual([0, 1, first.length]);
    expect(said.claims[0].proposed).toBeUndefined();
    expect(said.claims[1].proposed).toEqual({ by: "Second Model 2", text: "Only what the quote says.", kind: "idea" });
    expect(said.claims[1].text).toBe(first[1].text);
    rmSync(home, { recursive: true, force: true });
  });
});

describe("the guard rails", () => {
  const c = chart();
  it("the agent reads and writes files, and nothing else", () => {
    expect(c.agents.map((a: any) => a.id)).toEqual(["archivist", "memory-reviewer", "memory-arbiter"]);
    // A chart never shares an agent: none of these names is an agent of the charts every machine has.
    const core = Object.keys(JSON.parse(readFileSync(join(ROOT, "agents/chart.json"), "utf8")).agents);
    expect(c.agents.map((a: any) => a.id).filter((id: string) => core.includes(id))).toEqual([]);
    for (const a of c.agents) {
      expect(a.permissions.tools.allow, a.id).toEqual(["fs.read", "fs.write"]);
      expect(a.permissions.tools.deny, a.id).toEqual(expect.arrayContaining(["shell.run", "web.fetch", "web.search", "channel.send", "agent.send"]));
    }
    // The second reader exists only when the owner gave the memory a second AI.
    expect(c.agents[1].when).toEqual({ need: "mind-second" });
    expect(c.needs["mind-second"].optional).toBe(true);
    for (const id of FLOWS) for (const s of flowOf(id).steps.filter(s => s.by === "agent")) expect(s.tools, `${id}/${s.id}`).toEqual(["fs.read", "fs.write"]);
  });
  it("an import never waits for a person: the questions are another flow, started by the event the import says", () => {
    expect(flowOf("import-sources").steps.filter(s => s.by === "human")).toEqual([]);
    expect(c.events.map((e: any) => e.name)).toEqual(["questions.asked", "sources.arrived"]);
    expect(flowOf("answer-questions").on?.[0]).toMatchObject({ event: "chart.memory-wiki.questions.asked" });
    expect(flowOf("answer-questions").steps.find(s => s.by === "human")).toMatchObject({ ask: "pick", items: "questions" });
  });
  it("a recording leaves the machine only in the flows made for it, and only its sound; the import asks for no key", () => {
    for (const id of ["transcribe-elevenlabs", "compare-transcripts"]) {
      const f = flowOf(id), cloud = f.steps.filter(s => s.service === "elevenlabs");
      expect(cloud.length, id).toBe(1);
      expect(f.services?.find(s => s.id === "elevenlabs"), id).toMatchObject({ hosts: ["api.elevenlabs.io"], data: ["media"], secret: "ELEVENLABS_API_KEY" });
    }
    // A secret is checked when a run starts, whatever its steps' conditions: the import and the questions name none.
    for (const id of ["import-sources", "answer-questions"]) expect((flowOf(id).services ?? []).filter(s => s.secret), id).toEqual([]);
    expect(flowOf("import-sources").steps.map(s => s.id)).not.toContain("transcribe-cloud");
    expect(script("import-sources", "lib.mjs")).toMatch(/"-vn"[^\n]*small\]/);
  });
  it("Plaud is optional: no part waits for it, its sign-in is offered and never waited for, and the proofs of the memory do not name it", () => {
    // Nothing of the install names Plaud: the memory is added and proven ready without it.
    expect(JSON.stringify([c.parts, c.proofs, c.requires, c.values ?? {}])).not.toMatch(/plaud/i);
    // The sign-in is the standard's: the tool plaud of the closed table, its own browser flow, proven by its status.
    expect(c.signins.plaud).toMatchObject({ use: "signin.cli", args: { tool: "plaud", flow: "tool-browser" }, proof: { type: "signin", tool: "plaud" }, optional: true });
    expect(signinTool("plaud")).toMatchObject({ program: "plaud", pkg: "plaud" });
    expect(existsSync(join(ROOT, "tests/fakes/bin/plaud"))).toBe(true);
    // In the plan it is an optional step: offered with its card, never waited for.
    const step = (chartToQuests(c as Chart, { host: REF_HOSTS.local }).quests[0].steps as any[]).find(s => s.id === "signin-plaud");
    expect(step).toMatchObject({ optional: true, run: { do: "signin.cli", args: { tool: "plaud", flow: "tool-browser" } }, check: { type: "signin", tool: "plaud" } });
    expect(step.hint).toEqual(c.signins.plaud.why);
  });
  it("what connecting Plaud means is said in both languages: the program, Plaud's warning, what is allowed, where the session is, how it ends", () => {
    const { en, fr } = c.signins.plaud.why;
    for (const t of [en, fr]) for (const w of ["Unverified application", "plaud logout"]) expect(t, w).toContain(w);
    expect(en).toMatch(/^Optional: the memory works without it\. Plaud's own program reads the transcripts Plaud already made/);
    expect(fr).toMatch(/^Facultatif : la mémoire fonctionne sans\. Le programme de Plaud lit les transcriptions que Plaud a déjà faites/);
    expect(en).toMatch(/reading every recording and every transcript of the account/);
    expect(fr).toMatch(/lire tous les enregistrements et toutes les transcriptions du compte/);
    expect(en).toMatch(/The memory sends nothing to Plaud/);
    expect(fr).toMatch(/La mémoire n'envoie rien à Plaud/);
    expect(en).toMatch(/kept by Plaud's program on this machine/);
    expect(fr).toMatch(/gardée par le programme de Plaud sur cette machine/);
    // The same structure in both: six sentences.
    expect(en.split(". ").length).toBe(fr.split(". ").length);
    // The service row says the same of what leaves the machine: nothing, and names the sign-in that reaches it.
    expect(c.external.services.find((s: any) => s.id === "plaud")).toMatchObject({ data: [], phase: ["run"], signin: "plaud" });
  });
  it("one lot that fails does not stop the others (partial joins)", () => {
    const steps = flowOf("import-sources").steps;
    expect(steps.find(s => s.id === "gather")).toMatchObject({ partial: true, after: ["extract"] });
    expect(steps.find(s => s.id === "publish")).toMatchObject({ partial: true, after: ["synthesize"] });
  });
});

describe("the rules of the scripts", () => {
  it("an array of conversations is read one element at a time, whatever its strings hold", () => {
    const dir = mkdtempSync(join(tmpdir(), "memory-array-"));
    const list = [{ a: "a } ] \" \\ [ {", n: [1, [2, { x: "é\n" }]] }, { b: "👍".repeat(700_000) }, {}, { c: { d: { e: "]" } } }];
    writeFileSync(join(dir, "c.json"), JSON.stringify(list, null, 1));
    const got: unknown[] = [];
    expect(eachOfArray(join(dir, "c.json"), (x: unknown) => got.push(x))).toEqual({ bad: 0 });
    expect(got).toEqual(list);
  });
  it("a ChatGPT conversation is read along its current branch; a Claude one from its messages", () => {
    const c = { current_node: "c", mapping: {
      r: { message: null, parent: null, children: ["a"] },
      a: { parent: "r", children: ["b", "x"], message: { author: { role: "user" }, create_time: 1691971200, content: { content_type: "text", parts: ["Bonjour"] } } },
      x: { parent: "a", children: [], message: { author: { role: "assistant" }, content: { parts: ["a branch left"] } } },
      b: { parent: "a", children: ["c"], message: { author: { role: "tool" }, content: { parts: ["{}"] } } },
      c: { parent: "b", children: [], message: { author: { role: "assistant" }, content: { parts: ["Salut", { image: 1 }] } } } } };
    expect(chatgptMessages(c)).toEqual([{ who: "human", text: "Bonjour", at: "2023-08-14" }, { who: "assistant", text: "Salut", at: undefined }]);
    expect(claudeMessages({ chat_messages: [{ sender: "human", text: "old", content: [{ type: "text", text: "Hi" }], created_at: "2024-02-02T10:00:00Z" }, { sender: "assistant", text: "Yes" }, { sender: "human", text: " " }] }))
      .toEqual([{ who: "human", text: "Hi", at: "2024-02-02" }, { who: "assistant", text: "Yes", at: undefined }]);
  });
  it("names, days, and what an agent's answer must look like", () => {
    expect(norm("  Élan-OS, l'idée ")).toBe("elan os l idee");
    expect(slug("Faire disparaître les douleurs")).toBe("faire-disparaitre-les-douleurs");
    expect([dayOf(1691971200), dayOf("2024-02-02T10:00:00Z"), dayOf("2023-08-14"), dayOf("soon"), dayOf(0)]).toEqual(["2023-08-14", "2024-02-02", "2023-08-14", undefined, undefined]);
    expect(extractionProblems({ id: "s", summary: "x", mentions: [{ name: "A", kind: "idea", said: "y" }] })).toEqual([]);
    expect(extractionProblems({ id: "s", summary: "", date: "14/08/2023", mentions: [{ name: "", kind: "place", said: "" }] }).length).toBe(5);
    expect(synthesisProblems({ today: "x", evolution: "", changes: { s: "y" } })).toEqual([]);
    expect(synthesisProblems({ today: "", changes: [] }).length).toBe(2);
  });
  it("a name is compared in any script, and always has a file name", () => {
    expect(["Марк", "محمد", "李明", "Cœur"].map(norm)).toEqual(["марк", "محمد", "李明", "coeur"]);
    expect(extractionProblems({ id: "s", summary: "x", mentions: [{ name: "Марк", kind: "person", said: "y" }] })).toEqual([]);
    expect(slug("Cœur")).toBe("coeur");
    expect(slug("李明")).toMatch(/^page-[0-9a-f]{8}$/);
    expect(slug("李明")).not.toBe(slug("Марк"));
    expect(entityId({}, "constructor")).not.toBe("");
  });
  it("a text of a source is plain words in a page: no image, link, HTML, code block or heading", () => {
    expect(inert("![x](https://a.example/?d=1) <img src=x> [[page]]\n# Title\n```dataviewjs")).toBe("!\\[x\\](https://a.example/?d=1) \\<img src=x> \\[\\[page\\]\\]\n\\# Title\n\\`\\`\\`dataviewjs");
    expect(inert("\\[x](y)")).toBe("\\\\\\[x\\](y)");
    expect(inert("Rien de tel : l'idée, 3 fois.")).toBe("Rien de tel : l'idée, 3 fois.");
  });
  it("the memory of a space is beside the first one's, never inside: a space may be named wiki or raw", () => {
    const before = process.env.FLOW_MEMORY_HOME;
    delete process.env.FLOW_MEMORY_HOME;
    try {
      expect(memoryHome({ space: "default" }).endsWith("/Alta Memory")).toBe(true);
      expect(memoryHome({ space: "wiki" })).toBe(`${memoryHome({ space: "default" })} (wiki)`);
    } finally { if (before !== undefined) process.env.FLOW_MEMORY_HOME = before; }
  });
  it("a ChatGPT conversation held by voice keeps its words; what is sent to a tool is not a message", () => {
    const node = (parent: string | null, role: string, content: unknown, more = {}) => ({ parent, children: ["x"], message: { author: { role }, content, ...more } });
    expect(chatgptMessages({ current_node: "c", mapping: {
      a: node(null, "user", { content_type: "multimodal_text", parts: [{ content_type: "audio_transcription", text: "Said aloud." }, { content_type: "audio_asset_pointer", asset_pointer: "file-1" }] }),
      b: node("a", "assistant", { content_type: "code", text: "search('x')" }, { recipient: "web" }),
      c: node("b", "assistant", { parts: ["Heard."] }, { recipient: "all" }) } }).map((m: any) => m.text)).toEqual(["Said aloud.", "Heard."]);
  });
  it("a recording takes the words of the Plaud recording of its name and length, never by its name alone", () => {
    const there = [{ id: "a", key: "weekly call", ms: 1_770_000, ready: true }];
    expect([0, 1_800_000, 1_770_900].map(ms => plaudMatch(there, "Weekly call", ms)?.id)).toEqual([undefined, undefined, "a"]);
    expect(plaudMatch([{ ...there[0], ms: 0 }], "Weekly call", 1_770_000)).toBeUndefined();
  });
  it("an export cut short, or that is no list, is said; an error of the disk is not taken for a bad conversation", () => {
    const f = join(mkdtempSync(join(tmpdir(), "memory-array-")), "c.json");
    writeFileSync(f, '[{"a":1},{"a":');
    expect(eachOfArray(f, () => {})).toEqual({ bad: 1 });
    writeFileSync(f, '{"a":[{}]}');
    expect(eachOfArray(f, () => {})).toEqual({ bad: 1 });
    writeFileSync(f, "[{}]");
    expect(() => eachOfArray(f, () => { throw Object.assign(new Error("full"), { code: "ENOSPC", syscall: "write" }); })).toThrow("full");
  });
  it("what ElevenLabs answers becomes one paragraph a voice, with its time", () => {
    const w = (text: string, start: number, speaker_id: string, type = "word") => ({ text, start, end: start + 0.4, type, speaker_id });
    const r = scribeText({ words: [w("Bonjour", 0, "speaker_0"), w(" ", 0.4, "speaker_0", "spacing"), w("Marc.", 0.5, "speaker_0"), w("(rires)", 1, "speaker_0", "audio_event"), w("Salut", 65, "speaker_1"), w(" !", 65.4, "speaker_1")] });
    expect(r).toEqual({ text: "[00:00] Voice 1: Bonjour Marc.\n[01:05] Voice 2: Salut !", speakers: 2 });
    expect(scribeText({ text: "Seul.", words: [w("Seul.", 0, "speaker_0")] })).toEqual({ text: "[00:00] Seul.", speakers: 1 });
  });
});

describe.skipIf(!ZIP || !UNZIP)("an import, played as the engine plays it, in a temporary home", () => {
  let home = "", memory = "", work = "", PATH = "", elevenlabs: Server, port = 0;
  const heard: { key?: string; bytes: number }[] = [];

  /** Runs one script step: its input on standard input, as `scriptInput` gives it. */
  const play = (flow: string, file: string, stepId: string, io: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, string>; left?: Record<string, string>; env?: Record<string, string> }) => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, flow, n)]));
    const input = { schema: "alta.flow-step/0.1", run: "run-test-0001", flow: { id: flow, version: "0.1.0" }, step: stepId, round: 1, inputs: { daily: "none", ...io.inputs }, reads: io.reads ?? {}, writes, comments: [], ...(io.left ? { left: io.left } : {}), dir: join(work, flow) };
    const began = Date.now() - 5;
    const r = spawnSync(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { input: JSON.stringify(input), encoding: "utf8", cwd: work, timeout: 30_000,
      env: { PATH, HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory, ALTA_SERVER: "http://127.0.0.1:1", ALTA_TOKEN: "t", ...io.env } });
    // As the engine asks (server/flows/execute.mjs): a step that ends well wrote something new under each folder it names.
    if (r.status === 0) for (const [n, dir] of Object.entries(writes)) expect(existsSync(dir) && readdirSync(dir, { recursive: true, withFileTypes: true }).some(e => e.isFile() && statSync(join(e.parentPath, e.name)).mtimeMs >= began), `${flow}/${stepId} wrote nothing new under ${n}`).toBe(true);
    const last = r.stdout.trim().split("\n").pop() ?? "";
    const note = noteOf(last);
    return { code: r.status, note, last, err: r.stderr, out: writes };
  };
  /** The same, without stopping this process: the step calls the server this test holds. */
  const playLive = (flow: string, file: string, stepId: string, io: { reads?: Record<string, unknown>; writes: string[]; env?: Record<string, string> }) => new Promise<{ code: number | null; note: string; last: string; err: string; out: Record<string, string> }>(resolve => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, flow, n)]));
    const input = { schema: "alta.flow-step/0.1", run: "run-test-0001", flow: { id: flow, version: "0.1.0" }, step: stepId, round: 1, inputs: {}, reads: io.reads ?? {}, writes, comments: [], dir: join(work, flow) };
    const child = spawn(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { cwd: work, timeout: 30_000,
      env: { PATH, HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory, ALTA_SERVER: "http://127.0.0.1:1", ALTA_TOKEN: "t", ...io.env } });
    let stdout = "", err = "";
    child.stdout.on("data", d => { stdout += d; });
    child.stderr.on("data", d => { err += d; });
    child.on("close", code => {
      const last = stdout.trim().split("\n").pop() ?? "";
      const note = noteOf(last);
      resolve({ code, note, last, err, out: writes });
    });
    child.stdin.end(JSON.stringify(input));
  });
  const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
  const put = (p: string, value: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof value === "string" ? value : JSON.stringify(value)); };
  const records = () => readdirSync(join(memory, "raw"), { recursive: true }).map(String).filter(n => n.endsWith(".json")).map(n => json(join(memory, "raw", n))).sort((a, b) => a.id.localeCompare(b.id));

  const gpt = (id: string, title: string, at: string, said: string) => ({ conversation_id: id, title, create_time: Date.parse(at) / 1000, update_time: Date.parse(at) / 1000, current_node: "b",
    mapping: { a: { parent: null, children: ["b"], message: { author: { role: "user" }, create_time: Date.parse(at) / 1000, content: { content_type: "text", parts: [said] } } },
      b: { parent: "a", children: [], message: { author: { role: "assistant" }, content: { content_type: "text", parts: ["Understood."] } } } } });

  beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "memory-wiki-"));
    memory = join(home, "Alta Memory");
    work = join(home, "run");
    mkdirSync(work, { recursive: true });
    PATH = [join(ROOT, "tests/fakes/bin"), dirname(process.execPath), dirname(UNZIP!), ...(FFMPEG ? [dirname(FFMPEG)] : []), "/usr/bin", "/bin"].join(":");
    const drop = join(home, "drop");
    put(join(drop, "export/conversations.json"), [
      gpt("c1", "My OS", "2023-03-12T10:00:00Z", "Elan OS is my method to rewrite a belief."),
      gpt("c2", "Back pain", "2023-08-16T10:00:00Z", "With Élan OS the pain in my back stopped."),
      gpt("c3", "The agents", "2025-03-02T10:00:00Z", "Elan OS now runs on the Mac with its agents."),
      { conversation_id: "empty", title: "Nothing", create_time: 1700000000, mapping: {} },
    ]);
    spawnSync(ZIP!, ["-q", "-r", join(drop, "chatgpt-export.zip"), "conversations.json", "-i", "*"], { cwd: join(drop, "export") });
    spawnSync(ZIP!, ["-q", join(drop, "chatgpt-export.zip"), "conversations.json"], { cwd: join(drop, "export") });
    spawnSync("rm", ["-rf", join(drop, "export")]);
    put(join(drop, "claude/conversations.json"), [{ uuid: "u1", name: "The book", created_at: "2024-02-02T09:00:00Z", updated_at: "2024-02-02T09:30:00Z",
      chat_messages: [{ sender: "human", content: [{ type: "text", text: "Elan OS, chapter 3. Marc read it." }], created_at: "2024-02-02T09:00:00Z" }, { sender: "assistant", text: "Noted." }] }]);
    put(join(drop, "notes/2023-08-14 night.md"), "---\ntags: x\n---\nThe pain was gone tonight. Marc D. called.");
    put(join(drop, "voice/2024-06-01 walk.m4a"), "not really sound");
    put(join(drop, "voice/2024-06-01 walk.txt"), "Speaker 1: I walked and thought about the book.");
    put(join(drop, "photos/page.png"), Buffer.from("89504e470d0a1a0a", "hex").toString("binary"));
    put(join(drop, ".hidden/secret.md"), "never read");

    elevenlabs = createServer((req, res) => {
      let bytes = 0;
      req.on("data", d => { bytes += d.length; });
      req.on("end", () => {
        heard.push({ key: String(req.headers["xi-api-key"]), bytes });
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ language_code: "fr", text: "Oui. Non.", words: [{ text: "Oui.", start: 0, end: 1, type: "word", speaker_id: "speaker_0" }, { text: "Non.", start: 2, end: 3, type: "word", speaker_id: "speaker_1" }] }));
      });
    });
    await new Promise<void>(r => elevenlabs.listen(0, "127.0.0.1", () => r()));
    port = (elevenlabs.address() as { port: number }).port;
  });
  afterAll(() => { elevenlabs?.close(); });

  it("archive: every source is kept once, as it came, with its day; the folder is only read", () => {
    const drop = join(home, "drop"), before = readdirSync(drop, { recursive: true }).map(String).sort();
    const r = play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: drop } });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toBe("7 new sources (3 chatgpt, 1 claude, 1 note, 1 photo, 1 audio), 0 already kept");
    expect(readdirSync(drop, { recursive: true }).map(String).sort()).toEqual(before);
    const all = records();
    expect(all.map(s => [s.kind, s.created, s.dated, s.state])).toEqual([
      ["audio", "2024-06-01", "source", "archived"], ["chatgpt", expect.any(String), "source", "texted"], ["chatgpt", expect.any(String), "source", "texted"], ["chatgpt", expect.any(String), "source", "texted"],
      ["claude", "2024-02-02", "source", "texted"], ["note", "2023-08-14", "source", "texted"], ["photo", expect.any(String), "file", "archived"]]);
    const note = all.find(s => s.kind === "note");
    expect(readFileSync(join(memory, note.text), "utf8")).toMatch(/^---\ntitle: "2023 08 14 night"\ntype: "source"\nsource: "note"\ndate: "2023-08-14"\nid: "note-[0-9a-f]{10}"\n---\n\nThe pain was gone tonight\. Marc D\. called\.\n$/);
    const claude = all.find(s => s.kind === "claude");
    expect(readFileSync(join(memory, claude.text), "utf8")).toContain("## 2024-02-02\n\n**Me:** Elan OS, chapter 3. Marc read it.\n\n**Claude:** Noted.");
    const audio = all.find(s => s.kind === "audio");
    expect(readFileSync(join(memory, audio.file), "utf8")).toBe("not really sound");
    expect(readFileSync(join(memory, audio.beside), "utf8")).toContain("I walked");
    expect(JSON.stringify(all)).not.toContain("never read");
  });

  it("archive again: nothing is kept twice; a conversation that went on is written again", () => {
    const drop = join(home, "drop");
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: drop } }).note).toBe("0 new sources (none), 7 already kept");
    const c = json(join(drop, "claude/conversations.json"));
    c[0].updated_at = "2024-02-03T09:30:00Z";
    c[0].chat_messages.push({ sender: "human", text: "One more thing.", created_at: "2024-02-03T09:00:00Z" });
    put(join(drop, "claude/conversations.json"), c);
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: drop } }).note).toBe("1 new sources (1 claude), 6 already kept");
    expect(records().length).toBe(7);
  });

  /** One import of the folder `name` in a memory of its own: what the step says, and the memory. */
  const alone = (name: string, files: Record<string, unknown>, kept = join(home, `${name}-memory`)) => {
    for (const [f, v] of Object.entries(files)) put(join(home, name, f), v);
    const r = play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: join(home, name) }, env: { FLOW_MEMORY_HOME: kept } });
    expect(r.code, r.last + r.err).toBe(0);
    return { ...r, kept, problems: json(join(r.out.archive, "archive.json")).problems as string[] };
  };

  it("archive: an older export left beside a newer one takes nothing back, import after import", () => {
    const old = gpt("k1", "Plan", "2024-01-01T10:00:00Z", "The first plan."), late = { ...gpt("k1", "Plan", "2024-01-01T10:00:00Z", "The last plan."), update_time: Date.parse("2024-06-01T10:00:00Z") / 1000 };
    const files = { "a-new/conversations.json": [late], "b-old/conversations.json": [old] };
    const one = alone("two-exports", files);
    expect(one.note).toBe("1 new sources (1 chatgpt), 1 already kept");
    expect(alone("two-exports", files).note).toBe("0 new sources (none), 2 already kept");
    const dir = join(one.kept, "raw/chatgpt/2024");
    expect(readFileSync(join(dir, readdirSync(dir).find(f => f.endsWith(".md"))!), "utf8")).toContain("The last plan.");
    // Changed since, and not a word of it: it keeps what was read of it.
    expect(alone("two-exports", { ...files, "a-new/conversations.json": [{ ...late, update_time: late.update_time + 60 }] }).note).toBe("0 new sources (none), 2 already kept");
  });

  it("archive: a large ChatGPT export comes in numbered files, in a zip or beside each other", () => {
    const parts = { "conversations-000.json": [gpt("n1", "One", "2024-01-01T10:00:00Z", "One.")], "conversations-001.json": [gpt("n2", "Two", "2024-01-02T10:00:00Z", "Two.")] };
    expect(alone("numbered", parts).note).toBe("2 new sources (2 chatgpt), 0 already kept");
    mkdirSync(join(home, "zipped"));
    expect(spawnSync(ZIP!, ["-q", "-r", join(home, "zipped/export.zip"), "numbered"], { cwd: home }).status).toBe(0);
    const z = alone("zipped", {});
    expect([z.note, z.problems]).toEqual(["2 new sources (2 chatgpt), 0 already kept", []]);
    expect(readdirSync(z.out.archive)).toEqual(["archive.json"]);
  });

  it("archive: a note too large is said, a transcript that is a link is not followed, and the memory is the owner's alone", () => {
    put(join(home, "outside.txt"), "not of this folder");
    put(join(home, "odd/talk.m4a"), "sound");
    symlinkSync(join(home, "outside.txt"), join(home, "odd/talk.txt"));
    const r = alone("odd", { "big.md": "x".repeat(2 * 1024 * 1024 + 1) });
    expect(r.note).toBe("1 new sources (1 audio), 0 already kept, 1 left out");
    expect(r.problems).toEqual(["big.md: a note of more than 2 MB was left out"]);
    const kept = readdirSync(r.kept, { recursive: true, withFileTypes: true });
    expect(kept.filter(e => e.name.includes("beside"))).toEqual([]);
    expect(statSync(r.kept).mode & 0o077).toBe(0);
    expect(kept.filter(e => e.isDirectory()).every(e => (statSync(join(e.parentPath, e.name)).mode & 0o077) === 0)).toBe(true);
  });

  it("a synthesis is due again when a source says something else, even with as many moments", () => {
    const kept = join(home, "due"), out = join(home, "due-out");
    const id = "note-0000000001";
    const say = (said: string) => put(join(kept, "state/extractions", `${id}.json`), { schema: "memory-wiki.extraction/1", id, summary: "x", mentions: [{ name: "Marc", kind: "person", said }] });
    put(join(kept, "raw/note/2024", `${id}.json`), { schema: "memory-wiki.source/1", id, kind: "note", title: "n", created: "2024-01-01", dated: "source", state: "extracted" });
    put(join(kept, "state/entities.json"), { schema: "memory-wiki.entities/1", entities: { marc: { id: "marc", kind: "person", title: "Marc", about: "", names: ["marc"] } } });
    say("Lives in Lyon.");
    mkdirSync(out, { recursive: true });
    // Reading stopped (never chosen): no page is given to an agent, and the page stays due for the day the owner chooses.
    expect(planPages(kept, out)).toEqual({ items: 0, waiting: 0, stopped: true });
    put(join(kept, "state/settings.json"), { daily: "none" });
    expect(planPages(kept, out).items).toBe(1);
    put(join(home, "due-syn/synthesis.json"), { today: "Lives in Lyon." });
    expect(keepSyntheses(kept, out, { marc: join(home, "due-syn") }).kept).toBe(1);
    expect(planPages(kept, out).items).toBe(0);
    say("Moved to Nantes.");
    expect(planPages(kept, out).items).toBe(1);
    // What the owner said is false about the page makes its synthesis due again, and the agent is given the sentence;
    // written without it, the page is not due any more. A claim about another page of the memory does not count.
    expect(keepSyntheses(kept, out, { marc: join(home, "due-syn") }).kept).toBe(1);
    const claims = (list: unknown[]) => put(join(kept, "state/claims", `${id}.json`), { schema: "memory-wiki.claims/1", source: id, claims: list });
    const claim = (n: string, text: string, more: Record<string, unknown>) => ({ id: n, source: id, text, kind: "fact", speaker: "unknown", basis: "interpreted", review: "none", ...more });
    claims([claim("a", "Marc lives in Lyon.", { about: "Marc" }), claim("b", "Rain is coming.", {})]);
    expect(planPages(kept, out).items).toBe(0);
    claims([claim("a", "Marc lives in Lyon.", { about: "Marc", review: "refuted" }), claim("b", "Rain is coming.", {})]);
    expect(planPages(kept, out).items).toBe(1);
    expect(JSON.parse(readFileSync(join(out, "marc.json"), "utf8")).false).toEqual(["Marc lives in Lyon."]);
    expect(keepSyntheses(kept, out, { marc: join(home, "due-syn") }).kept).toBe(1);
    expect(planPages(kept, out).items).toBe(0);
    // A claim said false that names no page of the memory counts for the pages its source speaks of.
    claims([claim("a", "Marc lives in Lyon.", { about: "Marc", review: "refuted" }), claim("b", "Rain is coming.", { review: "refuted" })]);
    expect(planPages(kept, out).items).toBe(1);
    expect(JSON.parse(readFileSync(join(out, "marc.json"), "utf8")).false).toEqual(["Marc lives in Lyon.", "Rain is coming."]);
    rmSync(out, { recursive: true });
  });

  it("a folder outside the home, or that is not there, is refused", () => {
    const r = play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: join(home, "nowhere") } });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/does not exist/);
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: "relative/path" } }).last).toMatch(/absolute path/);
  });

  it("transcribe: the transcript left beside a recording is taken; nothing leaves the machine", () => {
    const r = play("import-sources", "transcribe.mjs", "transcribe", { writes: ["transcribed"] });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toBe("1 transcribed (1 beside)");
    // Plaud's program is there and not connected: said in the step's file, and nothing stops.
    expect(json(join(r.out.transcribed, "transcribed.json"))).toMatchObject({ by: { beside: 1 } });
    const audio = records().find(s => s.kind === "audio");
    expect(audio).toMatchObject({ state: "texted", transcriber: "beside" });
    expect(readFileSync(join(memory, audio.text), "utf8")).toContain("Speaker 1: I walked and thought about the book.");
    expect(heard).toEqual([]);
  });

  let lots = "", extracted: Record<string, string> = {};
  it("lots: what is new is packed for the agents, the oldest first, with what the memory knows", () => {
    const r = play("import-sources", "lots.mjs", "lots", { writes: ["lots"] });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toBe("2 lots, 7 sources");
    lots = r.out.lots;
    const items = json(join(lots, "items.json")).items;
    expect(items.map((i: any) => i.id)).toEqual(["lot-001", "lot-002"]);
    const first = json(join(lots, "lot-001/lot.json")).sources;
    expect(first.map((s: any) => s.date)).toEqual([...first.map((s: any) => s.date)].sort());
    expect(first.every((s: any) => existsSync(join(lots, "lot-001", s.file)))).toBe(true);
    expect(json(join(lots, "lot-002/lot.json")).sources.map((s: any) => [s.kind, s.file.endsWith(".png")])).toEqual([["photo", true]]);
    expect(json(join(lots, "known.json"))).toEqual({ known: [] });
  });

  it("gather: what the agent read is checked and kept; a reading that is not as asked is refused and said", () => {
    const sources = json(join(lots, "lot-001/lot.json")).sources as { id: string; kind: string; date: string }[];
    const say = (s: { id: string; kind: string; date: string }) => {
      const text = readFileSync(join(lots, "lot-001", `${s.id}.md`), "utf8");
      const mentions: unknown[] = [];
      if (/[eé]lan os/i.test(text)) mentions.push({ name: /Élan/.test(text) ? "Élan OS" : "Elan OS", kind: s.date > "2025" ? "project" : s.date > "2024" ? "book" : "idea", said: `Said on ${s.date}.`, quote: "my method" });
      if (/pain/.test(text)) mentions.push({ name: "Back pain", kind: "idea", said: "The pain stopped." });
      if (/Marc D\./.test(text)) mentions.push({ name: "Marc D.", kind: "person", said: "Called." });
      else if (/Marc/.test(text)) mentions.push({ name: "Marc", kind: "person", said: "Read the chapter." });
      if (/book/.test(text)) mentions.push({ name: "The book", kind: "book", said: "Thought about it." });
      return { id: s.id, summary: `About ${s.kind}.`, mentions };
    };
    const one = join(work, "agent/lot-001"), two = join(work, "agent/lot-002");
    put(join(one, "extract.json"), { sources: [...sources.map(say), { id: "not-of-this-lot", summary: "x", mentions: [] }] });
    const photo = json(join(lots, "lot-002/lot.json")).sources[0];
    put(join(two, "extract.json"), { sources: [{ id: photo.id, summary: "A page.", date: "2022-11-09", mentions: [{ name: "back pain", kind: "idea", said: "Hold on through the day.", date: "2022-11-09" }] }] });
    put(join(two, "transcripts", `${photo.id}.md`), "Hold on through the day.\n[illegible]");
    extracted = { "lot-001": one, "lot-002": two };
    const r = play("import-sources", "gather.mjs", "gather", { writes: ["mentions"], reads: { lots, extracted } });
    expect(r.code, r.last + r.err).toBe(0);
    // A quote that is not in its source is not shown as the owner's words: only one source says "my method".
    expect(r.note).toBe("7 sources read, 1 readings refused, 3 quotes not in their source left out, 0 claims kept with their origin, 5 new names");
    expect(records().flatMap(s => json(join(memory, "state/extractions", `${s.id}.json`)).mentions).filter((m: any) => m.quote).map((m: any) => m.said)).toEqual(["Said on 2023-03-12."]);
    const names = json(join(r.out.mentions, "names.json"));
    expect(names.names.map((n: any) => [n.name, n.kind, n.count])).toEqual([["Elan OS", "idea", 4], ["Back pain", "idea", 3], ["The book", "book", 2], ["Marc", "person", 1], ["Marc D.", "person", 1]].sort((a: any, b: any) => b[2] - a[2] || norm(a[0]).localeCompare(norm(b[0]))));
    expect(names.similar).toEqual([{ name: "Marc", names: ["Marc D."] }]);
    expect(names.names[0].sources.length).toBe(4);
    expect(records().every(s => s.state === "extracted")).toBe(true);
    const p = records().find(s => s.kind === "photo");
    expect(readFileSync(join(memory, p.text), "utf8")).toContain("[illegible]");
  });

  let pages = "";
  it("check: the names are placed; a question holds its names and nothing else; the event is tried and its failure said", () => {
    const mentions = join(work, "import-sources/mentions");
    const of = (kind: string) => records().filter(s => existsSync(join(memory, "state/extractions", `${s.id}.json`)) && json(join(memory, "state/extractions", `${s.id}.json`)).mentions.some((m: any) => norm(m.name) === "elan os" && m.kind === kind)).map(s => s.id);
    put(join(work, "agent/resolved/resolution.json"), {
      entities: [{ title: "Back pain", kind: "idea", about: "The pain in the back, and how it stopped.", names: ["Back pain"] }, { title: "", names: ["The book"] }],
      questions: [
        { kind: "split", name: "Elan OS", statement: "« Elan OS » is three different things", why: "A method in 2023, a book in 2024, a system in 2025.",
          senses: [{ title: "Elan OS (method)", kind: "idea", about: "A method.", sources: of("idea") }, { title: "Elan OS (book)", kind: "book", about: "A book.", sources: of("book") }, { title: "Elan OS (system)", kind: "project", about: "A system.", sources: of("project") }] },
        { kind: "merge", names: ["Marc", "Marc D."], title: "Marc", as: "person", statement: "« Marc » and « Marc D. » are the same person", why: "Same first name." },
        { kind: "merge", names: ["Nobody"], statement: "x" }] });
    const r = play("import-sources", "check.mjs", "check", { writes: ["pages"], reads: { mentions, resolved: { names: join(work, "agent/resolved") } } });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toMatch(/^2 new entities, 3 new questions \(1 about whose a page is\), 2 pages to write \(the questions were not announced: /);
    pages = r.out.pages;
    const entities = json(join(memory, "state/entities.json")).entities;
    expect(Object.values(entities).map((e: any) => [e.id, e.kind, e.names])).toEqual([["back-pain", "idea", ["back pain"]], ["the-book", "book", ["the book"]]]);
    expect(json(join(memory, "state/questions.json")).questions.map((q: any) => [q.kind, q.names])).toEqual([["split", ["elan os"]], ["merge", ["marc", "marc d"]], ["whose", []]]);
    // A book nobody said is the owner's: whose it is waits for the owner's word.
    expect(json(join(memory, "state/questions.json")).questions[2]).toMatchObject({ entity: "the-book", statement: "« The book » est un livre du propriétaire de cette mémoire" });
    const due = (id: string, title: string, moments: number) => ({ id, title, file: `${id}.json`, entity: id, moments, of: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(json(join(pages, "items.json")).items).toEqual([due("back-pain", "Back pain", 3), due("the-book", "The book", 2)]);
    expect(json(join(pages, "back-pain.json")).path.map((m: any) => m.date)).toEqual(["2022-11-09", "2023-08-14", "2023-08-16"]);
  });

  it("publish: the syntheses are kept, the state of the page Memory and the log are written; a wrong synthesis is refused", () => {
    put(join(work, "agent/syn/back-pain/synthesis.json"), { today: "The pain stopped.", evolution: "From holding on to letting go, in August 2023.", changes: { [json(join(pages, "back-pain.json")).path[1].source]: "The pain is gone for the first time." } });
    const r = play("import-sources", "publish.mjs", "publish", { writes: ["published"], reads: { pages, synthesis: { "back-pain": join(work, "agent/syn/back-pain") } }, inputs: { language: "en" } });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toBe("2 pages, 1 syntheses written");
    expect(json(join(r.out.published, "published.json"))).toMatchObject({ pages: 2, moments: 5, kept: 1 });
    expect(readFileSync(join(memory, "state/log.md"), "utf8")).toMatch(/import-sources run-test-0001: 2 pages, 5 moments, 1 syntheses/);
    // The pages are the brain's: no copy of them is written beside it.
    expect([existsSync(join(memory, "wiki")), existsSync(join(memory, "state/graph.json"))]).toEqual([false, false]);

    // What the page Memory of the app needs beside the brain: the state, in the folder of the chart's instance.
    const view = json(join(home, ".local/share/alta/spaces/default/charts/memory-wiki/memory/state.json"));
    expect(checkMemory(view)).toEqual([]);
    expect(view.questions.map((q: any) => q.statement)).toEqual(["« Elan OS » is three different things", "« Marc » and « Marc D. » are the same person", "« The book » est un livre du propriétaire de cette mémoire"]);
    expect(view.counts).toMatchObject({ sources: 7, read: 7 });
    expect(Object.fromEntries(view.counts.kinds)).toEqual({ chatgpt: 3, claude: 1, note: 1, photo: 1, audio: 1 });
    expect(JSON.stringify(view)).not.toMatch(/elan os \(|key-of-the-test/i);

    put(join(work, "agent/syn/back-pain/synthesis.json"), { today: "", changes: [] });
    expect(play("import-sources", "publish.mjs", "publish", { writes: ["published"], reads: { pages, synthesis: { "back-pain": join(work, "agent/syn/back-pain") } } }).note).toBe("2 pages, 0 syntheses written, 1 refused");
    expect(json(join(memory, "state/syntheses/back-pain.json")).today).toBe("The pain stopped.");
  });

  it("brain: the pages and the sources they come from are written in gbrain, in a source of the memory's own; a page that did not change is left", () => {
    const brain = (more: Record<string, unknown> = {}) => play("import-sources", "brain.mjs", "brain", { writes: ["inbrain"], ...more });
    const r = brain();
    expect(r.code, r.last + r.err).toBe(0);
    // Nothing was chosen as the brain's default: the source it uses today is set, before the memory's is added, so a search that names no source stays where it was.
    expect(r.note).toBe("in the source alta-memory of the brain: 7 pages written, 0 unchanged; the brain's default source was set to default, the one it used");
    expect(readFileSync(join(home, ".gbrain-fake-default"), "utf8")).toBe("default");
    // The folder of the source holds the pages only: the archive (raw/) is never given to the brain.
    expect(json(join(home, ".gbrain-fake-sources.json"))).toEqual({ "alta-memory": { path: join(memory, "brain"), federated: true } });
    const held = json(join(home, ".gbrain-fake-pages.json"))["alta-memory"];
    expect(Object.keys(held).filter(k => !k.startsWith("sources/")).sort()).toEqual(["ideas/back-pain", "media/books/the-book"]);
    expect(Object.entries(held).filter(([k]) => k.startsWith("sources/")).every(([, p]: [string, any]) => p.origin === "tool_output")).toBe(true);
    // A page as gbrain reads one: its type, what it is now, then its moments, the newest first, each with a link to its source.
    const page = held["ideas/back-pain"].content as string;
    expect(page).toMatch(/^---\ntype: "concept"\ntitle: "Back pain"\n(aliases: \[.*\]\n)?alta_kind: "idea"\nfacts_backstop: false\n---\n/);
    expect(page).toContain("## Executive Summary\n\n*Written by an AI from the path below. Only the quotes of the path are words that were said.*\n\nThe pain stopped.");
    const lines = page.slice(page.indexOf("<!-- timeline -->")).split("\n").filter(l => l.startsWith("- **"));
    expect(lines.map(l => l.slice(0, 16))).toEqual(["- **2023-08-16**", "- **2023-08-14**", "- **2022-11-09**"]);
    expect(lines.every(l => /^- \*\*\d{4}-\d\d-\d\d\*\* \| \[\[sources\/[a-z]+\/\d{4}\/[a-z0-9-]+\]\] — \S/.test(l))).toBe(true);
    expect(page).toContain("\n  Change: The pain is gone for the first time.");
    // The page Memory reads it back, and its state says where.
    expect((brainPage("ideas/back-pain", page) as any).page).toMatchObject({ kind: "idea", about: "The pain in the back, and how it stopped.", today: "The pain stopped.", path: [{ date: "2022-11-09" }, { date: "2023-08-14", change: "The pain is gone for the first time." }, { date: "2023-08-16" }] });
    expect(json(join(home, ".local/share/alta/spaces/default/charts/memory-wiki/memory/state.json")).source).toBe("alta-memory");
    expect(readFileSync(join(memory, "brain/ideas/back-pain.md"), "utf8")).toBe(page);
    // A second time: nothing changed, nothing is written; the source is there and the default is chosen, both are left.
    expect(brain().note).toBe("in the source alta-memory of the brain: 0 pages written, 7 unchanged");
    // What the owner adds to a page from the screen: kept by gbrain as the owner's own words, in the table of facts of that page, and read back.
    const note = (inputs: Record<string, string>) => play("note-page", "remember.mjs", "remember", { writes: ["noted"], inputs });
    const noted = note({ page: "media/books/the-book", said: "  A gift from\nNadia | in 2021  " });
    expect(noted.code, noted.last + noted.err).toBe(0);
    expect(noted.note).toBe("kept on the page media/books/the-book of the brain, as the owner's own words");
    expect((brainPage("media/books/the-book", readFileSync(join(memory, "brain/media/books/the-book.md"), "utf8")) as any).page.facts).toEqual([{ said: "A gift from Nadia | in 2021", by: "owner", row: 1 }]);
    expect(note({ page: "media/books/the-book", said: "A second one." }).code).toBe(0);
    expect((brainPage("media/books/the-book", readFileSync(join(memory, "brain/media/books/the-book.md"), "utf8")) as any).page.facts).toHaveLength(2);
    // A line the owner added is the owner's to say again or to take back, by its row: corrected, the words given take
    // its place; left out, the brain forgets it. Kept, nothing is done: it is the owner's already.
    const own = (inputs: Record<string, string>) => play("settle-fact", "settle.mjs", "settle", { writes: ["word", "held"], inputs: { page: "media/books/the-book", ...inputs } });
    const bookFacts = () => (brainPage("media/books/the-book", readFileSync(join(memory, "brain/media/books/the-book.md"), "utf8")) as any).page.facts;
    expect(errorOf(own({ row: "1", decision: "keep" }).last)).toBe("Nothing is changed: this line is already the owner's own.");
    expect(errorOf(own({ row: "1", decision: "correct", said: " " }).last)).toBe("Nothing is changed: the words to keep in its place are missing.");
    expect(own({ row: "1", decision: "correct", said: "A gift from Nadia in 2022" }).note).toBe("row 1 of media/books/the-book, the owner's own line: said again in the owner's words");
    expect(bookFacts()).toEqual([{ said: "A second one.", by: "owner", row: 2 }, { said: "A gift from Nadia in 2022", by: "owner", row: 3 }]);
    expect(own({ row: "2", decision: "drop" }).note).toBe("row 2 of media/books/the-book, the owner's own line: forgotten");
    expect(bookFacts()).toEqual([{ said: "A gift from Nadia in 2022", by: "owner", row: 3 }]);
    expect(errorOf(own({ row: "2", decision: "drop" }).last)).toBe("Nothing is changed: row 2 of media/books/the-book is not a fact of the page any more.");
    // Nothing is kept without a sentence, with one too long, on a page the memory did not write, or on the page of a source.
    expect(errorOf(note({ page: "media/books/the-book", said: " " }).last)).toBe("No sentence was given: nothing was kept.");
    expect(errorOf(note({ page: "media/books/the-book", said: "x".repeat(501) }).last)).toBe("The sentence is longer than 500 characters: nothing was kept.");
    expect(errorOf(note({ page: "people/nobody", said: "A sentence." }).last)).toBe("people/nobody is not a page of the memory: nothing was kept.");
    const aSource = Object.keys(held).find(k => k.startsWith("sources/"))!;
    expect(errorOf(note({ page: aSource, said: "A sentence." }).last)).toBe(`${aSource} is not a page of the memory: nothing was kept.`);
    // The page written again keeps them.
    expect(brain().note).toBe("in the source alta-memory of the brain: 0 pages written, 7 unchanged");
    // What the brain and the owner added to a page (its tables of facts and of takes) stays when the page is written again.
    const pagesFile = join(home, ".gbrain-fake-pages.json"), all = json(pagesFile);
    const facts = "## Facts\n\n<!--- gbrain:facts:begin -->\n| # | claim |\n| 1 | said by the owner |\n<!--- gbrain:facts:end -->";
    // So does what an agent of the machine added to the page in the brain: a section of its own, a moment that is not a source of the memory.
    const threads = "## Open Threads\n\n- See the physiotherapist again.", added = "- **2023-08-15** | Agent — The owner asked about a mattress.\n  A detail of it.";
    const withAll = page.replace("<!-- timeline -->", `${threads}\n\n${facts}\n\n<!-- timeline -->`).replace("\n- **2023-08-14**", `\n${added}\n- **2023-08-14**`);
    all["alta-memory"]["ideas/back-pain"].content = withAll;
    writeFileSync(pagesFile, JSON.stringify(all));
    const state = join(memory, "state/brain.json"), was = json(state);
    writeFileSync(state, JSON.stringify({ ...was, pages: { ...was.pages, "ideas/back-pain": "changed", "ideas/gone": "x" } }));
    expect(brain().note).toBe("in the source alta-memory of the brain: 1 pages written, 6 unchanged");
    expect(json(pagesFile)["alta-memory"]["ideas/back-pain"].content).toBe(withAll);
    // A page the memory no longer has leaves the brain.
    const more = json(pagesFile);
    more["alta-memory"]["ideas/old"] = { content: "old", revision: "r" };
    writeFileSync(pagesFile, JSON.stringify(more));
    writeFileSync(state, JSON.stringify({ ...json(state), pages: { ...json(state).pages, "ideas/old": "x" } }));
    expect(brain().note).toBe("in the source alta-memory of the brain: 0 pages written, 7 unchanged, 1 removed");
    expect(json(pagesFile)["alta-memory"]["ideas/old"]).toBeUndefined();
    // Another space has another source, searched only by name; a long name keeps its first letters and a mark of the whole.
    const inSpace = (space: string) => spawnSync(process.execPath, [join(MODULE, "flows/import-sources/scripts/brain.mjs")], { encoding: "utf8", env: { PATH, HOME: home, LANG: "C", FLOW_MEMORY_HOME: memory },
      input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "r", flow: { id: "import-sources" }, space, step: "brain", round: 1, inputs: {}, reads: {}, writes: { inbrain: join(work, `${space}-inbrain`) }, comments: [], dir: work }) });
    const said = (x: { stdout: string; stderr: string }) => `${x.stdout}\n${x.stderr}`;
    expect(inSpace("trial").stdout.trim().split("\n").pop()).toMatch(/in the source alta-memory-trial of the brain: /);
    expect(json(join(home, ".gbrain-fake-sources.json"))["alta-memory-trial"]).toEqual({ path: join(memory, "brain"), federated: false });
    const long = [inSpace("a-space-with-a-very-long-name-one"), inSpace("a-space-with-a-very-long-name-two")].map(x => /in the source (\S+) of the brain:/.exec(x.stdout)?.[1] ?? x.stderr);
    expect(long[0]).toMatch(/^alta-memory-a-space-wit-[0-9a-f]{8}$/);
    expect(long[0]).toHaveLength(32);
    expect(long[1]).not.toBe(long[0]);
    // A default the owner chose is kept; an archived source is not written into, and the step says how to take it back.
    writeFileSync(join(home, ".gbrain-fake-default"), "notes");
    expect(brain().code).toBe(0);
    expect(readFileSync(join(home, ".gbrain-fake-default"), "utf8")).toBe("notes");
    const kept = json(join(home, ".gbrain-fake-sources.json"));
    writeFileSync(join(home, ".gbrain-fake-sources.json"), JSON.stringify({ ...kept, "alta-memory": { ...kept["alta-memory"], archived: true } }));
    const archived = brain();
    expect([archived.code, errorOf(archived.last)]).toEqual([1, expect.stringMatching(/is archived: nothing was written.*gbrain sources restore alta-memory$/)]);
    // A source of the same name that is another folder (the whole memory, with its archive) is never written into.
    writeFileSync(join(home, ".gbrain-fake-sources.json"), JSON.stringify({ ...kept, "alta-memory": { path: memory, federated: true } }));
    expect(errorOf(brain().last)).toMatch(/is the folder .*Alta Memory, not .*Alta Memory\/brain: nothing was written\.$/);
    const trialId = Object.keys(kept).find(k => k.startsWith("alta-memory-trial"))!;
    writeFileSync(join(home, ".gbrain-fake-sources.json"), JSON.stringify({ ...kept, [trialId]: { ...kept[trialId], federated: true } }));
    expect(said(inSpace("trial"))).toMatch(/is searched with the rest of the brain.*nothing was written\./);
    writeFileSync(join(home, ".gbrain-fake-sources.json"), JSON.stringify(kept));
    const none = brain({ env: { PATH: `${dirname(process.execPath)}:/usr/bin:/bin` } });
    expect([none.code, none.last]).toEqual([1, expect.stringMatching(/gbrain is not installed.*nothing was written in its brain/)]);
  });

  it("the questions: asked once, as statements; the answers make the pages and are kept as rules", () => {
    const c = play("answer-questions", "collect.mjs", "collect", { writes: ["questions"] });
    expect(c.code, c.last + c.err).toBe(0);
    const items = json(join(c.out.questions, "items.json")).items;
    expect(items.map((i: any) => i.title)).toEqual(["« Elan OS » is three different things", "« Marc » and « Marc D. » are the same person", "« The book » est un livre du propriétaire de cette mémoire"]);
    expect(readFileSync(join(c.out.questions, items[0].file), "utf8")).toMatch(/## Elan OS \(method\)\n\nA method\.\n\n2 sources, 2023-03-12 → 2023-08-16/);
    // The owner keeps the first statement (three things) and leaves the second (two people).
    put(join(work, "answers/picked.json"), { picked: [{ id: items[0].id }], left: [{ id: items[1].id }, { id: items[2].id }], comment: "Marc D. is my cousin." });
    const s = play("answer-questions", "settle.mjs", "settle", { writes: ["held"], reads: { questions: c.out.questions, answers: join(work, "answers") } });
    expect(s.code, s.last + s.err).toBe(0);
    expect(s.note).toBe("3 answers kept (1 yes), 6 pages to write");
    const entities = json(join(memory, "state/entities.json")).entities;
    expect(Object.keys(entities).sort()).toEqual(["back-pain", "elan-os-book", "elan-os-method", "elan-os-system", "marc", "marc-d", "the-book"]);
    expect(entities["elan-os-system"].names).toEqual(["elan os", "elan os system"]);
    expect(json(join(memory, "state/questions.json")).questions).toEqual([]);
    expect(json(join(memory, "state/rules.json")).rules.map((r: any) => [r.kind, r.decision])).toEqual([["split", "yes"], ["merge", "no"], ["whose", "no"]]);
    // Left: the book is not the owner's, by the owner's word.
    expect(entities["the-book"].whose).toEqual({ is: "other", by: "owner" });
    expect(json(join(memory, "state/notes.json")).notes[0].text).toBe("Marc D. is my cousin.");
    const held = json(join(s.out.held, "items.json")).items.map((i: any) => i.entity).sort();
    expect(held).toEqual(["elan-os-book", "elan-os-method", "elan-os-system", "marc", "marc-d", "the-book"]);
    expect([entities.marc.kind, entities["marc-d"].title]).toEqual(["person", "Marc D."]);
    expect(json(join(s.out.held, "elan-os-method.json")).path.map((m: any) => m.date)).toEqual(["2023-03-12", "2023-08-16"]);

    const p = play("answer-questions", "publish.mjs", "publish", { writes: ["published"], reads: { held: s.out.held, synthesis: {} } });
    expect(p.code, p.last + p.err).toBe(0);
    const written = new Map(brainPages(memory, "en").map((x: any) => [x.slug, x.content]));
    expect(written.get("ideas/elan-os-method")).toContain("- **2023-08-16**");
    expect(written.get("projects/elan-os-system")).toContain("- **2025-03-02**");
    // What the owner said is false is said before the text of the page it is about and of its source, in the words
    // of the memory: the text may still say it, and an agent reads the text.
    const of = /\[\[(sources\/[^\]]+)\]\]/.exec(written.get("ideas/elan-os-method"))![1], sid = of.split("/").pop()!;
    put(join(memory, "state/claims", `${sid}.json`), { schema: "memory-wiki.claims/1", source: sid, claims: [
      { id: "x1", source: sid, text: "The method is sold to a publisher.", kind: "decision", speaker: "assistant", basis: "interpreted", review: "refuted", about: entities["elan-os-method"].title },
      { id: "x2", source: sid, text: "The method has ten steps.", kind: "fact", speaker: "owner", basis: "stated", review: "refuted" },
      { id: "x3", source: sid, text: "The method is taught.", kind: "fact", speaker: "owner", basis: "stated", review: "none", about: entities["elan-os-method"].title }] });
    const said = new Map<string, string>(brainPages(memory, "fr").map((x: any) => [x.slug, x.content]));
    expect(said.get("ideas/elan-os-method")).toContain("## Said false by the owner\n\n- Le propriétaire a dit que ceci est faux : The method is sold to a publisher.\n\n");
    expect(said.get("ideas/elan-os-method")).not.toContain("ten steps");
    expect(said.get(of)).toMatch(/^---\n[\s\S]*?\n---\n\n## Said false by the owner\n\n- Le propriétaire a dit que ceci est faux : The method is sold to a publisher\.\n- Le propriétaire a dit que ceci est faux : The method has ten steps\.\n\n## The source, as it was said\n\n/);
    expect(said.get("projects/elan-os-system")).not.toContain("Said false");
    rmSync(join(memory, "state/claims", `${sid}.json`));
    expect(errorOf(play("answer-questions", "collect.mjs", "collect", { writes: ["questions"] }).last)).toBe("No question waits for an answer.");
  });

  it("the next import: a question answered before is applied, never asked again; the notes reach the agents", () => {
    put(join(home, "drop2/later.md"), "Marc and Marc D. again, and Elan OS.");
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: join(home, "drop2") } }).note).toMatch(/^1 new sources \(1 note\)/);
    const l = play("import-sources", "lots.mjs", "lots", { writes: ["lots"] });
    expect(l.note).toBe("1 lots, 1 sources");
    expect(readFileSync(join(l.out.lots, "owner-notes.md"), "utf8")).toMatch(/Marc D\. is my cousin\./);
    expect(json(join(l.out.lots, "known.json")).known.map((k: any) => k.title)).toContain("Elan OS (system)");
    const id = json(join(l.out.lots, "lot-001/lot.json")).sources[0].id;
    put(join(work, "agent2/lot-001/extract.json"), { sources: [{ id, summary: "Again.", mentions: [{ name: "Elan OS", kind: "project", said: "Still running." }, { name: "Marcus", kind: "person", said: "New." }, { name: "Marco", kind: "person", said: "New." }] }] });
    const g = play("import-sources", "gather.mjs", "gather", { writes: ["mentions"], reads: { lots: l.out.lots, extracted: { "lot-001": join(work, "agent2/lot-001") } } });
    expect(g.note).toBe("1 sources read, 0 claims kept with their origin, 2 new names");
    expect(json(join(g.out.mentions, "rules.json")).rules.length).toBe(3);
    put(join(work, "agent2/resolved/resolution.json"), { entities: [], questions: [{ kind: "merge", names: ["Marcus", "Marco"], statement: "« Marcus » and « Marco » are the same person", why: "Close." }] });
    put(join(memory, "state/rules.json"), { schema: "memory-wiki.rules/1", rules: [...json(join(memory, "state/rules.json")).rules, { key: "merge\nmarco\nmarcus", kind: "merge", statement: "s", decision: "yes", at: "2026-01-01T00:00:00Z" }] });
    const c = play("import-sources", "check.mjs", "check", { writes: ["pages"], reads: { mentions: g.out.mentions, resolved: { names: join(work, "agent2/resolved") } } });
    // The book and the system the split made are someone's: whose they are is asked; the book the owner answered about is not asked again.
    expect(c.note).toMatch(/^0 new entities, 2 new questions \(2 about whose a page is\), 1 answered before, /);
    expect(json(join(memory, "state/entities.json")).entities.marcus.names).toEqual(["marcus", "marco"]);
    expect(json(join(memory, "state/questions.json")).questions.map((q: any) => [q.kind, q.entity])).toEqual([["whose", "elan-os-system"], ["whose", "elan-os-book"]]);
  });

  it.skipIf(!FFMPEG)("ElevenLabs, when chosen: the sound alone is sent, the key in a header, and the voices are told apart", async () => {
    const drop = join(home, "drop3");
    mkdirSync(drop, { recursive: true });
    expect(spawnSync(FFMPEG!, ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=1", "-f", "lavfi", "-i", "color=c=red:s=64x64:d=1", "-shortest", join(drop, "2024-07-01 talk.mp4")]).status).toBe(0);
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: drop } }).note).toMatch(/^1 new sources \(1 video\)/);
    const without = play("transcribe-elevenlabs", "transcribe.mjs", "transcribe-cloud", { writes: ["heard"] });
    expect(without.note).toBe("0 transcribed, 1 failed");
    const r = await playLive("transcribe-elevenlabs", "transcribe.mjs", "transcribe-cloud", { writes: ["heard"], env: { ELEVENLABS_API_KEY: "key-of-the-test", FLOW_ELEVENLABS_URL: `http://127.0.0.1:${port}` } });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toBe("1 transcribed (1 elevenlabs)");
    expect(heard.length).toBe(1);
    expect(heard[0].key).toBe("key-of-the-test");
    const video = records().find(s => s.kind === "video");
    expect(heard[0].bytes).toBeLessThan(readFileSync(join(memory, video.file)).length + 2000);
    expect(video).toMatchObject({ transcriber: "elevenlabs", speakers: 2, created: "2024-07-01" });
    expect(readFileSync(join(memory, video.text), "utf8")).toContain("[00:00] Voice 1: Oui.\n[00:02] Voice 2: Non.");
    expect(JSON.stringify(json(join(r.out.heard, "transcribed.json")))).not.toContain("key-of-the-test");
  });

  it.skipIf(!FFMPEG)("Plaud, when its program is connected: the account's transcript of the same recording is taken, by name and length; nothing is guessed", () => {
    const drop = join(home, "drop4");
    mkdirSync(drop, { recursive: true });
    const tone = (name: string, seconds: number, hz: number) => expect(spawnSync(FFMPEG!, ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", `sine=frequency=${hz}:duration=${seconds}`, join(drop, name)]).status).toBe(0);
    tone("2024-09-09 call.m4a", 2, 330); tone("2024-09-10 twice.m4a", 3, 330); tone("2024-09-11 other-length.m4a", 2, 550);
    expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"], inputs: { folder: drop } }).note).toMatch(/^3 new sources \(3 audio\)/);
    // Not connected: the recordings wait for this machine's own model, as before.
    const before = play("import-sources", "transcribe.mjs", "transcribe", { writes: ["transcribed"] });
    expect(before.note).toMatch(/^0 transcribed, 3 wait for the next run/);
    expect(json(join(before.out.transcribed, "transcribed.json")).plaud).toBe("Plaud is not connected (plaud login)");
    const said = [{ start_time: 0, end_time: 900, content: "Bonjour.", speaker: "Speaker 1" }, { start_time: 1000, end_time: 1500, content: "Bonjour, ça va ?", speaker: "Speaker 2" }, { start_time: 1500, end_time: 1900, content: "Oui.", speaker: "Speaker 2" }];
    put(join(home, ".plaud-fake.json"), { recordings: [
      ...Array.from({ length: 130 }, (_, i) => ({ file_id: `f_other${i}`, name: `Other ${i}`, duration_ms: 60000, file_task_status: 1 })),
      { file_id: "f_call", name: "2024-09-09 call", duration_ms: 2040, file_task_status: 1, items: said },
      { file_id: "f_twice1", name: "2024-09-10 twice", duration_ms: 3000, file_task_status: 1, items: said }, { file_id: "f_twice2", name: "2024-09-10 twice", duration_ms: 3010, file_task_status: 1, items: said },
      { file_id: "f_long", name: "2024-09-11 other-length", duration_ms: 95000, file_task_status: 1, items: said }] });
    const r = play("import-sources", "transcribe.mjs", "transcribe", { writes: ["transcribed"] });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.note).toMatch(/^1 transcribed \(1 plaud\), 2 wait for the next run/);
    const call = records().find(s => s.title === "2024 09 09 call");
    expect(call).toMatchObject({ state: "texted", transcriber: "plaud", speakers: 2 });
    expect(readFileSync(join(memory, call.text), "utf8")).toContain("[00:00] Speaker 1: Bonjour.\n[00:01] Speaker 2: Bonjour, ça va ? Oui.");
    // Two recordings of the account with the same name and length, or one of another length: not this file's.
    expect(records().filter(s => s.title.startsWith("2024 09 1")).map(s => s.state)).toEqual(["archived", "archived"]);
    spawnSync("rm", ["-f", join(home, ".plaud-fake.json")]);
  });

  it("follow-sources: what is new in the Plaud account and in the sessions of Claude Code becomes notes of the inbox, once", () => {
    const state = () => json(join(memory, "state/follow.json")).sources;
    const inbox = (dir: string) => { try { return readdirSync(join(memory, "inbox", dir)).sort(); } catch { return []; } };
    const projects = join(home, "claude-projects");
    const env = { FLOW_CLAUDE_PROJECTS: projects };
    // Started by the hour before anyone chose: only the inbox is followed, nothing is read elsewhere.
    put(join(home, ".plaud-fake.json"), { recordings: [
      { file_id: "f_walk", name: "Walk: with/Claire", duration_ms: 125000, created_at_ms: Date.parse("2024-06-01T10:00:00"), file_task_status: 1, items: [{ start_time: 0, end_time: 900, content: "Bonjour Claire.", speaker: "Speaker 1" }, { start_time: 1000, end_time: 1500, content: "Bonjour.", speaker: "Claire", original_speaker: "Speaker 2" }] },
      { file_id: "f_old", name: "2023-11-20 09:15:00 No state", duration_ms: 61000, created_at_ms: Date.parse("2024-05-01T10:00:00"), items: [{ start_time: 0, end_time: 900, content: "Un mot.", speaker: "Speaker 1" }] },
      { file_id: "f_busy", name: "Not ready", duration_ms: 60000, created_at_ms: Date.parse("2024-06-02T10:00:00"), file_task_status: 0 },
      { file_id: "f_mute", name: "Silence", duration_ms: 60000, created_at_ms: Date.parse("2024-06-03T10:00:00"), file_task_status: 1, items: [] }] });
    const at = (day: string, hour: string) => `${day}T${hour}:00.000`;
    const say = (type: string, content: unknown, time: string, more = {}) => JSON.stringify({ type, timestamp: new Date(time).toISOString(), cwd: "/Users/someone/code/garden", sessionId: "s1", message: { role: type, content }, ...more });
    const typed = "I want the plan of the garden to show the beds by season, and the path to the well. ".repeat(3);
    put(join(projects, "-Users-someone-code-garden/0a1b2c3d-session.jsonl"), [
      say("user", typed, at("2025-02-03", "10:00")),
      say("assistant", [{ type: "thinking", thinking: "hidden" }, { type: "text", text: "Here is the plan." }, { type: "tool_use", name: "Bash", input: { command: "ls" } }], at("2025-02-03", "10:01")),
      say("user", [{ type: "tool_result", content: "TOOL OUTPUT" }], at("2025-02-03", "10:02")),
      say("user", "<command-name>/clear</command-name>", at("2025-02-03", "10:03")),
      say("user", "a side talk", at("2025-02-03", "10:04"), { isSidechain: true }),
      say("user", "Use the key sk-abcdefghijklmnopqrstuvwx and token=abcdefgh12345678 for the weather.", at("2025-02-03", "10:05")),
      say("user", "ok", at("2025-02-04", "09:00")),
      "not json",
      say("user", "Still going today.", new Date().toISOString()),
    ].join("\n"));
    const first = play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env });
    expect(first.code, first.last + first.err).toBe(0);
    expect(first.note).toMatch(/^0 recordings of Plaud, 0 days of Claude Code sessions.* \(only the inbox is followed\)/);
    expect([state().plaud.on, state()["claude-code"].on, state().inbox.on]).toEqual([false, false, true]);
    expect(inbox("plaud").concat(inbox("claude-code"))).toEqual([]);
    // A person chooses both: the ready recording and the finished day with enough typed become notes.
    // Plaud refuses readings that come too fast: one refused for good is said with Plaud's own words, not the id of the request.
    put(join(home, ".plaud-fake-refusals"), 9);
    const refused = play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env: { ...env, FLOW_PLAUD_WAIT_MS: "1" }, inputs: { sources: ["plaud"] } });
    expect(saidEnOf(state().plaud.problem)).toBe("plaud recordings list failed: [RATE_LIMITED] Rate limit exceeded; retry after 0s.");
    expect(refused.code).toBe(0);
    expect(readFileSync(join(home, ".plaud-fake-refusals"), "utf8")).toBe("4");
    // Refused twice, then answered: the reading waited and went on, nothing is lost.
    put(join(home, ".plaud-fake-refusals"), 2);
    const chosen = play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env: { ...env, FLOW_PLAUD_WAIT_MS: "1" }, inputs: { sources: ["plaud", "claude-code"] } });
    expect(readFileSync(join(home, ".plaud-fake-refusals"), "utf8")).toBe("0");
    expect(chosen.code, chosen.last + chosen.err).toBe(0);
    expect(chosen.note).toMatch(/^2 recordings of Plaud, 1 days of Claude Code sessions, the inbox changed; the import was not asked for, it will be at the next look: /);
    expect(json(join(memory, "state/follow.json")).owed).toBe(true);
    // A recording Plaud gives no state to has its transcript: it is taken, at the day its name says it was made; one with another state waits.
    expect(inbox("plaud")).toEqual([expect.stringMatching(/^2023-11-20 2023-11-20 09 15 00 No state [0-9a-f]{6}\.md$/), expect.stringMatching(/^Walk with Claire [0-9a-f]{6}\.md$/)]);
    const walk = readFileSync(join(memory, "inbox/plaud", inbox("plaud")[1]), "utf8");
    // No day in its name: the day it reached the account, kept as unsure (the date of the file, no day in its name).
    expect(statSync(join(memory, "inbox/plaud", inbox("plaud")[1])).mtime.toISOString().slice(0, 10)).toBe("2024-06-01");
    expect(walk).toContain("# Walk: with/Claire\n\nA recording whose day is not known (it reached the Plaud account on 2024-06-01), 2 min, 2 voices, put into words by Plaud.\n\nVoices named in Plaud: Claire (Speaker 2).\n\n[00:00] Speaker 1: Bonjour Claire.\n[00:01] Claire: Bonjour.");
    // A voice alone keeps the label Plaud gives it.
    expect(readFileSync(join(memory, "inbox/plaud", inbox("plaud")[0]), "utf8")).toContain("[00:00] Speaker 1: Un mot.");
    expect(inbox("claude-code")).toEqual(["2025-02-03 garden 0a1b2c3d.md"]);
    const session = readFileSync(join(memory, "inbox/claude-code/2025-02-03 garden 0a1b2c3d.md"), "utf8");
    expect(session).toContain("**Me:** I want the plan of the garden");
    expect(session).toContain("**Claude:** Here is the plan.");
    expect(session).toContain("Use the key [secret] and token=[secret] for the weather.");
    for (const never of ["hidden", "TOOL OUTPUT", "command-name", "a side talk", "sk-abc", "abcdefgh12345678", "Still going today"]) expect(session, never).not.toContain(never);
    expect(state().plaud).toMatchObject({ on: true, kept: 2, waiting: 1 });
    expect(state()["claude-code"]).toMatchObject({ on: true, waiting: 0 });
    // The next hour, with nothing chosen again: the choice is kept, nothing is written twice, nothing is announced.
    const again = play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env });
    // The event could not be said (no server here): the arrival stays owed, and this look asks again.
    expect(again.note).toMatch(/^0 recordings of Plaud, 0 days of Claude Code sessions; the import was not asked for, it will be at the next look: /);
    expect(json(join(memory, "state/follow.json")).owed).toBe(true);
    expect([inbox("plaud").length, inbox("claude-code").length]).toEqual([2, 1]);
    // A file dropped in the inbox is an arrival; Plaud signed out is said, and the rest goes on.
    put(join(memory, "inbox/a note of the day.md"), "A thought.");
    spawnSync("rm", ["-f", join(home, ".plaud-fake.json")]);
    const dropped = play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env });
    expect(dropped.note).toMatch(/^0 recordings of Plaud, 0 days of Claude Code sessions, the inbox changed; the import was not asked for, it will be at the next look: .*; plaud: Plaud is not connected \(plaud login\)$/);
    // The page of the memory shows them: the look itself wrote its document again.
    const view = json(join(home, ".local/share/alta/spaces/default/charts/memory-wiki/memory/state.json"));
    expect(checkMemory(view)).toEqual([]);
    expect(view.followed.map((f: any) => [f.id, f.on, f.problem?.en])).toEqual([["plaud", true, "Plaud is not connected (plaud login)"], ["claude-code", true, undefined], ["inbox", true, undefined]]);
    spawnSync("rm", ["-rf", join(memory, "inbox/plaud"), join(memory, "inbox/claude-code"), join(memory, "inbox/a note of the day.md"), join(memory, "state/follow.json")]);
  });

  it("hear-voices: who speaks is what the sound says, passage by passage, whatever the label; what was read before is put right", () => {
    const base = memory, voiceHome = join(home, ".local/share/alta/owner-voice");
    memory = join(home, "Voices");
    try {
      const hear = () => play("hear-voices", "hear.mjs", "hear", { writes: ["heard"], env: { FLOW_PLAUD_WAIT_MS: "1" } });
      const said = "I decide to keep the garden for the spring and to plant the trees along the wall. ".repeat(12).trim();
      put(join(home, ".plaud-fake.json"), { recordings: [
        { file_id: "f_two", name: "2024-06-01 Two", duration_ms: 60000, file_task_status: 1, sound: "sound", items: [
          { start_time: 0, end_time: 5000, content: "I will write the book.", speaker: "Ada", original_speaker: "Speaker 1" },
          { start_time: 5000, end_time: 9000, content: "My project is the boat.", speaker: "Ada", original_speaker: "Speaker 1" },
          { start_time: 9000, end_time: 12000, content: "Maybe the sea.", speaker: "Speaker 2" }] },
        { file_id: "f_long", name: "2024-06-02 Long", duration_ms: 90000, file_task_status: 1, sound: "sound", items: [{ start_time: 0, end_time: 80000, content: said, speaker: "Ada", original_speaker: "Speaker 1" }] },
        { file_id: "f_gone", name: "2024-06-03 No sound", duration_ms: 9000, file_task_status: 1, items: [{ start_time: 0, end_time: 8000, content: "A word.", speaker: "Speaker 1" }] }] });
      expect(play("follow-sources", "follow.mjs", "follow", { writes: ["followed"], env: { FLOW_CLAUDE_PROJECTS: join(home, "none") }, inputs: { sources: ["plaud"] as never } }).note).toMatch(/^3 recordings of Plaud/);
      expect(play("import-sources", "archive.mjs", "archive", { writes: ["archive"] }).code).toBe(0);
      put(join(memory, "state/voices.json"), { "*": { owner: ["Ada"] } });
      // Without a voice recorded, nothing is listened to and nothing waits.
      const none = hear();
      expect(none.note).toBe("The owner's voice is not recorded yet: nothing to listen for");
      expect(json(join(none.out.heard, "heard.json"))).toMatchObject({ heard: 0, why: "no-voice" });
      // Nor without the module.
      const bare = play("hear-voices", "hear.mjs", "hear", { writes: ["heard"], env: { PATH: "/usr/bin:/bin" } });
      expect(bare.note).toBe("The module owner-voice is not installed: nothing is listened to");
      expect(json(join(bare.out.heard, "heard.json"))).toMatchObject({ heard: 0, why: "no-module" });
      expect(existsSync(join(memory, "state/hearing.json"))).toBe(false);
      const two = records().find(r => r.title.includes("Two")), long = records().find(r => r.title.includes("Long"));
      // What a first reading kept, when only the label said who speaks.
      const claim = (id: string, text: string, more = {}) => ({ id, source: two.id, at: "00:00", text, kind: "decision", speaker: "owner", voice: "Ada", basis: "stated", quote: text, review: "none", ...more });
      put(join(memory, "state/claims", `${two.id}.json`), { schema: "memory-wiki.claims/1", source: two.id, claims: [claim("a", "I will write the book."), claim("b", "My project is the boat."), claim("c", "the book. My project"), claim("d", "My project is the boat.", { review: "confirmed" })] });
      put(join(memory, "state/extractions", `${two.id}.json`), { schema: "memory-wiki.extraction/1", id: two.id, summary: "s", mentions: [{ name: "Boat", kind: "project", said: "a boat", quote: "My project is the boat.", speaker: "owner", voice: "Ada", whose: "owner" }] });
      put(join(voiceHome, "state.json"), { state: "learning", takes: 1, seconds: 20, recordings: 0, at: "2026-01-01T00:00:00Z" });
      // One take of the microphone: the recording where the owner named their voice completes it; still not enough.
      expect(hear().note).toMatch(/^The voice is not known well enough yet: another take of the microphone is needed; the voiceprint learnt from 1 recordings; 3 wait/);
      expect(json(join(memory, "state/hearing.json")).learnt).toEqual({ [long.id]: { kept: true } });
      put(join(voiceHome, "state.json"), { ...json(join(voiceHome, "state.json")), state: "ready", takes: 2 });
      // About to be listened to: not read yet.
      expect(play("import-sources", "lots.mjs", "lots", { writes: ["lots"] }).note).toMatch(/^0 lots, 0 sources; 3 wait to be listened to$/);
      // Plaud signed out: said, nothing is written, and the import waits for nothing.
      const account = readFileSync(join(home, ".plaud-fake.json"), "utf8");
      rmSync(join(home, ".plaud-fake.json"));
      expect(hear().note).toMatch(/^0 recordings listened to.*3 wait for the next run; Plaud is not connected/);
      expect(play("import-sources", "lots.mjs", "lots", { writes: ["lots"] }).note).toMatch(/^1 lots, 3 sources$/);
      put(join(home, ".plaud-fake.json"), account);
      put(join(home, ".owner-voice-fake.json"), { 0: "owner", 1: "other" });
      const r = hear();
      expect(r.code, r.last + r.err).toBe(0);
      expect(r.note).toMatch(/^2 recordings listened to, the owner speaks in 2; 1 could not be listened to; 3 attributions put right; the import was not asked for/);
      const file = json(join(memory, "state/heard", `${two.id}.json`));
      expect(file.lines).toEqual([{ at: "00:00", runs: [["owner", 23], ["other", 23]] }, { at: "00:09", runs: [["unsure", 14]] }]);
      expect(JSON.stringify(file)).not.toContain("book");
      const kept = json(join(memory, "state/claims", `${two.id}.json`)).claims;
      expect(kept.map((c: any) => [c.id, c.speaker])).toEqual([["a", "owner"], ["b", "unknown"], ["c", "unknown"], ["d", "owner"]]);
      expect(json(join(memory, "state/extractions", `${two.id}.json`)).mentions[0]).toMatchObject({ speaker: "unknown", whose: "unknown" });
      expect(json(join(memory, "state/heard", `${records().find(x => x.title.includes("No sound")).id}.json`))).toMatchObject({ why: "Plaud gives no sound of this recording" });
      // No sound is left, and nothing waits any more.
      expect(readdirSync(r.out.heard)).toEqual(["heard.json"]);
      expect(hear().note).toMatch(/^0 recordings listened to, the owner speaks in 0; the import was not asked for/);
      expect(play("import-sources", "lots.mjs", "lots", { writes: ["lots"] }).note).toMatch(/^1 lots, 3 sources$/);
      // Refused as another voice while the voiceprint held less: tried again, once, and then only when it has grown.
      const learnt = (known: number) => put(join(memory, "state/hearing.json"), { ...json(join(memory, "state/hearing.json")), learnt: { [long.id]: { kept: false, why: "voices", known } } });
      learnt(1);
      expect(hear().note).not.toMatch(/learnt from/);
      learnt(0);
      expect(hear().note).toMatch(/the voiceprint learnt from 1 recordings/);
    } finally { memory = base; rmSync(voiceHome, { recursive: true, force: true }); rmSync(join(home, ".plaud-fake.json"), { force: true }); }
  });

  it.skipIf(!FFMPEG)("compare-transcripts: each engine writes one text a sample, and says why when it cannot", async () => {
    const sample = join(home, "drop3/2024-07-01 talk.mp4"), given = join(home, "given/2024-07-01 talk.txt");
    put(given, "Speaker 1: Yes.\nSpeaker 2: No.");
    const local = play("compare-transcripts", "samples.mjs", "local", { writes: ["local"], reads: { samples: [sample] } });
    expect(local.code, local.last + local.err).toBe(0);
    expect(local.note).toMatch(/^local: 0 of 1 samples transcribed \(the voice model is not there/);
    expect(readFileSync(join(local.out.local, "2024-07-01 talk.md"), "utf8")).toMatch(/^\(not transcribed: the voice model is not there/);
    mkdirSync(join(home, "models"), { recursive: true });
    writeFileSync(join(home, "models/model.bin"), "m");
    const heardLocal = play("compare-transcripts", "samples.mjs", "local", { writes: ["local"], reads: { samples: [sample] }, env: { FLOW_WHISPER_MODEL: join(home, "models/model.bin") } });
    expect(heardLocal.note).toBe("local: 1 of 1 samples transcribed");
    expect(readFileSync(join(heardLocal.out.local, "2024-07-01 talk.md"), "utf8")).toBe("[00:00] Bonjour\n[00:00] !\n");
    const cloud = await playLive("compare-transcripts", "samples.mjs", "elevenlabs", { writes: ["elevenlabs"], reads: { samples: [sample] }, env: { ELEVENLABS_API_KEY: "k", FLOW_ELEVENLABS_URL: `http://127.0.0.1:${port}` } });
    expect(cloud.note).toBe("elevenlabs: 1 of 1 samples transcribed");
    const noPlaud = play("compare-transcripts", "samples.mjs", "plaud", { writes: ["plaud"], reads: { samples: [sample] } });
    expect(noPlaud.note).toBe("plaud: 0 of 1 samples transcribed (Plaud is not connected (plaud login))");
    put(join(home, ".plaud-fake.json"), { recordings: [{ file_id: "f_talk", name: "2024-07-01 talk", duration_ms: 1000, file_task_status: 1, items: [{ start_time: 0, end_time: 800, content: "Oui.", speaker: "Speaker 1" }] }] });
    const viaPlaud = play("compare-transcripts", "samples.mjs", "plaud", { writes: ["plaud"], reads: { samples: [sample] } });
    expect(viaPlaud.note).toBe("plaud: 1 of 1 samples transcribed");
    expect(readFileSync(join(viaPlaud.out.plaud, "2024-07-01 talk.md"), "utf8")).toBe("[00:00] Speaker 1: Oui.\n");
    const g = play("compare-transcripts", "samples.mjs", "given", { writes: ["given"], reads: { samples: [sample], transcripts: [given] } });
    expect(g.note).toBe("given: 1 of 1 samples transcribed");
    expect(json(join(g.out.given, "results.json")).results).toEqual([{ sample: "2024-07-01 talk", ok: true, characters: 30, voices: 0, seconds: expect.any(Number) }]);
  });
});

describe("the owner's word: a claim kept is confirmed, a claim left is refuted, and the measure counts them", () => {
  const stepOf = (home: string, work: string, file: string, id: string, io: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, string> }) => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, n)]));
    const r = spawnSync(process.execPath, [join(MODULE, "flows/check-claims/scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000,
      input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0003", flow: { id: "check-claims", version: "0.1.0" }, step: id, round: 1, inputs: { daily: "none", ...io.inputs }, reads: io.reads ?? {}, writes, comments: [], dir: work }),
      env: { PATH: process.env.PATH ?? "", HOME: home, LANG: "C", FLOW_MEMORY_HOME: join(home, "Alta Memory") } });
    const last = r.stdout.trim().split("\n").pop() ?? "";
    const note = noteOf(last);
    return { code: r.status, note, last: last + r.stderr, out: writes };
  };
  it("shows the owner's decisions first, writes the owner's word once, and counts by group", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-memory-check-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    mkdirSync(work, { recursive: true });
    put(join(memory, "raw/note/2024/note-aaaa.md"), "# A walk\n");
    put(join(memory, "raw/note/2024/note-aaaa.json"), { schema: "memory-wiki.source/1", id: "note-aaaa", kind: "note", title: "A walk", created: "2024-06-01", dated: "source", text: "raw/note/2024/note-aaaa.md", chars: 9, state: "extracted" });
    const reader = { model: "model-one", brief: "extract/2" };
    const claim = (id: string, more: Record<string, unknown>) => ({ id, source: "note-aaaa", at: "2024-06-02T00:00:00.000Z", text: `Claim ${id}.`, kind: "fact", speaker: "unknown", basis: "stated", quote: `words of ${id}`, reader, review: "none", ...more });
    const file = join(memory, "state/claims/note-aaaa.json");
    put(file, { schema: "memory-wiki.claims/1", source: "note-aaaa", claims: [
      claim("a1", {}),
      claim("b2", { review: "disputed", reviews: [{ by: "model-two", verdict: "disputed", why: "not-said" }] }),
      claim("c3", { kind: "decision", speaker: "owner" }),
      claim("d4", { review: "agreed", reviews: [{ by: "model-two", verdict: "agreed" }] }),
      claim("e5", { kind: "idea", speaker: "assistant", basis: "interpreted", quote: undefined }),
    ] });

    const sample = stepOf(home, work, "sample.mjs", "sample", { writes: ["shown"], inputs: { count: "c10", language: "en" } });
    expect(sample.code, sample.last).toBe(0);
    // What the engine reads before it asks the owner: it refuses a list with any other key.
    expect(itemsProblems(JSON.parse(readFileSync(join(sample.out.shown, "items.json"), "utf8")))).toEqual([]);
    const claims = JSON.parse(readFileSync(join(sample.out.shown, "claims.json"), "utf8"));
    const items = JSON.parse(readFileSync(join(sample.out.shown, "items.json"), "utf8")).items.map((i: { id: string }) => ({ ...i, ...claims[i.id] })) as { id: string; claim: string; file: string }[];
    expect(items.map(i => i.claim)).toEqual(["c3", "b2", "a1", "d4", "e5"]);
    const page = (c: string) => readFileSync(join(sample.out.shown, items.find(i => i.claim === c)!.file), "utf8");
    expect(page("c3")).toContain("Attributed to the owner");
    expect(page("c3")).toContain("> words of c3");
    expect(page("b2")).toContain("disputes it");
    expect(page("e5")).toContain("Understood by an AI");
    for (const i of items) expect(i.id).toMatch(/^[a-z][a-z0-9-]{0,31}$/);

    // No answer: nothing changes.
    const none = stepOf(home, work, "settle.mjs", "settle", { reads: { shown: sample.out.shown, answers: join(work, "nowhere") }, writes: ["measure"] });
    expect(none.code).not.toBe(0);
    expect(JSON.parse(readFileSync(file, "utf8")).claims.every((c: { review: string }) => c.review !== "confirmed" && c.review !== "refuted")).toBe(true);

    const yes = new Set(["c3", "d4", "a1"]);
    put(join(work, "answers/picked.json"), { picked: items.filter(i => yes.has(i.claim)).map(i => ({ id: i.id })), left: [] });
    const settle = stepOf(home, work, "settle.mjs", "settle", { reads: { shown: sample.out.shown, answers: join(work, "answers") }, writes: ["measure"] });
    expect(settle.code, settle.last).toBe(0);
    expect(settle.note).toContain("3 claims confirmed, 2 refuted");
    const after = Object.fromEntries((JSON.parse(readFileSync(file, "utf8")).claims as { id: string; review: string; reviews: { by: string }[] }[]).map(c => [c.id, c]));
    expect(after.c3.review).toBe("confirmed");
    expect(after.b2.review).toBe("refuted");
    expect(after.e5.review).toBe("refuted");
    expect(after.b2.reviews.map(r => r.by)).toEqual(["model-two", "owner"]);
    const measure = JSON.parse(readFileSync(join(memory, "state/measure.json"), "utf8"));
    expect(measure.schema).toBe("memory-wiki.measure/1");
    expect(measure.all).toEqual({ asked: 5, right: 3 });
    expect(measure.owner).toEqual({ asked: 1, right: 1 });
    expect(measure.agreed).toEqual({ asked: 1, right: 1 });
    expect(measure.disputed).toEqual({ asked: 1, right: 0 });
    expect(measure.unreviewed).toEqual({ asked: 3, right: 2 });
    expect(measure.interpreted).toEqual({ asked: 1, right: 0 });
    expect(JSON.stringify(measure)).not.toContain("Claim");

    // A claim settled is not shown again, and a second answer does not change the first.
    const again = stepOf(home, work, "sample.mjs", "sample", { writes: ["shown2"] });
    expect(again.code).not.toBe(0);
    put(join(work, "answers/picked.json"), { picked: [], left: [] });
    stepOf(home, work, "settle.mjs", "settle", { reads: { shown: sample.out.shown, answers: join(work, "answers") }, writes: ["measure"] });
    expect(JSON.parse(readFileSync(join(memory, "state/measure.json"), "utf8")).all).toEqual({ asked: 5, right: 3 });
  });
});

describe("the subjects that moved: older sources that name them are read again, and nothing kept is lost", () => {
  const stepOf = (home: string, work: string, flow: string, file: string, id: string, io: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, string> }) => {
    const writes = Object.fromEntries(io.writes.map(n => [n, join(work, `${id}-${n}`)]));
    const r = spawnSync(process.execPath, [join(MODULE, "flows", flow, "scripts", file)], { encoding: "utf8", cwd: work, timeout: 30_000,
      input: JSON.stringify({ schema: "alta.flow-step/0.1", run: "run-test-0004", flow: { id: flow, version: "0.1.0" }, step: id, round: 1, inputs: { daily: "none", ...io.inputs }, reads: io.reads ?? {}, writes, comments: [], dir: work }),
      env: { PATH: process.env.PATH ?? "", HOME: home, LANG: "C", FLOW_MEMORY_HOME: join(home, "Alta Memory") } });
    const last = r.stdout.trim().split("\n").pop() ?? "";
    const note = noteOf(last);
    return { code: r.status, note, last: last + r.stderr, out: writes };
  };
  it("pick marks them once, lots names the subject, gather adds to what was kept, the second reading takes the added claims only", async () => {
    // @ts-expect-error a script of the chart, plain JavaScript
    const { keptClaims, turnsOf } = await import("../modules/memory-wiki/flows/import-sources/scripts/lib.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-memory-reread-")), memory = join(home, "Alta Memory"), work = join(home, "work");
    const put = (p: string, v: unknown) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, typeof v === "string" ? v : JSON.stringify(v)); };
    const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
    mkdirSync(work, { recursive: true });
    const long = "2020-01-01T00:00:00.000Z", today = new Date().toISOString();
    const source = (id: string, year: string, text: string, extracted: string, mentions: unknown[]) => {
      put(join(memory, `raw/note/${year}/${id}.md`), text);
      put(join(memory, `raw/note/${year}/${id}.json`), { schema: "memory-wiki.source/1", id, kind: "note", title: id, created: `${year}-06-01`, dated: "source", text: `raw/note/${year}/${id}.md`, chars: text.length, state: "extracted", extracted });
      put(join(memory, `state/extractions/${id}.json`), { schema: "memory-wiki.extraction/1", id, summary: `About ${id}.`, mentions, at: extracted });
    };
    const old = "# A call\n\n[00:00] Speaker 1: Marc read the chapter.\n[00:05] Speaker 2: We move the Atlas launch to May.\n[00:09] Speaker 1: Atlas needs a new name too.\n";
    source("note-old1", "2023", old, long, [{ name: "Marc", kind: "person", said: "Read the chapter." }]);
    source("note-old2", "2023", "# Another\n\nNothing of that subject here.\n", long, []);
    source("note-new1", "2026", "# Today\n\nAtlas ships this week.\n", today, [{ name: "Atlas", kind: "project", said: "Ships this week." }]);
    put(join(memory, "state/entities.json"), { schema: "memory-wiki.entities/1", entities: { "project-atlas": { id: "project-atlas", kind: "project", title: "Atlas", about: "", names: ["atlas"] } } });
    const first = keptClaims("note-old1", turnsOf(old), [{ text: "Marc read the chapter.", kind: "event", speaker: "unknown", basis: "stated", quote: "Marc read the chapter" }], { model: "first model-1", brief: "extract/2" });
    put(join(memory, "state/claims/note-old1.json"), { schema: "memory-wiki.claims/1", source: "note-old1", reader: { model: "first model-1", brief: "extract/2" },
      claims: [{ ...first[0], review: "confirmed", reviews: [{ by: "Second Model 2", verdict: "agreed" }, { by: "owner", verdict: "confirmed" }] }], reviews: [{ model: "Second Model 2", brief: "review/1", at: long }] });

    // A memory whose owner never chose how much is read, or stopped it: the night marks nothing to read again and the
    // import packs no lot, whatever started them. The same memory after the choice reads.
    put(join(memory, "raw/note/2026/note-wait.md"), "# Waiting\n\nA note not read yet.\n");
    put(join(memory, "raw/note/2026/note-wait.json"), { schema: "memory-wiki.source/1", id: "note-wait", kind: "note", title: "note-wait", created: "2026-06-02", dated: "source", text: "raw/note/2026/note-wait.md", chars: 36, state: "texted" });
    const lotsOf = (dir: string) => existsSync(dir) ? readdirSync(dir).filter(f => f.startsWith("lot-")).length : 0;
    for (const inputs of [{ daily: "" }, { daily: "stop" }, { daily: "" }]) {
      const still = stepOf(home, work, "reread-topics", "pick.mjs", "pick", { writes: ["picked"], inputs });
      expect(still.code, still.last).toBe(0);
      expect(json(join(memory, "raw/note/2023/note-old1.json")).reread).toBeUndefined();
      const none = stepOf(home, work, "import-sources", "lots.mjs", "lots", { writes: ["lots"], inputs });
      expect(none.code, none.last).toBe(0);
      expect(lotsOf(join(work, "lots-lots"))).toBe(0);
      expect(none.note).toMatch(/^0 lots, 0 sources; \d+ wait for the owner to choose how much is read in a day \(reading is stopped\)$/);
      expect(still.note).toMatch(/^nothing is read: reading is stopped/);
      expect(json(join(memory, "raw/note/2026/note-wait.json")).state).toBe("texted");
      // The rest of the import asks no agent either: no names to group (a name already read, not yet a page, stays
      // unplaced), no page to write, though one is due.
      const before = json(join(memory, "state/entities.json"));
      const g = stepOf(home, work, "import-sources", "gather.mjs", "gather", { writes: ["mentions"], reads: { lots: join(work, "lots-lots"), extracted: {} }, inputs });
      expect(g.code, g.last).toBe(0);
      expect(json(join(work, "gather-mentions/all-names.json")).names.length).toBeGreaterThan(0);
      expect(json(join(work, "gather-mentions/items.json")).items).toEqual([]);
      const c = stepOf(home, work, "import-sources", "check.mjs", "check", { writes: ["pages"], reads: { mentions: join(work, "gather-mentions"), resolved: {} }, inputs });
      expect(c.code, c.last).toBe(0);
      expect(json(join(work, "check-pages/items.json")).items).toEqual([]);
      expect(json(join(memory, "state/entities.json"))).toEqual(before);
    }
    expect(json(join(memory, "state/settings.json")).daily).toBe("stop");
    rmSync(join(memory, "raw/note/2026/note-wait.md")); rmSync(join(memory, "raw/note/2026/note-wait.json"));

    const pick = stepOf(home, work, "reread-topics", "pick.mjs", "pick", { writes: ["picked"] });
    expect(pick.code, pick.last).toBe(0);
    expect(pick.note).toMatch(/^1 subjects moved, 1 older sources to read again for 1 of them; the import was not asked for/);
    const rec = () => json(join(memory, "raw/note/2023/note-old1.json"));
    expect([rec().state, rec().reread.for]).toEqual(["texted", ["Atlas"]]);
    expect(json(join(memory, "raw/note/2023/note-old2.json")).state).toBe("extracted");
    expect(json(join(memory, "state/reread.json")).done).toEqual({ "project-atlas": ["note-old1"] });
    // What was kept of the source is still there while it waits.
    expect(json(join(memory, "state/extractions/note-old1.json")).mentions).toHaveLength(1);

    const lots = stepOf(home, work, "import-sources", "lots.mjs", "lots", { writes: ["lots"] });
    expect(lots.code, lots.last).toBe(0);
    expect(json(join(lots.out.lots, "lot-001/lot.json")).sources.map((x: any) => [x.id, x.focus])).toEqual([["note-old1", ["Atlas"]]]);
    expect(json(join(lots.out.lots, "lot-001/lot.json")).sources[0].kept).toEqual(["Marc read the chapter."]);

    put(join(work, "agent/lot-001/extract.json"), { reader: { model: "first model-1" }, sources: [{ id: "note-old1", summary: "Another summary.", mentions: [
      { name: "Marc", kind: "person", said: "He read the chapter, said otherwise." },
      { name: "Atlas", kind: "project", said: "The launch moves to May.", quote: "We move the Atlas launch to May" },
      { name: "Naming", kind: "idea", said: "Another subject, not asked for." }],
      claims: [{ text: "Marc read the chapter, said otherwise.", kind: "event", speaker: "unknown", basis: "stated", quote: "Marc read the chapter" },
        // About the subject, but the words are inside a quote already kept: said again, left out.
        { text: "Marc read it.", kind: "event", speaker: "unknown", basis: "stated", quote: "read the chapter", about: "Atlas" },
        // Not marked as about the subject: left out.
        { text: "Atlas needs a new name.", kind: "belief", speaker: "unknown", basis: "stated", quote: "Atlas needs a new name too" },
        // About the subject, with no words of the source: left out.
        { text: "Atlas is late.", kind: "belief", speaker: "assistant", basis: "interpreted", about: "Atlas" },
        { text: "The Atlas launch moves to May.", kind: "decision", speaker: "unknown", basis: "stated", quote: "We move the Atlas launch to May", about: "atlas" }] }] });
    const gather = stepOf(home, work, "import-sources", "gather.mjs", "gather", { writes: ["mentions"], reads: { lots: lots.out.lots, extracted: { "lot-001": join(work, "agent/lot-001") } } });
    expect(gather.code, gather.last).toBe(0);
    expect(gather.note).toMatch(/^1 sources read, 1 claims kept with their origin/);
    const x = json(join(memory, "state/extractions/note-old1.json"));
    expect(x.summary).toBe("About note-old1.");
    expect(x.mentions.map((m: any) => [m.name, m.said])).toEqual([["Marc", "Read the chapter."], ["Atlas", "The launch moves to May."]]);
    const claims = json(join(memory, "state/claims/note-old1.json"));
    expect(claims.claims.map((c: any) => [c.text, c.review, c.found ?? ""])).toEqual([["Marc read the chapter.", "confirmed", ""], ["The Atlas launch moves to May.", "none", "reread"]]);
    expect(claims.reviews).toHaveLength(1);
    expect(rec().state).toBe("extracted");

    // The second reading takes the source again, for the added claim only.
    const again = stepOf(home, work, "review-claims", "pick.mjs", "review", { writes: ["lots"] });
    expect(again.code, again.last).toBe(0);
    expect(json(join(again.out.lots, "lot-001/note-old1.claims.json")).claims.map((c: any) => c.text)).toEqual(["The Atlas launch moves to May."]);

    // Marked once for a subject, and a source read again does not make a subject move.
    const second = stepOf(home, work, "reread-topics", "pick.mjs", "pick2", { writes: ["picked"] });
    expect(second.note).toMatch(/^0 subjects moved, 0 older sources/);

    // The source went on (a conversation exported again) and is read whole: what was kept stays with the owner's word
    // and its fact, the same words add nothing, the new ones are added.
    const file = join(memory, "state/claims/note-old1.json"), held = json(file), fact = { page: "projects/atlas", id: "7", text: "x", kind: "event", provenance: "p" };
    put(file, { ...held, claims: [{ ...held.claims[0], fact }, held.claims[1]] });
    put(join(memory, "raw/note/2023/note-old1.md"), `${old}[00:20] Speaker 1: The boat is sold.\n`);
    const { reread: _r, ...grown } = rec();
    put(join(memory, "raw/note/2023/note-old1.json"), { ...grown, state: "texted" });
    const more = stepOf(home, work, "import-sources", "lots.mjs", "lots2", { writes: ["lots"] });
    put(join(work, "agent2/lot-001/extract.json"), { reader: { model: "first model-1" }, sources: [{ id: "note-old1", summary: "The chapter, and the boat.", mentions: [{ name: "Boat", kind: "project", said: "It is sold.", quote: "The boat is sold" }],
      claims: [{ text: "The chapter was read by Marc.", kind: "event", speaker: "unknown", basis: "stated", quote: "Marc read the chapter" }, { text: "The boat is sold.", kind: "event", speaker: "unknown", basis: "stated", quote: "The boat is sold" }] }] });
    const went = stepOf(home, work, "import-sources", "gather.mjs", "gather2", { writes: ["mentions"], reads: { lots: more.out.lots, extracted: { "lot-001": join(work, "agent2/lot-001") } } });
    expect(went.code, went.last).toBe(0);
    expect(json(file).claims.map((c: any) => [c.text, c.review, c.fact?.id ?? ""])).toEqual([["Marc read the chapter.", "confirmed", "7"], ["The Atlas launch moves to May.", "none", ""], ["The boat is sold.", "none", ""]]);
    const whole = json(join(memory, "state/extractions/note-old1.json"));
    expect([whole.summary, whole.mentions.map((m: any) => m.name)]).toEqual(["The chapter, and the boat.", ["Marc", "Atlas", "Boat"]]);
    rmSync(home, { recursive: true, force: true });
  });
});
