// --ui <dir>: the server serves another interface's static files instead of dist/, with the same checks and routes.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, runServer, sandboxEnv, type Running } from "./helpers/server";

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
  it("never serves a file outside it", async () => {
    expect([403, 404]).toContain((await fetch(`${s.base}/..%2f..%2fpackage.json`)).status);
  });
  it("keeps the token, Host and Origin checks and the routes", async () => {
    expect((await fetch(`${s.base}/api/game`)).status).toBe(403);
    const g = await fetch(`${s.base}/api/game`, { headers: { "X-World-Token": "test-token" } });
    expect(g.status).toBe(200);
    expect(await g.json()).toHaveProperty("checks");
    const bad = await fetch(`${s.base}/api/save`, { method: "POST", headers: { "X-World-Token": "test-token", "Content-Type": "application/json", Origin: "http://evil.example" }, body: "{}" });
    expect(bad.status).toBe(403);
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
