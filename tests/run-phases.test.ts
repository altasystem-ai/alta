// The phases of a run (docs/standards/runs-routes-checks.md, "The plan card" and the executor table): the table's
// rule, the lists of core/runs/phases.ts, the percent of the whole run, the engine's sub-steps mapped to phases, and
// the card the server makes from them.
import { describe, expect, it } from "vitest";
import { phaseNow, phaseParts, phasePercent, type CardPhase } from "../core/runs/card";
import { EXECUTORS, executorPhases, executorTableProblems, type ExecutorInfo } from "../core/runs/executors";
import { ALTA_PART_PHASES } from "../core/runs/phases";

const alta = await import("../server/exec/alta.mjs" as any);

const ph = (id: string, weight?: number): CardPhase => ({ id, title: { en: id, fr: id }, ...(weight === undefined ? {} : { weight }) });

describe("the executor table: a run that reports progress names its phases", () => {
  const base: ExecutorInfo = { id: "x.y", cap: "install", os: ["macos"], hosted: false, writes: true, undo: "none" };
  const bad = (over: Partial<ExecutorInfo>) => executorTableProblems([{ ...base, ...over }]).join("\n");

  it("every executor of the table that reports progress declares real phases, and only those", () => {
    expect(executorTableProblems()).toEqual([]);
    for (const e of EXECUTORS) expect(!!e.phases, e.id).toBe(!!e.progress);
    expect(EXECUTORS.filter(e => e.progress).map(e => e.id).sort()).toEqual(expect.arrayContaining(
      ["setup.base", "setup.alta-apply", "setup.fresh-start", "runtime.install", "model.pull", "pkg.install", "workflow.install", "backup.run", "voice.make", "setup.alta-os"]));
  });
  it("refuses progress without phases, and phases without progress", () => {
    expect(bad({ progress: true })).toMatch(/x\.y: an executor that reports progress declares its phases/);
    expect(bad({ phases: [ph("a")] })).toMatch(/phases belong to an executor that reports progress/);
  });
  it("refuses an empty list, a bad id, a repeated id, a title without French, a weight that is not positive", () => {
    expect(bad({ progress: true, phases: [] })).toMatch(/phases are a list of one or more/);
    expect(bad({ progress: true, phases: [ph("Bad Id")] })).toMatch(/is a short word/);
    expect(bad({ progress: true, phases: [ph("a"), ph("a")] })).toMatch(/phase a is listed twice/);
    expect(bad({ progress: true, phases: [{ id: "a", title: { en: "A" } as never }] })).toMatch(/title in English and French/);
    expect(bad({ progress: true, phases: [ph("a", 0)] })).toMatch(/weight is a positive number/);
  });
  it("phases by an argument: a closed list of values, one list for each and no other", () => {
    const lists = { one: [ph("a")], two: [ph("b")] };
    expect(bad({ progress: true, args: { part: ["one", "two"] }, phases: { by: "part", lists } })).toBe("");
    expect(bad({ progress: true, args: { part: { pattern: "^.+$" } } as never, phases: { by: "part", lists } })).toMatch(/phases by part: an argument with a closed list of values/);
    expect(bad({ progress: true, args: { part: ["one", "two", "three"] }, phases: { by: "part", lists } })).toMatch(/no list for three/);
    expect(bad({ progress: true, args: { part: ["one"] }, phases: { by: "part", lists } })).toMatch(/two is not one of its values/);
  });
  it("the phases of a run for its arguments: the list, or the one its argument picks", () => {
    expect(executorPhases("setup.alta-apply", { part: "mind" })?.map(p => p.id)).toEqual(ALTA_PART_PHASES.mind.map(p => p.id));
    expect(executorPhases("setup.alta-apply", { part: "nope" })).toBeUndefined();
    expect(executorPhases("pkg.install", { pkg: "ffmpeg" })?.map(p => p.id)).toEqual(["download", "install"]);
    expect(executorPhases("runtime.read", {})).toBeUndefined();
  });
  it("a phase about the runtime says the bound runtime's name from its manifest, else a neutral title; never a function on the card", () => {
    const title = (rt?: string) => executorPhases("setup.alta-apply", { part: "mind" }, EXECUTORS, rt)!.find(p => p.id === "provider")!.title;
    expect(title("openclaw")).toEqual({ en: "The model in OpenClaw", fr: "Le modèle dans OpenClaw" });
    expect(title("hermes")).toEqual({ en: "The model in Hermes Agent", fr: "Le modèle dans Hermes Agent" });
    expect(title()).toEqual({ en: "The model, set for the agents", fr: "Le modèle, réglé pour les agents" });
    expect(title("nope")).toEqual(title());
    for (const p of executorPhases("setup.alta-apply", { part: "machine" }, EXECUTORS, "openclaw")!) expect("named" in p, p.id).toBe(false);
  });
  it("a phase for another choice is left out, its weight with it; the argument absent, it stays", () => {
    const ids = (args: Record<string, unknown>) => executorPhases("setup.alta-apply", args)!.map(p => p.id);
    expect(ids({ part: "mind", model: "local" })).not.toContain("claude");
    expect(ids({ part: "mind", model: "claude" })).toContain("claude");
    expect(ids({ part: "mind" })).toContain("claude");
    expect(ids({ part: "mind", channel: "none" })).not.toContain("telegram");
    expect(ids({ part: "agents", channel: "none" })).toEqual(["owner", "workspace", "agents"]);
    expect(ids({ part: "agents", channel: "telegram" })).toContain("topics");
    for (const p of executorPhases("setup.alta-apply", { part: "mind", model: "local" })!) expect("when" in p, p.id).toBe(false);
    // Renormalized: owner 1, workspace 0.5, agents 3 → the agents phase starts at 1.5 / 4.5.
    const agents = executorPhases("setup.alta-apply", { part: "agents", channel: "none" })!;
    expect(phasePercent(agents, "agents", 0)).toBe(33);
    expect(phasePercent(executorPhases("setup.alta-apply", { part: "agents", channel: "telegram" })!, "agents", 0)).toBe(40);
  });
  it("refuses a when that names no closed argument, or a value it does not have", () => {
    const args = { mode: ["a", "b"], name: { kind: "text" as const, max: 10 } } as ExecutorInfo["args"];
    expect(bad({ progress: true, args, phases: [{ ...ph("x"), when: { arg: "mode", is: ["a"] } } as never] })).toBe("");
    expect(bad({ progress: true, args, phases: [{ ...ph("x"), when: { arg: "name", is: ["a"] } } as never] })).toMatch(/when names a closed argument of the executor/);
    expect(bad({ progress: true, args, phases: [{ ...ph("x"), when: { arg: "nope", is: ["a"] } } as never] })).toMatch(/when names a closed argument/);
    expect(bad({ progress: true, args, phases: [{ ...ph("x"), when: { arg: "mode", is: ["z"] } } as never] })).toMatch(/when\.is lists values of mode/);
  });
  it("refuses a runtime-named title that does not say the runtime's name", () => {
    const named = (n: { en: string; fr: string }) => ({ en: `In ${n.en}`, fr: "Dedans" });
    expect(bad({ progress: true, phases: [{ ...ph("a"), named } as never] })).toMatch(/its title with the runtime's name says that name/);
  });
});

describe("the percent of the whole run, and the parts the page shows", () => {
  const list = [ph("a", 1), ph("b", 3)];
  it("the weights of the phases before, plus the share done of the one going", () => {
    expect(phasePercent(list, "a", 0)).toBe(0);
    expect(phasePercent(list, "a", 100)).toBe(25);
    expect(phasePercent(list, "b", 0)).toBe(25);
    expect(phasePercent(list, "b", 50)).toBe(63);
    expect(phasePercent(list, "b", -5)).toBe(25);
    expect(phasePercent([ph("x"), ph("y")], "y", 0)).toBe(50);   // weight 1 by default
  });
  it("the parts: done, running, still to do; the one going in words", () => {
    const card = { title: "x", phases: list };
    expect(phaseParts(card, { phase: "b" }).map(p => p.state)).toEqual(["done", "running"]);
    expect(phaseParts(card, null, "en", true).map(p => p.state)).toEqual(["done", "done"]);
    expect(phaseNow(card, { phase: "b" })).toEqual({ id: "b", title: "b" });
    expect(phaseNow(card, { phase: "z" })).toBeNull();
  });
});

describe("the Alta install: the engine's sub-steps make the phases of each part", () => {
  it("the server's map has the core's phases, in the same order, for every part", () => {
    expect(Object.keys(alta.PART_PHASES).sort()).toEqual(Object.keys(ALTA_PART_PHASES).sort());
    for (const part of alta.PARTS) expect(Object.keys(alta.PART_PHASES[part]), part).toEqual(ALTA_PART_PHASES[part].map(p => p.id));
  });
  it("every sub-step of a part is in exactly one of its phases, and the phases follow the sub-steps' order", () => {
    for (const part of alta.PARTS) {
      const flat = Object.values(alta.PART_PHASES[part] as Record<string, string[]>).flat();
      expect([...flat].sort(), part).toEqual([...alta.SUBSTEPS[part]].sort());
      const order = (alta.SUBSTEPS[part] as string[]).map(id => alta.phaseOfStep(part, id));
      const seen = order.filter((x: string, i: number) => order.indexOf(x) === i);
      // A phase without a sub-step is named by the lines one of them prints.
      expect(seen, part).toEqual(ALTA_PART_PHASES[part].map(p => p.id).filter(id => alta.PART_PHASES[part][id].length));
    }
  });
  it("the wait for the local model is a phase of its own, most of the mind's run; with an account there is none", () => {
    expect(alta.phaseOfLine("mind", "  waiting for qwen3:8b to finish downloading (log: ~/Library/Logs/x.log)")).toBe("download");
    expect(alta.phaseOfLine("mind", "  downloading the local model qwen3:8b: 40%")).toBe("download");
    expect(alta.phaseOfLine("mind", "downloading something else: 40%")).toBeNull();
    expect(alta.phaseOfLine("upkeep", "  downloading the local model qwen3:8b: 40%")).toBeNull();
    const local = executorPhases("setup.alta-apply", { part: "mind", model: "local", channel: "none" })!;
    const at = (n: number) => phasePercent(local, "download", n)!;
    expect(at(90) - at(10)).toBeGreaterThan(60);
    expect(executorPhases("setup.alta-apply", { part: "mind", model: "claude" })!.map(p => p.id)).not.toContain("download");
  });
  it("the test question of a local model and the measure of its speed: phases of their own, which say they can be long", () => {
    expect(alta.phaseOfLine("mind", "  asking the local model a test question")).toBe("answer");
    expect(alta.phaseOfLine("mind", "  measuring how fast this computer reads with this model")).toBe("speed");
    const local = executorPhases("setup.alta-apply", { part: "mind", model: "local", channel: "none" })!;
    for (const id of ["answer", "speed"]) {
      const { title } = local.find(p => p.id === id)!;
      expect((title as { en: string }).en, id).toContain("several minutes"); expect((title as { fr: string }).fr, id).toContain("plusieurs minutes");
    }
    // Nothing near the end while they go: the slowest machine spends minutes there.
    expect(phasePercent(local, "answer", 0)).toBeLessThan(90);
    expect(executorPhases("setup.alta-apply", { part: "mind", model: "claude" })!.map(p => p.id)).not.toContain("answer");
  });
  it("the lines read are the ones the engine prints", async () => {
    const { readFileSync } = await import("node:fs");
    const engine = readFileSync(new URL("../engine/lib/alta_machine.py", import.meta.url), "utf8");
    for (const l of ["asking the local model a test question", "measuring how fast this computer reads with this model"]) expect(engine).toContain(`say("${l}")`);
  });
  it("a line names its sub-step: the engine's start marker or a report line", () => {
    expect(alta.stepOfLine("== step H3")).toBe("H3");
    expect(alta.stepOfLine("== step 4")).toBe("4");
    expect(alta.stepOfLine("== step X")).toBe("X");
    expect(alta.stepOfLine("OK    R7 provider     the model answers")).toBe("R7");
    expect(alta.stepOfLine("\x1b[31m  FAIL\x1b[0m S3 postgres down")).toBe("S3");
    expect(alta.stepOfLine("==> Downloading https://example.com")).toBeNull();
    expect(alta.phaseOfStep("mind", "R7")).toBe("provider");
    expect(alta.phaseOfStep("mind", "H3")).toBeNull();
  });
});

describe("the words of a run's phases address nobody", () => {
  it("no phase title says tu, vous, you or your (alta-chart §3: the tone belongs to an app)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const { addressWords } = await import("../core/charts/chart");
    const source = readFileSync(join(__dirname, "../core/runs/phases.ts"), "utf8");
    const code = source.split("\n").filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    const texts = [...code.matchAll(/"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map(m => m[1] ?? m[2]);
    expect(texts.length).toBeGreaterThan(40);
    const said = texts.filter(x => { const w = addressWords({ en: x, fr: x }); return w.en.length + w.fr.length > 0; });
    expect(said).toEqual([]);
  });
});
