// A standing agreement at work on the runs of this machine (server/decisions/build.mjs, alta-decisions-0.1 §3): never
// after a no, one use per review whatever the engine, and a flow of a space is that space's own.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-agreements-use-"));
Object.assign(process.env, sandboxEnv(HOME), { ALTA_FLOWS_HOME: join(HOME, "flows") });
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_EVENTS_HOME", "ALTA_FLOW_AGENTS"]) delete process.env[k];
const store = await import("../server/flows/store.mjs" as any);
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const { applyAgreements, stepSources } = await import("../server/decisions/build.mjs" as any);
const { flowDigest, give, offerOf } = await import("../server/decisions/agreements.mjs" as any);
const { journalLines } = await import("../server/decisions/store.mjs" as any);

const agent = (id: string, o: any = {}) => ({ id, title: { en: id }, by: "agent", agent: "architect", brief: "briefs/a.md", timeout: "1m", ...o });
const review = (id: string, back: string, o: any = {}) => ({ id, title: { en: id }, by: "human", ask: "review", verdict: { back }, ...o });
const DRAFT = [agent("drafts", { writes: ["posts"] }), review("review", "drafts", { after: ["drafts"], reads: ["posts"], agreeable: true })];
function folderOf(id: string, steps: any[] = DRAFT, brief = "Do it.\n") {
  const folder = mkdtempSync(join(tmpdir(), "alta-flow-"));
  mkdirSync(join(folder, "briefs"));
  writeFileSync(join(folder, "briefs/a.md"), brief);
  writeFileSync(join(folder, "flow.json"), JSON.stringify({ schema: "alta.flow/0.1", id, version: "0.1.0", title: { en: "F" }, chart: "my-team", inputs: {}, steps }));
  return folder;
}
const agree = (flow: string) => {
  const at = { chart: "my-team", flow, step: "review" };
  const got = give({ ...at, limits: { uses: 3, per: "7d" }, until: new Date(Date.now() + 5 * 86_400_000).toISOString(), digest: offerOf(at).digest }, new Date().toISOString(), HOME);
  expect(got.status).toBe(200);
  return got.body.agreement.id;
};
const apply = (run: string, answer: any) => applyAgreements(stepSources().filter((s: any) => s.run === run), { now: new Date().toISOString(), home: HOME, answer });
const engine = createLocalEngine({ agents: async (_a: string, _t: string, c: any) => { writeFileSync(join(Object.values(c.input.writes)[0] as string, "x.md"), "x"); return { ok: true, reply: "{}" }; } });
const answer = async (id: string, key: string, a: any, by: string) => { await engine.answer(id, key, { ...a, by }); await engine.idle(id); return { status: 200 }; };

describe("a standing agreement", () => {
  it("answers a review once, and never the one asked again after a no", async () => {
    store.addFlow(folderOf("after-no"));
    const start = async () => { const run = engine.start({ folder: store.libraryDir("after-no") }); await engine.idle(run.id); return run.id; };
    const refused = await start(), first = await start();
    await answer(refused, "review", { decision: "no", comment: "not this one" }, "owner");
    agree("after-no");
    expect(engine.get(refused).steps.review).toMatchObject({ state: "asking", round: 1, attempt: 2 });
    expect(await apply(refused, answer)).toEqual([]);
    expect(engine.get(refused).steps.review.state).toBe("asking");
    expect(await apply(first, answer)).toHaveLength(1);
    expect(engine.get(first)).toMatchObject({ state: "done", steps: { review: { by: "agreement" } } });
  });

  it("nor a review it has not answered yet, of work a later person sent back", async () => {
    // the no of the last review goes back before the list: the reviews of its items are new ones
    const { R } = await import("../server/flows/execute.mjs" as any);
    const T = "2026-12-25T00:00:00.000Z";
    const flow = { schema: "alta.flow/0.1", id: "items", version: "0.1.0", title: { en: "F" }, chart: "my-team", inputs: {}, steps: [
      agent("find", { writes: ["ideas"] }), agent("draft", { after: ["find"], each: "ideas", reads: ["ideas"], writes: ["text"] }),
      review("review", "draft", { after: ["draft"], each: "ideas", reads: ["text"], agreeable: true }), review("all", "find", { after: ["review"], reads: ["text"] })] };
    const items = { ideas: [{ id: "one" }] };
    let run = R.startRun(flow, "20261225-items1", {}, T);
    const go = () => { for (let k; (k = R.ready(flow, run)[0]);) { run = R.begin(flow, run, k, T); if (run.steps[k].state === "running") run = R.settle(flow, run, k, { ok: true, items }, T); } };
    go();
    expect(R.askedAgain(flow, run, "review@one")).toBe(false);
    run = R.settle(flow, run, "review@one", { ok: true, verdict: "yes" }, T);
    go();
    run = R.settle(flow, run, "all", { ok: true, verdict: "no", comment: "others" }, T);
    go();
    expect(run.steps["review@one"]).toMatchObject({ state: "asking", attempt: 1 });
    expect(R.askedAgain(flow, run, "review@one")).toBe(true);
  });

  it("is used once for a review whose engine, elsewhere, has not taken the answer yet", async () => {
    store.addFlow(folderOf("elsewhere"));
    const run = engine.start({ folder: store.libraryDir("elsewhere") });
    await engine.idle(run.id);
    const id = agree("elsewhere");
    const later = async (r: string, key: string, a: any, by: string) => { store.writeAnswer(r, key, { ...a, by }); return { status: 200 }; };
    for (let n = 0; n < 4; n++) await apply(run.id, later);
    expect(journalLines(HOME).filter((l: any) => l.agreement === id).map((l: any) => l.result)).toEqual(["given", "used"]);
  });

  it("is of the space's own flow, never of the machine's of the same id", () => {
    const at = { space: "acme", chart: "my-team", flow: "of-space", step: "review" };
    const own = folderOf("of-space");
    store.addFlow(own, { space: "acme" });
    expect(offerOf(at).problems).toEqual([]);
    store.addFlow(folderOf("of-space", DRAFT, "Another brief.\n"));
    expect(offerOf(at).digest).toBe(flowDigest(own, store.readFlowFolder(own).flow));
    expect(offerOf({ ...at, space: undefined }).digest).not.toBe(offerOf(at).digest);
  });
});
