// Resources (docs/standards/resources.md): what a step, a choice or an executor needs of the machine, the line that
// names what is missing, the validation, the server's read-only probe and the demo's ?machine=.
import { describe, expect, it } from "vitest";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { checkResources, mergeResources, missing, parseBytes, parseCpu, shortText } from "../core/platform/resources";
import { checkGame, checkKey, choicesFor, evaluate, stepResources, type Game } from "../core/quests/standard";
import { EXECUTORS, executorInfo } from "../core/runs/executors";
import { machineParam, shownHost } from "../client/app/host";
import { machineOf } from "../server/lib/mode.mjs";
import { chartToQuests } from "../core/quests/from-chart";
import { chartAt } from "./helpers/charts";

const GiB = 2 ** 30;
const L = (en: string) => ({ en, fr: en });
const mac = (machine: Host["machine"]): Host => ({ ...REF_HOSTS.local, machine });
const big = mac({ cpu: 12, memory: 24 * GiB, disk: 200 * GiB, gpu: true });
const small = mac({ cpu: 2, memory: 8 * GiB, disk: 5 * GiB, gpu: false });

describe("quantities, like Kubernetes", () => {
  it("bytes: binary and decimal suffixes, plain numbers", () => {
    expect(parseBytes("16Gi")).toBe(16 * GiB);
    expect(parseBytes("512Mi")).toBe(512 * 2 ** 20);
    expect(parseBytes("16G")).toBe(16e9);
    expect(parseBytes("1.5Gi")).toBe(1.5 * GiB);
    expect(parseBytes(1024)).toBe(1024);
    for (const bad of ["16 GB", "16gb", "-1Gi", "", "Gi", 0, -5, "2Pi0", null]) expect(parseBytes(bad), String(bad)).toBeNull();
  });
  it("cpu: cores or millicores", () => {
    expect(parseCpu(4)).toBe(4);
    expect(parseCpu("4")).toBe(4);
    expect(parseCpu("500m")).toBe(0.5);
    expect(parseCpu("2.5")).toBe(2.5);
    for (const bad of [0, "0", "four", "4 cores", 2000, "-1"]) expect(parseCpu(bad), String(bad)).toBeNull();
  });
  it("checkResources: any subset; each problem names its rule", () => {
    expect(checkResources({ memory: "16Gi" })).toEqual([]);
    expect(checkResources({ cpu: "500m", memory: "16Gi", disk: "20Gi", gpu: true, arch: ["arm64"] })).toEqual([]);
    expect(checkResources({})).toEqual(["resources.field: empty: name at least one resource"]);
    expect(checkResources({ ram: "16Gi" })[0]).toMatch(/^resources\.field: unknown resource ram/);
    expect(checkResources({ memory: "16 GB" })[0]).toMatch(/^resources\.memory:/);
    expect(checkResources({ disk: -1 })[0]).toMatch(/^resources\.disk:/);
    expect(checkResources({ cpu: "lots" })[0]).toMatch(/^resources\.cpu:/);
    expect(checkResources({ gpu: false })[0]).toMatch(/^resources\.gpu:/);
    expect(checkResources({ arch: ["arm"] })[0]).toMatch(/^resources\.arch:/);
    expect(checkResources("16Gi")[0]).toMatch(/^resources\.field:/);
  });
});

