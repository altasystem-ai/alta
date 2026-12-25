// What a line of the install downloads before its turn (`ahead`, RFC 0071): when it starts, how it is followed, the
// executor that runs a module's `download` script beside an install, and what the standard refuses.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { EXECUTORS } from "../core/runs/executors";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { AHEAD_SPEED, aheadOf, followAhead, installClock, journey, planOf, rowsOf, screensOf, type AheadS, type GameAnswer } from "../packages/ui-core/src/index";
import { servedGame } from "../packages/ui/harness/wake";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";

const GUIDE = JSON.parse(readFileSync(join(import.meta.dirname, "..", "desktop/setup/journey.json"), "utf8"));
const G = screensOf(GUIDE)!;

describe("when a line downloads before its turn", () => {
  const host: Host = { ...REF_HOSTS.local, machine: { cores: 10, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } as never };
  const all = journey(GUIDE, { game: servedGame(host, {}), checks: {}, proven: {}, host } as GameAnswer, {}, { shipped: ["alta-os", "flows-inngest", "core-agents", "local-transcription", "memory-upkeep"] });
  const picks = { "assistant/value-agent": "openclaw", "assistant/need-mind": "claude", "team/need-embeddings": "ollama" };
  const at = (done: string[], now: Partial<Parameters<typeof aheadOf>[2]> = {}) => {
    const v = { ...all, steps: all.steps.map(s => ({ ...s, state: done.includes(`${s.beat}/${s.step}`) ? "done" as const : "todo" as const })) };
    return aheadOf(v, rowsOf(G, v, picks), { speed: 600, ...now }).map(r => r.row.id);
  };
  it("nothing before the agent answers, then the voice model, then the large model once the memory is there", () => {
    expect(at([])).toEqual([]);
    expect(at(["assistant/part-mind"])).toEqual(["voice"]);
    expect(at(["assistant/part-mind", "team/part-memory"])).toEqual(["voice", "upkeep"]);
  });
  it("nothing on a slow network, on the line going, or when the machine has it", () => {
    const done = ["assistant/part-mind", "team/part-memory"];
    expect(at(done, { speed: AHEAD_SPEED - 1 })).toEqual([]);
    expect(at(done, { row: "voice" })).toEqual(["upkeep"]);
    expect(at(done, { holds: ["qwen3:8b"] })).toEqual(["voice"]);
  });
  it("the clock says the network's speed: slow once slow lines are seen", () => {
    const clock = installClock();
    expect(clock.speed()).toBe(600);
    for (let m = 0; m <= 15; m += 1 / 6) clock([{ minutes: 4, mb: 900, gone: m / 15 }], { at: m * 60_000, waits: false });
    expect(clock.speed()).toBeLessThan(AHEAD_SPEED);
  });
  it("what is downloaded ahead is no longer counted in what is left", () => {
    const row = { id: "x", title: "x", steps: [], size: 5200, minutes: 10 };
    expect(planOf(row, [], 0.5)).toMatchObject({ mb: 2600 });
    expect(planOf(row, [], 1).minutes).toBeLessThan(2);
  });
});

describe("a download followed to its end", () => {
  const ahead = { do: "model.pull", args: { model: "m" } };
  const follow = async (plans: object[], views: object[]) => {
    const said: AheadS[] = [], agreed: string[] = []; let p = 0, v = 0;
    await followAhead({
      plan: async () => ({ planId: `p${p}`, card: plans[Math.min(p++, plans.length - 1)] }),
      agree: async (id: string) => { agreed.push(id); return { id: "r", state: "running" }; },
      run: async () => views[Math.min(v++, views.length - 1)],
    } as never, ahead, s => said.push(s), { every: 1 });
    return { said, agreed };
  };
  it("agreed once, its percentage never going back, a job left going still followed", async () => {
    const r = await follow([{}], [{ state: "running", progress: { percent: 40 } }, { state: "ok", result: { running: true }, progress: { percent: 30 } }, { state: "ok", result: { running: false } }]);
    expect(r.agreed).toHaveLength(1);
    expect(r.said).toEqual([{ state: "going", percent: 40 }, { state: "going", percent: 40 }, { state: "done", percent: 100 }]);
  });
  it("one already going is followed, never started twice; one already there is done", async () => {
    expect(await follow([{ following: "r9" }], [{ state: "ok" }])).toEqual({ agreed: [], said: [{ state: "done", percent: 100 }] });
    expect((await follow([{ already: { en: "x", fr: "x" } }], [])).said).toEqual([{ state: "done", percent: 100 }]);
  });
  it("failed: tried three times, then left to the line's own steps", async () => {
    const r = await follow([{}], [{ state: "failed" }]);
    expect(r.agreed).toHaveLength(3);
    expect(r.said).toEqual([{ state: "off", percent: 0 }]);
  });
});

describe("the standard", () => {
  const problems = (ahead: unknown) => { const g = structuredClone(GUIDE); g.screens.install.find((r: any) => r.id === "voice").ahead = ahead; return checkOnboarding(g, new Set(g.beats.map((b: any) => b.quest))).join("\n"); };
  const ok = { after: "assistant/part-mind", do: "module.download", args: { id: "local-transcription" } };
  it("takes only an executor that downloads, with its arguments, after a step of another line", () => {
    expect(problems(ok)).toBe("");
    expect(problems({ ...ok, do: "workflow.install" })).toMatch(/not an executor that only downloads \(module\.download, model\.pull\)/);
    expect(problems({ ...ok, args: { id: "nothing" } })).toMatch(/ahead: /);
    expect(problems({ ...ok, after: "voice/part-model" })).toMatch(/a step of a line before it/);
    expect(problems({ ...ok, after: "voice/nowhere" })).not.toBe("");
  });
  it("such an executor holds one thing of its own, never the machine, and says how far it is", () => {
    for (const e of EXECUTORS.filter(x => x.ahead)) expect(e, e.id).toMatchObject({ lock: { only: expect.any(String) }, net: "install", progress: true });
  });
});

describe("module.download", () => {
  let srv: Running, home = "";
  beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "setup-ahead-"));
    srv = await launchServer(["--allow-install", "--allow-setup"], { env: { ...sandboxEnv(home), FAKE_ZSH_LINE_MS: "300" }, home });
  }, 30_000);
  afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });
  const post = async (p: string, body: unknown) => (await fetch(srv.base + p, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  const get = async (id: string) => (await fetch(`${srv.base}/api/runs/${id}`, { headers: { "X-Alta-Token": "test-token" } })).json();

  it("runs the module's own script and says how far it is; asked again, it is followed", async () => {
    const t = { executor: "module.download", args: { id: "local-transcription" } };
    const plan = await post("/api/runs/plan", t);
    expect(plan.card.command).toBe("modules/local-transcription/scripts/install.sh");
    const run = await post("/api/runs/run", { planId: plan.planId, agree: true, executor: t.executor });
    expect((await post("/api/runs/plan", t)).card.following).toBe(run.id);
    let v = run; const seen: number[] = [];
    for (let i = 0; i < 80 && v.state === "running"; i++) { await new Promise(r => setTimeout(r, 100)); v = await get(run.id); if (v.progress) seen.push(v.progress.percent); }
    expect(v.state).toBe("ok");
    expect(seen).toContain(30);
    expect(calls(home).filter(c => c.bin === "zsh")).toHaveLength(1);
  });
  it("a module without such a script: said on the card, nothing runs", async () => {
    const plan = await post("/api/runs/plan", { executor: "module.download", args: { id: "briefing" } });
    expect(plan.card.blocked.en).toMatch(/nothing to download/);
  });
});
