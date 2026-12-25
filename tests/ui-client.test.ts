// AltaClient (packages/ui-core/src/client.ts): the routes that exist, the token header, the bodies, the error words,
// and the secret rules: taken from a field once, only in the body of the one request, only to the page's own origin
// over HTTPS or loopback.
import { describe, expect, it } from "vitest";
import { AltaError, createAltaClient, SECRETS_COMING } from "../packages/ui-core/src/client";
import { bindSecret, safeSecretTarget } from "../packages/ui-core/src/secret";

type Call = { url: string; method: string; headers: Record<string, string>; body?: any };
function fakeFetch(answer: (c: Call) => { status: number; json: unknown } = () => ({ status: 200, json: {} })) {
  const calls: Call[] = [];
  const f = (async (url: string, init: RequestInit) => {
    const c: Call = { url, method: String(init.method), headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined };
    calls.push(c);
    const a = answer(c);
    return { status: a.status, ok: a.status < 300, json: async () => a.json } as Response;
  }) as unknown as typeof fetch;
  return { f, calls };
}
/** A field holding a value: gives it once, then is empty (as <alta-secret-field> does). */
function field(value: string) {
  let v = value;
  const handle = { cleared: false };
  bindSecret(handle, () => { const out = v; v = ""; handle.cleared = true; return out; });
  return handle;
}
const PAGE = "http://127.0.0.1:8799/index.html";

describe("AltaClient: routes", () => {
  it("uses the routes, methods and bodies the server has, with the token header", async () => {
    const { f, calls } = fakeFetch(c => ({ status: 200, json: c.url.endsWith("/api/runs") ? { executors: [{ id: "setup.base" }] } : { id: "r1", state: "running" } }));
    const c = createAltaClient({ fetch: f, token: "tok", pageUrl: PAGE });
    expect(await c.executors()).toEqual([{ id: "setup.base" }]);
    await c.plan({ quest: "core.wake", step: "base", values: { name: "Ada" } });
    await c.agree("p1", { executor: "setup.base", way: "terminal" });
    await c.direct({ quest: "core.wake", step: "film" });
    await c.run("run/1");
    await c.cancel("r1"); await c.undo("r1");
    await c.waiting(); await c.showWaiting();
    await c.game(); await c.game(true); await c.save(); await c.changeSave({ xp: 1 }); await c.world();
    expect(calls.map(x => `${x.method} ${x.url}`)).toEqual([
      "GET /api/runs", "POST /api/runs/plan", "POST /api/runs/run", "POST /api/runs/direct", "GET /api/runs/run%2F1",
      "POST /api/runs/cancel", "POST /api/runs/undo", "GET /api/runs/waiting", "POST /api/runs/waiting/show",
      "GET /api/game", "GET /api/game?fresh=1", "GET /api/save", "POST /api/save/changes", "GET /api/world",
    ]);
    for (const x of calls) { expect(x.headers["X-Alta-Token"]).toBe("tok"); expect(x.headers["Content-Type"]).toBe("application/json"); }
    expect(calls[1].body).toEqual({ quest: "core.wake", step: "base", values: { name: "Ada" } });
    expect(calls[2].body).toEqual({ planId: "p1", agree: true, executor: "setup.base", way: "terminal" });
    expect(calls[5].body).toEqual({ id: "r1" });
  });
  it("a hosted machine needs no token: no header is sent", async () => {
    const { f, calls } = fakeFetch();
    await createAltaClient({ fetch: f, pageUrl: PAGE }).game();
    expect(calls[0].headers["X-Alta-Token"]).toBeUndefined();
  });
  it("a run already going: the refusal names the action in the way", async () => {
    const title = { en: "Install the voice", fr: "Installer la voix" };
    const { f } = fakeFetch(() => ({ status: 409, json: { error: "a run is already going", run: "r9", executor: "pkg.install", title } }));
    const e = await createAltaClient({ fetch: f, pageUrl: PAGE }).agree("p1", { executor: "setup.base" }).catch(x => x);
    expect(e.holder).toEqual({ run: "r9", executor: "pkg.install", title });
  });
  it("a removal refused because others use it names them", async () => {
    const { f } = fakeFetch(() => ({ status: 409, json: { error: "in use", reason: "InUse", usedBy: ["machine/briefing", 3] } }));
    const e = await createAltaClient({ fetch: f, pageUrl: PAGE }).chartRemove!("local-voice").catch(x => x);
    expect([e.reason, e.usedBy]).toEqual(["InUse", ["machine/briefing"]]);
  });
  it("an error is the status and the server's word, never the request", async () => {
    const { f } = fakeFetch(() => ({ status: 400, json: { error: "bad values", problems: ["name is required", 3] } }));
    const c = createAltaClient({ fetch: f, pageUrl: PAGE });
    const e = await c.plan({ quest: "q", step: "s", values: { name: "SECRETVALUE" } }).catch(x => x);
    expect(e).toBeInstanceOf(AltaError);
    expect([e.status, e.code, e.problems]).toEqual([400, "bad values", ["name is required"]]);
    expect(JSON.stringify(e) + e.message + e.stack).not.toContain("SECRETVALUE");
    const down = createAltaClient({ fetch: (async () => { throw new Error("SECRETVALUE"); }) as never, pageUrl: PAGE });
    const n = await down.game().catch(x => x);
    expect([n.status, n.code]).toEqual([0, "network"]);
  });
});

