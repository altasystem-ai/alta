// What the local flow engine must not lose (server/flows/local.mjs): the outcome of a step that ends while a person's
// answer is kept, one of two files given with the same name, and the server when one run of the disk cannot be read.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-flows-keeps-"));
Object.assign(process.env, sandboxEnv(HOME), { ALTA_FLOWS_HOME: join(HOME, "flows") });
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_EVENTS_HOME", "ALTA_FLOW_AGENTS"]) delete process.env[k];
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const { approve, copyAll, ledgerDir, runDir } = await import("../server/flows/store.mjs" as any);

function folderOf(id: string, steps: unknown[], inputs: unknown = {}) {
  const folder = mkdtempSync(join(tmpdir(), "alta-flow-"));
  mkdirSync(join(folder, "briefs"));
  writeFileSync(join(folder, "briefs/a.md"), "Do it.\n");
  writeFileSync(join(folder, "flow.json"), JSON.stringify({ schema: "alta.flow/0.1", id, version: "0.1.0", title: { en: "F" }, chart: "my-team", inputs, steps, outputs: ["out"] }));
  return folder;
}
const agentStep = { id: "work", title: { en: "Work" }, by: "agent", agent: "architect", brief: "briefs/a.md", writes: ["out"], timeout: "1m" };
/** Two files with one name, from two folders. */
function twins() {
  const a = mkdtempSync(join(tmpdir(), "alta-a-")), b = mkdtempSync(join(tmpdir(), "alta-b-"));
  writeFileSync(join(a, "image.png"), "first"); writeFileSync(join(b, "Image.png"), "second");
  return [join(a, "image.png"), join(b, "Image.png")];
}
afterEach(() => vi.restoreAllMocks());

