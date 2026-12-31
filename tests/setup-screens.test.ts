// A guide played as a few screens (RFC 0018): the `screens` of alta.onboarding/0.3 (core/onboarding), what they ask and
// install on a machine (packages/ui-core/src/flows/screens.ts) with the guide Alta OS ships, a value made from another
// one, an option announced (`soon`), and a key typed in the page, taken before anything is awaited.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { mcpParts } from "../core/charts/mcp";
import { valueStep } from "../core/charts/plan";
import { afterAnswer, answerProblems, prefilled, suggested, valueProblems, type Value } from "../core/charts/values";
import { choicesFor } from "../core/steps/step";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { answersOf, cardOf, journey, journeyClient, nextOf, onMachine, planOf, proposed, questionsOf, rowsOf, screensOf, readyOf, shortOf, installClock, networkSeen, networkText, runMinutesLeft, supposedPart, weightOf, type AltaClient, type GameAnswer } from "../packages/ui-core/src/index";
import { servedGame, type FakeRelease } from "../packages/ui/harness/wake";
import { readJson } from "./helpers/charts";

const { localModel } = await import("../server/lib/local-model.mjs" as any);
const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => readJson(join(ROOT, p));
const GUIDE = json("desktop/setup/journey.json");
const G = screensOf(GUIDE)!;
const SHIPPED = ["alta-os", "flows-inngest", "core-agents", "local-transcription", "memory-upkeep"];
const GiB = 2 ** 30;
const mac = (memory: number, more: object = {}): Host => ({ ...REF_HOSTS.local, machine: { cores: 10, memory: memory * GiB, disk: 500 * GiB } as never, ...more });
const view = (host: Host, release: FakeRelease = {}) =>
  journey(GUIDE, { game: servedGame(host, release), checks: {}, proven: {}, host } as GameAnswer, {}, { shipped: SHIPPED });
/** The answers once every screen is passed: what is picked, else what the screen proposes. */
const answers = (host: Host, v: ReturnType<typeof view>, picks: Record<string, string> = {}) => {
  const given = questionsOf(G, v, host).flatMap(q => q.asks.map(a => [a.ask.step, proposed(a, host)] as const)).filter((x): x is readonly [string, string] => x[1] !== undefined);
  return answersOf(G, v, { ...Object.fromEntries(given), ...picks });
};
const asks = (host: Host) => questionsOf(G, view(host), host).map(q => [q.screen.id, q.asks.filter(a => a.shown).map(a => a.ask.step)]);

describe("the questions of the setup Alta OS ships", () => {
  it("four screens, each question once; a Postgres already there adds its own", () => {
    expect(asks(mac(64))).toEqual([
      ["agent", ["assistant/value-agent"]], ["mind", ["assistant/need-mind"]],
      ["memory", ["team/value-memory", "team/need-embeddings"]], ["names", ["assistant/value-name", "team/value-display-name"]],
    ]);
    expect(asks(mac(64, { found: ["postgres"] }))[2]).toEqual(["memory", ["team/value-memory", "team/need-embeddings", "team/need-database"]]);
  });
  it("the memory's search is proposed by what the machine carries: on it from 16 GB, online under", () => {
    const of = (m: number) => answers(mac(m), view(mac(m)))["team/need-embeddings"];
    expect([of(8), of(16), of(64)]).toEqual(["openai", "ollama", "ollama"]);
    // Too big for this machine: still shown, last, with what is missing.
    const step = view(mac(8)).steps.find(s => s.step === "need-embeddings")!;
    const rows = choicesFor(step.def as never, mac(8));
    expect(rows.map(r => r.choice.id)).toEqual(["openai", "voyage", "ollama"]);
    expect(rows[2].off?.en).toMatch(/16 GB of memory/);
  });
});

