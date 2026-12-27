// The condition of "Operator · disk cleanup" as the runtime evaluates it, with the real `operator-act` in a temporary
// home. OpenClaw stops a trigger after 30 s: the trigger starts the cleanup, a later evaluation reads what it said.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const script = readFileSync("agents/automations/operator-disk-cleanup.trigger.js", "utf8");
type State = { asked?: Record<string, number>; run?: string | null; failDay?: string | null; last?: string };
type Out = { fire: boolean; message?: string; state: State };
const run = (said: unknown, state: State = {}, seen: string[] = []): Promise<Out> =>
  new (Object.getPrototypeOf(async () => {}).constructor)("trigger", "exec", script)({ state }, async (x: { command: string }) => { seen.push(x.command); return typeof said === "string" ? said : JSON.stringify(said); });

it("starts the cleanup in the background and stays quiet until it has said something", async () => {
  const seen: string[] = [];
  const home = mkdtempSync(join(tmpdir(), "alta-operator-disk-"));
  const said = execFileSync("python3", ["-I", "agents/operator/operator-act", "disk-clean", "--nightly", "--background", "--json"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, ALTA_LIFECYCLE_DIR: join(home, "lifecycle"), ALTA_LIFECYCLE_CONFIG: join(home, "none.json"), TZ: new Date().getUTCHours() < 12 ? "UTC-10" : "UTC" } });
  rmSync(home, { recursive: true, force: true });
  expect((await run(said, {}, seen)).fire).toBe(false);
  expect(seen).toEqual(["{{home}}/.local/bin/operator-act disk-clean --nightly --background --json"]);
  for (const skip of ["started", "running"]) expect(await run({ marker: "SKIP", text: "", skip, run: "r1" })).toMatchObject({ fire: false, state: { run: null } });
});

it("a night's outcome fires once: its proposal, or its failure", async () => {
  const items = [{ n: "A1", size: "2.0 GB", path: "~/proj/node_modules", why: "node_modules" }];
  const done = { marker: "DONE", text: "freed 687 MB", proposal: { id: "D1", items }, run: "r1" };
  const first = await run(done);
  expect(first).toMatchObject({ fire: true, state: { run: "r1" } });
  expect(first.message).toContain("A1 | 2.0 GB");
  expect((await run(done, first.state)).fire).toBe(false);
  expect((await run({ ...done, run: "r2" }, first.state)).fire).toBe(false);   // asked less than 7 days ago
  const lost = { marker: "FAIL", text: "the nightly cleanup stopped before its end", run: "r3" };
  const said = await run(lost, first.state);
  expect(said).toMatchObject({ fire: true, state: { run: "r3" } });
  expect((await run(lost, { ...said.state, failDay: "2000-01-01" })).fire).toBe(false);
  await expect(run("not json")).rejects.toThrow("unreadable");
});