describe("missing() and the line that says it", () => {
  it("each resource that falls short, with what the machine has", () => {
    const need = { cpu: 4, memory: "16Gi", disk: "10Gi", gpu: true as const, arch: ["arm64" as const] };
    expect(missing(need, big)).toEqual([]);
    expect(missing(need, small).map(s => s.key)).toEqual(["cpu", "memory", "disk", "gpu"]);
    expect(missing({ arch: ["arm64"] }, REF_HOSTS["hosted-free"])).toEqual([{ key: "arch", need: ["arm64"], have: "x64" }]);
  });
  it("never refuses what was not measured", () => {
    expect(missing({ memory: "16Gi", cpu: 64, disk: "1Ti", gpu: true }, REF_HOSTS.local)).toEqual([]);
    expect(missing({ memory: "16Gi" }, mac({ disk: 0 }))).toEqual([]);
    expect(missing({ memory: "16Gi" }, undefined)).toEqual([]);
  });
  it("memory as on the label: a 16 GB VM that reports 15.6 has 16", () => {
    expect(missing({ memory: "16Gi" }, mac({ memory: 15.6 * GiB }))).toEqual([]);
    expect(missing({ memory: "16Gi" }, mac({ memory: 15.4 * GiB })).map(s => s.key)).toEqual(["memory"]);
  });
  it("one line, English and French", () => {
    expect(shortText(missing({ memory: "16Gi" }, small))).toEqual({
      en: "Needs 16 GB of memory (this machine: 8 GB).",
      fr: "Il faut 16 Go de mémoire (cette machine : 8 Go).",
    });
    expect(shortText(missing({ memory: "16Gi", disk: "10Gi" }, small))?.en).toBe("Needs 16 GB of memory (this machine: 8 GB) and 10 GB of free disk (this machine: 5 GB).");
    expect(shortText(missing({ cpu: 4, disk: "20Gi", gpu: true }, mac({ cpu: 1, disk: 2.5 * GiB, gpu: false })))).toEqual({
      en: "Needs 4 processor cores (this machine: 1 core), 20 GB of free disk (this machine: 2.5 GB) and a GPU the models can use (this machine has none).",
      fr: "Il faut 4 cœurs de processeur (cette machine : 1 cœur), 20 Go libres sur le disque (cette machine : 2,5 Go) et un processeur graphique que les modèles peuvent utiliser (cette machine n'en a pas).",
    });
    expect(shortText(missing({ arch: ["arm64"] }, REF_HOSTS["hosted-paid"]))?.en).toBe("Needs an Apple Silicon (arm64) processor (this machine: x64).");
    expect(shortText([])).toBeNull();
  });
  it("mergeResources keeps the larger need", () => {
    expect(mergeResources({ memory: "8Gi", cpu: 2 }, { memory: "16Gi", disk: "20Gi", cpu: "500m" })).toEqual({ memory: "16Gi", cpu: 2, disk: "20Gi" });
    expect(mergeResources(undefined, { disk: "20Gi" })).toEqual({ disk: "20Gi" });
    expect(mergeResources({ arch: ["arm64", "x64"] }, { arch: ["arm64"] })).toEqual({ arch: ["arm64"] });
  });
});

const game = (): Game => ({
  schema: "alta.game/0.3", langs: ["en", "fr"],
  branches: [{
    id: "core", version: "1", title: L("Core"), skills: [], acts: [{ id: 0, title: L("Act") }],
    quests: [{
      id: "maps", uid: "core.maps", act: 0, giver: "daemon", title: L("Maps"), reward: { xp: 20 },
      steps: [
        { id: "download", kind: "command", title: L("Download"), cmd: "curl -O x", resources: { disk: "5Gi" }, check: { type: "file", path: "~/x" } },
        { id: "search", kind: "choice", title: L("Search"), saves: "answers.maps.search", choices: [
          { id: "simple", label: L("Simple"), recommended: true },
          { id: "model", label: L("Model"), resources: { memory: "16Gi" } },
        ] },
        { id: "base", kind: "action", title: L("Base"), os: ["macos"], run: { do: "setup.base", args: {} }, check: { type: "bin", name: "python3.13" } },
      ],
    }],
  }],
});

