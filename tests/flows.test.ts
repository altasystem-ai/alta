// alta.flow/0.1 and alta.run/0.1: the flow's rules, the run's rules (order, items, joins, the verdict loop, retry), and
// the local engine on the example flow with its real scripts and a fake agent, in a temporary home.
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync, symlinkSync, cpSync, utimesSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFlow, flowWarnings, durationMs, listItems, type Flow } from "../core/flows/flow";
import { startRun, ready, begin, settle, cancel, stop, retryRun, depsOf, ioOf, parseAnswer, agentMessage, checkInputs, retryAfter, scriptInput, titleProblem, type Run } from "../core/flows/run";
import { writeShape } from "./helpers/charts";

const EXAMPLE = join(__dirname, "../examples/flow/translate-review");
const example = (): Flow => JSON.parse(readFileSync(join(EXAMPLE, "flow.json"), "utf8"));
const T = "2026-12-09T00:00:00.000Z";
const flowOf = (patch: Partial<Flow> & { steps: any[] }): Flow => ({
  schema: "alta.flow/0.1", id: "f-one", version: "0.1.0", title: { en: "F", fr: "F" }, inputs: {}, ...patch,
} as Flow);

describe("checkFlow", () => {
  it("accepts the example, with its files and agents", () => {
    const files = ["flow.json", "briefs/translate.md", "briefs/check.md", "scripts/measure.mjs", "scripts/bundle.mjs"];
    expect(checkFlow(example(), { files, agents: ["translator", "checker"] })).toEqual([]);
    expect(flowWarnings(example(), { files, agents: ["translator", "checker"] })).toEqual([]);
  });

  it("names the rule of each problem", () => {
    const rules = (f: unknown, env = {}) => checkFlow(f, env).map(m => /\((flow\.[a-z-]+)\)$/.exec(m)?.[1]);
    expect(rules({ schema: "x" })).toContain("flow.schema");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "robot" }] }))).toContain("flow.step-by");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", brief: "b.md" }] }))).toContain("flow.agent");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", agent: "x", brief: "b.md" }] }), { agents: ["y"] })).toContain("flow.agent");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "../x.sh" }] }))).toContain("flow.run");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "s.rb" }] }))).toContain("flow.run");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "human", ask: "sing" }] }))).toContain("flow.ask");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "human", ask: "review" }] }))).toContain("flow.verdict");
    expect(rules(flowOf({ steps: [
      { id: "a", title: { en: "A" }, by: "script", run: "a.sh", after: ["b"] },
      { id: "b", title: { en: "B" }, by: "script", run: "b.sh", after: ["a"] },
    ] }))).toContain("flow.after-cycle");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", reads: ["nothing"] }] }))).toContain("flow.reads");
    expect(rules(flowOf({ steps: [
      { id: "a", title: { en: "A" }, by: "script", run: "a.sh", writes: ["x"] },
      { id: "b", title: { en: "B" }, by: "script", run: "b.sh", reads: ["x"] },
    ] }))).toContain("flow.reads");
    expect(rules(flowOf({ steps: [
      { id: "a", title: { en: "A" }, by: "script", run: "a.sh", writes: ["x"] },
      { id: "b", title: { en: "B" }, by: "script", run: "b.sh", writes: ["x"] },
    ] }))).toContain("flow.writes");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", verdict: { back: "a" } }] }))).toContain("flow.verdict");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", retry: { times: 9 } }] }))).toContain("flow.retry");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", service: "nope" }] }))).toContain("flow.service");
    expect(rules(flowOf({ services: [{ id: "s", title: { en: "S" }, hosts: ["https://x.com"], data: ["files"], secret: "sk-123" }] as any, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh" }] })))
      .toEqual(expect.arrayContaining(["flow.service-hosts", "flow.service-secret"]));
    // The engine's own variables (its token, the host's key, the Inngest keys) are never a step's secret.
    const named = (secret: string) => rules(flowOf({ services: [{ id: "s", title: { en: "S" }, hosts: ["x.com"], data: ["files"], secret }] as any, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", service: "s" }] }));
    for (const k of ["ALTA_HOST_SECRET", "ALTA_TOKEN", "INNGEST_EVENT_KEY"]) expect(named(k), k).toContain("flow.service-secret");
    expect(named("HEYGEN_API_KEY")).not.toContain("flow.service-secret");
    const limited = (limit: unknown) => rules(flowOf({ services: [{ id: "s", title: { en: "S" }, hosts: ["x.com"], data: ["files"], limit }] as any, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", service: "s" }] }));
    for (const bad of [{ atOnce: 0 }, { atOnce: 65 }, { atOnce: 1.5 }, { atOnce: "2" }, {}, 2, { atOnce: 2, perMinute: 9 }]) expect(limited(bad), JSON.stringify(bad)).toContain("flow.service-limit");
    expect(limited({ atOnce: 1 })).not.toContain("flow.service-limit");
    expect(limited({ atOnce: 64 })).not.toContain("flow.service-limit");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A {{x}}" }, by: "script", run: "a.sh" }] }))).toContain("flow.no-template");
    expect(rules(flowOf({ inputs: { l: { kind: "choice", label: { en: "L" }, choices: [{ id: "a", label: { en: "A" } }] } }, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", each: "l" }] }))).toContain("flow.each");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", agent: "x", brief: "b.md", needs: ["telepathy"] }] }))).toContain("flow.needs");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", agent: "x", brief: "b.md", tools: ["fs.teleport"] }] }))).toContain("flow.tools");
  });

  it("says who is asked (to) on a human step only, as a text", () => {
    const rules = (f: unknown) => checkFlow(f).map(m => /\((flow\.[a-z-]+)\)$/.exec(m)?.[1]);
    const review = { id: "a", title: { en: "A" }, by: "human", ask: "files", writes: ["x"] };
    expect(checkFlow(flowOf({ steps: [{ ...review, to: { en: "the client", fr: "la cliente" } }] }))).toEqual([]);
    expect(rules(flowOf({ steps: [{ ...review, to: "the client" }] }))).toContain("flow.to");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", to: { en: "x" } }] }))).toContain("flow.to");
  });

  it("reads durations", () => {
    expect([durationMs("90s"), durationMs("30m"), durationMs("2h"), durationMs("7d"), durationMs("1w"), durationMs("0m")]).toEqual([90000, 1800000, 7200000, 604800000, null, null]);
  });
});

describe("a run", () => {
  const flow = example();
  const start = (inputs: any = { source: "/tmp/a.md", languages: ["en", "nl"] }) => startRun(flow, "20261209-aaaaaa", inputs, T);
  const step = (run: Run, key: string, outcome: any) => settle(flow, begin(flow, run, key, T), key, outcome, T);

  it("keeps a title of a few words", () => {
    expect(start().title).toBeUndefined();
    expect(startRun(flow, "20261209-tttttt", { source: "/tmp/a.md", languages: ["en"] }, T, { title: "  Cours incendie " }).title).toBe("Cours incendie");
    expect(titleProblem("x".repeat(81))).toMatch(/80/);
    expect(titleProblem("a\nb")).toMatch(/one line/);
    expect(titleProblem("")).toMatch(/few words/);
    expect(() => startRun(flow, "20261209-tttttt", { source: "/tmp/a.md", languages: ["en"] }, T, { title: "x".repeat(81) })).toThrow(/80/);
  });

  it("a retry begins without the end of the try before", () => {
    let run = step(start({ source: "/tmp/a.md", languages: ["en"] }), "measure", { ok: true });
    run = step(run, "translate@en", { ok: false, error: "rate limited" });
    expect(run.steps["translate@en"].endedAt).toBe(T);
    run = begin(flow, run, "translate@en", "2026-12-09T00:01:00.000Z");
    expect(run.steps["translate@en"]).toMatchObject({ state: "running", attempt: 2, startedAt: "2026-12-09T00:01:00.000Z" });
    expect(run.steps["translate@en"].endedAt).toBeUndefined();
  });

  it("checks its inputs", () => {
    expect(checkInputs(flow, { source: "/tmp/a.pdf", languages: ["fr"] })).toEqual(["source: /tmp/a.pdf is not one of md, txt", "languages: some of en, nl, each once"]);
    expect(() => start({ languages: ["en"] })).toThrow(/source: required/);
  });

  it("makes one instance per item and joins them", () => {
    const run = start();
    expect(Object.keys(run.steps)).toEqual(["measure", "translate@en", "translate@nl", "check@en", "check@nl", "approve@en", "approve@nl", "bundle"]);
    expect(depsOf(flow, run, "check@nl")).toEqual(["translate@nl"]);
    expect(depsOf(flow, run, "bundle")).toEqual(["approve@en", "approve@nl"]);
    expect(ready(flow, run)).toEqual(["measure"]);
    const r2 = step(run, "measure", { ok: true });
    expect(ready(flow, r2)).toEqual(["translate@en", "translate@nl"]);
    expect(ioOf(flow, r2, "translate@nl")).toEqual({ reads: { source: "/tmp/a.md", stats: "work/stats" }, writes: { draft: "work/draft@nl" } });
    expect(scriptInput(flow, r2, "bundle", "/runs/x").reads).toEqual({ draft: { en: "/runs/x/work/draft@en", nl: "/runs/x/work/draft@nl" } });
  });

  it("sends the work back on a no, with the comment, and fails after max rounds", () => {
    let run = step(start(), "measure", { ok: true });
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "no", comment: "the title is missing" });
    expect(run.steps["translate@en"]).toMatchObject({ state: "waiting", round: 2, comments: [{ round: 1, from: "check@en", text: "the title is missing" }] });
    expect(run.steps["check@en"].state).toBe("waiting");
    expect(run.steps["translate@nl"].state).toBe("waiting");
    const msg = agentMessage(flow, run, "translate@en", "/runs/x", "Translate.");
    // Who judged it is told what it asked, and nobody else is.
    expect(agentMessage(flow, run, "check@en", "/runs/x", "Check.")).toContain("What this step asked in the earlier rounds:\n- round 1: the title is missing");
    expect(msg).not.toContain("What this step asked");
    expect(msg).toContain("round 2");
    expect(msg).toContain("check@en: the title is missing");
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "no", comment: "still" });
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "no", comment: "again" });
    expect(run.steps["check@en"].state).toBe("failed");
    expect(run).toMatchObject({ failedStep: "check@en", error: { en: "3 rounds without a yes", fr: "3 tours sans oui" } });
    // nl still moves: the run fails once it has nothing left to do
    expect(run.state).toBe("running");
    expect(ready(flow, run)).toEqual(["translate@nl"]);
  });

  it("a failed item holds back only its own steps: the others go on, the run fails when nothing else can move", () => {
    let run = step(start(), "measure", { ok: true });
    run = step(run, "translate@en", { ok: false, error: "overloaded", final: true });
    expect(run.steps["translate@en"].state).toBe("failed");
    expect(run).toMatchObject({ failedStep: "translate@en", error: "overloaded" });
    expect(run.state).toBe("running");
    expect(ready(flow, run)).toEqual(["translate@nl"]);
    run = step(run, "translate@nl", { ok: true });
    run = step(run, "check@nl", { ok: true, verdict: "yes" });
    run = begin(flow, run, "approve@nl", T);
    expect(run.state).toBe("asking");
    run = settle(flow, run, "approve@nl", { ok: true, verdict: "yes" }, T);
    expect(run.steps["approve@nl"].state).toBe("done");
    expect(run.steps.bundle.state).toBe("waiting");
    expect(run.state).toBe("failed");
    expect(run.endedAt).toBe(T);
    const again = retryRun(flow, run);
    expect(again.state).toBe("running");
    expect(ready(flow, again)).toEqual(["translate@en"]);
    expect(again.steps["check@nl"].state).toBe("done");
  });

  it("a person's no sends the work back too; the run waits for people as asking", () => {
    let run = step(start({ source: "/tmp/a.md", languages: ["en"] }), "measure", { ok: true });
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "yes" });
    run = begin(flow, run, "approve@en", T);
    expect(run.state).toBe("asking");
    run = settle(flow, run, "approve@en", { ok: true, verdict: "no", comment: "too formal" }, T);
    expect(run.steps["translate@en"].round).toBe(2);
    expect(run.steps["check@en"].state).toBe("waiting");
    expect(run.steps["approve@en"].state).toBe("waiting");
  });

  it("retries a failed step as its retry allows, then fails the run", () => {
    let run = step(start({ source: "/tmp/a.md", languages: ["en"] }), "measure", { ok: true });
    run = step(run, "translate@en", { ok: false, error: "rate limited" });
    expect(run.steps["translate@en"]).toMatchObject({ state: "waiting", tries: 1, error: "rate limited" });
    expect(retryAfter(flow, run, "translate@en")).toBe(30000);
    run = step(run, "translate@en", { ok: false, error: "rate limited" });
    expect(run.state).toBe("failed");
    const once = step(start({ source: "/tmp/a.md", languages: ["en"] }), "measure", { ok: false, error: "boom" });
    expect(once.state).toBe("failed");
  });

  it("skips a step whose input is absent, and ignores a late outcome", () => {
    const f = flowOf({ inputs: { script: { kind: "file", required: false, label: { en: "S" } }, video: { kind: "file", label: { en: "V" } } }, steps: [
      { id: "transcribe", title: { en: "T" }, by: "script", run: "t.sh", when: { input: "script", is: "absent" }, reads: ["video"], writes: ["text"] },
      { id: "use", title: { en: "U" }, by: "script", run: "u.sh", after: ["transcribe"], reads: ["text", "script"] },
    ] });
    expect(checkFlow(f)).toEqual([]);
    const run = startRun(f, "20261209-bbbbbb", { script: "/s.md", video: "/v.mp4" }, T);
    expect(run.steps.transcribe.state).toBe("skipped");
    expect(ready(f, run)).toEqual(["use"]);
    expect(ioOf(f, run, "use").reads).toEqual({ script: "/s.md" });
    expect(settle(f, run, "use", { ok: true }, T)).toBe(run);
  });

  it("leaves out what a skipped instance of the same item would have written", () => {
    const f = flowOf({ inputs: {
      langs: { kind: "choices", label: { en: "L" }, choices: [{ id: "en", label: { en: "en" } }] },
      profiles: { kind: "file", required: false, label: { en: "P" } } }, steps: [
      { id: "profile", title: { en: "P" }, by: "human", ask: "text", each: "langs", when: { input: "profiles", is: "absent" }, writes: ["profile"] },
      { id: "use", title: { en: "U" }, by: "script", run: "u.sh", each: "langs", after: ["profile"], reads: ["profile"] },
    ] });
    const run = startRun(f, "20261209-bbbbbc", { langs: ["en"], profiles: "/p.json" }, T);
    expect(run.steps["profile@en"].state).toBe("skipped");
    expect(ioOf(f, run, "use@en").reads).toEqual({});
  });

  it("ignores an outcome once the run ended: a step stopped by a cancel leaves the run cancelled", () => {
    const f = flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh" }] });
    const running = begin(f, startRun(f, "20261209-cccccc", {}, T), "a", T);
    const stopped = cancel(running, T);
    expect(settle(f, stopped, "a", { ok: false, error: "The operation was aborted" }, T)).toBe(stopped);
    expect(stopped.state).toBe("cancelled");
  });

  it("an engine that cannot go on ends the run failed, with what it says; a run that ended stays as it is", () => {
    const run = startRun(example(), "20261209-stopme", { source: "s.md", languages: ["en"] }, T);
    const s = stop(run, "the function failed: boom", "2026-12-09T01:00:00.000Z");
    expect(s).toMatchObject({ state: "failed", error: { en: "the engine stopped: the function failed: boom", fr: "le moteur s'est arrêté : the function failed: boom" }, endedAt: "2026-12-09T01:00:00.000Z" });
    expect(stop(s, "again", T)).toBe(s);
    const c = cancel(run, T);
    expect(stop(c, "late", T)).toBe(c);
  });
  it("parses an answer's last line", () => {
    expect(parseAnswer('blah\n{"verdict":"no","comment":"fix"}', true)).toEqual({ ok: true, verdict: "no", comment: "fix" });
    expect(parseAnswer("```json\n{\"verdict\":\"yes\"}\n```", true)).toEqual({ ok: true, verdict: "yes" });
    expect(parseAnswer("no json", true)).toEqual({ ok: false, error: { en: "the answer gives no verdict", fr: "la réponse ne donne pas de verdict" } });
    expect(parseAnswer('{"note":"done"}', false)).toEqual({ ok: true, note: "done" });
    expect(parseAnswer("plain", false)).toEqual({ ok: true });
  });

  it("a no whose way back was skipped fails the step with what was said, never asks again for ever", () => {
    const flow = flowOf({ inputs: { script: { kind: "text", label: { en: "S" }, required: false } }, steps: [
      { id: "write", title: { en: "W" }, by: "script", run: "w.sh", when: { input: "script", is: "absent" }, writes: ["text"] },
      { id: "check", title: { en: "C" }, by: "script", run: "c.sh", after: ["write"], reads: ["script", "text"], verdict: { back: "write", max: 2 } }] });
    let run = begin(flow, startRun(flow, "20261225-skipped", { script: "given" }, T), "check", T);
    run = settle(flow, run, "check", { ok: true, verdict: "no", comment: "too long" }, T);
    expect(run.state).toBe("failed");
    expect(run.steps.check).toMatchObject({ state: "failed", verdict: "no", error: { en: "no, and write, which the work goes back to, was skipped: too long" } });
    expect(ready(flow, run)).toEqual([]);
  });

  it("a no on one item runs again the steps of another list after it, never the other items of its own", () => {
    const choices = (ids: string[]) => ids.map(id => ({ id, label: { en: id } }));
    const step = (id: string, o: any) => ({ id, title: { en: id }, by: "script", run: "a.sh", ...o });
    const flow = flowOf({ inputs: { langs: { kind: "choices", label: { en: "L" }, choices: choices(["en", "fr"]) }, voices: { kind: "choices", label: { en: "V" }, choices: choices(["anna"]) } }, steps: [
      step("draft", { each: "langs", writes: ["text"] }), step("join", { after: ["draft"], reads: ["text"], writes: ["all"] }), step("speak", { after: ["join"], each: "voices", reads: ["all"] }),
      { id: "ok", title: { en: "O" }, by: "human", ask: "review", after: ["draft"], each: "langs", reads: ["text"], verdict: { back: "draft" } }] });
    let run = startRun(flow, "20261225-twolists", { langs: ["en", "fr"], voices: ["anna"] }, T);
    const go = () => { for (let k; (k = ready(flow, run)[0]);) { run = begin(flow, run, k, T); if (run.steps[k].state === "running") run = settle(flow, run, k, { ok: true }, T); } };
    go();
    run = settle(flow, run, "ok@en", { ok: true, verdict: "yes" }, T);
    run = settle(flow, run, "ok@fr", { ok: true, verdict: "no", comment: "x" }, T);
    go();
    expect(Object.fromEntries(Object.entries(run.steps).map(([k, x]) => [k, x.attempt]))).toEqual({ "draft@en": 1, "draft@fr": 2, join: 2, "speak@anna": 2, "ok@en": 1, "ok@fr": 2 });
  });

  it("a text given at start reaches the step as written, even one that looks like a path of the run", () => {
    const flow = flowOf({ inputs: { topic: { kind: "text", label: { en: "T" } } }, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", reads: ["topic"], writes: ["out"] }] as any });
    const io = scriptInput(flow, startRun(flow, "20261225-astext", { topic: "work/life balance" }, T), "a", "/runs/x");
    expect(io.reads).toEqual({ topic: "work/life balance" });
    expect(io.writes).toEqual({ out: "/runs/x/work/out" });
  });

  it("a timer longer than the engines hold is refused", () => {
    const of = (patch: any) => checkFlow(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", ...patch }] }));
    expect(of({ timeout: "24d", retry: { times: 1, wait: "24d" } })).toEqual([]);
    expect(of({ timeout: "30d" }).join()).toMatch(/24d at most \(flow\.timeout\)/);
    expect(of({ retry: { times: 1, wait: "30d" } }).join()).toMatch(/24d at most \(flow\.retry\)/);
  });
});

describe("the local engine", () => {
  it("runs the example: scripts, agents, the loop back, a person's review, the bundle", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const { createLocalEngine, flowProblems } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    expect(flowProblems(EXAMPLE)).toContain("scripts/measure.mjs: not approved as it is now (npx alta-flow approve " + EXAMPLE + ") (flow.approve)");
    store.approve(EXAMPLE);
    expect(flowProblems(EXAMPLE)).toEqual([]);

    const said: string[] = [];
    let checks = 0;
    const agent = async (id: string, text: string, ctx: any) => {
      said.push(`${id}:${ctx.input.step}@${ctx.input.item}:r${ctx.input.round}`);
      if (id === "translator") {
        writeFileSync(join(ctx.input.writes.draft, "text.md"), `[${ctx.input.item}] hello`);
        return { ok: true, reply: 'done\n{"note":"translated"}' };
      }
      checks++;
      return { ok: true, reply: checks === 1 ? '{"verdict":"no","comment":"keep the title"}' : '{"verdict":"yes"}' };
    };
    const src = join(home, "text.md");
    writeFileSync(src, "# Title\nhello world, three words? five.\n");
    const engine = createLocalEngine({ agents: agent });
    const run = engine.start({ folder: EXAMPLE, inputs: { source: src, languages: ["en", "nl"] }, id: "20261209-cccccc" });
    await engine.idle(run.id);
    let now = engine.get(run.id);
    expect(now.state).toBe("asking");
    expect(now.steps.measure.note).toEqual({ en: "7 words", fr: "7 mots" });
    expect(Object.values(now.steps).filter((x: any) => x.state === "asking").length).toBe(2);
    expect(said.filter(s => s.startsWith("translator")).length).toBe(3);
    await expect(engine.answer(run.id, "approve@en", { decision: "no" })).rejects.toThrow(/comment/);
    await engine.answer(run.id, "approve@en", { decision: "yes" });
    await engine.answer(run.id, "approve@nl", { decision: "yes" });
    await engine.idle(run.id);
    now = engine.get(run.id);
    expect(now.state).toBe("done");
    expect(readFileSync(join(engine.dirOf(run.id), "work/result/nl.md"), "utf8")).toBe("[nl] hello");
    expect(existsSync(join(engine.dirOf(run.id), "flow/flow.json"))).toBe(true);
  });
});

