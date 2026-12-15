// The write server (8798): capabilities on, fake programs only. P0b checks the plumbing the lots will use.
import { api, expect, openGame, readCalls, resetSave, test, W } from "./fixtures";

test.beforeEach(async ({ request }) => { await resetSave(request, "write"); });

test("the write server says what it may do, as a local host", async ({ request }) => {
  const g = await api(request, "write", "GET", "/api/game");
  expect(g.status).toBe(200);
  expect(g.body.caps).toEqual({ ask: true, install: true, setup: true, forge: true, pay: false, repair: false, flows: false, projects: false, "phone-files": false });
  expect(g.body.host.mode).toBe("local");
});

test("sending to an agent reaches the fake openclaw, the text on stdin only", async ({ request }) => {
  const r = await api(request, "write", "POST", "/api/ask", { agent: "operator", text: "a private instruction" });
  expect(r.body).toEqual({ ok: true, reply: "operator heard you (21 characters)." });
  const c = readCalls().filter(x => x.bin === "openclaw" && x.argv[0] === "agent");
  expect(c.at(-1)).toMatchObject({ argv: ["agent", "--agent", "operator", "--timeout", "180", "--message-file", "-", "--json"], stdinBytes: 21 });
  expect(JSON.stringify(readCalls())).not.toContain("private instruction");
});

test("runs: plan, agreement, run; writers of later lots are not in this version", async ({ request }) => {
  const p = await api(request, "write", "POST", "/api/runs/plan", { executor: "agent.message", args: { agent: "main", text: "hello" } });
  expect(p.status).toBe(200);
  expect((await api(request, "write", "POST", "/api/runs/run", { planId: p.body.planId, agree: false })).status).toBe(400);
  const run = await api(request, "write", "POST", "/api/runs/run", { planId: p.body.planId, agree: true });
  expect(run.status).toBe(200);
  await expect.poll(async () => (await api(request, "write", "GET", `/api/runs/${run.body.id}`)).body.state).toBe("ok");
  expect((await api(request, "write", "POST", "/api/runs/run", { planId: p.body.planId, agree: true })).status).toBe(409);
  const w = await api(request, "write", "POST", "/api/runs/plan", { executor: "channel.reconnect", args: {} });
  expect(w).toMatchObject({ status: 404, body: { error: "not in this version" } });
  expect((await api(request, "write", "GET", "/api/runs")).body.executors.filter((e: any) => e.present).map((e: any) => e.id)).toEqual(expect.arrayContaining(["agent.message", "voice.hear", "voice.make", "voice.say", "automation.enable", "automation.disable", "skill.install", "runtime.bind", "agent.render-main", "llm.signin", "signin.cli", "runtime.config-set", "channel.connect", "channel.pair-approve", "automation.run", "runtime.read", "pkg.install", "mac.open-pane", "app.open", "setup.alta-plan", "setup.alta-apply", "setup.alta-check", "setup.brew", "setup.base", "setup.alta-os", "setup.machine", "workflow.install", "connector.connect", "prefs.set", "backup.init", "backup.run", "backup.restore-test", "tablet.pair", "memory.import"]));
});

test("the game opens on the write server, without the example feature (left out of the build)", async ({ page }) => {
  const errors = await openGame(page, "write");
  expect(await W(page, "w.features")).not.toContain("_example");
  expect(await page.evaluate(() => document.documentElement.innerHTML.includes("example-feature-loaded"))).toBe(false);
  expect(errors).toEqual([]);
});
