// The connections of this machine as its server serves them (RFC 0031): how a space uses a channel, written through
// `POST /api/spaces/<space>/channels/<provider>` (capability install; a demo server refuses it), the document's
// `connections` and `setup`, a catalog row's `connects` and `uses`. A temporary home, the fakes, a sandboxed server.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { checkSystem } from "../core/system/document";

describe("the connections of a machine, through its server", () => {
  let srv: Running, demo: Running, home: string;
  const H = (s: Running) => ({ "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" });
  const get = async (s: Running, path: string) => { const r = await fetch(s.base + path, { headers: H(s) }); return { status: r.status, body: await r.json() as any }; };
  const post = async (s: Running, path: string, body: unknown) => { const r = await fetch(s.base + path, { method: "POST", headers: H(s), body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  /** The machine's document once `ok` holds of it (it is written again in the background after a change). */
  const docWhen = async (ok: (d: any) => boolean) => {
    let d: any;
    for (let i = 0; i < 40; i++) { d = (await get(srv, "/api/system")).body; if (d && ok(d)) return d; await new Promise(r => setTimeout(r, 250)); }
    return d;
  };
  beforeAll(async () => {
    const e = sandboxEnv();
    home = e.ALTA_USER_HOME;
    srv = await launchServer(["--allow-install"], { env: e, home });
    const d = sandboxEnv();
    demo = await launchServer(["--demo"], { env: d, home: d.ALTA_USER_HOME });
  }, 60000);
  afterAll(() => { srv?.stop(); demo?.stop(); });

  it("a space uses Telegram to talk, one group per person: written, then a connection set up by the owner", async () => {
    const r = await post(srv, "/api/spaces/default/channels/telegram", { uses: ["talk"], layout: "per-person" });
    expect(r.status).toBe(200);
    expect(r.body.space).toEqual({ id: "default", channels: [{ provider: "telegram", uses: ["talk"], layout: "per-person" }] });
    const file = JSON.parse(readFileSync(join(home, ".config/alta/spaces.json"), "utf8"));
    expect(file.spaces[0].channels).toEqual([{ provider: "telegram", uses: ["talk"], layout: "per-person" }]);
    const d = await docWhen(x => x?.spaces?.[0]?.channels);
    expect(d.spaces[0].channels).toEqual([{ provider: "telegram", uses: ["talk"], layout: "per-person" }]);
    const tg = (await docWhen(x => x?.connections?.find((c: any) => c.id === "provider/telegram")?.status === "connected")).connections.find((c: any) => c.id === "provider/telegram");
    expect(tg).toMatchObject({ kind: "channel", status: "connected", from: "owner", usedBy: [], directions: { can: ["talk", "read"], uses: ["talk"] } });
  });

  it("refuses what the provider does not have, a provider that is not a channel, a space not here; takes an entry out", async () => {
    expect((await post(srv, "/api/spaces/default/channels/inbox", { uses: ["talk"], layout: "per-agent" })).status).toBe(400);
    expect((await post(srv, "/api/spaces/default/channels/inbox", { uses: ["read"] })).status).toBe(400);
    const bad = await post(srv, "/api/spaces/default/channels/claude", { uses: ["talk"] });
    expect(bad.status).toBe(400);
    expect(JSON.stringify(bad.body.problems)).toContain("spaces.channels");
    expect((await post(srv, "/api/spaces/default/channels/telegram", { uses: "talk" })).status).toBe(400);
    expect((await post(srv, "/api/spaces/nowhere/channels/telegram", { uses: ["talk"] })).status).toBe(404);
    expect((await post(srv, "/api/spaces/default/channels/telegram", { uses: [] })).body.space).toEqual({ id: "default", channels: [] });
    expect(JSON.parse(readFileSync(join(home, ".config/alta/spaces.json"), "utf8")).spaces[0].channels).toBeUndefined();
  });

  it("once nothing is set: the document lists every connection this machine can take, and the first setup not done", async () => {
    const d = await docWhen(x => Array.isArray(x?.connections) && !x.spaces[0].channels);
    expect(checkSystem(d)).toEqual([]);
    const ids = d.connections.map((c: any) => c.id);
    for (const id of ["provider/telegram", "provider/inbox", "provider/claude", "chart/google", "chart/remarkable", "chart/notion", "provider/whatsapp", "provider/slack", "provider/discord"]) expect(ids).toContain(id);
    expect(d.connections.find((c: any) => c.id === "chart/notion").status).toBe("soon");
    expect(d.connections.find((c: any) => c.id === "provider/slack")).toMatchObject({ kind: "channel", status: "available" });
    expect(d.connections.every((c: any) => c.status !== "connected")).toBe(true);
    // The voice of local-voice is that chart's row (a provider a connector puts on the machine).
    expect(ids).not.toContain("provider/qwen3-tts");
    expect(d.setup).toMatchObject({ done: false });
    expect(d.setup.steps).toBeGreaterThan(0);
    expect(d.setup.left).toBe(d.setup.steps);
  });

  it("a demo server refuses it", async () => {
    expect((await post(demo, "/api/spaces/default/channels/telegram", { uses: ["talk"] })).status).toBe(403);
  });

  it("a catalog row says what a connector connects, never lists it, and says what every chart uses", async () => {
    const { body } = await get(srv, "/api/charts");
    const row = (id: string) => body.charts.find((c: any) => c.id === id);
    expect(row("google")).toMatchObject({ listed: false, connects: { kind: "source", directions: ["read", "send"] } });
    expect(row("local-voice")).toMatchObject({ listed: false, connects: { kind: "machine" } });
    expect(row("briefing").listed).toBe(true);
    expect(row("team-lead").uses.map((u: any) => u.need)).toEqual(expect.arrayContaining(["mind", "channel"]));
    expect(row("team-lead").uses.every((u: any) => typeof u.connected === "boolean")).toBe(true);
  });

  it("the demo document says the first setup done, and its connections", async () => {
    const d = (await get(demo, "/api/system")).body;
    expect(d.setup).toMatchObject({ done: true, left: 0 });
    expect(d.connections.find((c: any) => c.id === "provider/telegram")).toMatchObject({ status: "connected", from: "setup" });
  });
});

describe("the first setup, kept done (server/system/document.mjs)", () => {
  const env = sandboxEnv();
  Object.assign(process.env, env);
  let D: any;
  beforeAll(async () => { D = await import("../server/system/document.mjs" as any); });
  const chart = { kind: "system", id: "sys", values: {}, parts: [{ id: "a", do: "setup.base" }, { id: "b", do: "setup.base" }, { id: "c", do: "setup.base", when: { value: "x", is: ["yes"] } }] };
  const release = (conds: Record<string, string>) => ({ record: { chart: "sys", version: "1.0.0", revision: 1, bindings: {}, conditions: Object.fromEntries(Object.entries(conds).map(([k, s]) => [`part-${k}`, { state: s, since: "2026-12-01T00:00:00Z" }])) }, chart, raw: chart, chosen: {} });
  const build = (rel: unknown[], more = {}) => D.buildDocument({ target: "m-test01", at: "2026-12-15T10:00:00.000Z", releases: rel, guard: { proofs: {} }, ...more });
  it("steps the parts whose condition holds; left those not Ready; done once all are, at that moment", () => {
    expect(build([], { systemChart: chart }).setup).toEqual({ done: false, steps: 2, left: 2 });
    expect(build([release({ a: "Ready", b: "Running" })]).setup).toEqual({ done: false, steps: 2, left: 1 });
    expect(build([release({ a: "Ready", b: "Ready" })]).setup).toEqual({ done: true, at: "2026-12-15T10:00:00.000Z", steps: 2, left: 0 });
    // Done once, done after: a part that drifts later does not bring the setup back.
    expect(build([release({ a: "Ready", b: "Failed" })], { setupDoneAt: "2026-12-02T00:00:00.000Z" }).setup).toEqual({ done: true, at: "2026-12-02T00:00:00.000Z", steps: 2, left: 1 });
  });
  it("the moment is read from the server's own state file", () => {
    const h = mkdtempSync(join(tmpdir(), "setup-"));
    expect(D.readSetupDone(h)).toBeUndefined();
    const f = join(h, ".local/state/alta");
    mkdirSync(f, { recursive: true });
    writeFileSync(join(f, "setup.json"), JSON.stringify({ doneAt: "2026-12-02T00:00:00.000Z" }));
    expect(D.readSetupDone(h)).toBe("2026-12-02T00:00:00.000Z");
  });
});