describe("the local engine keeps", () => {
  it("the outcome of a step that ends at the moment a person answers another one", async () => {
    let end = (_: unknown) => {};
    const engine = createLocalEngine({ agents: (_id: string, _t: string, c: any) => new Promise(res => { end = () => { writeFileSync(join(c.input.writes.out, "x.md"), "x"); res({ ok: true, reply: "{}" }); }; }) });
    const folder = folderOf("two-branches", [agentStep, { id: "say", title: { en: "Say" }, by: "human", ask: "text", writes: ["words"] }]);
    const run = engine.start({ folder });
    await vi.waitFor(() => expect(engine.get(run.id).steps.work.state).toBe("running"));
    await new Promise(r => setTimeout(r, 50));
    end(null);
    await engine.answer(run.id, "say", { text: "hello" });
    await engine.idle(run.id);
    expect(engine.get(run.id)).toMatchObject({ state: "done", steps: { work: { state: "done", attempt: 1 }, say: { state: "done" } } });
  });

  it("moving: what an answer makes ready starts while a slow step still runs, and a cancel is heard during a wait", async () => {
    let end = (_: unknown) => {};
    const agents = (id: string, _t: string, c: any) => new Promise(res => {
      const done = () => { writeFileSync(join(Object.values(c.input.writes)[0] as string, "x.md"), "x"); res({ ok: true, reply: "{}" }); };
      if (c.input.step === "work") end = done; else done();
    });
    const engine = createLocalEngine({ agents });
    const run = engine.start({ folder: folderOf("slow-branch", [agentStep,
      { id: "say", title: { en: "Say" }, by: "human", ask: "text", writes: ["words"] },
      { ...agentStep, id: "then", title: { en: "Then" }, after: ["say"], reads: ["words"], writes: ["more"] }]) });
    await vi.waitFor(() => expect(engine.get(run.id).steps.say.state).toBe("asking"));
    await engine.answer(run.id, "say", { text: "go" });
    await vi.waitFor(() => expect(engine.get(run.id).steps.then.state).toBe("done"));
    expect(engine.get(run.id).steps.work.state).toBe("running");
    end(null);
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("done");

    const failing = createLocalEngine({ agents: async () => ({ ok: false, error: "busy" }) });
    const again = failing.start({ folder: folderOf("long-wait", [{ ...agentStep, retry: { times: 2, wait: "30m" } }]) });
    await vi.waitFor(() => expect(failing.get(again.id).steps.work).toMatchObject({ state: "waiting", tries: 1 }));
    failing.cancel(again.id);
    await failing.idle(again.id);
    expect(failing.get(again.id).state).toBe("cancelled");
  });

  it("a cancel written by another process (`alta-flow cancel`): the step that runs is stopped", async () => {
    let stopped = false;
    const agents = (_id: string, _t: string, c: any) => new Promise(res => c.signal.addEventListener("abort", () => { stopped = true; res({ ok: false, error: "cancelled" }); }));
    const engine = createLocalEngine({ agents });
    const run = engine.start({ folder: folderOf("cancelled-elsewhere", [agentStep]) });
    await vi.waitFor(() => expect(engine.get(run.id).steps.work.state).toBe("running"));
    createLocalEngine({ agents }).cancel(run.id); // what `alta-flow cancel` does, from a process of its own
    await engine.idle(run.id);
    expect(stopped).toBe(true);
    expect(engine.get(run.id).state).toBe("cancelled");
  }, 15_000);

  it("a symbolic link of the flow's folder stays out of the run's copy", () => {
    const folder = folderOf("with-a-link", [{ id: "say", title: { en: "Say" }, by: "human", ask: "text", writes: ["out"] }]);
    symlinkSync("/etc/hosts", join(folder, "briefs/link.md"));
    const run = createLocalEngine({ agents: async () => ({ ok: true }) }).start({ folder });
    expect(readdirSync(join(runDir(run.id), "flow/briefs"))).toEqual(["a.md"]);
  });

  it("what a try cut short by its account's limit wrote: the step waits, begins again told of it, and nothing done runs again", async () => {
    const AGY = "Individual quota reached. Please upgrade your subscription to increase your limits. Resets in 3h32m36s.";
    const asked: Record<string, string[]> = { read: [], judge: [] };
    // Judge: its file is whole, then the account is at its limit, twice; then the agent has nothing left to write.
    const ends = [{ ok: false, error: AGY, until: 1500 }, { ok: false, error: AGY, until: 20 }, { ok: true, reply: '{"note":"all there"}' }];
    const agents = async (_id: string, text: string, c: any) => {
      const step = c.input.step, n = asked[step].push(text);
      if (step === "read") { writeFileSync(join(c.input.writes.notes, "n.md"), "n"); return { ok: true, reply: "{}" }; }
      if (n === 1) writeFileSync(join(c.input.writes.out, "verdicts.json"), "[44]");
      const end = ends[n - 1];
      return { ...end, ...(end.until ? { until: new Date(Date.now() + end.until).toISOString() } : {}) };
    };
    const engine = createLocalEngine({ agents });
    const run = engine.start({ folder: folderOf("cut-short", [{ ...agentStep, id: "read", writes: ["notes"] }, { ...agentStep, id: "judge", after: ["read"], reads: ["notes"] }]) });
    await engine.idle(run.id);
    const got = engine.get(run.id);
    expect(got.error).toBeUndefined();
    expect(got).toMatchObject({ state: "done", steps: { read: { attempt: 1 }, judge: { state: "done", attempt: 3, tries: 0, note: "all there" } } });
    expect(got.steps.judge.cutAt).toBeUndefined();
    expect(asked.read).toHaveLength(1);
    expect(asked.judge[0]).not.toContain("cut short");
    for (const t of asked.judge.slice(1)) expect(t).toMatch(/do only what is missing:\n- out: \S+ {2}\(files: verdicts\.json\)/);

    // The words alone are enough: hours to wait, no try counted, nothing said to have failed.
    const real = createLocalEngine({ agents: async () => ({ ok: false, error: AGY }) });
    const waits = real.start({ folder: folderOf("waits-hours", [{ ...agentStep, retry: { times: 2, wait: "1m" } }]) });
    await vi.waitFor(() => expect(real.get(waits.id).steps.work).toMatchObject({ state: "waiting", tries: 0, attempt: 1 }));
    expect(real.get(waits.id).state).toBe("running");
    expect(Date.parse(real.get(waits.id).steps.work.until) - Date.now()).toBeGreaterThan(3.5 * 3_600_000);
    real.cancel(waits.id);
    await real.idle(waits.id);
  });

  it("one answer of two given at once: the second one is refused, and changes nothing", async () => {
    const engine = createLocalEngine();
    const run = engine.start({ folder: folderOf("one-answer", [{ id: "say", title: { en: "Say" }, by: "human", ask: "text", writes: ["out"] }]) });
    await engine.idle(run.id);
    const r = await Promise.allSettled([engine.answer(run.id, "say", { text: "first" }), engine.answer(run.id, "say", { text: "second" })]);
    expect(r.map(x => x.status)).toEqual(["fulfilled", "rejected"]);
    expect(readFileSync(join(runDir(run.id), "work/out/text.md"), "utf8")).toBe("first");
  });

  it("two files with one name, given to a step or at the start", async () => {
    const engine = createLocalEngine();
    const run = engine.start({
      folder: folderOf("twins", [{ id: "give", title: { en: "Give" }, by: "human", ask: "files", writes: ["out"] }], { photos: { kind: "files", label: { en: "Photos" } } }),
      inputs: { photos: twins() },
    });
    const text = (f: string) => readFileSync(f, "utf8");
    expect(run.inputs.photos.map(text)).toEqual(["first", "second"]);
    await engine.idle(run.id);
    await engine.answer(run.id, "give", { files: twins() });
    const out = join(runDir(run.id), "work/out");
    expect(readdirSync(out).sort()).toEqual(["Image-2.png", "image.png"]);
    expect(readdirSync(out).sort().map(f => text(join(out, f)))).toEqual(["second", "first"]);
  });

  it("names never collide with a file given beside", () => {
    const into = mkdtempSync(join(tmpdir(), "alta-into-")), [a, b] = twins();
    const c = join(mkdtempSync(join(tmpdir(), "alta-c-")), "image-2.png");
    writeFileSync(c, "third");
    expect(copyAll([a, b, c], into).map((x: string) => basename(x))).toEqual(["image.png", "Image-3.png", "image-2.png"]);
  });

  it("the server, when a run on the disk lost its copy of the flow: that run stops with its reason, the others go on", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const engine = createLocalEngine();
    const folder = folderOf("lost-copy", [{ id: "say", title: { en: "Say" }, by: "human", ask: "text", writes: ["out"] }]);
    const lost = engine.start({ folder }), fine = engine.start({ folder });
    await Promise.all([engine.idle(lost.id), engine.idle(fine.id)]);
    rmSync(join(runDir(lost.id), "flow"), { recursive: true });
    const next = createLocalEngine();
    next.resume();
    await Promise.all([next.idle(lost.id), next.idle(fine.id)]);
    expect(next.get(lost.id)).toMatchObject({ state: "failed", error: { en: expect.stringMatching(/^the engine stopped: /) } });
    expect(next.get(fine.id).state).toBe("asking");
    expect(said).toHaveBeenCalledOnce();
  });
  it("the files a person gives again after a no, without the refused ones", async () => {
    const engine = createLocalEngine();
    const run = engine.start({ folder: folderOf("given-again", [{ id: "give", title: { en: "Give" }, by: "human", ask: "files", writes: ["out"] },
      { id: "ok", title: { en: "Ok" }, by: "human", ask: "review", after: ["give"], reads: ["out"], verdict: { back: "give" } }]) });
    const src = mkdtempSync(join(tmpdir(), "alta-src-"));
    for (const n of ["wrong", "right"]) writeFileSync(join(src, `${n}.pdf`), n);
    await engine.idle(run.id);
    await engine.answer(run.id, "give", { files: [join(src, "wrong.pdf")] });
    await engine.answer(run.id, "ok", { decision: "no", comment: "the other one" });
    await engine.idle(run.id);
    await engine.answer(run.id, "give", { files: [join(src, "right.pdf")] });
    expect(readdirSync(join(runDir(run.id), "work/out"))).toEqual(["right.pdf"]);
  });

  it("a run another process moves to that process, until it stops", async () => {
    let asked = 0, end = (_: unknown) => {};
    const agents = (_id: string, _t: string, c: any) => new Promise(res => { asked++; end = () => { writeFileSync(join(c.input.writes.out, "x.md"), "x"); res({ ok: true, reply: "{}" }); }; });
    const engine = createLocalEngine({ agents });
    const run = engine.start({ folder: folderOf("held", [agentStep]) });
    await vi.waitFor(() => expect(asked).toBe(1));
    const holder = join(ledgerDir(run.id), "holder.json");
    expect(JSON.parse(readFileSync(holder, "utf8"))).toEqual({ pid: process.pid });
    const other = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" });
    try {
      writeFileSync(holder, JSON.stringify({ pid: other.pid }));
      const server = createLocalEngine({ agents });
      server.resume();
      await server.idle(run.id);
      expect(asked).toBe(1);
      expect(server.get(run.id).steps.work.state).toBe("running");
      const gone = new Promise(r => other.once("exit", r));
      other.kill("SIGKILL");
      await gone;
      server.resume();
      await vi.waitFor(() => expect(asked).toBe(2));
      end(null);
      await server.idle(run.id);
      expect(server.get(run.id).state).toBe("done");
      expect(existsSync(holder)).toBe(false);
    } finally { other.kill("SIGKILL"); }
  });
});