describe("the setup with Hermes", () => {
  const HERMES = { "assistant/value-agent": "hermes" };
  const v = view(mac(64), { values: { agent: "hermes" } });
  it("installs Hermes and the guard: no OpenClaw, no team, no voice", () => {
    const a = { ...answers(mac(64), v), ...HERMES }, rows = rowsOf(G, v, a).map(r => r.row.id);
    expect(rows).toEqual(expect.arrayContaining(["hermes", "claude", "memory", "guard"]));
    for (const id of ["openclaw", "team", "voice"]) expect(rows, id).not.toContain(id);
    const open = rowsOf(G, view(mac(64)), answers(mac(64), view(mac(64)))).map(r => r.row.id);
    expect(open).toEqual(expect.arrayContaining(["openclaw", "team", "voice"]));
    for (const id of ["hermes", "guard"]) expect(open, id).not.toContain(id);
    // Every step it plays has a line that is on, and its end is reached with nothing of the team left to do.
    const all = { ...v, steps: v.steps.map(s => (["agents", "voice"].includes(s.beat) ? s : { ...s, state: "done" as const })) };
    expect(nextOf(G, all, rowsOf(G, all, a), a)).toBeNull();
  });
  it("a model of this machine is greyed with its reason, not proposed, and an answer given before no longer counts (RFC 0065)", () => {
    const mind = (picks: Record<string, string>) => questionsOf(G, v, mac(64), picks).flatMap(q => q.asks).find(x => x.ask.step === "assistant/need-mind")!;
    expect(mind(HERMES).off?.local).toMatchObject({ en: expect.stringMatching(/Hermes/), fr: expect.stringMatching(/Hermes/) });
    expect(mind({ "assistant/value-agent": "openclaw" }).off).toBeUndefined();
    const kept = mind(HERMES);
    expect(proposed({ ...kept, step: { ...kept.step, answer: "local" } }, mac(64))).toBe("claude");
  });
  it("`off` names a question asked before, a choice and a reason", () => {
    const problems = (off: unknown) => { const g = structuredClone(GUIDE); g.screens.questions[1].asks[0].off = off; return checkOnboarding(g, new Set(g.beats.map((b: any) => b.quest))).join("\n"); };
    expect(problems([{ choice: "local", when: { step: "team/value-memory", is: ["gbrain"] }, why: { en: "x", fr: "x" } }])).toMatch(/asked before it/);
    expect(problems([{ choice: "local", when: { step: "assistant/value-agent", is: ["hermes"] } }])).toMatch(/why must be a text/);
    expect(problems([{ choice: "local" }])).toMatch(/off lists/);
  });
});

describe("the setup leaves no part out", () => {
  const PLACES = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8")).branches.flatMap((b: any) => b.quests);
  const charts: Record<string, any> = Object.fromEntries(["engine", "modules/flows-inngest", "modules/local-transcription", "modules/memory-upkeep"].map(f => [json(`${f}/chart.json`).id, json(`${f}/chart.json`)]));
  it("every part of a chart it installs, the MCP servers' included, is played by a beat and has its line", () => {
    const rows = new Set(G.install.flatMap((r: any) => r.steps));
    for (const [id, chart] of Object.entries(charts)) {
      const beats = GUIDE.beats.filter((b: any) => PLACES.find((q: any) => q.uid === b.quest)?.from?.chart === id);
      expect(beats.length, id).toBeGreaterThan(0);
      for (const p of [...mcpParts(chart), ...chart.parts] as { id: string; when?: { need?: string } }[]) {
        // The alert channel: an optional need the setup does not ask for.
        if (p.when?.need === "alert") continue;
        const beat = beats.find((b: any) => b.only.includes(`part:${p.id}`));
        expect(beat?.id, `${id}: part ${p.id}`).toBeDefined();
        expect(rows, `${id}: line of ${p.id}`).toContain(`${beat.id}/part-${p.id}`);
      }
    }
  });
});