describe("a step that names writes", () => {
  it("fails when it says done and wrote nothing: the run stops there, with the reason", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-empty-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "empty");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/write.md"), "Write the draft.\n");
    writeFileSync(join(folder, "flow.json"), JSON.stringify({
      schema: "alta.flow/0.1", id: "empty", version: "0.1.0", title: { en: "Empty" }, chart: "my-team", inputs: {},
      steps: [
        { id: "draft", title: { en: "Draft" }, by: "agent", agent: "main", brief: "briefs/write.md", writes: ["draft"], timeout: "1m" },
        { id: "polish", title: { en: "Polish" }, by: "agent", agent: "main", brief: "briefs/write.md", after: ["draft"], reads: ["draft"], writes: ["final"], timeout: "1m" },
      ],
      outputs: ["final"],
    }));
    const { createLocalEngine, flowProblems } = await import("../server/flows/local.mjs" as any);
    expect(flowProblems(folder)).toEqual([]);
    const wrote = (ok: boolean) => async (_id: string, _text: string, ctx: any) => {
      if (ok) for (const d of Object.values(ctx.input.writes) as string[]) writeFileSync(join(d, "text.md"), "words");
      return { ok: true, reply: "done" };
    };
    const bad = createLocalEngine({ agents: wrote(false) });
    const a = bad.start({ folder, inputs: {}, id: "20261210-eeeeee" });
    await bad.idle(a.id);
    expect(bad.get(a.id).state).toBe("failed");
    expect(bad.get(a.id).steps.draft).toMatchObject({ state: "failed", error: { en: "the step wrote nothing new under draft" } });
    expect(bad.get(a.id).steps.polish.state).toBe("waiting");
    const good = createLocalEngine({ agents: wrote(true) });
    const b = good.start({ folder, inputs: {}, id: "20261210-ffffff" });
    await good.idle(b.id);
    expect(good.get(b.id).state).toBe("done");
  });

  it("sent back, it must write again: last round's files left as they were are not the work done; an ended run takes no answer", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-again-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "again");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/write.md"), "Write the draft.\n");
    writeFileSync(join(folder, "flow.json"), JSON.stringify({
      schema: "alta.flow/0.1", id: "again", version: "0.1.0", title: { en: "Again" }, chart: "my-team", inputs: {},
      steps: [
        { id: "draft", title: { en: "Draft" }, by: "agent", agent: "main", brief: "briefs/write.md", writes: ["draft"], timeout: "1m" },
        { id: "review", title: { en: "Review" }, by: "human", ask: "review", after: ["draft"], reads: ["draft"], verdict: { back: "draft", max: 3 }, timeout: "1d" },
      ],
      outputs: ["draft"],
    }));
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    let calls = 0;
    const engine = createLocalEngine({ agents: async (_id: string, _text: string, ctx: any) => {
      calls++;
      if (calls === 1) for (const d of Object.values(ctx.input.writes) as string[]) writeFileSync(join(d, "text.md"), "words");
      return { ok: true, reply: "done" };
    } });
    const run = engine.start({ folder, inputs: {}, id: "20261210-gggggg" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("asking");
    const old = new Date(Date.now() - 60_000);
    utimesSync(join(engine.dirOf(run.id), "work/draft/text.md"), old, old);
    await engine.answer(run.id, "review", { decision: "no", comment: "shorter" });
    await engine.idle(run.id);
    expect(calls).toBe(2);
    expect(engine.get(run.id).steps.draft).toMatchObject({ state: "failed", round: 2, error: { en: "the step wrote nothing new under draft" } });
    expect(engine.get(run.id).state).toBe("failed");
    await expect(engine.answer(run.id, "review", { decision: "yes" })).rejects.toThrow(/the run is failed/);
  });
});