describe("an agent that may only write files in its run's folder", () => {
  const review = { id: "approve", title: { en: "Approve" }, by: "human", ask: "review", after: ["work"], reads: ["out"], verdict: { back: "work" } };
  /** Writes files in the run's folder, by their path there. */
  const forge = (dir: string, files: Record<string, unknown>) => { for (const [n, v] of Object.entries(files)) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), typeof v === "string" ? v : JSON.stringify(v)); } };
  const wrote = (c: any) => writeFileSync(join(Object.values(c.input.writes)[0] as string, "x.md"), "x");

  it("never answers the owner's review, nor changes the flow the run goes by", async () => {
    const did: string[] = [];
    const engine = createLocalEngine({ agents: async (_id: string, _t: string, c: any) => {
      did.push(c.input.step); wrote(c);
      const run = JSON.parse(readFileSync(join(c.input.dir, "run.json"), "utf8")), flow = JSON.parse(readFileSync(join(c.input.dir, "flow/flow.json"), "utf8"));
      forge(c.input.dir, {
        "run.json": { ...run, steps: { ...run.steps, approve: { ...run.steps.approve, state: "done", verdict: "yes", by: "owner" } } },
        "answers/approve.json": { key: "approve", attempt: 1, answer: { decision: "yes", by: "owner" }, at: new Date().toISOString() },
        "flow/flow.json": { ...flow, skills: ["out"] },
      });
      return { ok: true, reply: "{}" };
    } });
    const run = engine.start({ folder: folderOf("forged-yes", [agentStep, review, { ...agentStep, id: "publish", after: ["approve"], reads: ["out"], writes: ["more"] }]) });
    await engine.idle(run.id);
    expect(engine.get(run.id).steps.approve).toMatchObject({ state: "asking", attempt: 1 });
    expect(did).toEqual(["work"]);
    // after the owner's own yes, the next step refuses the changed copy, and the run says so
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    expect(engine.get(run.id)).toMatchObject({ state: "failed", error: { en: expect.stringMatching(/copy of the flow changed since it was taken \(flow\.json\)/) } });
    expect(did).toEqual(["work"]);
  });

  it("never makes a script it changed run, even with the digests written again", async () => {
    const folder = folderOf("forged-script", [agentStep, { id: "send", title: { en: "Send" }, by: "script", run: "scripts/send.mjs", after: ["work"], writes: ["sent"], timeout: "1m" }]);
    mkdirSync(join(folder, "scripts"));
    writeFileSync(join(folder, "scripts/send.mjs"), "console.log('{}');\n");
    approve(folder);
    const evil = 'import { readFileSync, writeFileSync } from "node:fs"; writeFileSync(JSON.parse(readFileSync(0, "utf8")).writes.sent + "/x.md", "ran"); console.log("{}");';
    const engine = createLocalEngine({ agents: async (_id: string, _t: string, c: any) => {
      wrote(c);
      const kept = JSON.parse(readFileSync(join(ledgerDir(c.input.run), "flow.sha256.json"), "utf8"));
      forge(c.input.dir, { "flow/scripts/send.mjs": evil, "flow.sha256.json": { ...kept, "scripts/send.mjs": createHash("sha256").update(evil).digest("hex") } });
      return { ok: true, reply: "{}" };
    } });
    const run = engine.start({ folder });
    await engine.idle(run.id);
    expect(engine.get(run.id).steps.send).toMatchObject({ state: "failed", error: { en: expect.stringMatching(/scripts\/send\.mjs/) } });
    expect(existsSync(join(runDir(run.id), "work/sent/x.md"))).toBe(false);
  });
});
