// Paired devices (alta-devices-0.1, RFC 0098): the store over a temporary home, and the server: a code works once, a
// token opens the devices' host only, the page's token opens nothing there, a withdrawn device is out at once.
import { appendFileSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, runServer, sandboxEnv, type Running } from "./helpers/server";

const HOST = "mac.example.ts.net";
const phone = { name: "Phone", platform: "android" };

describe("the store", () => {
  let mod: any;
  beforeAll(async () => { mod = await import("../server/devices/store.mjs" as string); });
  const home = () => mkdtempSync(join(tmpdir(), "alta-dev-"));

  it("a code works once and gives a token the file never holds", () => {
    const h = home(), s = mod.deviceStore({ home: h });
    const { code } = s.open();
    const { device, token } = s.pair({ code, ...phone });
    expect(s.who(token)).toEqual(device);
    expect(() => s.pair({ code, ...phone })).toThrow("code");
    const text = readFileSync(mod.devicesPath(h), "utf8");
    expect(text).not.toContain(token);
    expect(text).not.toContain(code);
    expect(statSync(mod.devicesPath(h)).mode & 0o777).toBe(0o600);
  });

  it("a code ends after five minutes, and a mistake in the name does not use it", () => {
    let t = 1_000_000;
    const s = mod.deviceStore({ home: home(), now: () => t });
    const a = s.open();
    expect(() => s.pair({ code: a.code, name: "two\nlines", platform: "android" })).toThrow("name");
    expect(() => s.pair({ code: a.code, name: "Phone", platform: "toaster" })).toThrow("platform");
    expect(s.pair({ code: a.code, ...phone }).token).toBeTruthy();
    const b = s.open();
    t += mod.PAIRING_MS;
    expect(() => s.pair({ code: b.code, ...phone })).toThrow("code");
  });

  it("withdraws one device alone", () => {
    const s = mod.deviceStore({ home: home() });
    const one = s.pair({ code: s.open().code, ...phone }), two = s.pair({ code: s.open().code, ...phone });
    expect(s.revoke(one.device.id)).toBe(true);
    expect(s.revoke(one.device.id)).toBe(false);
    expect(s.who(one.token)).toBeNull();
    expect(s.who(two.token)).toEqual(two.device);
  });

  it("a file that cannot be read refuses everyone and is not replaced", () => {
    const h = home(), s = mod.deviceStore({ home: h });
    const { token } = s.pair({ code: s.open().code, ...phone });
    writeFileSync(mod.devicesPath(h), "{ broken");
    expect(() => s.who(token)).toThrow("cannot be read");
    expect(() => s.pair({ code: s.open().code, ...phone })).toThrow("cannot be read");
    expect(readFileSync(mod.devicesPath(h), "utf8")).toBe("{ broken");
  });
});

describe("the log of events", () => {
  let mod: any;
  beforeAll(async () => { mod = await import("../server/devices/events.mjs" as string); });
  const home = () => mkdtempSync(join(tmpdir(), "alta-dev-"));

  it("gives what was missed, in order, after a restart too", () => {
    const h = home(), a = mod.eventLog({ home: h });
    const start = a.here();
    const one = a.say("device.paired", { device: "d-1" }), two = a.say("device.revoked", { device: "d-1" });
    expect(a.after(start)).toEqual([one, two]);
    const b = mod.eventLog({ home: h });
    expect(b.after(one.id)).toEqual([two]);
    expect(b.after(two.id)).toEqual([]);
    expect(b.here()).toBe(two.id);
    expect(() => b.say("made.up")).toThrow("no event");
  });

  it("says when there is a gap: no id, another log, too old, not reached", () => {
    let t = Date.parse("2026-01-01T00:00:00Z");
    const h = home(), s = mod.eventLog({ home: h, now: () => t });
    const one = s.say("device.paired"), log = one.id.split("-")[0];
    for (const bad of [undefined, "", "x", "000000000000-1", `${log}-9`]) expect(s.after(bad), String(bad)).toBeNull();
    t += mod.KEPT_MS + 1;
    s.say("device.paired");
    expect(s.after(`${log}-0`)).toBeNull();
    expect(s.after(one.id)).toHaveLength(1);
    // Everything too old: the numbers go on after a restart, none is given twice.
    t += mod.KEPT_MS + 1;
    expect(s.after(`${log}-2`)).toEqual([]);
    expect(mod.eventLog({ home: h, now: () => t }).say("device.paired").id).toBe(`${log}-3`);
  });

  it("keeps no more than its limit", () => {
    const s = mod.eventLog({ home: home(), max: 10 });
    const first = s.say("device.paired");
    for (let i = 0; i < 10; i++) s.say("device.paired");
    expect(s.after(first.id)).toBeNull();
    expect(s.after(s.here())).toEqual([]);
  });

  it("a line cut by a crash: the log takes a new name, every device reads again", () => {
    const h = home(), a = mod.eventLog({ home: h });
    const one = a.say("device.paired");
    appendFileSync(mod.eventsPath(h), '{"n":2,"at":');
    const b = mod.eventLog({ home: h });
    expect(b.after(one.id)).toBeNull();
    expect(b.here()).toMatch(/-1$/);
    const two = b.say("device.paired");
    expect(mod.eventLog({ home: h }).here()).toBe(two.id);
  });
});

