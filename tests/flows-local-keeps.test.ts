// What the local flow engine must not lose (server/flows/local.mjs): the outcome of a step that ends while a person's
// answer is kept, one of two files given with the same name, and the server when one run of the disk cannot be read.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-flows-keeps-"));
Object.assign(process.env, sandboxEnv(HOME), { ALTA_FLOWS_HOME: join(HOME, "flows") });
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_EVENTS_HOME", "ALTA_FLOW_AGENTS"]) delete process.env[k];
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const { copyAll, runDir } = await import("../server/flows/store.mjs" as any);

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
    expect(next.get(lost.id)).toMatchObject({ state: "failed", error: expect.stringMatching(/^the engine stopped: /) });
    expect(next.get(fine.id).state).toBe("asking");
    expect(said).toHaveBeenCalledOnce();
  });
});