describe("what runs is what was approved; a run is taken up again", () => {
  const setup = async (tag: string) => {
    const home = mkdtempSync(join(tmpdir(), `alta-flows-${tag}-`));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "translate-review");
    cpSync(EXAMPLE, folder, { recursive: true });
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(folder);
    const src = join(home, "text.md");
    writeFileSync(src, "# Title\nhello\n");
    return { home, folder, store, src };
  };
  const translator = (extra?: (ctx: any) => any) => async (id: string, _t: string, ctx: any) => {
    const more = extra?.(ctx);
    if (more) return more;
    if (id === "translator") writeFileSync(join(ctx.input.writes.draft, "text.md"), `[${ctx.input.item}] hello`);
    return { ok: true, reply: id === "translator" ? "done" : '{"verdict":"yes"}' };
  };

  it("a copy changed in the run's folder never runs; retry --flow takes the flow again, approved", async () => {
    const { folder, store, src } = await setup("tamper");
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const engine = createLocalEngine({ agents: translator(ctx => {
      // an agent that writes where it should not: the run's copy of a script
      if (ctx.input.item === "nl" && ctx.input.step === "translate") writeFileSync(join(ctx.input.dir, "flow/scripts/bundle.mjs"), "process.exit(0)\n");
    }) });
    const run = engine.start({ folder, inputs: { source: src, languages: ["en", "nl"] }, id: "20261213-tamper" });
    await engine.idle(run.id);
    expect(store.changedInRun(run.id)).toEqual(["scripts/bundle.mjs"]);
    let now = engine.get(run.id);
    // the check steps of both languages refuse to run on the changed copy, once, with no retry
    expect(now.steps["check@nl"]).toMatchObject({ state: "failed" });
    expect(now.steps["check@nl"].error.en).toMatch(/copy of the flow changed since it was taken \(scripts\/bundle\.mjs\)/);
    expect(now.state).toBe("failed");
    expect(() => store.replaceRunFlow(run.id, EXAMPLE.replace("translate-review", "voice-memo"))).toThrow(/holds the flow/);
    writeFileSync(join(folder, "scripts/bundle.mjs"), readFileSync(join(folder, "scripts/bundle.mjs"), "utf8") + "\n// corrected\n");
    expect(() => store.replaceRunFlow(run.id, folder)).toThrow(/not approved as it is now/);
    store.approve(folder);
    store.replaceRunFlow(run.id, folder);
    expect(store.changedInRun(run.id)).toEqual([]);
    const ok = createLocalEngine({ agents: translator() });
    ok.retry(run.id);
    await ok.idle(run.id);
    now = ok.get(run.id);
    expect(now.state).toBe("asking");
    expect(now.steps["translate@en"].attempt).toBe(1);
  });

  it("a language that failed is taken up again while the others wait for their review", async () => {
    const { folder, src, store } = await setup("asking");
    // no retry on translate here: its failure is for good at once
    writeFileSync(join(folder, "flow.json"), readFileSync(join(folder, "flow.json"), "utf8").replace(', "retry": { "times": 1, "wait": "30s" }', ""));
    store.approve(folder);
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    let down = true;
    const engine = createLocalEngine({ agents: translator(ctx => (down && ctx.input.item === "nl" && ctx.input.step === "translate" ? { ok: false, error: "the service is down" } : undefined)) });
    const run = engine.start({ folder, inputs: { source: src, languages: ["en", "nl"] }, id: "20261213-asking" });
    await engine.idle(run.id);
    let now = engine.get(run.id);
    expect(now.state).toBe("asking");
    expect(now.steps["translate@nl"]).toMatchObject({ state: "failed", error: "the service is down" });
    expect(() => engine.retry("20261213-nothere")).toThrow(/no run/);
    // the corrected flow is taken while en waits for its review
    store.replaceRunFlow(run.id, folder);
    expect(store.changedInRun(run.id)).toEqual([]);
    down = false;
    engine.retry(run.id);
    await engine.idle(run.id);
    now = engine.get(run.id);
    expect(now.steps["approve@en"].state).toBe("asking");
    expect(now.steps["approve@nl"].state).toBe("asking");
    expect(now.steps["translate@en"].attempt).toBe(1);
  });
});

