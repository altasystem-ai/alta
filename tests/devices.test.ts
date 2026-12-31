// Paired devices (alta-devices-0.1, RFC 0098): the store over a temporary home, and the server: a code works once, a
// token opens the devices' host only, the page's token opens nothing there, a withdrawn device is out at once.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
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
