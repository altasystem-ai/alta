// The runtimes on the command line (docs/standards/alta-runtime-0.1.md §10, §11): `alta runtime list`, `alta chart plan
// --runtime`, the "runs on" line of `alta lint`, the skeleton of `alta runtime new` and the conformance charts of
// `alta runtime test`. The adapter's own code runs only in a child with the sandbox on and the fakes (never a real
// runtime, never the real home).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { COMMANDS, EXIT, main, VERBS } from "../tools/cli/src/world/cli";
import { ADAPTER_VERBS, CONFORMANCE, expectedState, runsOn, skeleton } from "../tools/cli/src/runtime";
import { RUNTIMES, RUNTIME_IDS } from "../core/runtimes/registry";
import { checkRuntime, RUNTIME_CAPABILITIES, type RuntimeManifest } from "../core/runtimes/runtime";

const ROOT = join(__dirname, "..");
const FIRST = RUNTIME_IDS[0];
const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-cli-runtime-")); temps.push(d); return d; };
afterAll(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }); });

async function alta(argv: string[], cwd = ROOT) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd });
  return { code, out, err };
}

/** A chart folder written from the skeleton of `alta chart new`. */
async function chartDir(kind = "agent") {
  const d = tmp();
  expect((await alta(["chart", "new", "my-chart", "--kind", kind], d)).code).toBe(0);
  return join(d, "my-chart");
}

describe("alta runtime", () => {
  it("is a verb, with its help", () => {
    expect(VERBS).toContain("runtime");
    const spec = COMMANDS.find(c => c.verb === "runtime")!;
    expect(spec.usage).toMatch(/list .*new <id>.*test <id>/);
    expect(COMMANDS.find(c => c.verb === "template")!.options.map(o => o.name)).toContain("runtime");
    expect(COMMANDS.find(c => c.verb === "chart")!.usage).toMatch(/plan <dir> \[--runtime <id>\]/);
  });

  it("list: every adapter of the registry, its levels, what it provides, whether it is installed here", async () => {
    const home = tmp();
    const was = process.env.ALTA_USER_HOME;
    process.env.ALTA_USER_HOME = home;
    try {
      const r = await alta(["runtime", "list"]);
      expect(r.code).toBe(EXIT.ok);
      for (const m of RUNTIMES) {
        expect(r.out).toContain(`${m.id}  ${m.title.en}`);
        expect(r.out).toContain(`no (${m.chart} has no release on this machine)`);
      }
      const j = JSON.parse((await alta(["runtime", "list", "--json"])).out);
      expect(j.schema).toBe("alta.runtimes/1");
      expect(j.runtimes.map((x: { id: string }) => x.id)).toEqual([...RUNTIME_IDS]);
      expect(Object.keys(j.runtimes[0].capabilities).sort()).toEqual([...RUNTIME_CAPABILITIES].sort());
      expect(j.runtimes[0].installed).toBeNull();
      // A release record of its runtime chart: installed.
      const m = RUNTIMES[0];
      mkdirSync(join(home, ".local/state/alta/charts", m.chart), { recursive: true });
      writeFileSync(join(home, ".local/state/alta/charts", m.chart, "release.json"), JSON.stringify({ chart: m.chart, version: "0.1.0", revision: 1, runtime: { id: m.id, version: "2026.12.2", adapter: m.adapter } }));
      const again = await alta(["runtime", "list"]);
      expect(again.out).toContain(`installed here: yes, ${m.chart} 0.1.0 (revision 1), runtime 2026.12.2`);
    } finally { if (was === undefined) delete process.env.ALTA_USER_HOME; else process.env.ALTA_USER_HOME = was; }
  });

  it("bad usage", async () => {
    expect((await alta(["runtime"])).code).toBe(EXIT.usage);
    expect((await alta(["runtime", "frob"])).code).toBe(EXIT.usage);
    expect((await alta(["runtime", "new"])).code).toBe(EXIT.usage);
    expect((await alta(["runtime", "new", "Bad_Id"])).code).toBe(EXIT.usage);
    expect((await alta(["runtime", "test", "nowhere-runtime"], tmp())).code).toBe(EXIT.problems);
  });
});