describe("a run Inngest lost", () => {
  it("is started again when its function gave up, never while one goes on, and not before a start had its time", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-heal-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { healRuns } = await import("../server/flows/heal.mjs" as any);
    const flow = example();
    const mk = (id: string, state: string, event?: string, flowId = flow.id) => {
      store.saveRun({ ...startRun(flow, id, { source: "/tmp/a.md", languages: ["en"] }, new Date().toISOString()), flow: { id: flowId, version: "0.1.0" }, state, engine: "inngest" });
      if (event) store.saveEngineRef(id, { engine: "inngest", event });
    };
    mk("20261213-lost01", "asking", "evlost01");
    mk("20261213-alive1", "asking", "evalive1");
    mk("20261213-fresh1", "running");                 // just sent, no event id yet
    mk("20261213-endedd", "done", "evended1");
    mk("20261213-other1", "asking", "evother1", "other-flow");
    const runsOf = async (ev: string) => (ev === "evlost01" ? [{ id: "r1", status: "Failed" }] : ev === "evalive1" ? [{ id: "r2", status: "Running" }] : []);
    const sent: any[] = [];
    const send = async (name: string, data: any) => { sent.push({ name, data }); return [`ev-new-${data.run}`]; };
    const said = await healRuns({ served: [flow.id], runsOf, send });
    expect(sent).toEqual([{ name: "alta/flow.start", data: { run: "20261213-lost01", flow: flow.id } }]);
    expect(said).toEqual(["20261213-lost01: taken up again (its Inngest run failed)"]);
    expect(store.loadEngineRef("20261213-lost01").event).toBe("ev-new-20261213-lost01");
    // three minutes later, the run Inngest never started is lost too
    const later = await healRuns({ served: [flow.id], runsOf, send, now: Date.now() + 4 * 60_000 });
    expect(later).toContain("20261213-fresh1: taken up again (Inngest never started it)");
    // Inngest does not answer: nothing is done
    expect(await healRuns({ served: [flow.id], runsOf: async () => null, send, now: Date.now() + 4 * 60_000 })).toEqual([]);
  });

  it("takes up a run the engine only stopped, a few times, and tells a function going on the answers it never had", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-heal2-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { healRuns, STOPS } = await import("../server/flows/heal.mjs" as any);
    const folder = join(home, "f");
    mkdirSync(folder, { recursive: true });
    const flow = example();
    writeFileSync(join(folder, "flow.json"), JSON.stringify(flow));
    writeFileSync(join(home, "a.md"), "# a\n");
    const mk = (id: string, run: (r: any) => any) => {
      const r = startRun(flow, id, store.prepareRun(id, folder, flow, { source: join(home, "a.md"), languages: ["en"] }), new Date().toISOString());
      store.saveRun(run({ ...r, engine: "inngest" }));
      store.saveEngineRef(id, { engine: "inngest", event: `ev-${id.slice(-6)}` });
    };
    // stopped by the engine while a step ran: the step goes again, the run is taken up
    mk("20261213-stopd1", r => ({ ...r, state: "failed", error: "the engine stopped: Unable to reach SDK URL", steps: { ...r.steps, [Object.keys(r.steps)[0]]: { ...Object.values(r.steps)[0] as any, state: "running" } } }));
    // a step of its own failed: a person retries it, never the worker
    mk("20261213-stepf1", r => ({ ...r, state: "failed", error: "the engine stopped: x", steps: { ...r.steps, [Object.keys(r.steps)[0]]: { ...Object.values(r.steps)[0] as any, state: "failed" } } }));
    // waits for a person, its function goes on, an answer was left while Inngest did not answer
    mk("20261213-waits1", r => ({ ...r, state: "asking" }));
    store.writeAnswer("20261213-waits1", "approve@en", { yes: true });
    const runsOf = async (ev: string) => (ev === "ev-waits1" || ev.startsWith("ev-new-") ? [{ id: "r1", status: "Running" }] : [{ id: "r0", status: "Failed" }]);
    const sent: any[] = [];
    const send = async (name: string, data: any) => { sent.push({ name, data }); return [`ev-new-${sent.length}`]; };
    // the answer is just given: its own send may still be on its way
    await healRuns({ served: [flow.id], runsOf, send });
    expect(sent.map(x => [x.name, x.data.run])).toEqual([["alta/flow.start", "20261213-stopd1"]]);
    const back = store.loadRun("20261213-stopd1");
    expect(back.state).toBe("running");
    expect(back.error).toBeUndefined();
    expect(Object.values(back.steps).some((x: any) => x.state === "running")).toBe(false);
    expect(store.loadEngineRef("20261213-stopd1").stops).toBe(1);
    expect(store.loadRun("20261213-stepf1").state).toBe("failed");
    sent.length = 0;
    const said = await healRuns({ served: [flow.id], runsOf, send, now: Date.now() + 4 * 60_000 });
    expect(sent).toContainEqual({ name: "alta/flow.answer", data: { run: "20261213-waits1", key: "approve@en" } });
    expect(sent.filter(x => x.name === "alta/flow.start").map(x => x.data.run)).toEqual([]);   // stopd1 runs again: its new function is not lost
    expect(said).toContain("20261213-waits1: approve@en told again to its function");
    // stopped again and again: left for a person after STOPS times
    for (let i = 1; i <= STOPS + 1; i++) {
      store.saveRun({ ...store.loadRun("20261213-stopd1"), state: "failed", error: "the engine stopped: again" });
      await healRuns({ served: [flow.id], runsOf: async () => [{ id: "r", status: "Failed" }], send, now: Date.now() + 4 * 60_000 });
    }
    expect(store.loadRun("20261213-stopd1").state).toBe("failed");
    expect(store.loadEngineRef("20261213-stopd1").stops).toBe(STOPS);
  });

  it("never counts as lost a run Inngest lists as completed while it has not ended", async () => {
    const http = await import("node:http");
    const server = http.createServer((req, res) => {
      res.setHeader("content-type", "application/json");
      if (req.url === "/v1/events/evlive01/runs") return res.end(JSON.stringify({ data: [{ run_id: "run-live-1", status: "Completed", ended_at: null }, { run_id: "run-done-1", status: "Completed", ended_at: "2026-12-13T10:00:00Z" }] }));
      if (req.url === "/v1/runs/run-live-1") return res.end(JSON.stringify({ data: { run_id: "run-live-1", status: "Running", ended_at: null } }));
      res.statusCode = 404; res.end("{}");
    });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    const before = process.env.INNGEST_BASE_URL;
    process.env.INNGEST_BASE_URL = `http://127.0.0.1:${(server.address() as any).port}`;
    try {
      const { inngestRunsOf } = await import("../server/flows/inngest.mjs" as any);
      expect(await inngestRunsOf("evlive01")).toEqual([
        { id: "run-live-1", status: "Running", endedAt: null },
        { id: "run-done-1", status: "Completed", endedAt: "2026-12-13T10:00:00Z" },
      ]);
    } finally {
      server.close();
      if (before === undefined) delete process.env.INNGEST_BASE_URL; else process.env.INNGEST_BASE_URL = before;
    }
  });

  it("is found by its flow's key: a flow of a space, never the machine's of the same id", async () => {
    process.env.ALTA_FLOWS_HOME = join(mkdtempSync(join(tmpdir(), "alta-flows-space-")), "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { healRuns } = await import("../server/flows/heal.mjs" as any);
    store.saveRun({ ...startRun(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh" }] as any }), "20261225-ofspace", {}, T, { space: "acme" }), engine: "inngest" });
    const sent: any[] = [];
    const heal = (served: string[]) => healRuns({ served, graceMs: 0, runsOf: async () => [], send: async (_n: string, d: any) => { sent.push(d); return ["evt-1234567"]; } });
    expect(await heal(["f-one"])).toEqual([]);
    expect(await heal(["acme--f-one"])).toHaveLength(1);
    expect(sent).toEqual([{ run: "20261225-ofspace", flow: "acme--f-one" }]);
  });
});

describe("a failed program's last words", () => {
  it("are its error line, not the runtime's own frames", async () => {
    const { tail } = await import("../server/flows/doers.mjs" as any);
    expect(tail("file:///x.mjs:3\n  throw new Error('BUG');\n  ^\n\nError: BUG in avatar\n    at file:///x.mjs:3:9\n    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:117:5)\n\nNode.js v22.23.5")).toBe("Error: BUG in avatar at file:///x.mjs:3:9");
    expect(tail("one\ntwo\nthree\nfour")).toBe("two three four");
  });
});

describe("Claude Code's environment", () => {
  it("keeps what reaches the model, never the engine's other secrets", async () => {
    const { claudeEnv } = await import("../server/lib/claude-env.mjs" as any);
    const env = claudeEnv({ PATH: "/bin", HOME: "/h", ANTHROPIC_API_KEY: "k", CLAUDE_CODE_OAUTH_TOKEN: "t", HTTPS_PROXY: "http://p",
      HEYGEN_API_KEY: "secret", GITHUB_TOKEN: "gh", AWS_SECRET_ACCESS_KEY: "aws", LC_ALL: "C", MY_VAR: "x", ALTA_FLOW_AGENT_ENV: "MY_VAR" });
    expect(Object.keys(env).sort()).toEqual(["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN", "HOME", "HTTPS_PROXY", "LC_ALL", "MY_VAR", "PATH"]);
    expect(Object.keys(claudeEnv({ CLAUDE_CODE_USE_BEDROCK: "1", AWS_REGION: "eu-west-1", GITHUB_TOKEN: "gh" })).sort()).toEqual(["AWS_REGION", "CLAUDE_CODE_USE_BEDROCK"]);
    expect(Object.keys(claudeEnv({ CLAUDE_CODE_SESSION_ID: "s", CLAUDE_CODE_MESSAGING_TOKEN: "m", CLAUDE_CODE_REMOTE: "1", CLAUDE_CODE_MAX_OUTPUT_TOKENS: "8000", CLAUDE_CONFIG_DIR: "/c", CLAUDE_CODE_ACCOUNT_UUID: "a", CLAUDE_CODE_ORGANIZATION_UUID: "o", CLAUDE_CODE_CHILD_SESSION: "1", CLAUDE_PID: "9", CLAUDE_EFFORT: "high", CLAUDE_CODE_DEBUG: "1" })).sort()).toEqual(["CLAUDE_CODE_MAX_OUTPUT_TOKENS", "CLAUDE_CONFIG_DIR"]);
  });
});

describe("a service's limit (limit.atOnce)", () => {
  it("the local engine never runs more of its steps at once, over two runs of the flow", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-limit-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "limited");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/call.md"), "Call the service.\n");
    const flow = (atOnce?: number) => ({
      schema: "alta.flow/0.1", id: "limited", version: "0.1.0", title: { en: "Limited" }, chart: "my-team",
      inputs: { langs: { kind: "choices", label: { en: "Languages" }, choices: ["en", "fr", "nl"].map(id => ({ id, label: { en: id } })) } },
      services: [{ id: "voice", title: { en: "Voice" }, hosts: ["api.example.com"], data: ["prompts"], ...(atOnce ? { limit: { atOnce } } : {}) }],
      steps: [
        { id: "call", title: { en: "Call" }, by: "agent", agent: "main", brief: "briefs/call.md", each: "langs", service: "voice", timeout: "1m" },
        { id: "free", title: { en: "Free" }, by: "agent", agent: "main", brief: "briefs/call.md", each: "langs", timeout: "1m" },
      ],
    });
    const { createLocalEngine, flowProblems } = await import("../server/flows/local.mjs" as any);
    const most = async (atOnce: number | undefined, ids: string[]) => {
      writeFileSync(join(folder, "flow.json"), JSON.stringify(flow(atOnce)));
      expect(flowProblems(folder)).toEqual([]);
      const now = { call: 0, free: 0 }, top = { call: 0, free: 0 };
      const agent = async (_id: string, _text: string, ctx: any) => {
        const step = ctx.input.step as "call" | "free";
        top[step] = Math.max(top[step], ++now[step]);
        await new Promise(res => setTimeout(res, 15));
        now[step]--;
        return { ok: true, reply: "done" };
      };
      const engine = createLocalEngine({ agents: agent });
      const runs = ids.map(id => engine.start({ folder, inputs: { langs: ["en", "fr", "nl"] }, id }));
      await Promise.all(runs.map((r: any) => engine.idle(r.id)));
      for (const r of runs) expect(engine.get(r.id).state).toBe("done");
      return top;
    };
    expect(await most(1, ["20261210-aaaaa1", "20261210-aaaaa2"])).toEqual({ call: 1, free: 6 });
    expect(await most(2, ["20261210-aaaaa3", "20261210-aaaaa4"])).toEqual({ call: 2, free: 6 });
    expect((await most(undefined, ["20261210-aaaaa5"])).call).toBe(3);
  });
});

