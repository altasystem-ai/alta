// The chart video-editor (modules/video-editor): the video editor member of a space. Its lint, its install plan with
// each mission on and off, its guard rails (the agent writes values, never code; every video waits for the owner's
// review before it is delivered and announced), the validators of the cut list and of the templates, and its scripts
// run for real as the engine runs them, in a temporary home: synthetic rushes made with ffmpeg, the fake whisper-cli of
// tests/fakes, a real render checked with ffprobe, and the event said to a fake server of the machine.
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import "../core/os/extension";
import { installPlan } from "../core/charts/plan";
import { riskOf } from "../core/charts/risk";
import { checkFlow, type Flow } from "../core/flows/flow";
import { TOOLS } from "../core/runtimes/tools";
import { readChartFolder } from "../packages/sdk/src/node";
// @ts-expect-error a script of the chart, plain JavaScript
import { assOf, captionsOf, cutProblems, renderArgs } from "../modules/video-editor/flows/from-rushes/scripts/cut.mjs";
// @ts-expect-error a script of the chart, plain JavaScript
import { motionArgs, motionTotal, templateProblems, valuesProblems, wrapText } from "../modules/video-editor/flows/motion/scripts/motion.mjs";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const MODULE = join(ROOT, "modules/video-editor");
const chart = () => chartAt(join(MODULE, "chart.json")) as Chart & Record<string, any>;
const flowOf = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8")) as Flow;
const FLOWS = ["index-rushes", "from-rushes", "motion"];
const TEMPLATES = join(MODULE, "flows/motion/templates");
const template = (id: string) => JSON.parse(readFileSync(join(TEMPLATES, `${id}.json`), "utf8"));

describe("the chart passes alta lint --strict", () => {
  it("no error and no warning, with its files", () => {
    const problems = chartProblems(chart(), { files: readChartFolder(MODULE), folder: "video-editor" } as never);
    expect(problems.map(p => `${p.level ?? "error"} ${p.rule} ${p.field}: ${p.msg}`)).toEqual([]);
  });
  it("every flow passes, with its files and the chart's agent", () => {
    for (const id of FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      const flow = flowOf(id);
      expect(flow.id, id).toBe(id);
      expect(flow.chart, id).toBe("video-editor");
      expect(checkFlow(flow, { files, agents: ["editor"] }), id).toEqual([]);
    }
  });
  it("alta lint --strict modules/video-editor: no error, no warning", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "lint", "--strict", "modules/video-editor"], { cwd: ROOT, encoding: "utf8" });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/0 errors, 0 warnings/);
  });
  it("each flow carries the same copy of the shared scripts (a flow is copied alone onto the machine)", () => {
    const lib = (f: string, n: string) => readFileSync(join(MODULE, "flows", f, "scripts", n), "utf8");
    for (const f of FLOWS) expect(lib(f, "lib.mjs"), f).toBe(lib("from-rushes", "lib.mjs"));
    for (const n of ["deliver.mjs", "announce.mjs"]) expect(lib("motion", n), n).toBe(lib("from-rushes", n));
  });
});

describe("the chart: a member of a space, its contract with the agent that asks", () => {
  const c = chart();
  it("kind, scope, agent, blocks, kinds, threads and the event", () => {
    expect(c.kind).toBe("agent");
    expect(c.space).toEqual({ scope: "space", requires: ["lead"] });
    expect(c.agents.map((a: any) => [a.id, a.name.en])).toEqual([["editor", "Eden"]]);
    expect(c.knowledge.blocks.map((b: any) => [b.id, b.scope])).toEqual([["rushes", "chart"], ["brand", "chart"]]);
    expect(c.knowledge.writes.map((k: any) => k.kind)).toEqual(["rushes", "video"]);
    const t = c.agents[0].threads;
    expect(t.answer).toEqual([{ role: "lead" }, { chart: "social-media" }]);
    expect(t.open).toBeUndefined();
    expect(t.tasks.map((x: any) => [x.name, x.result])).toEqual([["video", "note"], ["motion", "note"]]);
    const ready = c.events.find((e: any) => e.name === "video.ready");
    expect(ready.needs).toEqual(["file", "duration", "brief", "aiMade"]);
    expect(ready.may).toEqual(expect.arrayContaining(["thread", "document", "captions"]));
  });
  it("a thread with a task starts its flow, the thread's id as input", () => {
    expect(flowOf("from-rushes").on?.[0]).toMatchObject({ event: "thread.opened", when: { task: "video", to: "video-editor/editor" }, inputs: { thread: { from: "thread" } } });
    expect(flowOf("motion").on?.[0]).toMatchObject({ event: "thread.opened", when: { task: "motion", to: "video-editor/editor" }, inputs: { thread: { from: "thread" } } });
    expect(flowOf("index-rushes").on?.[0].schedule).toBe("0 8,12,16,20 * * *");
  });
  it("the tabs: Editing, Rushes, Templates", () => {
    expect(c.extensions["alta.os"].views.map((v: any) => v.title.en)).toEqual(["Editing", "Rushes", "Templates"]);
  });
});