describe("the lines of the install and the card", () => {
  const lines = (picks: Record<string, string>, on: Record<string, boolean> = {}) => {
    const host = mac(64), v = view(host, { picked: { mind: picks["assistant/need-mind"] ?? "claude", embeddings: picks["team/need-embeddings"] ?? "ollama" } });
    return rowsOf(G, v, answers(host, v, picks), on);
  };
  it("follow the answers", () => {
    expect(lines({}).map(r => r.row.id)).toEqual(["tools", "openclaw", "claude", "packages", "memory", "team", "flows", "voice", "apps", "remote", "upkeep"]);
    const other = lines({ "assistant/need-mind": "codex", "team/need-embeddings": "openai" }).map(r => r.row.id);
    expect(other).toEqual(["tools", "openclaw", "codex", "packages", "openai-key", "memory-online", "team", "flows", "voice", "apps", "remote", "upkeep-online"]);
  });
  it("the minutes left follow the pace seen, never a guess from too little", () => {
    const from = { run: "r", phase: "model", at: 0, percent: 10 };
    expect(runMinutesLeft(undefined, from)).toBeUndefined();
    expect(runMinutesLeft(from, { ...from, at: 10_000, percent: 20 })).toBeUndefined();
    expect(runMinutesLeft(from, { ...from, at: 60_000, percent: 11 })).toBeUndefined();
    expect(runMinutesLeft(from, { ...from, phase: "autopilot", at: 60_000, percent: 20 })).toBeUndefined();
    expect(runMinutesLeft(from, { ...from, at: 600_000, percent: 20 })).toBeCloseTo(80);
  });
  /** An install played minute by minute, ten seconds a reading: [minutes it takes for real, minutes planned, MB, percent goes evenly]. */
  const play = (lines: [number, number, number][], from = 0, clock = installClock()) => {
    const said: { at: number; line: number; left: number; real: number }[] = [], total = lines.reduce((n, l) => n + l[0], 0);
    for (let at = from; at < total; at += 1 / 6) {
      let start = 0, line = 0; while (at >= start + lines[line][0]) start += lines[line++][0];
      const part = (at - start) / lines[line][0];
      const rows = lines.map(([, minutes, mb], i) => ({ minutes, mb, gone: i < line ? 1 : i === line ? part : 0, ...(i === line ? { now: 1 } : {}) }));
      said.push({ at, line, real: total - at, left: clock(rows, { at: at * 60_000, waits: false, run: { id: `r${line}`, percent: Math.floor(part * 100), startedAt: new Date(start * 60_000).toISOString() } }) });
    }
    return said;
  };
  // The last trial on a blank Mac, at about 1 MB/s: the tools, OpenClaw, the tools of the memory, the memory, the team, the voice, the model.
  const SLOW: [number, number, number][] = [[3, 4, 900], [7, 6, 400], [17, 4, 1000], [11, 5, 800], [4, 8, 150], [8, 4, 550], [80, 10, 5200]];
  it("on a slow network, the minutes left count the model still to come at the speed seen, and never jump", () => {
    const said = play(SLOW);
    for (const [i, x] of said.entries()) if (i) expect(Math.abs(x.left - said[i - 1].left), `at ${x.at.toFixed(1)} min`).toBeLessThanOrEqual(6);
    const model = said.filter(x => x.line === 6);
    expect(model[0].left).toBeGreaterThan(30);   // ten planned
    for (const x of model.filter(x => x.at > 60)) expect(Math.abs(x.left - x.real), `at ${x.at.toFixed(1)} min`).toBeLessThan(0.25 * x.real + 3);
  });
  it("a page opened in the middle of the model says its minutes at once", () => {
    const [x] = play(SLOW, 90);
    expect(Math.abs(x.left - x.real)).toBeLessThan(5);
  });
  // A blank Mac on 2026-12-24, at about 2 MB/s, without the model: opened again after 16 minutes, it said 22 left instead of 34.
  const BLANK: [number, number, number][] = [[10.5, 4, 900], [5.5, 6, 400], [12.5, 4, 1000], [9.5, 5, 800], [2.8, 6, 0], [1, 2, 150], [6.2, 4, 550]];
  it("opened again, and when the app opens on the model, the minutes left start from the network seen before", () => {
    const before = installClock(); play(BLANK, 0, before);
    const until16 = installClock(); play([BLANK[0], BLANK[1]], 0, until16);
    const kept = networkSeen(networkText(until16.seen()))!;
    const at16 = (clock: ReturnType<typeof installClock>) => play(BLANK, 16.01, clock)[0];
    expect(at16(installClock()).left).toBeLessThan(24);   // nothing kept: the guide's own estimate
    const x = at16(installClock(kept));
    expect(Math.abs(x.left - x.real), `${x.left} said, ${x.real} for real`).toBeLessThan(8);
    // The model alone, 5.2 GB: ten minutes planned, more at the speed of the lines before it.
    const model = [{ minutes: 10, mb: 5200, gone: 0, now: 1 }];
    expect(installClock()(model, { at: 0, waits: false })).toBe(10);
    expect(installClock(before.seen())(model, { at: 0, waits: false })).toBeGreaterThan(20);
    expect(networkSeen("")).toBeUndefined();
    expect(networkSeen("12 minutes")).toBeUndefined();
  });
  it("on the network planned, the minutes left are the ones planned; a wait for the person changes nothing", () => {
    const said = play(SLOW.map(([, m, mb]) => [m, m, mb]));
    for (const x of said) expect(Math.abs(x.left - x.real), `at ${x.at.toFixed(1)} min`).toBeLessThan(4);
    const clock = installClock(), rows = [{ minutes: 10, mb: 5200, gone: 0, now: 1 }];
    expect([0, 1, 50].map(m => clock(rows, { at: m * 60_000, waits: true }))).toEqual([10, 10, 10]);
  });
  it("a run that says no percentage goes on with its time, ever slower, never to its end; the minutes left follow", () => {
    const parts = [0, 15, 30, 60, 600].map(s => supposedPart(s * 1000, 1));
    expect(parts[0]).toBe(0);
    for (let i = 1; i < parts.length; i++) expect(parts[i]).toBeGreaterThan(parts[i - 1]);
    expect(parts.at(-1)).toBe(0.9);
    const clock = installClock();
    const left = [0, 15, 30, 60, 90].map(s => clock([{ minutes: 1, mb: 250, gone: supposedPart(s * 1000, 1), supposed: true, now: 1 }], { at: s * 1000, waits: false }));
    expect([left[0], left.at(-1)]).toEqual([1, 0]);
    // It teaches nothing about the network.
    expect(clock.speed()).toBe(600);
  });
  it("the memory's model is the last line, on its own: no other line waits for it", () => {
    const rows = lines({}), last = rows.at(-1)!;
    expect(last.row).toMatchObject({ id: "upkeep", size: 5200, steps: ["upkeep/part-upkeep"] });
    expect(rows.find(r => r.row.id === "memory")!.row.size).toBeLessThan(1000);
  });
  it("what the machine lacks is known before the install: the disk the tools ask for, once, and only while they are to install", () => {
    const of = (gb: number, memory = 64) => {
      const base = mac(memory), host = { ...base, machine: { ...base.machine, disk: gb * 2 ** 30 } } as Host, v = view(host);
      return { v, short: (w = v) => shortOf(rowsOf(G, w, answers(host, w))) };
    };
    expect(of(200).short()).toEqual([]);
    const { v, short } = of(16);
    expect(short().map(x => (x as { en: string }).en)).toEqual([expect.stringMatching(/20 GB of free disk \(this machine: 16 GB\)/)]);
    expect(short({ ...v, steps: v.steps.map(x => ({ ...x, state: "done" as const })) })).toEqual([]);
    // Every machine the setup proposes itself to is short of nothing but room.
    for (const m of [8, 16]) expect(of(200, m).short(), `${m} GB`).toEqual([]);
  });
  it("the room on the disk is said beside the download, which is smaller, and what the machine has counts in neither", () => {
    const all = weightOf(lines({}, { voice: false, apps: false }));
    // Measured in a VM: 14 GB less on the disk, for a memory kept on the Mac.
    expect(Math.round(all.mb / 1000)).toBe(8);
    expect(Math.round(all.disk / 1000)).toBe(14);
    const held = weightOf(lines({}, { voice: false, apps: false }), ["qwen3:8b"]);
    expect([all.mb - held.mb, all.disk - held.disk]).toEqual([5200, 5200]);
    expect(planOf({ size: 100 } as never)).toMatchObject({ mb: 100, disk: 100 });
  });
  it("a line left out weighs nothing", () => {
    const all = weightOf(lines({})), less = weightOf(lines({}, { voice: false }));
    expect(all.mb - less.mb).toBe(550);
    expect(less.minutes).toBeLessThan(all.minutes);
  });
  it("an install that ended stays ended when Telegram is picked after: its sign-in is played where it was asked", () => {
    const host = mac(64), v = view(host);
    const ended = { ...v, steps: v.steps.map(x => ({ ...x, state: "done" as const })) };
    const bot = { ...ended.steps[0], step: "signin-need-telegram", kind: "part" as const, state: "todo" as never, optional: false, beat: "agents" };
    const rows = rowsOf(G, ended, answers(host, v));
    expect(nextOf(G, ended, rows)).toBeNull();
    expect(nextOf(G, { ...ended, steps: [...ended.steps, bot] }, rows)).toBeNull();
  });
  it("the card says only what the screens already passed answered", () => {
    const host = mac(64), v = view(host), a = answers(host, v, { "assistant/value-name": "Nova", "team/value-display-name": "Ana" });
    expect(cardOf(G, v, a, 1)).toMatchObject({ icon: "openclaw", name: { en: "OpenClaw" } });
    expect(cardOf(G, v, a, 1).facts.every(f => !f.values.length)).toBe(true);
    const whole = cardOf(G, v, a);
    expect(whole).toMatchObject({ name: "Nova", kind: { en: "OpenClaw" } });
    expect(whole.facts.map(f => f.label)).toHaveLength(3);
    expect(whole.facts[2].values).toEqual(["Ana"]);
  });
});