describe("alta chart plan --runtime, alta template --runtime", () => {
  it("says the runtime, the capabilities it asks, the result", async () => {
    const dir = await chartDir("team");
    for (const argv of [["chart", "plan", dir, "--runtime", FIRST], ["template", dir, "--runtime", FIRST]]) {
      const r = await alta(argv);
      expect(r.code, argv.join(" ")).toBe(EXIT.ok);
      expect(r.out).toContain(`runtime: My Chart will run on ${RUNTIMES[0].title.en} (${FIRST})`);
      expect(r.out).toMatch(/requires: agent\.persistent, agent\.files, multi-agent, permissions\.tools/);
      expect(r.out).toContain("result: ok");
    }
    const j = JSON.parse((await alta(["chart", "plan", dir, "--runtime", FIRST, "--json"])).out);
    expect(j.schema).toBe("alta.template/1");
    expect(j.runtime).toMatchObject({ id: FIRST, state: "ok", leftOut: [] });
    expect(j.runtime.required.map((x: { cap: string }) => x.cap)).toContain("multi-agent");
  });
  it("refuses a runtime that is not in the registry, and an option plan does not take", async () => {
    const dir = await chartDir();
    const r = await alta(["chart", "plan", dir, "--runtime", "nowhere-runtime"]);
    expect(r.code).toBe(EXIT.usage);
    expect(r.err).toContain(`--runtime: one of ${RUNTIME_IDS.join(", ")}`);
    expect((await alta(["chart", "plan", dir, "--files"])).code).toBe(EXIT.usage);
  });
});

describe("alta lint: runs on", () => {
  it("prints one line per chart", async () => {
    const dir = await chartDir();
    const r = await alta(["lint", dir]);
    expect(r.out).toContain(`     runs on: ${RUNTIME_IDS.join(", ")}`);
    const j = JSON.parse((await alta(["lint", dir, "--json"])).out);
    // A runtime that groups tools may install it narrowed: it is named, with what it leaves out.
    expect(j.files[0].runsOn.startsWith(`runs on: ${RUNTIME_IDS.join(", ")}`)).toBe(true);
  });
  it("says none, with the reason, when no runtime of the registry can run it", () => {
    const none = { ...RUNTIMES[0], id: "plain", title: { en: "Plain", fr: "Plain" }, capabilities: { ...RUNTIMES[0].capabilities, schedule: "none" } } as RuntimeManifest;
    const drill = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/drill/chart.json"), "utf8"));
    expect(runsOn(drill, [none]).line).toBe("runs on: none — Needs schedules; Plain cannot run them.");
    const clock = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/clock/chart.json"), "utf8"));
    expect(runsOn(clock, [none]).line).toBe("runs on: plain (without automations[0])");
    const rt = JSON.parse(readFileSync(join(ROOT, `runtimes/${FIRST}/runtime-${FIRST}/chart.json`), "utf8"));
    expect(runsOn(rt).line).toBe(`installs the runtime: ${FIRST}`);
  });
});