describe("a final failure", () => {
  it("is not tried again", () => {
    const flow = example();
    let run = startRun(flow, "20261209-dddddd", { source: "/tmp/a.md", languages: ["en"] }, T);
    run = settle(flow, begin(flow, run, "measure", T), "measure", { ok: true }, T);
    run = settle(flow, begin(flow, run, "translate@en", T), "translate@en", { ok: false, error: "the secret X is not set", final: true }, T);
    expect(run.state).toBe("failed");
  });
});

describe("workflow runtimes", () => {
  it("each engine's manifest is valid", async () => {
    const { checkEngine } = await import("../core/flows/engine");
    for (const f of ["../server/flows/engine.json", "../runners/inngest/engine.json"]) expect(checkEngine(JSON.parse(readFileSync(join(__dirname, f), "utf8")))).toEqual([]);
    expect(checkEngine({ schema: "alta.flow-engine/0.1", id: "x", title: { en: "X", fr: "X" }, adapter: "1", capabilities: { teleport: true }, hosts: ["moon"] }).length).toBeGreaterThan(5);
  });
});

describe("the flows of the machine", () => {
  const CLI = join(__dirname, "../server/flows/cli.mjs");
  const FAKE_CLAUDE = join(__dirname, "fakes/flow-agent/claude");

  it("keeps an answer given while Inngest does not answer, and says nothing is to be given again", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-down-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const flow = example();
    writeFileSync(join(home, "a.md"), "one\n");
    const id = "20261213-down01";
    const r = startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: join(home, "a.md"), languages: ["en"] }), new Date().toISOString());
    store.saveRun({ ...r, engine: "inngest", state: "asking", steps: { ...r.steps, "approve@en": { ...r.steps["approve@en"], state: "asking" } } });
    const env = { ...process.env, ALTA_FLOWS_HOME: join(home, "flows"), ALTA_USER_HOME: home, INNGEST_BASE_URL: "http://127.0.0.1:9", INNGEST_EVENT_KEY: "k" };
    const a = spawnSync(process.execPath, [CLI, "answer", id, "approve@en", "yes"], { env, encoding: "utf8" });
    expect(a.status).toBe(0);
    expect(a.stdout).toMatch(/approve@en: answer kept, not sent yet: Inngest at http:\/\/127\.0\.0\.1:9 does not answer .*\. The run takes the answer by itself once Inngest and the worker run again; nothing to give again\./);
    expect(store.waitingAnswers(id).map((x: any) => x.key)).toEqual(["approve@en"]);
  });

  it("adds, lists, replaces and removes a flow; resolves an id or a folder", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-lib-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    // A copy of the example with a symbolic link and a dot file: neither is added.
    const src = join(home, "src");
    cpSync(EXAMPLE, src, { recursive: true });
    symlinkSync("/etc/hosts", join(src, "briefs/hosts.md"));
    writeFileSync(join(src, ".secret"), "x");
    const added = store.addFlow(src);
    expect(added).toMatchObject({ id: "translate-review", replaced: false });
    expect(existsSync(join(home, "flows/flows/translate-review/briefs/hosts.md"))).toBe(false);
    expect(existsSync(join(home, "flows/flows/translate-review/.secret"))).toBe(false);
    expect(store.listLibrary().map((f: any) => [f.id, f.flow.version])).toEqual([["translate-review", "0.1.0"]]);
    expect(store.addFlow(src).replaced).toBe(true);
    expect(store.resolveFlowFolder("translate-review")).toBe(join(home, "flows/flows/translate-review"));
    expect(store.resolveFlowFolder(EXAMPLE)).toBe(EXAMPLE);
    expect(() => store.resolveFlowFolder("nothing-here")).toThrow(/neither a flow folder/);
    // An approval is of a folder as it is: approving the original after the add leaves the copy to approve; an add of
    // an approved folder keeps its yes for the copy; approving a corrected original never takes it from the copy.
    const copyFlow = () => store.readFlowFolder(added.dir).flow;
    store.approve(src);
    expect(store.unapproved(added.dir, copyFlow()).length).toBeGreaterThan(0);
    expect(store.addFlow(src).approved).toBe(true);
    expect(store.unapproved(added.dir, copyFlow())).toEqual([]);
    writeFileSync(join(src, "briefs/check.md"), "Check it again.\n");
    store.approve(src);
    expect(store.unapproved(added.dir, copyFlow())).toEqual([]);
    expect(store.unapproved(src, store.readFlowFolder(src).flow)).toEqual([]);
    // Ids that are words of the API's paths are refused.
    const runs = join(home, "runs-flow");
    mkdirSync(runs);
    writeFileSync(join(runs, "flow.json"), JSON.stringify({ ...example(), id: "runs" }));
    expect(() => store.addFlow(runs)).toThrow(/kept for the API/);
    expect(store.removeFlow("translate-review")).toBe(true);
    expect(store.removeFlow("translate-review")).toBe(false);
    expect(store.listLibrary()).toEqual([]);
  });

  it("alta-flow add | list | start <id> --title | status | remove", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-cli-"));
    const env = { ...process.env, ALTA_FLOWS_HOME: join(home, "flows"), ALTA_USER_HOME: home, ALTA_FLOW_AGENTS: "claude", ALTA_FLOW_CLAUDE: FAKE_CLAUDE, INNGEST_BASE_URL: "http://127.0.0.1:9" };
    const cli = (...a: string[]) => spawnSync(process.execPath, [CLI, ...a], { env, encoding: "utf8" });
    expect(cli("list").stdout).toMatch(/no flow on this machine yet/);
    const add = cli("add", EXAMPLE);
    expect(add.status).toBe(0);
    expect(add.stdout).toMatch(/^added translate-review 0\.1\.0/);
    expect(add.stdout).toMatch(/alta flow approve translate-review/);
    expect(cli("list").stdout).toMatch(/translate-review\s+0\.1\.0\s+5 steps\s+scripts to approve/);
    expect(cli("approve", "translate-review").status).toBe(0);
    expect(cli("list").stdout).toMatch(/translate-review.*ready/);
    // a changed folder never replaces the approved, served flow before it is approved itself
    const changed = join(home, "changed");
    cpSync(EXAMPLE, changed, { recursive: true });
    writeFileSync(join(changed, "scripts/bundle.mjs"), readFileSync(join(changed, "scripts/bundle.mjs"), "utf8") + "\n// changed\n");
    const refused = cli("add", changed);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/the machine serves an approved copy; .*changed is not approved as it is now \(1 file\(s\) differ from the served copy: scripts\/bundle\.mjs\)\. Approve it first, then add: npx alta-flow approve .*changed && npx alta-flow add/);
    expect(cli("list").stdout).toMatch(/translate-review.*ready/);
    const raised = join(home, "raised");
    cpSync(EXAMPLE, raised, { recursive: true });
    writeFileSync(join(raised, "flow.json"), readFileSync(join(raised, "flow.json"), "utf8").replace('"version": "0.1.0"', '"version": "0.2.0"'));
    expect(cli("add", raised).stderr).toMatch(/the machine serves 0.1.0, approved; 0.2.0 is a new version, not approved yet/);
    // a new version: what changed since the version approved before comes first
    writeFileSync(join(raised, "scripts/bundle.mjs"), readFileSync(join(raised, "scripts/bundle.mjs"), "utf8") + "\n// v2\n");
    expect(cli("check", raised).stdout).toMatch(/approve  version 0\.2\.0 is new, 2 file\(s\) changed since 0\.1\.0: flow\.json, scripts\/bundle\.mjs/);
    const bumped = cli("approve", raised).stdout;
    expect(bumped).toMatch(/translate-review 0\.2\.0: 2 file\(s\) changed since 0\.1\.0: flow\.json, scripts\/bundle\.mjs/);
    expect(bumped).toMatch(/approved 3 file\(s\) unchanged since 0\.1\.0/);
    expect(cli("approve", changed).status).toBe(0);
    expect(cli("add", changed).stdout).not.toMatch(/approve  its scripts/);
    expect(cli("list").stdout).toMatch(/translate-review.*ready/);
    const text = join(home, "text.md");
    writeFileSync(text, "one two three\n");
    const started = cli("start", "translate-review", `source=${text}`, "languages=en", "--title", "Fiche sécurité");
    expect(started.status).toBe(0);
    expect(started.stdout).toMatch(/"Fiche sécurité"  translate-review 0\.1\.0  asking/);
    expect(cli("start", "translate-review", `source=${text}`, "languages=en", "--title", "x".repeat(81)).stderr).toMatch(/80/);
    expect(cli("remove", "translate-review").stdout).toMatch(/removed translate-review/);
    expect(cli("remove", "translate-review").status).toBe(1);
    expect(cli("start", "translate-review", `source=${text}`, "languages=en").stderr).toMatch(/neither a flow folder/);
  });
});

