// The secret rules of the UI library (docs/ui/DESIGN.md §7), part 1: after whole scripted runs with a marked secret,
// no state, effect, event or error of the flow holds it, and the transport saw it exactly once, in the body of the
// agreement. Part 2: only the secret field's file may create a password input.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { run } from "../packages/ui-core/src/machine";
import { runEffects, runMachine, type RunE, type RunS, type RunX } from "../packages/ui-core/src/flows/run";
import { bindSecret } from "../packages/ui-core/src/secret";
import { createFakeClient } from "../packages/ui-core/src/testing/fake-client";
import { manualClock } from "./helpers/ui-clock";

const SECRET = "S3CR3T-7f1d9a-marker";
const field = () => { let v = SECRET; const h = {}; bindSecret(h, () => { const o = v; v = ""; return o; }); return h; };

async function scripted(scenario: string) {
  const clock = manualClock();
  const client = createFakeClient(scenario, { page: "http://127.0.0.1:8799/" });
  const states: RunS[] = [], effects: RunX[] = [], events: RunE[] = [], errors: unknown[] = [];
  const perform = runEffects({ client, target: { quest: "q", step: "s" }, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
  const store = run(runMachine, { target: { quest: "q", step: "s" } }, (fx, ctx) => {
    effects.push(fx);
    perform(fx, { ...ctx, send: e => { events.push(e); ctx.send(e); }, get stopped() { return ctx.stopped; }, onStop: ctx.onStop });
  });
  store.subscribe(s => states.push(s));
  store.send({ type: "plan" });
  await clock.advance(10);
  const h = field();
  store.send({ type: "agree", secretsFrom: { token: h } });
  for (let i = 0; i < 20; i++) await clock.advance(1000);
  // A second agreement with the same, now empty field, and an error built by the client.
  await client.agree("p", { executor: "x", secretsFrom: { token: h } }).catch(e => errors.push(e));
  store.stop();
  return { client, states, effects, events, errors };
}

describe("secrets: part 1, nothing of the flow holds one", () => {
  for (const scenario of ["ok", "fail", "secrets-old", "busy"]) {
    it(`scenario ${scenario}`, async () => {
      const r = await scripted(scenario);
      const dump = JSON.stringify({ states: r.states, effects: r.effects, events: r.events, errors: r.errors.map(e => ({ ...(e as object), message: (e as Error).message, stack: (e as Error).stack })) });
      expect(dump).not.toContain(SECRET);
      const sent = r.client.requests.filter(q => JSON.stringify(q).includes(SECRET));
      // Once, or once at each try of the same agreement while another action goes first; never anywhere else.
      expect(sent).toHaveLength(scenario === "busy" ? 3 : 1);
      for (const q of sent) expect(q).toMatchObject({ method: "POST", path: "/api/runs/run", body: { secrets: { token: SECRET } } });
      expect(JSON.stringify(r.client.requests).split(SECRET).length - 1).toBe(sent.length);
      expect(r.states.length).toBeGreaterThan(2);
    });
  }
});

describe("secrets: a check before the agreement", () => {
  const kept = () => { let v = SECRET; const h = {}; bindSecret(h, keep => { const o = v; if (!keep) v = ""; return o; }); return h; };
  it("goes in the body of its own route, and leaves the field to the agreement", async () => {
    const client = createFakeClient("ok", { page: "http://127.0.0.1:8799/" });
    const h = kept();
    await client.checkSecrets({ executor: "channel.connect", args: { channel: "slack" } }, { token: h }).catch(() => {});
    expect(client.requests.at(-1)).toMatchObject({ method: "POST", path: "/api/runs/secrets/check", body: { secrets: { token: SECRET } } });
    await client.agree("p", { executor: "channel.connect", secretsFrom: { token: h } });
    expect(client.requests.at(-1)).toMatchObject({ path: "/api/runs/run", body: { secrets: { token: SECRET } } });
    await expect(client.checkSecrets({ executor: "channel.connect" }, { token: h })).rejects.toMatchObject({ code: "secret-missing" });
  });
  it("never leaves for another origin", async () => {
    const client = createFakeClient("ok", { page: "http://192.168.1.20/" });
    await expect(client.checkSecrets({ executor: "channel.connect" }, { token: kept() })).rejects.toMatchObject({ code: "secret-origin" });
    expect(JSON.stringify(client.requests)).not.toContain(SECRET);
  });
});

describe("secrets: part 2, one file may create a password input", () => {
  const files = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|js|html)$/.test(f) ? [p] : []; });
  it("only packages/ui/src/elements/secret-field.ts", () => {
    const root = join(__dirname, "..", "packages");
    const hits = [...files(join(root, "ui-core", "src")), ...files(join(root, "ui", "src"))]
      .filter(f => /type\s*=\s*["']password["']|\.type\s*=\s*["']password["']|type:\s*["']password["']/.test(readFileSync(f, "utf8")))
      .map(f => f.slice(root.length + 1));
    expect(hits.filter(f => f !== "ui/src/elements/secret-field.ts")).toEqual([]);
  });
});
