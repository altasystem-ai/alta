// --ui <dir>: the server serves another interface's static files instead of dist/, with the same checks and routes.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, runServer, sandboxEnv, type Running } from "./helpers/server";

const ui = mkdtempSync(join(tmpdir(), "world-ui-"));
writeFileSync(join(ui, "index.html"), "<!doctype html><title>another interface</title>");
mkdirSync(join(ui, "assets"));
writeFileSync(join(ui, "assets", "app.js"), "console.log(1)");

describe("--ui <dir>", () => {
  let s: Running;
  beforeAll(async () => { const e = sandboxEnv(); s = await launchServer(["--demo", "--ui", ui], { env: e, home: e.ALTA_USER_HOME }); });
  afterAll(() => s?.stop());

  it("serves that folder's files", async () => {
    const r = await fetch(`${s.base}/`);
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("another interface");
    const js = await fetch(`${s.base}/assets/app.js`);
    expect(js.headers.get("content-type")).toMatch(/javascript/);
    expect((await fetch(`${s.base}/nothing.js`)).status).toBe(404);
  });
  it("answers a folder with 404 and a path it cannot decode with 400, never a 500", async () => {
    const dir = await fetch(`${s.base}/assets`);
    expect(dir.status).toBe(404);
    expect(await dir.text()).toBe("not found");
    const bad = await fetch(`${s.base}/%E0`);
    expect(bad.status).toBe(400);
    expect(await bad.text()).toBe("bad path");
  });
  it("never serves a file outside it", async () => {
    expect([403, 404]).toContain((await fetch(`${s.base}/..%2f..%2fpackage.json`)).status);
  });
  it("keeps the token, Host and Origin checks and the routes", async () => {
    expect((await fetch(`${s.base}/api/game`)).status).toBe(403);
    const g = await fetch(`${s.base}/api/game`, { headers: { "X-Alta-Token": "test-token" } });
    expect(g.status).toBe(200);
    expect(await g.json()).toHaveProperty("checks");
    const bad = await fetch(`${s.base}/api/save`, { method: "POST", headers: { "X-Alta-Token": "test-token", "Content-Type": "application/json", Origin: "http://evil.example" }, body: "{}" });
    expect(bad.status).toBe(403);
  });
});

describe("a port that is not one stops the start, in words", () => {
  it.each([
    [["--port", "abc"], {}],
    [[], { ALTA_PORT: "99999" }],
  ])("%j %j", (args, env) => {
    const r = spawnSync(process.execPath, [join(ROOT, "server/server.mjs"), "--demo", ...args], { env: { ...process.env, ...sandboxEnv(), ...env }, encoding: "utf8", timeout: 5000 });
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/The port must be a whole number from 0 to 65535/);
    expect(r.stderr).not.toMatch(/ERR_SOCKET_BAD_PORT|\n\s+at /);
  });
});

describe("--ui refuses a folder it cannot serve", () => {
  const empty = mkdtempSync(join(tmpdir(), "world-ui-empty-"));
  it.each([
    [["--ui"], "needs a folder"],
    [["--ui", "relative/dir"], "absolute path"],
    [["--ui", join(empty, "missing")], "no such folder"],
    [["--ui", empty], "no index.html"],
  ])("%j", async (args, said) => {
    const r = await runServer(["--demo", ...args], sandboxEnv());
    expect(r.code).toBe(2);
    expect(r.out).toContain(said);
  });
});