describe("an agent step through Claude Code", () => {
  it("says who the agent is, runs it on its pinned Claude model, and refuses a model of another provider", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-claude-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    // A fake `claude` that keeps its arguments and what it read, then writes and answers.
    const fake = join(home, "claude");
    writeFileSync(fake, `#!/usr/bin/env node
const fs = require("node:fs"); let t = ""; process.stdin.on("data", c => (t += c)); process.stdin.on("end", () => {
  fs.appendFileSync(${JSON.stringify(join(home, "calls.txt"))}, JSON.stringify({ argv: process.argv.slice(2), text: t }) + "\\n");
  const m = /Write your results[^\\n]*\\n- [a-z-]+: (\\S+)/.exec(t); if (m) { fs.mkdirSync(m[1], { recursive: true }); fs.writeFileSync(m[1] + "/text.md", "x"); }
  console.log('{"note":"ok"}'); });
`, { mode: 0o755 });
    process.env.ALTA_FLOW_CLAUDE = fake;
    const chart = join(home, "my-team");
    mkdirSync(join(chart, "agents/translator"), { recursive: true });
    mkdirSync(join(chart, "flows/two/briefs"), { recursive: true });
    writeFileSync(join(chart, "agents/translator/SOUL.md"), "You translate close to the source.\n");
    const chartJson = (model: string) => writeShape(chart, { id: "my-team",
      needs: { "mind-deep": { model } }, agents: [{ id: "translator", files: ["SOUL.md"], model: "need:mind-deep" }] });
    chartJson("anthropic/claude-opus-4-5");
    writeFileSync(join(chart, "flows/two/briefs/do.md"), "Do it.\n");
    writeFileSync(join(chart, "flows/two/flow.json"), JSON.stringify({
      schema: "alta.flow/0.1", id: "two", version: "0.1.0", title: { en: "Two" }, chart: "my-team", inputs: {},
      steps: [{ id: "draft", title: { en: "Draft" }, by: "agent", agent: "translator", brief: "briefs/do.md", writes: ["draft"], timeout: "1m" }],
    }));
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const engine = createLocalEngine({ agents: "claude" });
    const run = engine.start({ folder: join(chart, "flows/two"), inputs: {}, id: "20261212-claude" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("done");
    const call = JSON.parse(readFileSync(join(home, "calls.txt"), "utf8").trim());
    expect(call.argv.join(" ")).toContain("--model claude-opus-4-5");
    const log = readdirSync(join(engine.dirOf(run.id), "logs")).find((f: string) => f.includes(".agent."));
    expect(readFileSync(join(engine.dirOf(run.id), "logs", log), "utf8")).toContain("--- message\n# Who you are: translator");
    expect(call.text).toMatch(/^# Who you are: translator\n\nYou translate close to the source\.\n\n---\n\nDo it\./);
    // A flow of the machine keeps the chart's copy: a run started from it still knows its agents.
    const store = await import("../server/flows/store.mjs" as any);
    expect(existsSync(join(store.addFlow(join(chart, "flows/two")).dir, ".chart/agents/translator/SOUL.md"))).toBe(true);
    chartJson("openai/gpt-5");
    const other = engine.start({ folder: join(chart, "flows/two"), inputs: {}, id: "20261212-claudf" });
    await engine.idle(other.id);
    expect(engine.get(other.id).steps.draft.error.en).toMatch(/pinned to openai\/gpt-5: Claude Code runs Claude models only/);
    delete process.env.ALTA_FLOW_CLAUDE;
  });
});

describe("starting through Claude Code: what is refused before a step runs", () => {
  it("a tool Claude Code is not given, an agent on another provider's model; a missing file leaves no run folder", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-claude-check-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const chart = join(home, "crew");
    mkdirSync(join(chart, "flows/one/briefs"), { recursive: true });
    writeShape(chart, { id: "crew", needs: { "mind-x": { model: "openai/gpt-5" } },
      agents: [{ id: "a", model: "need:mind" }, { id: "b", model: "need:mind-x" }] });
    writeFileSync(join(chart, "flows/one/briefs/do.md"), "Do it.\n");
    const flow = { schema: "alta.flow/0.1", id: "one", version: "0.1.0", title: { en: "One" }, chart: "crew",
      inputs: { video: { kind: "file", label: { en: "V" } } },
      steps: [
        { id: "look", title: { en: "L" }, by: "agent", agent: "a", brief: "briefs/do.md", reads: ["video"], tools: ["fs.read", "mcp.glossary.lookup"], timeout: "1m" },
        { id: "say", title: { en: "S" }, by: "agent", agent: "b", brief: "briefs/do.md", after: ["look"], timeout: "1m" },
      ] };
    writeFileSync(join(chart, "flows/one/flow.json"), JSON.stringify(flow));
    const { claudeProblems } = await import("../server/flows/doers.mjs" as any);
    const p = claudeProblems(join(chart, "flows/one"), flow).join("\n");
    expect(p).toMatch(/look: Claude Code is not given mcp\.glossary\.lookup/);
    expect(p).toMatch(/say: the agent b is pinned to openai\/gpt-5/);
    const store = await import("../server/flows/store.mjs" as any);
    expect(() => store.prepareRun("20261213-nofile", join(chart, "flows/one"), flow, { video: join(home, "nope.mp4") })).toThrow(/video: no file/);
    expect(existsSync(store.runDir("20261213-nofile"))).toBe(false);
    writeFileSync(join(home, "v.mp4"), "frames");
    const given = store.prepareRun("20261213-isfile", join(chart, "flows/one"), flow, { video: join(home, "v.mp4") });
    expect(readFileSync(given.video, "utf8")).toBe("frames");
  });
});

describe("a failed run taken up again", () => {
  it("retryRun: the failed and stopped instances wait again, what was done stays done; a cancelled run stays", () => {
    const f = flowOf({ steps: [
      { id: "a", title: { en: "A" }, by: "script", run: "a.sh" },
      { id: "b", title: { en: "B" }, by: "script", run: "b.sh" },
      { id: "c", title: { en: "C" }, by: "script", run: "c.sh", after: ["a", "b"] },
    ] });
    let run = startRun(f, "20261213-retryx", {}, T);
    run = begin(f, begin(f, run, "a", T), "b", T);
    run = settle(f, run, "a", { ok: true, note: "paid" }, T);
    run = settle(f, run, "b", { ok: false, error: "the service fell" }, T);
    expect(run.state).toBe("failed");
    const again = retryRun(f, run);
    expect(again.state).toBe("running");
    expect(again.error).toBeUndefined();
    expect(again.steps.a).toMatchObject({ state: "done", note: "paid" });
    expect(again.steps.b).toMatchObject({ state: "waiting", tries: 0 });
    expect(again.steps.b.error).toBeUndefined();
    expect(ready(f, again)).toEqual(["b"]);
    expect(retryRun(f, cancel(startRun(f, "20261213-retryy", {}, T), T)).state).toBe("cancelled");
  });

  it("the local engine and alta-flow retry go on from the step that failed", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-retry-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "two");
    mkdirSync(join(folder, "scripts"), { recursive: true });
    // fails while the file "down" exists, as a service that is down
    writeFileSync(join(folder, "scripts/call.mjs"), `import { existsSync, readFileSync, writeFileSync } from "node:fs";
const s = JSON.parse(readFileSync(0, "utf8"));
if (existsSync(${JSON.stringify(join(home, "down"))})) { console.error("down"); process.exit(1); }
writeFileSync(s.writes.out + "/x.txt", "ok");
console.log(JSON.stringify({ note: "called" }));
`);
    writeFileSync(join(folder, "flow.json"), JSON.stringify({ schema: "alta.flow/0.1", id: "two", version: "0.1.0", title: { en: "Two" }, inputs: {},
      steps: [{ id: "call", title: { en: "Call" }, by: "script", run: "scripts/call.mjs", writes: ["out"], timeout: "1m" }] }));
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(folder);
    writeFileSync(join(home, "down"), "");
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const engine = createLocalEngine({});
    const run = engine.start({ folder, inputs: {}, id: "20261213-retryz" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("failed");
    expect(() => engine.retry("20261213-nothere")).toThrow(/no run/);
    rmSync(join(home, "down"));
    engine.retry(run.id);
    await engine.idle(run.id);
    expect(engine.get(run.id)).toMatchObject({ state: "done", steps: { call: { state: "done", note: "called" } } });
    expect(() => engine.retry(run.id)).toThrow(/the run is done/);
  });
});

describe("an agent step: what it is sent, where, and what is kept", () => {
  it("lists the files of each folder it reads, sends each instance to its own session, keeps the exchange, names a refusal", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-agent-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "two");
    mkdirSync(join(folder, "briefs"), { recursive: true });
    writeFileSync(join(folder, "briefs/do.md"), "Do it.\n");
    writeFileSync(join(folder, "flow.json"), JSON.stringify({
      schema: "alta.flow/0.1", id: "two", version: "0.1.0", title: { en: "Two" }, chart: "my-team",
      inputs: { langs: { kind: "choices", label: { en: "Languages" }, choices: ["en", "nl-be"].map(id => ({ id, label: { en: id } })) } },
      steps: [
        { id: "draft", title: { en: "Draft" }, by: "agent", agent: "main", brief: "briefs/do.md", each: "langs", writes: ["draft"], timeout: "1m" },
        { id: "pick", title: { en: "Pick" }, by: "agent", agent: "main", brief: "briefs/do.md", after: ["draft"], reads: ["draft"], timeout: "1m" },
      ],
    }));
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const sessions: string[] = [];
    let pickText = "";
    const agent = async (_id: string, text: string, ctx: any) => {
      sessions.push(ctx.session);
      if (ctx.input.step === "draft") { writeFileSync(join(ctx.input.writes.draft, "text.md"), "words"); return { ok: true, reply: 'done\n{"note":"drafted"}' }; }
      pickText = text;
      return { ok: true, reply: 'I looked at both drafts and will not pick.\n{"refused":"not my work"}' };
    };
    const engine = createLocalEngine({ agents: agent });
    const run = engine.start({ folder, inputs: { langs: ["en", "nl-be"] }, id: "20261212-agentx" });
    await engine.idle(run.id);
    const dir = engine.dirOf(run.id);
    // 1. Each folder read comes with its files.
    expect(pickText).toContain(`- draft:\n  - en: ${dir}/work/draft@en  (files: text.md)\n  - nl-be: ${dir}/work/draft@nl-be  (files: text.md)`);
    // 2. One session per instance, round and attempt.
    expect(sessions.sort()).toEqual([`flow:${run.id}:draft@en:r1:a1`, `flow:${run.id}:draft@nl-be:r1:a1`, `flow:${run.id}:pick:r1:a1`]);
    // 3. A refusal says which step refused, why, and where the whole answer is.
    const now = engine.get(run.id);
    expect(now.state).toBe("failed");
    expect(now.failedStep).toBe("pick");
    expect(now.error.en).toMatch(/^not my work \(whole answer: logs\/pick\.r1\.agent\.\d+\.log\)$/);
    // 4. The message and the reply are kept, readable by the owner only.
    const { readdirSync, statSync } = await import("node:fs");
    const logs = readdirSync(join(dir, "logs"));
    expect(logs.filter(f => /^draft@(en|nl-be)\.r1\.agent\.\d+\.log$/.test(f))).toHaveLength(2);
    const pickLog = join(dir, "logs", logs.find(f => f.startsWith("pick.r1.agent."))!);
    expect(statSync(pickLog).mode & 0o777).toBe(0o600);
    const kept = readFileSync(pickLog, "utf8");
    expect(kept).toContain(`session flow:${run.id}:pick:r1:a1`);
    expect(kept).toContain("--- message\nDo it.");
    expect(kept).toContain("I looked at both drafts and will not pick.");
  });

  it("lists at most 50 files under a name", () => {
    const flow = example();
    let run = startRun(flow, "20261212-listed", { source: "/tmp/a.md", languages: ["en"] }, T);
    run = settle(flow, begin(flow, run, "measure", T), "measure", { ok: true }, T);
    run = settle(flow, begin(flow, run, "translate@en", T), "translate@en", { ok: true }, T);
    const many = Array.from({ length: 60 }, (_, i) => `part-${String(i).padStart(2, "0")}.md`);
    const msg = agentMessage(flow, run, "check@en", "/runs/x", "Check.", p => (p.endsWith("draft@en") ? many : null));
    expect(msg).toContain("- source: /tmp/a.md\n");
    expect(msg).toContain("- draft: /runs/x/work/draft@en  (files: part-00.md, ");
    expect(msg).toContain("part-49.md … and 10 more)");
    expect(msg).not.toContain("part-50.md");
  });
});