describe("screens: the rules", () => {
  const problems = (change: (s: any) => void) => {
    const g = structuredClone(GUIDE); change(g.screens);
    return checkOnboarding(g, new Set(g.beats.map((b: any) => b.quest)));
  };
  it("the guide passes; a step the guide does not play, a question asked twice, no line, an answer that is neither", () => {
    expect(problems(() => {})).toEqual([]);
    expect(problems(s => { s.questions[0].asks[0].step = "nowhere/value-agent"; })).toContainEqual(expect.stringMatching(/nowhere\/value-agent is not/));
    expect(problems(s => { s.questions[1].asks.push(s.questions[0].asks[0]); })).toContainEqual(expect.stringMatching(/asked twice/));
    expect(problems(s => { s.install = []; })).toContainEqual(expect.stringMatching(/at least one line/));
    expect(problems(s => { s.answers.push({ step: "team/value-apps" }); })).toContainEqual(expect.stringMatching(/takes is .* or as/));
  });
  it("lines in the background come last; the app opens once every other line is done (RFC 0051)", () => {
    expect(problems(s => { s.install[0].background = true; })).toContainEqual(expect.stringMatching(/every line is in the background/));
    expect(problems(s => { s.install[3].background = true; })).toContainEqual(expect.stringMatching(/comes after a line in the background/));
    expect(problems(s => { s.install.at(-1).background = "yes"; })).toContainEqual(expect.stringMatching(/background is true or false/));
    const v = view(mac(64)), at = v.steps.findIndex(x => x.beat === "upkeep");
    const upTo = (n: number) => ({ ...v, steps: v.steps.map((x, i) => ({ ...x, state: i < n ? "done" as const : x.state })) });
    const ready = (n: number) => { const w = upTo(n), a = { ...answersOf(G, w), "assistant/value-agent": "openclaw", "team/need-embeddings": "ollama" }; return readyOf(G, w, rowsOf(G, w, a), a); };
    expect(at).toBe(v.steps.length - 1);
    expect(ready(at - 1)).toBe(false);
    expect(ready(at)).toBe(true);
    expect(ready(at + 1)).toBe(false);
    // The voice, the automations, the team and the memory are all before.
    for (const beat of ["hear", "voice", "flows", "agents", "team"]) expect(v.steps.slice(at).some(x => x.beat === beat)).toBe(false);
  });
  it("what the machine has already is neither downloaded nor waited for", () => {
    expect(problems(s => { s.install[0].saves = [{ has: "rm", size: 10 }]; })).toContainEqual(expect.stringMatching(/rm is not one of/));
    expect(problems(s => { s.install[0].saves = [{ has: "brew", size: 9000 }]; })).toContainEqual(expect.stringMatching(/saves more than its size/));
    const row = (id: string) => G.install.find(r => r.id === id)!;
    expect(planOf(row("upkeep"), [])).toEqual({ mb: 5200, disk: 5200, minutes: 10 });
    expect(planOf(row("upkeep"), ["qwen3:8b"]).mb).toBe(0);
    expect(planOf(row("upkeep"), ["qwen3:8b"]).minutes).toBeLessThan(2);
    // A Mac with Homebrew, FFmpeg and Ollama, on a slow network from the start: the rest of the time is what is missing.
    const all = ["brew", "node", "python3.13", "ollama", "ffmpeg", "whisper-cli", "restic", "qwen3-embedding:0.6b"];
    const mb = (holds: string[]) => ["tools", "packages", "memory"].reduce((n, id) => n + planOf(row(id), holds).mb, 0);
    expect(mb(all)).toBeLessThan(mb([]) / 2);
  });
  it("the AI of this Mac: its download is on the line that waits for it, and no line downloads it again (RFC 0067)", () => {
    const on = (memory: number, holds: string[] = [], mind = "local") => {
      const host = mac(memory), v = view(host, { picked: { mind, embeddings: "ollama" } });
      const rows = onMachine(rowsOf(G, v, answers(host, v, { "assistant/need-mind": mind, "team/need-embeddings": "ollama" })), memory * GiB, holds);
      return (id: string) => rows.find(r => r.row.id === id)!;
    };
    const at16 = on(16);
    expect(at16("local").row.steps).toEqual(["assistant/part-mind"]);
    expect(planOf(at16("local").row).mb).toBe(5200);
    expect(at16("upkeep").row).toMatchObject({ title: { en: "The memory's upkeep" }, background: true });
    expect(planOf(at16("upkeep").row).mb).toBe(0);
    expect(planOf(at16("upkeep").row).minutes).toBeLessThan(2);
    // Another model for the agent: the memory's is still to download, afterwards.
    for (const [gb, mb] of [[8, 2500], [64, 9300]] as const) {
      expect(planOf(on(gb)("local").row).mb).toBe(mb);
      expect(on(gb)("upkeep").row.title.en).toMatch(/qwen3:8b/);
      expect(planOf(on(gb)("upkeep").row).mb).toBe(5200);
    }
    expect(planOf(on(16, [], "claude")("upkeep").row).mb).toBe(5200);
    // There before the install: nothing to download, and nothing said about one.
    expect(on(64, ["qwen3:8b"], "claude")("upkeep").row.title.en).toBe("The memory's upkeep");
    // The models are the ones the engine takes (server/lib/local-model.mjs).
    for (const gb of [8, 15, 16, 31, 32, 64]) expect(on(gb)("local").row.saves![0].has, `${gb} GB`).toBe(localModel({}, gb * GiB));
  });
  it("`models` goes from the most memory to the least, in place of `size` and `saves`; `there` needs `saves`", () => {
    const local = (s: any) => s.install.find((r: any) => r.id === "local");
    expect(problems(s => { local(s).models.reverse(); })).toContainEqual(expect.stringMatching(/from the most memory/));
    expect(problems(s => { local(s).models[0].has = "rm"; })).toContainEqual(expect.stringMatching(/rm is not one of/));
    expect(problems(s => { local(s).size = 10; })).toContainEqual(expect.stringMatching(/size and saves are left out/));
    expect(problems(s => { s.install.find((r: any) => r.id === "flows").there = { title: { en: "x", fr: "x" } }; })).toContainEqual(expect.stringMatching(/saves is missing/));
  });
  it("screens needs 0.3", () => {
    expect(checkOnboarding({ ...structuredClone(GUIDE), schema: "alta.onboarding/0.2" }, new Set(GUIDE.beats.map((b: any) => b.quest)))).toContain("screens needs 0.3");
  });
});