describe("the server", () => {
  let s: Running;
  beforeAll(async () => { s = await launchServer(["--device-origin", `https://${HOST}`], { env: sandboxEnv() }); });
  afterAll(async () => { await s?.stop(); });

  const call = (method: string, path: string, headers: Record<string, string> = {}, body?: unknown) => new Promise<{ code: number; body: any }>((done, fail) => {
    const r = request({ host: "127.0.0.1", port: s.port, method, path, headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers } }, res => {
      let out = ""; res.on("data", c => { out += c; });
      res.on("end", () => { let b: any = out; try { b = JSON.parse(out); } catch { /* text */ } done({ code: res.statusCode!, body: b }); });
    });
    r.on("error", fail); r.end(body === undefined ? undefined : JSON.stringify(body));
  });
  const page = () => ({ "X-Alta-Token": "test-token", Origin: s.base });
  const dev = (token?: string) => ({ Host: HOST, ...(token ? { Authorization: `Bearer ${token}` } : {}) });

  it("pairs, knows the device, and refuses it once withdrawn", async () => {
    const open = await call("POST", "/api/devices/pairings", page(), {});
    expect(open.code).toBe(201);
    expect(open.body.origin).toBe(`https://${HOST}`);
    const paired = await call("POST", "/device/pair", dev(), { code: open.body.code, ...phone });
    expect(paired.code).toBe(201);
    const { token, device } = paired.body;
    expect((await call("POST", "/device/pair", dev(), { code: open.body.code, ...phone })).code).toBe(403);
    expect(await call("GET", "/device/me", dev(token))).toEqual({ code: 200, body: { device } });
    const list = await call("GET", "/api/devices", page());
    expect(list.body.devices).toEqual([device]);
    expect(JSON.stringify(list.body)).not.toMatch(/digest|token/);
    // A device's token opens nothing on the page's host.
    expect((await call("GET", "/api/devices", { Authorization: `Bearer ${token}` })).code).toBe(403);
    expect((await call("POST", `/api/devices/${device.id}/revoke`, page(), {})).code).toBe(200);
    expect((await call("GET", "/device/me", dev(token))).code).toBe(401);
  });

  it("a device follows the events, takes up where it stopped, and is cut once withdrawn", async () => {
    const pair = async () => (await call("POST", "/device/pair", dev(), { code: (await call("POST", "/api/devices/pairings", page(), {})).body.code, ...phone })).body;
    const follow = (token: string, last?: string) => {
      const got: { id: string; event: string; data: any }[] = [];
      let ended!: () => void;
      const end = new Promise<void>(r => { ended = r; });
      const r = request({ host: "127.0.0.1", port: s.port, path: "/device/events", headers: { ...dev(token), ...(last ? { "Last-Event-ID": last } : {}) } }, res => {
        let text = "";
        res.on("data", c => {
          text += c;
          for (let i; (i = text.indexOf("\n\n")) >= 0; text = text.slice(i + 2)) {
            const f = Object.fromEntries(text.slice(0, i).split("\n").map(l => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 2)]));
            if (f.event) got.push({ id: f.id, event: f.event, data: JSON.parse(f.data) });
          }
        });
        res.on("close", ended);
      });
      r.on("error", ended); r.end();
      return { got, end, stop: () => r.destroy() };
    };
    const seen = (f: { got: unknown[] }, n: number) => expect.poll(() => f.got.length, { timeout: 4000 }).toBe(n);

    const a = await pair(), one = follow(a.token);
    await seen(one, 1);
    expect(one.got[0].event).toBe("reset");
    const b = await pair();
    await seen(one, 2);
    expect(one.got[1]).toMatchObject({ event: "device.paired", data: { device: b.device.id } });
    one.stop();
    // Away while a device comes and another goes.
    const c = await pair();
    await call("POST", `/api/devices/${b.device.id}/revoke`, page(), {});
    const back = follow(a.token, one.got[1].id);
    await seen(back, 2);
    expect(back.got.map(e => [e.event, e.data.device])).toEqual([["device.paired", c.device.id], ["device.revoked", b.device.id]]);
    await call("POST", `/api/devices/${a.device.id}/revoke`, page(), {});
    await back.end;
    expect(back.got).toHaveLength(2);
    expect((await call("GET", "/device/events", dev(a.token))).code).toBe(401);
  });

  it("the devices' host serves nothing else, whatever the token", async () => {
    for (const path of ["/", "/api/system", "/api/devices", "/apps/", "/mcp", "/device/me"])
      expect((await call("GET", path, { ...dev(), "X-Alta-Token": "test-token" })).code, path).toBe(401);
    expect((await call("POST", "/api/devices/pairings", { ...dev(), "X-Alta-Token": "test-token" }, {})).code).toBe(401);
    expect((await call("POST", "/device/pair", { ...dev(), Origin: "https://evil.example" }, { code: "x", ...phone })).code).toBe(403);
    expect((await call("GET", "/device/me", { Host: "other.example.ts.net" })).code).toBe(403);
  });
});