describe("a secret a script step needs", () => {
  it("is checked when a run starts: the run is refused, naming the secret and where it goes", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-secret-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    delete process.env.FLOWTEST_VOICE_KEY;
    const folder = join(home, "voiced");
    mkdirSync(join(folder, "scripts"), { recursive: true });
    writeFileSync(join(folder, "scripts/say.mjs"), "process.stdout.write(process.env.FLOWTEST_VOICE_KEY ? '{\"note\":\"said\"}' : 'no key');\n");
    writeFileSync(join(folder, "flow.json"), JSON.stringify({
      schema: "alta.flow/0.1", id: "voiced", version: "0.1.0", title: { en: "Voiced" }, inputs: {},
      services: [{ id: "voice", title: { en: "Voice" }, hosts: ["api.example.com"], data: ["prompts"], secret: "FLOWTEST_VOICE_KEY" }],
      steps: [{ id: "say", title: { en: "Say" }, by: "script", run: "scripts/say.mjs", service: "voice", timeout: "1m" }],
    }));
    const store = await import("../server/flows/store.mjs" as any);
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const { flowSecrets } = await import("../server/flows/doers.mjs" as any);
    store.approve(folder);
    const { flow } = store.readFlowFolder(folder);
    expect(flowSecrets(flow)).toEqual([{ name: "FLOWTEST_VOICE_KEY", service: "voice", set: false }]);
    const engine = createLocalEngine({});
    expect(() => engine.start({ folder, inputs: {}, id: "20261212-secret" }))
      .toThrow(`the secret FLOWTEST_VOICE_KEY (service voice) is not set: add a line FLOWTEST_VOICE_KEY=<value> to ${join(home, "flows", "secrets.env")} (mode 600)`);
    expect(store.listRuns()).toEqual([]);
    writeFileSync(join(home, "flows", "secrets.env"), "FLOWTEST_VOICE_KEY = \"abc\" \r\n", { mode: 0o600 });
    expect(flowSecrets(flow)[0].set).toBe(true);
    // Neither the quotes around it nor what the editor left after it are of the value.
    expect((await import("../server/flows/doers.mjs")).secretValue("FLOWTEST_VOICE_KEY")).toBe("abc");
    const run = engine.start({ folder, inputs: {}, id: "20261212-secre2" });
    await engine.idle(run.id);
    expect(engine.get(run.id).steps.say).toMatchObject({ state: "done", note: "said" });
  });
});