describe("the install plan follows the missions", () => {
  const parts = (values: Record<string, boolean>) => installPlan(chart(), { values, space: "altacross" } as never).install.steps
    .filter((s: any) => s.run?.do === "flow.add").map((s: any) => s.run.args.flow).sort();
  it("by default every flow; each mission off takes its flows away", () => {
    expect(parts({})).toEqual([...FLOWS].sort());
    expect(parts({ "motion-design": false })).toEqual(["from-rushes", "index-rushes"]);
    expect(parts({ "edit-rushes": false })).toEqual(["motion"]);
    expect(parts({ "edit-rushes": false, "motion-design": false })).toEqual([]);
  });
  it("the agent comes before its flows; the consent says what it reads, writes and takes", () => {
    const steps = installPlan(chart(), { space: "altacross" } as never).install.steps;
    const ids = steps.map((s: any) => s.id);
    for (const f of FLOWS) expect(ids.indexOf("part-agent")).toBeLessThan(ids.indexOf(`part-flow-${f}`));
    const consent = steps.find((s: any) => s.id === "consent") as any;
    expect(consent.hint.en).toMatch(/Takes this work: Edit a video from the rushes, Make a motion design video/);
    expect(consent.hint.fr).toMatch(/Monter une vidéo à partir des rushes/);
  });
});

describe("the guard rails, held outside the agent's words", () => {
  const c = chart();
  it("the agent has no tool that reaches the network, runs a command or edits a script", () => {
    const NET = TOOLS.filter((t: any) => t.net).map((t: any) => t.id);
    for (const t of c.agents[0].permissions.tools.allow) { expect(NET, t).not.toContain(t); expect(t).not.toMatch(/^mcp\./); }
    expect(c.agents[0].permissions.tools.deny).toEqual(expect.arrayContaining(["shell.run", "fs.edit", "web.fetch", "web.search", "web.browse", "channel.send"]));
    expect(riskOf(c).reasons.map(r => r.rule)).not.toContain("risk.threads-outward");
  });
  it("every render is a script step; delivery and the event come only after the owner's review, which sends work back to the agent", () => {
    for (const id of ["from-rushes", "motion"]) {
      const flow = flowOf(id);
      const byId = new Map(flow.steps.map(s => [s.id, s]));
      const before = (s: string): string[] => (byId.get(s)?.after ?? []).flatMap(a => [a, ...before(a)]);
      expect(byId.get("render")?.by, id).toBe("script");
      const review = byId.get("review")!;
      expect(review).toMatchObject({ by: "human", ask: "review", verdict: { back: id === "motion" ? "fill" : "cut", max: 3 } });
      expect(review.agreeable).toBeUndefined();
      for (const s of ["deliver", "record", "announce"]) expect(before(s), `${id}/${s}`).toContain("review");
      expect(byId.get("announce")?.by).toBe("script");
      for (const s of flow.steps.filter(x => x.by === "agent")) expect(s.tools ?? [], `${id}/${s.id}`).not.toContain("shell.run");
    }
  });
});