describe("the origin", () => {
  it("a malformed one stops the start; without one, no pairing opens", async () => {
    for (const bad of ["http://mac.example.ts.net", "https://mac.example.ts.net/x", "https://100.64.0.1", "mac"]) {
      const r = await runServer(["--device-origin", bad], sandboxEnv());
      expect(r.code, bad).not.toBe(0);
      expect(r.code, bad).not.toBeNull();
      expect(r.out).toContain("--device-origin");
    }
    const s = await launchServer([], { env: sandboxEnv() });
    try {
      const r = await fetch(`${s.base}/api/devices/pairings`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" }, body: "{}" });
      expect(r.status).toBe(409);
    } finally { await s.stop(); }
  });
});

describe("the access, opened from the page (devices.access)", () => {
  const T = "http://127.0.0.1:8790", H = "mac.example.ts.net";
  it("knows who holds the address", async () => {
    const { holder } = await import("../server/exec/devices-access.mjs" as string);
    const web = (h: object) => ({ TCP: { 443: { HTTPS: true } }, Web: { [`${H}:443`]: { Handlers: h } } });
    expect(holder({}, H, T)).toBe("free");
    expect(holder({ TCP: { 8443: {} }, Web: { [`${H}:8443`]: { Handlers: { "/": { Proxy: T } } } } }, H, T)).toBe("free");
    expect(holder(web({ "/": { Proxy: T } }), H, T)).toBe("ours");
    expect(holder(web({ "/": { Proxy: "http://127.0.0.1:3000" } }), H, T)).toBe("taken");
    expect(holder(web({ "/": { Proxy: T }, "/x": { Path: "/tmp" } }), H, T)).toBe("taken");
    expect(holder({ TCP: { 443: { TCPForward: "127.0.0.1:1" } } }, H, T)).toBe("taken");
    expect(holder({ ...web({ "/": { Proxy: T } }), AllowFunnel: { [`${H}:443`]: true } }, H, T)).toBe("public");
  });

  const other = { TCP: { 8443: { HTTPS: true } }, Web: { [`${H}:8443`]: { Handlers: { "/": { Proxy: "http://127.0.0.1:3000" } } } } };
  const live = async (fake: object) => {
    const env = sandboxEnv(), home = env.ALTA_USER_HOME, file = join(home, ".fake-tailscale.json");
    writeFileSync(file, JSON.stringify(fake));
    const s = await launchServer(["--allow-setup"], { env, home });
    const api = async (m: string, p: string, b?: object) => { const r = await fetch(s.base + p, { method: m, headers: { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" }, body: b && JSON.stringify(b) }); return { code: r.status, body: await r.json() as any }; };
    const plan = async (state: string) => (await api("POST", "/api/runs/plan", { executor: "devices.access", args: { state } })).body;
    const turn = async (state: string) => {
      const p = await plan(state);
      let r = (await api("POST", "/api/runs/run", { planId: p.planId, agree: true, executor: "devices.access" })).body;
      for (let i = 0; r.state === "running" && i < 100; i++) { await new Promise(ok => setTimeout(ok, 50)); r = (await api("GET", `/api/runs/${r.id}`)).body; }
      return r.state;
    };
    return { s, api, plan, turn, table: () => JSON.parse(readFileSync(file, "utf8")).table };
  };

  it("opens and closes its own address, and leaves the others", async () => {
    const { s, api, turn, table } = await live({ table: other });
    try {
      expect((await api("GET", "/api/devices")).body).toEqual({ origin: null, canSet: true, devices: [] });
      expect(await turn("on")).toBe("ok");
      expect(table().Web[`${H}:443`].Handlers["/"].Proxy).toBe(s.base);
      expect((await api("GET", "/api/devices")).body.origin).toBe(`https://${H}`);
      expect((await api("POST", "/api/devices/pairings", {})).code).toBe(201);
      expect(await turn("off")).toBe("ok");
      expect(table()).toEqual(other);
      expect((await api("GET", "/api/devices")).body.origin).toBeNull();
      expect((await api("POST", "/api/devices/pairings", {})).code).toBe(409);
    } finally { await s.stop(); }
  });

  it("refuses an address that serves something else, or is open to the internet, and Tailscale away", async () => {
    const taken = { TCP: { 443: { HTTPS: true } }, Web: { [`${H}:443`]: { Handlers: { "/": { Proxy: "http://127.0.0.1:3000" } } } } };
    for (const [fake, word] of [[{ table: taken }, "something else"], [{ table: { AllowFunnel: { [`${H}:443`]: true } } }, "internet"], [{ state: "Stopped" }, "not connected"], [{ certs: false }, "certificates"]] as const) {
      const { s, plan } = await live(fake);
      try { expect(JSON.stringify(await plan("on")), word).toContain(word); } finally { await s.stop(); }
    }
  }, 20000);
});