describe("on steps, choices and executors", () => {
  it("a choice is greyed with the line, never on an unmeasured machine", () => {
    const s = game().branches[0].quests[0].steps[1];
    expect(choicesFor(s, small).map(c => [c.choice.id, c.off?.en ?? null])).toEqual([["simple", null], ["model", "Needs 16 GB of memory (this machine: 8 GB)."]]);
    expect(choicesFor(s, big).every(c => !c.off)).toBe(true);
    expect(choicesFor(s, REF_HOSTS.local).every(c => !c.off)).toBe(true);
  });
  it("a step not done says what is missing (its own needs and its executor's), never once done", () => {
    const ctx = (host: Host, checks = {}) => evaluate({ game: game(), os: "macos", host, checks, provenQuests: {}, save: {} });
    const steps = (h: Host, checks = {}) => ctx(h, checks).views[0].steps.map(v => [v.step.id, v.short?.en ?? null]);
    expect(steps(small)).toEqual([
      ["download", null], ["search", null], ["base", "Needs 20 GB of free disk (this machine: 5 GB)."],
    ]);
    expect(steps(mac({ disk: 3 * GiB }))[0]).toEqual(["download", "Needs 5 GB of free disk (this machine: 3 GB)."]);
    expect(steps(big).every(([, s]) => s === null)).toBe(true);
    expect(steps(small, { [checkKey({ type: "bin", name: "python3.13" })]: { status: "pass" } }).find(([id]) => id === "base")?.[1] ?? null).toBeNull();
    expect(stepResources(game().branches[0].quests[0].steps[2], "macos")).toEqual({ disk: "20Gi" });
    expect(executorInfo("setup.base")?.resources).toEqual({ disk: "20Gi" });
    for (const e of EXECUTORS) if (e.resources) expect(checkResources(e.resources), e.id).toEqual([]);
  });
  it("checkGame: valid; a malformed block; Recommended on a choice that can be greyed; nothing left to pick", () => {
    expect(checkGame(game())).toEqual([]);
    const tweak = (fn: (g: Game) => void) => { const g = game(); fn(g); return checkGame(g); };
    const st = (g: Game, i: number) => g.branches[0].quests[0].steps[i];
    expect(tweak(g => { st(g, 0).resources = { memory: "lots" }; })).toEqual(["core.maps/download: resources.memory: a quantity such as \"16Gi\" or \"512Mi\""]);
    expect(tweak(g => { (st(g, 1).choices![1].resources as any) = { ram: 1 }; })).toEqual(["core.maps/search: choice model: resources.field: unknown resource ram (cpu, memory, disk, gpu or arch)"]);
    expect(tweak(g => { st(g, 1).choices![0].recommended = false; st(g, 1).choices![1].recommended = true; })).toEqual([
      "core.maps/search: choice model: recommended but off local as the smallest machine",
      "core.maps/search: choice model: recommended but off hosted-free as the smallest machine",
      "core.maps/search: choice model: recommended but off hosted-paid as the smallest machine",
    ]);
    expect(tweak(g => { st(g, 1).choices = [{ id: "model", label: L("Model"), resources: { gpu: true } }]; })).toEqual([
      "core.maps/search: no choice can be picked local as the smallest machine",
      "core.maps/search: no choice can be picked hosted-free as the smallest machine",
      "core.maps/search: no choice can be picked hosted-paid as the smallest machine",
    ]);
    // An arch is known on every reference host: an arm64-only option is greyed in a hosted (x64) world.
    expect(tweak(g => { st(g, 1).choices![0].resources = { arch: ["arm64"] }; })).toEqual([
      "core.maps/search: choice simple: recommended but off hosted-free",
      "core.maps/search: no choice can be picked hosted-free as the smallest machine",
      "core.maps/search: choice simple: recommended but off hosted-paid",
      "core.maps/search: no choice can be picked hosted-paid as the smallest machine",
    ]);
    expect(tweak(g => { g.schema = "alta.game/0.1"; })).toContain("core.maps/download: host needs alta.game/0.2");
  });
  it("the wake quest's local mind needs 16 GB of memory and 10 GB of disk (the provider's row, through alta-os)", async () => {
    const { readFileSync } = await import("node:fs");
    const os = chartAt("engine/chart.json");
    const mind = chartToQuests(os, { host: REF_HOSTS.local }).quests[0].steps.find(s => s.id === "need-mind")!;
    const off = (h: Host) => Object.fromEntries(choicesFor(mind, h).map(c => [c.choice.id, c.off?.en ?? null]));
    expect(off(mac({ memory: 8 * GiB, disk: 50 * GiB }))).toEqual({ claude: null, codex: null, local: "Needs 16 GB of memory (this machine: 8 GB)." });
    expect(off(small).local).toBe("Needs 16 GB of memory (this machine: 8 GB) and 10 GB of free disk (this machine: 5 GB).");
    expect(off(mac({ memory: 16 * GiB, disk: 4 * GiB }))).toEqual({ claude: null, codex: null, local: "Needs 10 GB of free disk (this machine: 4 GB)." });
    expect(off(big)).toEqual({ claude: null, codex: null, local: null });
    expect(off({ ...REF_HOSTS["hosted-free"], machine: { memory: 2 * GiB } }).local).toBe("Needs 16 GB of memory (this machine: 2 GB).");
    expect(off({ ...REF_HOSTS["hosted-paid"], machine: { memory: 4 * GiB, disk: 40 * GiB } }).local).toBe("Needs 16 GB of memory (this machine: 4 GB).");
    expect(off({ ...REF_HOSTS["hosted-paid"], machine: { memory: 32 * GiB, disk: 40 * GiB } }).local).toBeNull();
  });
});