describe("the cut list (video-editor.cut/1)", () => {
  const rushes = { "a.mov": { duration: 10 }, "b.mp4": { duration: 6 } };
  const good = { schema: "video-editor.cut/1", captions: true, title: "Stop", clips: [
    { file: "a.mov", in: 1, out: 3, role: "hook" }, { file: "b.mp4", in: 0, out: 4, role: "body", text: "fault 1" }, { file: "a.mov", in: 8, out: 10, role: "end" }] };
  it("a good list passes", () => expect(cutProblems(good, rushes)).toEqual([]));
  it("refuses a file the index did not keep, a time outside the rush, a bad order, a text on two lines, an unknown key", () => {
    const bad = (patch: (c: any) => void) => { const c = structuredClone(good); patch(c); return cutProblems(c, rushes).join("; "); };
    expect(bad(c => { c.clips[0].file = "/etc/passwd"; })).toMatch(/not a rush of the catalog/);
    expect(bad(c => { c.clips[1].out = 9; })).toMatch(/after the end of the rush/);
    expect(bad(c => { c.clips[0].out = 1.1; })).toMatch(/shorter than 0.3 s/);
    expect(bad(c => { c.clips[0].role = "body"; })).toMatch(/first clip is the hook/);
    expect(bad(c => { c.clips[2].role = "body"; c.clips[1].role = "end"; })).toMatch(/end clips come last/);
    expect(bad(c => { c.clips[1].text = "a\nb"; })).toMatch(/one line/);
    expect(bad(c => { c.script = "rm -rf"; })).toMatch(/unknown key script/);
    expect(bad(c => { c.clips[0].filter = "x"; })).toMatch(/unknown key filter/);
    expect(bad(c => { c.music = { file: "x.mp3" }; })).toMatch(/music.file/);
    expect(cutProblems({ ...good, clips: Array.from({ length: 41 }, () => good.clips[1]) }, rushes).join()).toMatch(/1 to 40 clips/);
  });
  it("captions are the words of the kept ranges, in the video's time, three words at most", () => {
    const words = { "a.mov": [["one", 1.2, 1.4], ["two", 1.5, 1.7], ["three", 1.8, 2.0], ["four", 2.1, 2.3], ["out", 5, 5.2]], "b.mp4": [["hello.", 0.5, 0.9]] };
    const caps = captionsOf(good, words);
    expect(caps.map((c: any) => c.text)).toEqual(["one two three", "four", "hello."]);
    expect(caps[0].start).toBeCloseTo(0.2);
    expect(caps[2].start).toBeCloseTo(2.5);
    // whisper hears a lone "." in a tone or a silence: no caption made of punctuation alone.
    expect(captionsOf(good, { "a.mov": [[".", 1, 2], ["…", 2, 2.2], ["go", 2.3, 2.5]] }).map((c: any) => c.text)).toEqual(["go"]);
    const ass = assOf(good, caps, { fontName: "Arial", colors: { primary: "#112233", secondary: "#445566", text: "#FFFFFF" } });
    expect(ass).toMatch(/Dialogue: 0,0:00:00\.20,0:00:01\.10,Caption,,0,0,0,,one two three/);
    expect(ass).toMatch(/Band,,0,0,0,,fault 1/);
    expect(ass).toMatch(/Style: Band,Arial,60,&H00FFFFFF,&H00FFFFFF,&H00332211/);
    expect(assOf({ ...good, title: undefined, captions: false, clips: good.clips.map(({ text, ...c }) => c) }, [], { fontName: "Arial", colors: { primary: "#000000", secondary: "#000000", text: "#FFFFFF" } })).toBeUndefined();
  });
  it("the render's argv: one input per clip, the subtitles burnt, the loudness normalised, H.264 and AAC, no shell", () => {
    const args: string[] = renderArgs(good, { paths: { "a.mov": "/r/a.mov", "b.mp4": "/r/b.mp4" }, audio: { "a.mov": true, "b.mp4": false }, subs: true, out: "/o/video.mp4" });
    expect(args.filter(a => a === "-i")).toHaveLength(3);
    const graph = args[args.indexOf("-filter_complex") + 1];
    expect(graph).toMatch(/crop=1080:1920/);
    expect(graph).toMatch(/\[vc\]ass=filename=subs\.ass:fontsdir=fonts\[vout\]/);
    expect(graph).toMatch(/anullsrc=r=48000:cl=stereo,atrim=duration=4/);
    expect(graph).toMatch(/loudnorm=I=-14/);
    expect(args).toEqual(expect.arrayContaining(["libx264", "aac", "+faststart"]));
  });
});