describe("alta runtime new", () => {
  it("writes a skeleton whose manifest passes and whose every capability is none; refuses an existing id", async () => {
    const d = tmp();
    const r = await alta(["runtime", "new", "my-runtime"], d);
    expect(r.code, r.err).toBe(EXIT.ok);
    const dir = join(d, "runtimes", "my-runtime");
    for (const f of ["runtime.json", "adapter.mjs", "adapter.test.mjs", "runtime-my-runtime/chart.json"]) expect(existsSync(join(dir, f)), f).toBe(true);
    const m = JSON.parse(readFileSync(join(dir, "runtime.json"), "utf8"));
    expect(checkRuntime(m)).toEqual([]);
    expect(Object.values(m.capabilities).every(x => x === "none")).toBe(true);
    const chart = JSON.parse(readFileSync(join(dir, "runtime-my-runtime/chart.json"), "utf8"));
    expect(chart).toMatchObject({ id: "runtime-my-runtime", kind: "runtime", runtime: "my-runtime", origin: "alta" });
    // The skeleton's verbs: describe and detect answer, the others say "not yet".
    const adapter = (await import(join(dir, "adapter.mjs"))).default;
    for (const v of ADAPTER_VERBS) expect(adapter.verbs[v], v).toBeTruthy();
    expect(adapter.verbs.describe({})).toEqual(m);
    expect(await adapter.verbs.detect({})).toMatchObject({ present: false });
    expect(await adapter.verbs["agent.render"].plan({})).toEqual({ ok: false, error: "not yet" });
    expect(await adapter.verbs.send({})).toEqual({ ok: false, error: "not yet" });
    // Its own test passes.
    const t = spawnSync(process.execPath, ["--test", join(dir, "adapter.test.mjs")], { encoding: "utf8" });
    expect(t.status, t.stdout + t.stderr).toBe(0);
    // Taken: the folder, or an adapter of the registry.
    expect((await alta(["runtime", "new", "my-runtime"], d)).code).toBe(EXIT.problems);
    expect((await alta(["runtime", "new", FIRST], tmp())).err).toContain("already an adapter of the registry");
    expect(skeleton("x-y").map(f => f.path)).toEqual(["runtime.json", "adapter.mjs", "adapter.test.mjs", "runtime-x-y/chart.json"]);
  });
});

