// A choice that settles what stopped an install step ("Keep this AI", server/exec/alta.mjs NEEDS `settle`) is that step
// run again with one more argument: the part becomes Ready with it, and the choice is not asked a second time. Played on
// a real server, with the fake alta-step on a machine too slow for its own AI.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ROOT, launchServer, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const env = sandboxEnv(), HOME = env.ALTA_USER_HOME!, RELEASE = join(HOME, ".local/state/alta/charts/alta-os/release.json");
const STEP = { quest: "core.alta-os.install", step: "part-mind" };
let s: Awaited<ReturnType<typeof launchServer>>;
const headers = () => ({ "content-type": "application/json", "x-alta-token": "test-token", origin: s.base });
const post = async (path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: headers(), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
const run = async (target: unknown) => {
  const p = await post("/api/runs/plan", target);
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
  for (let i = 0; i < 100; i++) {
    const v = await (await fetch(`${s.base}/api/runs/${r.body.id}`, { headers: headers() })).json() as any;
    if (v.state !== "running") return v;
    await new Promise(x => setTimeout(x, 100));
  }
  throw new Error("the run did not end");
};
const condition = () => (JSON.parse(readFileSync(RELEASE, "utf8")).conditions as Record<string, { state: string }>)["part-mind"]?.state;

beforeAll(async () => {
  const chart = chartAt(join(ROOT, "engine/chart.json"));
  mkdirSync(join(RELEASE, ".."), { recursive: true });
  writeFileSync(RELEASE, JSON.stringify({ chart: "alta-os", version: chart.version, revision: 1, digest: "x", values: {}, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine"), render: {},
    bindings: { mind: "local", channel: "inbox", embeddings: "ollama", rerank: "memory-order", database: "postgres-own" }, reason: "install" }));
  writeFileSync(join(HOME, ".fake-local-slow"), "12");
  s = await launchServer(["--allow-ask", "--allow-install", "--allow-setup"], { env: env as never });
}, 60_000);
afterAll(() => s?.stop());

it("the AI of a slow machine, kept: the part is Ready, and applied again it asks nothing", async () => {
  expect((await run({ quest: STEP.quest, step: "part-machine" })).state).toBe("ok");
  const stopped = await run(STEP);
  expect(stopped.state).toBe("failed");
  await expect.poll(condition).toBe("Failed");
  const choice = stopped.result.needs[0].settle.find((x: any) => x.args);
  expect((await run({ ...STEP, settle: choice.args })).state).toBe("ok");
  await expect.poll(condition, { timeout: 10_000 }).toBe("Ready");
  expect((await run(STEP)).state).toBe("ok");
}, 60_000);

it("only a choice the step gave is taken", async () => {
  for (const settle of [{ slow: "never" }, { slow: "keep", model: "claude" }, { slug: "x" }, "keep", null]) expect((await post("/api/runs/plan", { ...STEP, settle })).status, JSON.stringify(settle)).toBe(400);
  expect((await post("/api/runs/plan", { quest: STEP.quest, step: "part-machine", settle: { slow: "keep" } })).status).toBe(400);
}, 30_000);