describe("AltaClient: secrets", () => {
  it("takes a secret from its field once, clears it, and puts it only in the body of the agreement", async () => {
    const { f, calls } = fakeFetch(() => ({ status: 200, json: { id: "r1", state: "running" } }));
    const c = createAltaClient({ fetch: f, token: "tok", pageUrl: PAGE });
    const fld = field("S3CR3T-123");
    await c.agree("p1", { executor: "channel.connect", secretsFrom: { token: fld } });
    expect(fld.cleared).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ planId: "p1", agree: true, executor: "channel.connect", secrets: { token: "S3CR3T-123" } });
    expect(calls[0].url).not.toContain("S3CR3T");
    expect(JSON.stringify(calls[0].headers)).not.toContain("S3CR3T");
    // The field is empty now: a second agreement has nothing to send, and sends nothing.
    const again = await c.agree("p1", { executor: "channel.connect", secretsFrom: { token: fld } }).catch(x => x);
    expect(again.code).toBe("secret-missing");
    expect(calls).toHaveLength(1);
  });
  it("a code goes in the body of /api/runs/input only", async () => {
    const { f, calls } = fakeFetch(() => ({ status: 200, json: { accepted: true } }));
    const c = createAltaClient({ fetch: f, pageUrl: "https://my.world.example/game" });
    await c.sendInput("r1", { codeFrom: field("CODE#STATE") });
    expect(calls[0]).toMatchObject({ method: "POST", url: "/api/runs/input", body: { id: "r1", code: "CODE#STATE" } });
  });
  it("refuses another origin, plain HTTP off loopback, or an unknown page, before taking anything", async () => {
    for (const [o, why] of [
      [{ pageUrl: PAGE, baseUrl: "http://evil.example" }, "another origin"],
      [{ pageUrl: "http://192.168.1.20:8799/" }, "plain http on a network"],
      [{ pageUrl: undefined as unknown as string }, "no page"],
    ] as const) {
      const { f, calls } = fakeFetch();
      const fld = field("S3CR3T-9");
      const c = createAltaClient({ fetch: f, ...o });
      const e = await c.agree("p1", { executor: "x", secretsFrom: { token: fld } }).catch(x => x);
      expect(e.code, why).toBe("secret-origin");
      expect(calls, why).toHaveLength(0);
      expect(fld.cleared, why).toBe(false);
      expect((await c.sendInput("r1", { codeFrom: fld }).catch(x => x)).code, why).toBe("secret-origin");
    }
    expect(safeSecretTarget("/api/runs/run", "https://w.example/")).toBe(true);
    expect(safeSecretTarget("/api/runs/run", "http://localhost:5173/")).toBe(true);
    expect(safeSecretTarget("/api/runs/run", "http://[::1]:8799/")).toBe(true);
    expect(safeSecretTarget("https://other.example/api", "https://w.example/")).toBe(false);
  });
  it("a string is not a field: it is never sent as a secret", async () => {
    const { f, calls } = fakeFetch();
    const c = createAltaClient({ fetch: f, pageUrl: PAGE });
    const e = await c.agree("p1", { executor: "x", secretsFrom: { token: "S3CR3T" as never } }).catch(x => x);
    expect(e.code).toBe("secret-missing");
    expect(calls).toHaveLength(0);
    expect(SECRETS_COMING).toBe("secrets are not in this version");
  });
});
