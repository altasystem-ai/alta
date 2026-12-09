// alta.flow/0.1 and alta.run/0.1: the flow's rules, the run's rules (order, items, joins, the verdict loop, retry), and
// the local engine on the example flow with its real scripts and a fake agent, in a temporary home.
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFlow, flowWarnings, durationMs, type Flow } from "../core/flows/flow";
import { startRun, ready, begin, settle, depsOf, ioOf, parseAnswer, agentMessage, checkInputs, retryAfter, scriptInput, type Run } from "../core/flows/run";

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
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A {{x}}" }, by: "script", run: "a.sh" }] }))).toContain("flow.no-template");
    expect(rules(flowOf({ inputs: { l: { kind: "choice", label: { en: "L" }, choices: [{ id: "a", label: { en: "A" } }] } }, steps: [{ id: "a", title: { en: "A" }, by: "script", run: "a.sh", each: "l" }] }))).toContain("flow.each");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", agent: "x", brief: "b.md", needs: ["telepathy"] }] }))).toContain("flow.needs");
    expect(rules(flowOf({ steps: [{ id: "a", title: { en: "A" }, by: "agent", agent: "x", brief: "b.md", tools: ["fs.teleport"] }] }))).toContain("flow.tools");
  });

  it("reads durations", () => {
    expect([durationMs("90s"), durationMs("30m"), durationMs("2h"), durationMs("7d"), durationMs("1w"), durationMs("0m")]).toEqual([90000, 1800000, 7200000, 604800000, null, null]);
  });
});

describe("a run", () => {
  const flow = example();
  const start = (inputs: any = { source: "/tmp/a.md", languages: ["en", "nl"] }) => startRun(flow, "20261209-aaaaaa", inputs, T);
  const step = (run: Run, key: string, outcome: any) => settle(flow, begin(flow, run, key, T), key, outcome, T);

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
    expect(msg).toContain("round 2");
    expect(msg).toContain("check@en: the title is missing");
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "no", comment: "still" });
    run = step(run, "translate@en", { ok: true });
    run = step(run, "check@en", { ok: true, verdict: "no", comment: "again" });
    expect(run.state).toBe("failed");
    expect(run.error).toBe("check@en: 3 rounds without a yes");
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

  it("parses an answer's last line", () => {
    expect(parseAnswer('blah\n{"verdict":"no","comment":"fix"}', true)).toEqual({ ok: true, verdict: "no", comment: "fix" });
    expect(parseAnswer("```json\n{\"verdict\":\"yes\"}\n```", true)).toEqual({ ok: true, verdict: "yes" });
    expect(parseAnswer("no json", true)).toEqual({ ok: false, error: "the answer gives no verdict" });
    expect(parseAnswer('{"note":"done"}', false)).toEqual({ ok: true, note: "done" });
    expect(parseAnswer("plain", false)).toEqual({ ok: true });
  });
});

describe("the local engine", () => {
  it("runs the example: scripts, agents, the loop back, a person's review, the bundle", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const { createLocalEngine, flowProblems } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    expect(flowProblems(EXAMPLE)).toContain("scripts/measure.mjs: not approved as it is now (alta-flow approve " + EXAMPLE + ") (flow.approve)");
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
    expect(now.steps.measure.note).toBe("7 words");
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