describe("a value made from another one, an option announced", () => {
  const values = json("engine/chart.json").values as Record<string, Value>;
  it("the short name comes from the owner's name, and follows it until answered on its own", () => {
    expect(prefilled(values, { answers: { display_name: "Zoé Martin" } })).toMatchObject({ slug: "zoe" });
    expect(prefilled(values, { answers: { display_name: "Alta" } }).slug).toBe("alta1"); // a reserved word
    const first = afterAnswer(values, { "display-name": "Zoé Martin", slug: "zoe" }, "display-name", "Ana Lima");
    expect(first).toMatchObject({ "display-name": "Ana Lima", slug: "ana" });
    expect(afterAnswer(values, { "display-name": "Ana Lima", slug: "boss" }, "display-name", "Iris")).toMatchObject({ slug: "boss" });
  });
  it("the name starts with the account's first name: asked all the same, and another one wins", () => {
    const src = { computer: { full_name: "Zoé Martin", first_name: "Zoé" } }, v = values["display-name"];
    expect(prefilled(values, src)["display-name"]).toBeUndefined();
    expect(suggested("display-name", v, src)).toBe("Zoé");
    expect(suggested("display-name", v, {})).toBeUndefined();
    expect(suggested("display-name", { ...v, suggest: ["owner.display_name", "computer.full_name"], max: 8 }, src)).toBeUndefined();
    const step = (given?: unknown) => (valueStep("alta-os", "display-name", v, given, true, "Zoé").inputs as any[])[0].default;
    expect([step(), step("Ana")]).toEqual(["Zoé", "Ana"]);
  });
  it("a suggestion reads a known source, on a text with no default; `from` never reads the computer", () => {
    const v = values["display-name"], rules = (x: object) => valueProblems("n", { ...v, ...x } as Value).map(y => y.rule);
    expect(rules({})).toEqual([]);
    expect(rules({ suggest: "computer.hostname" })).toEqual(["chart.value-suggest"]);
    expect(rules({ suggest: [] })).toEqual(["chart.value-suggest"]);
    expect(rules({ default: "Ana" })).toEqual(["chart.value-suggest"]);
    expect(rules({ from: "computer.first_name" })).toEqual(["chart.value-from"]);
  });
  it("an option that is `soon` is no answer", () => {
    expect(answerProblems(values, "agent", "openclaw")).toEqual([]);
    for (const x of ["hermes", "nanoclaw", "zeroclaw"]) expect(answerProblems(values, "agent", x).length, x).toBeGreaterThan(0);
  });
});