describe("the probe and the demo", () => {
  const read = (o: Partial<{ cpus: () => number; totalmem: () => number; statfs: () => { bavail: number; bsize: number }; arm: boolean; os: string; exists: (p: string) => boolean }> = {}) =>
    ({ cpus: () => 10, totalmem: () => 16 * GiB, statfs: () => ({ bavail: 1000, bsize: 4096 }), arm: true, os: "darwin", exists: () => false, ...o });
  it("measures read only: cores, memory, free disk on the home's volume, a GPU (Apple Silicon, or an NVIDIA device on Linux)", () => {
    expect(machineOf({}, "/home/x", read())).toEqual({ cpu: 10, memory: 16 * GiB, disk: 4096000, gpu: true });
    expect(machineOf({}, "/home/x", read({ arm: false })).gpu).toBe(false);
    expect(machineOf({}, "/home/x", read({ os: "linux", exists: p => p === "/dev/nvidia0" })).gpu).toBe(true);
    expect(machineOf({}, "/home/x", read({ os: "linux" })).gpu).toBe(false);
    // A measure that fails is left out.
    expect(machineOf({}, "/home/x", read({ statfs: () => { throw new Error("no"); } }))).not.toHaveProperty("disk");
  });
  it("ALTA_HOST_MACHINE replaces what it names", () => {
    expect(machineOf({ ALTA_HOST_MACHINE: "memory:8Gi,disk:5Gi,cpu:500m,gpu:0" }, "/h", read())).toEqual({ cpu: 0.5, memory: 8 * GiB, disk: 5 * GiB, gpu: false });
    expect(machineOf({ ALTA_HOST_MACHINE: "memory:lots" }, "/h", read()).memory).toBe(16 * GiB);
  });
  it("?machine= on the demo state only", () => {
    expect(machineParam("memory:8Gi,disk:0,cpu:2,gpu:1")).toEqual({ memory: 8 * GiB, disk: 0, cpu: 2, gpu: true });
    expect(machineParam("memory:big,foo:1")).toBeNull();
    expect(shownHost("?machine=memory:8Gi", true, REF_HOSTS.local)).toMatchObject({ mode: "local", machine: { memory: 8 * GiB } });
    expect(shownHost("?host=hosted-paid&machine=memory:32Gi", true, REF_HOSTS.local)).toMatchObject({ tier: "paid", machine: { memory: 32 * GiB } });
    expect(shownHost("?machine=memory:8Gi", false, REF_HOSTS.local)).toBe(REF_HOSTS.local);
  });
});