describe("the templates (video-editor.template/1) and their values", () => {
  it("every template the chart ships is valid", () => {
    const ids = readdirSync(TEMPLATES).filter(n => n.endsWith(".json")).map(n => n.replace(/\.json$/, ""));
    expect(ids).toEqual(["hook-points", "quote"]);
    for (const id of ids) expect(templateProblems(template(id)), id).toEqual([]);
    expect(flowOf("motion").inputs.template.choices?.map(c => c.id)).toEqual(ids);
  });
  it("values are words only, within the fields' limits; a scene with `when` shows only when its field is filled", () => {
    const t = template("hook-points");
    const v = { schema: "video-editor.values/1", template: "hook-points", fields: { hook: "Hook", point1: "One", point2: "Two", end: "End" } };
    expect(valuesProblems(v, t)).toEqual([]);
    expect(motionTotal(t, v)).toBeCloseTo(3 + 3 + 3 + 2.5 - 3 * 0.4);
    expect(motionTotal(t, { ...v, fields: { ...v.fields, point3: "Three" } })).toBeCloseTo(14.5 - 4 * 0.4);
    expect(valuesProblems({ ...v, fields: { hook: "Hook" } }, t).join()).toMatch(/fields.point1: required/);
    expect(valuesProblems({ ...v, fields: { ...v.fields, hook: "x".repeat(61) } }, t).join()).toMatch(/60 characters/);
    expect(valuesProblems({ ...v, fields: { ...v.fields, color: "#FF0000" } }, t).join()).toMatch(/fields.color: not a field/);
    expect(valuesProblems({ ...v, filter: "drawtext" }, t).join()).toMatch(/unknown key filter/);
    expect(valuesProblems({ ...v, template: "../../x" }, undefined).join()).toMatch(/not a template of the chart/);
  });
  it("the render's argv draws the words from text files (never inside the filter graph), with xfade between scenes", () => {
    const t = template("quote");
    const v = { schema: "video-editor.values/1", template: "quote", fields: { quote: "It's 100% the: [best] ; way, really", author: "Coach" } };
    const { args, files, total } = motionArgs(t, v, { colors: { primary: "#111111", secondary: "#222222", text: "#FFFFFF" }, font: "font.ttf", out: "/o/v.mp4" });
    const graph = args[args.indexOf("-filter_complex") + 1];
    expect(graph).not.toMatch(/100%|best/);
    expect(Object.values(files).join(" ")).toBe("It's 100% the: [best] ; way, really Coach");
    expect(graph).toMatch(/xfade=transition=fade:duration=0.5:offset=4.5/);
    expect(total).toBeCloseTo(7);
    expect(wrapText("one two three four", 9)).toEqual(["one two", "three", "four"]);
  });
});

// ---- The scripts, run as the engine runs them: node, the step's input on stdin, a temporary HOME. ----

const FFMPEG = ["/usr/bin/ffmpeg", "/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg"].find(p => existsSync(p)) ?? (spawnSync("ffmpeg", ["-version"]).status === 0 ? "ffmpeg" : undefined);
const FFPROBE = FFMPEG === "ffmpeg" ? "ffprobe" : FFMPEG ? join(dirname(FFMPEG), "ffprobe") : undefined;
if (!FFMPEG) console.warn("video-editor: ffmpeg is not installed, the renders are skipped");