describe("alta runtime test: the conformance charts", () => {
  const expectFile = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/expect.json"), "utf8"));
  it("the three charts pass alta lint", async () => {
    const r = await alta(["lint", ...CONFORMANCE.map(c => `runtimes/conformance/${c}`)]);
    expect(r.code, r.out).toBe(EXIT.ok);
  });
  it("their expected results: hello and clock ok, drill ok; without schedules clock is degraded and drill blocked", () => {
    const m = RUNTIMES[0];
    const noSchedule = { ...m, capabilities: { ...m.capabilities, schedule: "none" } } as RuntimeManifest;
    expect(CONFORMANCE.map(c => expectedState(expectFile.charts[c].capabilities, m))).toEqual(["ok", "ok", "ok"]);
    expect(CONFORMANCE.map(c => expectedState(expectFile.charts[c].capabilities, noSchedule))).toEqual(["ok", "degraded", "blocked"]);
  });
  it(`passes on ${FIRST}, read only`, async () => {
    const r = await alta(["runtime", "test", FIRST, "--json"]);
    const j = JSON.parse(r.out);
    expect(j.ok, r.out).toBe(true);
    expect(r.code).toBe(EXIT.ok);
    for (const c of CONFORMANCE) expect(j.results.find((x: { chart: string; what: string }) => x.chart === c && x.what === `on ${FIRST}`).detail).toMatch(/^ok/);
    expect(j.results.find((x: { chart: string; what: string }) => x.chart === "clock" && x.what === "case without schedule").detail).toBe("degraded without automations[0]");
    expect(j.results.find((x: { chart: string; what: string }) => x.chart === "drill" && x.what === "case without schedule").detail).toMatch(/^blocked/);
  });
  it("a skeleton is conformant: every chart blocked, as its levels say", async () => {
    const d = tmp();
    await alta(["runtime", "new", "my-runtime"], d);
    const r = await alta(["runtime", "test", "my-runtime"], d);
    expect(r.code, r.out).toBe(EXIT.ok);
    for (const c of CONFORMANCE) expect(r.out).toMatch(new RegExp(`ok   ${c}\\s+on my-runtime\\s+blocked`));
  });
  it("a manifest that lies about its results fails", async () => {
    const d = tmp();
    await alta(["runtime", "new", "liar"], d);
    const f = join(d, "runtimes", "liar", "runtime.json");
    const m = JSON.parse(readFileSync(f, "utf8"));
    m.capabilities.speak = "native";
    writeFileSync(f, JSON.stringify(m));
    const r = await alta(["runtime", "test", "liar"], d);
    expect(r.code).toBe(EXIT.problems);
    expect(r.out).toMatch(/FAIL -\s+manifest .*speak is not a capability/);
  });
  it(`with the sandbox on, the adapter's own code: its verbs, describe, detect on the fake ${FIRST}`, () => {
    const home = tmp();
    const env = { ...process.env, ALTA_SANDBOX: "1", ALTA_USER_HOME: home, ALTA_BIN_PATH: join(ROOT, "tests", "fakes", "bin"), FAKE_LOG: join(home, "calls.jsonl") };
    const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "runtime", "test", FIRST, "--json"], { cwd: ROOT, env, encoding: "utf8" });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const j = JSON.parse(r.stdout);
    for (const what of ["verbs", "describe", "detect"]) expect(j.results.find((x: { what: string }) => x.what === what)?.ok, what).toBe(true);
    // Only the fake answered, and only read-only commands.
    const calls = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) expect(["--version", "gateway"]).toContain(c.argv[0]);
  });
  it(`--live drives the verbs through the server's dispatcher with RenderInput, on the fake ${FIRST}`, () => {
    const home = tmp();
    const env = { ...process.env, ALTA_SANDBOX: "1", ALTA_USER_HOME: home, ALTA_BIN_PATH: join(ROOT, "tests", "fakes", "bin"), ALTA_OPENCLAW: join(ROOT, "tests", "fakes", "openclaw", "openclaw"), FAKE_LOG: join(home, "calls.jsonl") };
    const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "runtime", "test", FIRST, "--live", "--json"], { cwd: ROOT, env, encoding: "utf8" });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    const j = JSON.parse(r.stdout);
    const what = (j.results as { chart: string; what: string; ok: boolean }[]).map(x => `${x.chart} ${x.what}`);
    for (const w of ["- live detect", "hello hello: render apply", "hello hello: check agent", "hello hello: locate", "clock clock-daily: on", "clock clock-daily: off",
      "drill caller: remove", "drill runner: check agent after",
      // observe (alta-runtime §3.2) once each chart's agents are rendered: expect.json `observe.after`, with the label.
      "hello observe conformance", "hello observe agent hello", "clock observe automation clock-daily", "drill observe agent caller", "drill observe agent runner",
      "drill observe automation drill-daily"]) expect(what, w).toContain(w);
    expect((j.results as { ok: boolean; what: string; detail: string }[]).filter(x => !x.ok)).toEqual([]);
    // What it installed went away: no release record left, the workspaces in the archive.
    expect(existsSync(join(home, ".local/state/alta/charts/hello/release.json"))).toBe(false);
    expect(existsSync(join(home, ".openclaw/workspace-hello"))).toBe(false);
    // The tools OpenClaw received are its own names.
    const calls = readFileSync(join(home, "calls.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    const tools = calls.find(c => c.argv[0] === "config" && c.argv[2] === "agents.entries.hello.tools");
    expect(JSON.parse(tools.argv[3]).allow.every((t: string) => !t.includes("."))).toBe(true);
  }, 60000);
  it("--live needs ALTA_USER_HOME, and is refused outside `test`", async () => {
    const was = process.env.ALTA_USER_HOME;
    delete process.env.ALTA_USER_HOME;
    try {
      const r = await alta(["runtime", "test", "my-nowhere", "--live"]);
      expect(r.code).not.toBe(EXIT.ok);
      expect((await alta(["runtime", "list", "--live"])).code).toBe(EXIT.usage);
    } finally { if (was !== undefined) process.env.ALTA_USER_HOME = was; }
  });
});