describe("a key typed in the page", () => {
  it("is taken in the tick of the agreement: nothing is read from the server between the two", async () => {
    const order: string[] = [];
    const host = mac(8);
    const game = { game: servedGame(host, { picked: { embeddings: "openai" } }), checks: {}, proven: {}, host, charts: { "alta-os": "0.9.0" } };
    const base = {
      async game() { order.push("game"); return game; },
      async plan() { return { planId: "p", executor: "signin.cli", card: {} }; },
      async agree() { order.push("agree"); return { id: "r", executor: "signin.cli", state: "ok" }; },
      async chartConsent() { order.push("consent"); return {}; },
      async save() { return {}; },
    } as unknown as AltaClient;
    const c = journeyClient(base, { shipped: SHIPPED });
    await c.plan({ quest: "core.settle", step: "signin-need-openai" });
    order.length = 0;
    const p = c.agree("p", { executor: "signin.cli" });
    expect(order).toEqual(["agree"]);
    await p;
    expect(order).not.toContain("consent");
  });
});

describe("a step whose plan is made from the chart's release", () => {
  it("a shipped chart: its release is written, then the plan is asked again; another chart stays blocked", async () => {
    const order: string[] = [];
    let there = false;
    const base = {
      async game() { return { game: servedGame(mac(64)), checks: {}, proven: {}, host: mac(64), charts: {} }; },
      async plan() { order.push("plan"); return { planId: "p", executor: "mcp.add", card: there ? {} : { blocked: "the chart flows-inngest is not installed" } }; },
      async chartConsent(id: string) { order.push(`consent ${id}`); there = true; return {}; },
    } as unknown as AltaClient;
    const step = { quest: "core.flows", step: "part-install" };
    expect((await journeyClient(base, { shipped: [] }).plan(step)).card.blocked).toBeDefined();
    expect(order).toEqual(["plan"]);
    order.length = 0;
    expect((await journeyClient(base, { shipped: SHIPPED }).plan(step)).card.blocked).toBeUndefined();
    expect(order).toEqual(["plan", "consent flows-inngest", "plan"]);
  });
});