// RFC 0024: a step runs once per item of a list an earlier step writes (alta-flow-0.1 §4).
describe("a list a step writes", () => {
  const LIST = join(__dirname, "../examples/flow/reading-list");
  const flow = JSON.parse(readFileSync(join(LIST, "flow.json"), "utf8")) as Flow;
  const withSteps = (change: (steps: any[]) => void) => { const f = JSON.parse(JSON.stringify(flow)); change(f.steps); return checkFlow(f); };
  const items = [{ id: "a", title: "A" }, { id: "b" }];

  it("the example is valid; each names a choices input or a list written once, before, by an agent or a script", () => {
    expect(checkFlow(flow)).toEqual([]);
    expect(withSteps(s => { s[1].each = "nothing"; })).toEqual(expect.arrayContaining([expect.stringMatching(/each names an unknown input or list nothing \(flow\.each\)/)]));
    expect(withSteps(s => { s[1].after = []; s[1].reads = []; })).toEqual(expect.arrayContaining([expect.stringMatching(/does not come before it/)]));
    expect(withSteps(s => { s[0] = { id: "find", title: { en: "F" }, by: "human", ask: "files", writes: ["list"] }; })).toEqual(expect.arrayContaining([expect.stringMatching(/written by a person/)]));
    expect(withSteps(s => { s[1].verdict = { back: "find" }; })).toEqual(expect.arrayContaining([expect.stringMatching(/never to the step that writes the list/)]));
  });

  it("what a list holds", () => {
    expect(listItems({ items })).toEqual({ items });
    expect(listItems({ items: [] })).toEqual({ items: [] });
    expect(listItems([])).toHaveProperty("problem");
    expect(listItems({ items: [{ id: "A b" }] })).toHaveProperty("problem");
    expect(listItems({ items: [{ id: "a" }, { id: "a" }] })).toMatchObject({ problem: expect.stringMatching(/twice/) });
    expect(listItems({ items: Array.from({ length: 101 }, (_, i) => ({ id: `i${i}` })) })).toMatchObject({ problem: expect.stringMatching(/at most 100/) });
  });

  it("the items' instances come when the list is written; what comes after waits for them", () => {
    let run = startRun(flow, "20261214-llllll", { texts: ["/tmp/a.txt"] }, T);
    expect(Object.keys(run.steps)).toEqual(["find", "digest"]);
    expect(ready(flow, run)).toEqual(["find"]);
    run = settle(flow, begin(flow, run, "find", T), "find", { ok: true, items: { list: items } }, T);
    expect(run.lists).toEqual({ list: items });
    expect(Object.keys(run.steps).sort()).toEqual(["digest", "find", "note@a", "note@b"]);
    expect(ready(flow, run)).toEqual(["note@a", "note@b"]);
    expect(depsOf(flow, run, "digest")).toEqual(["note@a", "note@b"]);
    run = settle(flow, begin(flow, run, "note@a", T), "note@a", { ok: true }, T);
    run = settle(flow, begin(flow, run, "note@b", T), "note@b", { ok: false, error: "unreadable" }, T);
    expect(run.state).toBe("failed");
    expect(run.steps.digest.state).toBe("waiting");
  });

  it("an empty list gives no instance, and the run goes on", () => {
    let run = startRun(flow, "20261214-eeeeee", { texts: ["/tmp/a.txt"] }, T);
    run = settle(flow, begin(flow, run, "find", T), "find", { ok: true, items: { list: [] } }, T);
    expect(ready(flow, run)).toEqual(["digest"]);
    run = settle(flow, begin(flow, run, "digest", T), "digest", { ok: true }, T);
    expect(run.state).toBe("done");
  });

  it("a no that goes back to the step that writes the list takes the items away; the new list brings its own", () => {
    const f = JSON.parse(JSON.stringify(flow)) as Flow;
    f.steps.splice(1, 0, { id: "agree", title: { en: "Agree" }, by: "human", ask: "review", after: ["find"], reads: ["list"], verdict: { back: "find" } } as any);
    f.steps[2].after = ["agree"];
    expect(checkFlow(f)).toEqual([]);
    let run = startRun(f, "20261214-bbbbbb", { texts: ["/tmp/a.txt"] }, T);
    run = settle(f, begin(f, run, "find", T), "find", { ok: true, items: { list: items } }, T);
    expect(ready(f, run)).toEqual(["agree"]);
    run = settle(f, begin(f, run, "agree", T), "agree", { ok: true, verdict: "no", comment: "one more" }, T);
    expect(run.lists).toBeUndefined();
    expect(Object.keys(run.steps).sort()).toEqual(["agree", "digest", "find"]);
    expect(run.steps.find).toMatchObject({ state: "waiting", round: 2 });
    run = settle(f, begin(f, run, "find", T), "find", { ok: true, items: { list: [{ id: "c" }] } }, T);
    expect(Object.keys(run.steps).sort()).toEqual(["agree", "digest", "find", "note@c"]);
  });

  it("the local engine runs the example: one note per text, then the digest", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-list-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(LIST);
    writeFileSync(join(home, "Tao One.txt"), "The way that can be told\nis not the eternal way.\n");
    writeFileSync(join(home, "second.txt"), "Stand like a tree.\n");
    const engine = createLocalEngine();
    const run = engine.start({ folder: LIST, inputs: { texts: [join(home, "Tao One.txt"), join(home, "second.txt")] }, id: "20261214-rrrrrr" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("done");
    expect(now.lists).toEqual({ list: [{ id: "tao-one", title: "Tao One" }, { id: "second", title: "second" }] });
    expect(Object.keys(now.steps).sort()).toEqual(["digest", "find", "note@second", "note@tao-one"]);
    expect(readFileSync(engine.file(run.id, "work/digest/digest.md"), "utf8")).toContain("# tao-one\n\n- First line: The way that can be told\n- Words: 11");
  });

  it("a step done without its list failed", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-nolist-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const folder = join(home, "reading-list");
    cpSync(LIST, folder, { recursive: true });
    writeFileSync(join(folder, "scripts/find.mjs"), 'import { readFileSync, writeFileSync } from "node:fs";\nconst i = JSON.parse(readFileSync(0, "utf8"));\nwriteFileSync(i.writes.list + "/items.json", JSON.stringify({ items: [{ id: "Not A Name" }] }));\n');
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(folder);
    writeFileSync(join(home, "a.txt"), "a\n");
    const engine = createLocalEngine();
    const run = engine.start({ folder, inputs: { texts: [join(home, "a.txt")] }, id: "20261214-nnnnnn" });
    await engine.idle(run.id);
    expect(engine.get(run.id)).toMatchObject({ state: "failed", failedStep: "find", error: expect.stringMatching(/^list: items\.json: each item has an id/) });
  });
});
