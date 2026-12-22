// The whole Alta install through the write server's API, as the game page drives it: for each part a plan card (the
// part's read-only plan in words), the agreement, the run, then the part's own check. The fake alta-step keeps its
// markers in the server's temporary home: a virgin machine at first, every part applied at the end.
import { api, expect, readCalls, test } from "./fixtures";

type Res = { status: number; body: any };
const plan = (request: any, executor: string, args: Record<string, unknown>): Promise<Res> => api(request, "write", "POST", "/api/runs/plan", { executor, args });
async function play(request: any, executor: string, args: Record<string, unknown>) {
  const p = await plan(request, executor, args);
  expect(p.status, JSON.stringify(p.body)).toBe(200);
  const r = await api(request, "write", "POST", "/api/runs/run", { planId: p.body.planId, agree: true });
  expect(r.status).toBe(200);
  let run: any;
  await expect.poll(async () => (run = (await api(request, "write", "GET", `/api/runs/${r.body.id}`)).body).state, { timeout: 20_000 }).not.toBe("running");
  return { card: p.body.card, run };
}

test("from a virgin machine to every part applied: plan cards, needs as fields, answers file, proofs", async ({ request }) => {
  test.setTimeout(90_000);
  // A part needs the ones before it: the card says so, and plan reads only.
  const blocked = await plan(request, "setup.alta-apply", { part: "mind", model: "local" });
  expect(blocked.body.card.missing).toEqual(["machine"]);

  const machine = await play(request, "setup.alta-apply", { part: "machine" });
  expect(machine.card.title).toEqual({ en: "Prepare the machine", fr: "Préparer la machine" });
  expect(machine.run.state).toBe("ok");
  // The engine's report came back as lines, cleaned.
  expect(machine.run.log.some((l: any) => /^OK\s+R6/.test(l.msg))).toBe(true);

  // mind without a model: the need is a field of the card.
  const mind = await plan(request, "setup.alta-apply", { part: "mind" });
  expect(mind.body.card.needs[0]).toMatchObject({ key: "model", input: { id: "model", kind: "choice" } });
  expect((await play(request, "setup.alta-apply", { part: "mind", model: "local" })).run.state).toBe("ok");
  expect((await play(request, "setup.alta-apply", { part: "tools" })).run.state).toBe("ok");
  expect((await play(request, "setup.alta-apply", { part: "memory", embeddings: "ollama" })).run.state).toBe("ok");

  // agents: the short name is asked, then travels in an answers file, never in argv.
  const first = await play(request, "setup.alta-apply", { part: "agents", channel: "none" });
  expect(first.run.state).toBe("failed");
  expect(first.run.result.needs.map((n: any) => n.key)).toEqual(["slug"]);
  expect((await play(request, "setup.alta-apply", { part: "agents", channel: "none", slug: "nova", timezone: "Europe/Paris" })).run.state).toBe("ok");
  const agentsCall = readCalls().filter((c: any) => c.bin === "alta-step" && c.argv[0] === "agents" && c.argv[1] === "apply" && c.answers).at(-1) as any;
  expect(agentsCall.answers).toEqual({ mode: "600", keys: ["slug", "timezone"] });
  expect(agentsCall.argv).not.toContain("nova");

  expect((await play(request, "setup.alta-apply", { part: "map" })).run.state).toBe("ok");
  expect((await play(request, "setup.alta-apply", { part: "modules", with: "google,rhythms" })).run.state).toBe("ok");

  for (const part of ["machine", "mind", "tools", "memory", "agents", "map", "modules"]) {
    const c = await play(request, "setup.alta-check", { part });
    expect(c.run.result, part).toMatchObject({ ok: true, status: "ok" });
  }
  // One more module later, then Google: the address never comes back.
  expect((await play(request, "workflow.install", { id: "remarkable" })).run.state).toBe("ok");
  const g = await play(request, "connector.connect", { id: "google", email: "nova@example.com" });
  expect(g.run.state).toBe("ok");
  expect(JSON.stringify(g.run)).not.toContain("nova@example.com");
});