// Real renders take seconds each, more on a busy machine.
describe.skipIf(!FFMPEG)("real conditions: index, render from the rushes, motion design, delivery and the event", { timeout: 180_000 }, () => {
  const HOME = mkdtempSync(join(tmpdir(), "alta-video-"));
  const RUSHES = join(HOME, "Movies/Rushes");
  const PATH = [join(ROOT, "tests/fakes/bin"), dirname(process.execPath), dirname(FFMPEG ?? "/usr/bin/ffmpeg"), "/usr/bin", "/bin"].join(":");
  const said: any[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", d => { body += d; });
    req.on("end", () => {
      const ok = req.headers["x-alta-token"] === "test-token" && req.url === "/api/events";
      said.push({ ok, body: JSON.parse(body || "{}") });
      res.writeHead(ok ? 201 : 403, { "content-type": "application/json" });
      res.end(JSON.stringify(ok ? { event: { id: "e1" }, sent: null } : { error: "no" }));
    });
  });
  const ff = (...args: string[]) => { const r = spawnSync(FFMPEG!, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr); };
  const probe = (file: string) => JSON.parse(spawnSync(FFPROBE!, ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file], { encoding: "utf8" }).stdout);
  let n = 0;
  /** Runs one script step of a flow, asynchronously (the fake server answers meanwhile). */
  function runStep(flow: string, script: string, o: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, string>; path?: string }) {
    const dir = join(HOME, `run-${++n}`);
    const writes = Object.fromEntries(o.writes.map(w => [w, join(dir, "work", w)]));
    mkdirSync(dir, { recursive: true });
    const input = { schema: "alta.flow-step/0.1", run: `r-test-${n}`, flow: { id: flow, version: "0.1.0" }, space: "altacross", step: script, round: 1, inputs: o.inputs ?? {}, reads: o.reads ?? {}, writes, comments: [], dir };
    return new Promise<{ code: number | null; last: string; writes: Record<string, string> }>(resolve => {
      const child = spawn(process.execPath, [join(MODULE, "flows", flow, "scripts", script)], { cwd: dir, env: { PATH: o.path ?? PATH, HOME, LANG: "C" } });
      let out = "";
      child.stdout.on("data", d => { out += d; });
      child.stderr.on("data", d => { out += d; });
      child.on("close", code => resolve({ code, last: out.trim().split("\n").pop() ?? "", writes }));
      child.stdin.end(JSON.stringify(input));
    });
  }
  const folderWith = (name: string, files: Record<string, unknown>) => {
    const d = join(HOME, "given", `${name}-${++n}`);
    mkdirSync(d, { recursive: true });
    for (const [f, v] of Object.entries(files)) writeFileSync(join(d, f), typeof v === "string" ? v : JSON.stringify(v));
    return d;
  };
  const look = { colors: { primary: "#1B2A41", secondary: "#F2C14E", text: "#FFFFFF" }, fontName: "DejaVu Sans" };
  let settings = "";
  /** Grey levels of one frame (1080x1920), as raw bytes. */
  const frame = (file: string, at: number) => spawnSync(FFMPEG!, ["-hide_banner", "-loglevel", "error", "-ss", String(at), "-i", file, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"], { maxBuffer: 1 << 24 }).stdout as Buffer;

  beforeAll(async () => {
    mkdirSync(RUSHES, { recursive: true });
    // A landscape rush with two shots (2 s of testsrc2, then 2 s of colour bars) and a portrait rush, each with a tone.
    ff("-f", "lavfi", "-i", "testsrc2=s=1920x1080:r=30:d=2", "-f", "lavfi", "-i", "smptebars=s=1920x1080:r=30:d=2", "-f", "lavfi", "-i", "sine=frequency=440:d=4",
      "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", join(RUSHES, "landscape.mp4"));
    ff("-f", "lavfi", "-i", "testsrc2=s=720x1280:r=30:d=3", "-f", "lavfi", "-i", "sine=frequency=660:d=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", join(RUSHES, "portrait.mov"));
    writeFileSync(join(RUSHES, ".hidden.mp4"), "not a video");
    // The voice model of local-transcription, faked (the fake whisper-cli only checks it is there), and the words it hears.
    mkdirSync(join(HOME, ".local/share/alta/models/whisper"), { recursive: true });
    writeFileSync(join(HOME, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin"), "");
    writeFileSync(join(HOME, ".fake-whisper-words"), "Stop doing burpees like this. Keep your back straight.");
    settings = folderWith("settings", { "settings.json": { rushes: RUSHES, ...look, duration: 20 } });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    const port = (server.address() as any).port;
    mkdirSync(join(HOME, ".local/share/alta"), { recursive: true });
    writeFileSync(join(HOME, ".local/share/alta/server.json"), JSON.stringify({ schema: "alta.server/0.1", url: `http://127.0.0.1:${port}`, token: "test-token" }));
  }, 120_000);
  afterAll(() => { server.close(); });

  const STORE = join(HOME, ".local/share/alta/spaces/altacross/charts/video-editor/rushes");
  /** One look at the rushes folder of these settings: what it gives the agent. */
  const indexed = async (settings: string, path?: string) => {
    const r = await runStep("index-rushes", "index.mjs", { reads: { settings }, writes: ["index"], path });
    expect(r.code, r.last).toBe(0);
    return { last: r.last, dir: r.writes.index, ...JSON.parse(readFileSync(join(r.writes.index, "index.json"), "utf8")) };
  };
  /** The agent recorded these rushes (all of them by default). */
  const settle = async (given: any, ids: string[] = given.indexed.map((x: any) => x.id)) => {
    const recorded = folderWith("recorded", { "recorded.json": { documents: ids.map(rush => ({ rush, document: `d-${rush}` })) } });
    const r = await runStep("index-rushes", "settle.mjs", { reads: { index: given.dir, recorded }, writes: ["settled"] });
    expect(r.code, r.last).toBe(0);
    return r;
  };
  let video = "";
  it("index-rushes: each new rush probed, its shots found, its words transcribed; kept once, the rushes folder untouched", async () => {
    const before = readdirSync(RUSHES).sort();
    const r = await runStep("index-rushes", "index.mjs", { reads: { settings }, writes: ["index"] });
    expect(r.code, r.last).toBe(0);
    expect(r.last).toMatch(/2 new rushes indexed/);
    const index = JSON.parse(readFileSync(join(r.writes.index, "index.json"), "utf8"));
    expect(index.indexed.map((x: any) => [x.name, x.shots, x.words, x.transcribed])).toEqual([["landscape.mp4", 2, 9, true], ["portrait.mov", 1, 9, true]]);
    const store = join(HOME, ".local/share/alta/spaces/altacross/charts/video-editor/rushes");
    const land = JSON.parse(readFileSync(join(store, `${index.indexed[0].id}.json`), "utf8"));
    expect(land).toMatchObject({ width: 1920, height: 1080, audio: true, lang: "en" });
    expect(land.shots[1][0]).toBeCloseTo(2, 0);
    expect(land.words[0]).toEqual(["Stop", 0.2, 0.46]);
    expect(readFileSync(join(r.writes.index, "docs", `${index.indexed[0].id}.md`), "utf8")).toMatch(/## Shots \(2\)[\s\S]*Stop doing burpees like this\./);
    expect(readdirSync(RUSHES).sort()).toEqual(before);
    await settle({ ...index, dir: r.writes.index });
    const again = await runStep("index-rushes", "index.mjs", { reads: { settings }, writes: ["index"] });
    expect(again.last).toMatch(/0 new rushes indexed/);
  });
  it("index-rushes: a rush indexed with no transcription on the machine gets its words once there is one; files that cannot be read never hold the others back", async () => {
    const dir = join(HOME, "Movies/Later");
    mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 13; i++) writeFileSync(join(dir, `a-broken-${String(i).padStart(2, "0")}.mp4`), "not a video");
    copyFileSync(join(RUSHES, "portrait.mov"), join(dir, "z-good.mov"));
    const later = folderWith("later", { "settings.json": { rushes: dir, ...look } });
    const model = join(HOME, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin");
    const index = () => indexed(later);
    renameSync(model, `${model}.away`);
    let first: any;
    try { first = await index(); } finally { renameSync(`${model}.away`, model); }
    expect(first.indexed.map((x: any) => [x.name, x.transcribed, x.again])).toEqual([["z-good.mov", false, undefined]]);
    expect([first.unreadable.length, first.waiting]).toEqual([13, 0]);
    const second = await index();
    expect(second.indexed.map((x: any) => [x.id, x.words, x.transcribed, x.again])).toEqual([[first.indexed[0].id, 9, true, true]]);
    expect(second.last).toMatch(/0 new rushes indexed, 1 given again/);
    await settle(second);
    expect((await index()).indexed).toEqual([]);
  });
  it("index-rushes: a rush whose document was not recorded is given again, without being read again; one recorded is not", async () => {
    const dir = join(HOME, "Movies/Cut");
    mkdirSync(dir, { recursive: true });
    copyFileSync(join(RUSHES, "portrait.mov"), join(dir, "one.mov"));
    copyFileSync(join(RUSHES, "portrait.mov"), join(dir, "two.mov"));
    const cut = folderWith("cut", { "settings.json": { rushes: dir, ...look } });
    const index = () => indexed(cut);
    const first = await index(), [one, two] = first.indexed.map((x: any) => x.id);
    const kept = readFileSync(join(STORE, `${two}.json`), "utf8");
    // The agent recorded the first one only, and its run stopped there.
    expect((await settle(first, [one])).last).toMatch(/1 rushes recorded, 1 wait for the next run/);
    const second = await index();
    expect(second.indexed.map((x: any) => [x.id, x.words, x.again])).toEqual([[two, 9, true]]);
    expect(readFileSync(join(second.dir, "docs", `${two}.md`), "utf8")).toContain("Stop doing burpees");
    expect(readFileSync(join(STORE, `${two}.json`), "utf8")).toBe(kept);
    await settle(second);
    expect((await index()).indexed).toEqual([]);
  });
  it("index-rushes: a transcription that failed is tried three times, and said each time", async () => {
    const dir = join(HOME, "Movies/Mute"), bin = join(HOME, "broken-bin");
    for (const d of [dir, bin]) mkdirSync(d, { recursive: true });
    copyFileSync(join(RUSHES, "portrait.mov"), join(dir, "one.mov"));
    writeFileSync(join(bin, "whisper-cli"), "#!/bin/sh\necho out of memory >&2\nexit 1\n", { mode: 0o755 });
    const mute = folderWith("mute", { "settings.json": { rushes: dir, ...look } }), broken = `${bin}:${PATH}`;
    const first = await indexed(mute, broken);
    expect(first.indexed.map((x: any) => x.transcribed)).toEqual([false]);
    expect(first.last).toMatch(/1 new rushes indexed, the words of 1 could not be transcribed/);
    await settle(first);
    const second = await indexed(mute, broken);
    // The document already says it: it is not written a second time.
    expect([second.indexed, second.failed]).toEqual([[], ["one.mov"]]);
    const third = await indexed(mute);
    expect(third.indexed.map((x: any) => [x.words, x.transcribed, x.again])).toEqual([[9, true, true]]);
    await settle(third);
    rmSync(join(STORE, `${first.indexed[0].id}.json`));
    await settle(await indexed(mute, broken));
    await indexed(mute, broken);
    await indexed(mute, broken);
    expect((await indexed(mute, broken)).failed).toEqual([]);
  });
  it("index-rushes refuses a rushes folder outside the home or in a hidden folder of it", async () => {
    mkdirSync(join(HOME, ".config/x"), { recursive: true });
    for (const rushes of ["/etc", join(HOME, ".config/x"), "relative/path"]) {
      const r = await runStep("index-rushes", "index.mjs", { reads: { settings: folderWith("s", { "settings.json": { rushes } }) }, writes: ["index"] });
      expect(r.code, rushes).toBe(1);
    }
  });
  it("from-rushes: gather, then render a cut list: 1080x1920, the expected duration, sound, subtitles burnt", async () => {
    const g = await runStep("from-rushes", "gather.mjs", { reads: { settings }, writes: ["catalog"] });
    expect(g.code, g.last).toBe(0);
    const catalog = JSON.parse(readFileSync(join(g.writes.catalog, "catalog.json"), "utf8"));
    expect(catalog.rushes.map((x: any) => x.file).sort()).toEqual(["landscape.mp4", "portrait.mov"]);
    const clips = [{ file: "landscape.mp4", in: 0, out: 1.6, role: "hook" }, { file: "portrait.mov", in: 0.5, out: 2.5, role: "body" }, { file: "landscape.mp4", in: 2.2, out: 3.8, role: "end" }];
    const cut = { schema: "video-editor.cut/1", captions: true, clips };
    const r = await runStep("from-rushes", "render.mjs", { reads: { settings, cut: folderWith("cut", { "cut.json": cut }) }, writes: ["video"] });
    expect(r.code, r.last).toBe(0);
    video = join(r.writes.video, "video.mp4");
    const p = probe(video);
    const v = p.streams.find((s: any) => s.codec_type === "video"), a = p.streams.find((s: any) => s.codec_type === "audio");
    expect([v.width, v.height, v.codec_name]).toEqual([1080, 1920, "h264"]);
    expect(a.codec_name).toBe("aac");
    expect(Math.abs(Number(p.format.duration) - 5.2)).toBeLessThan(0.2);
    expect(readFileSync(join(r.writes.video, "subs.ass"), "utf8")).toMatch(/Caption,,0,0,0,,Stop doing burpees/);
    expect(existsSync(join(r.writes.video, "frame.png"))).toBe(true);
    // The same cut without captions: the bottom third of a frame where a caption shows differs; the top does not.
    const plain = await runStep("from-rushes", "render.mjs", { reads: { settings, cut: folderWith("cut", { "cut.json": { ...cut, captions: false } }) }, writes: ["video"] });
    expect(plain.code, plain.last).toBe(0);
    const [x, y] = [frame(video, 0.5), frame(join(plain.writes.video, "video.mp4"), 0.5)];
    const differ = (from: number, to: number) => { let d = 0; for (let i = from * 1080; i < to * 1080; i++) if (Math.abs(x[i] - y[i]) > 40) d++; return d; };
    expect(differ(1300, 1480)).toBeGreaterThan(2000);
    expect(differ(0, 200)).toBeLessThan(200);
  });
  it("from-rushes refuses a cut list naming a file the index did not keep", async () => {
    const cut = { schema: "video-editor.cut/1", captions: false, clips: [{ file: "../../.ssh/id_rsa", in: 0, out: 2, role: "hook" }] };
    const r = await runStep("from-rushes", "render.mjs", { reads: { settings, cut: folderWith("cut", { "cut.json": cut }) }, writes: ["video"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/not a rush of the catalog/);
  });
  let motionVideo = "";
  it("motion: the templates listed, a template rendered with ffmpeg alone: 1080x1920, its duration, made with AI", async () => {
    const l = await runStep("motion", "list.mjs", { reads: { settings }, writes: ["templates"] });
    expect(l.code, l.last).toBe(0);
    expect(JSON.parse(readFileSync(join(l.writes.templates, "templates.json"), "utf8")).templates.map((t: any) => t.id)).toEqual(["hook-points", "quote"]);
    const values = { schema: "video-editor.values/1", template: "hook-points", fields: { hook: "3 burpee faults that hurt your back", point1: "Rounding the back on the way down", point2: "Landing on straight legs", end: "Save this for the next session" } };
    const r = await runStep("motion", "render.mjs", { reads: { settings, values: folderWith("values", { "values.json": values }) }, writes: ["video"] });
    expect(r.code, r.last).toBe(0);
    motionVideo = join(r.writes.video, "video.mp4");
    const p = probe(motionVideo);
    const v = p.streams.find((s: any) => s.codec_type === "video");
    expect([v.width, v.height]).toEqual([1080, 1920]);
    expect(p.streams.some((s: any) => s.codec_type === "audio")).toBe(true);
    expect(Math.abs(Number(p.format.duration) - 10.3)).toBeLessThan(0.2);
    expect(JSON.parse(readFileSync(join(r.writes.video, "render.json"), "utf8"))).toMatchObject({ aiMade: true, kind: "motion", template: "hook-points" });
    // The text is drawn: the middle of the first card is not one plain colour.
    const f = frame(motionVideo, 1.5);
    expect(new Set(f.subarray(900 * 1080, 1000 * 1080)).size).toBeGreaterThan(10);
  });
  it("deliver puts the kept video in the instance's folder; announce says video.ready with its facts", async () => {
    const thread = "th-k3v9q2m7x1pa";
    const d = await runStep("motion", "deliver.mjs", { reads: { video: dirname(motionVideo) }, inputs: { thread }, writes: ["delivered"] });
    expect(d.code, d.last).toBe(0);
    const delivered = JSON.parse(readFileSync(join(d.writes.delivered, "delivered.json"), "utf8"));
    expect(delivered.file).toMatch(new RegExp(`^${HOME}/\\.local/share/alta/spaces/altacross/charts/video-editor/videos/\\d{4}-\\d{2}-\\d{2}-r-test-\\d+\\.mp4$`));
    expect(existsSync(delivered.file)).toBe(true);
    const a = await runStep("motion", "announce.mjs", { reads: { delivered: d.writes.delivered, recorded: folderWith("rec", { "document.json": { document: "d-20261216-k3p9qa" } }) }, writes: ["announced"] });
    expect(a.code, a.last).toBe(0);
    const ev = said.at(-1);
    expect(ev.ok).toBe(true);
    expect(ev.body).toMatchObject({ name: "chart.video-editor.video.ready", space: "altacross", source: "video-editor",
      data: { file: delivered.file, brief: thread, thread, aiMade: true, captions: false, document: "d-20261216-k3p9qa" } });
    expect(ev.body.data.duration).toBeCloseTo(10.3);
  });
  it("announce fails, and says where the video is, when no server of the machine answers", async () => {
    const d = await runStep("from-rushes", "deliver.mjs", { reads: { video: dirname(video) }, writes: ["delivered"] });
    expect(d.code, d.last).toBe(0);
    writeFileSync(join(HOME, ".local/share/alta/server.json"), "{}");
    const a = await runStep("from-rushes", "announce.mjs", { reads: { delivered: d.writes.delivered }, writes: ["announced"] });
    expect(a.code).toBe(1);
    expect(a.last).toMatch(/could not be said: no server[\s\S]*The video is kept at/);
  });
});
