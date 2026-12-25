// The System view's source against Alta OS's real server (a temporary home, the fakes, the sandbox; nothing runs on
// this machine): systemSource() reads GET /api/system and GET /api/charts with the token; while the machine is not read
// yet, liveOrDemo() says so with the server's catalog, never the demo; once a document is written, the view is the
// server's.
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { launchServer, pastFirstDocument, sandboxEnv, ROOT, type Running } from "./helpers/server";
import { itemOf, liveOrDemo, loadSystem, systemSource, tabGroups } from "../packages/ui-core/src/index";
import { DEMO_SYSTEM, systemDemo } from "../packages/ui-core/src/testing/fake-client";

let srv: Running;
let home = "";

beforeAll(async () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: mkdtempSync(join(tmpdir(), "ui-system-charts-")) });
  home = env.ALTA_USER_HOME;
  cpSync(join(ROOT, "examples", "charts-repo", "charts", "night-reading"), join(env.ALTA_CHARTS, "night-reading"), { recursive: true });
  srv = await launchServer([], { env, home });
  await pastFirstDocument(home);
}, 30000);
afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });

it("reads the real route: not read yet, then the machine's document", async () => {
  const modes: string[] = [];
  const read = () => loadSystem(liveOrDemo(systemSource({ baseUrl: srv.base, token: "test-token" }), systemDemo(), m => modes.push(m)));

  // No name, no document: the server's own answer, with its catalog.
  const before = await read();
  expect(modes).toEqual(["live"]);
  expect(before.unread).toBe(true);
  expect(tabGroups(before, "chart").flatMap(g => g.items.map(i => i.id))).toContain("night-reading");

  // A named machine with its document (here the demo's, as the guard round would write one).
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/system.toml"), `target = "maya-mac"\n`);
  mkdirSync(join(home, ".local/state/alta"), { recursive: true });
  writeFileSync(join(home, ".local/state/alta/system.json"), JSON.stringify(DEMO_SYSTEM));
  const after = await read();
  expect(after.unread).toBeUndefined();
  expect(after.demo).toBeUndefined();
  expect(after.target).toBe("maya-mac");
  expect(itemOf(after, "maya-mac/machine/briefing/proof/ready/1")).toMatchObject({ health: "degraded", group: "todo" });
});

it("without the token: an error, never the demo", async () => {
  await expect(loadSystem(liveOrDemo(systemSource({ baseUrl: srv.base }), systemDemo()))).rejects.toMatchObject({ status: 403 });
});
