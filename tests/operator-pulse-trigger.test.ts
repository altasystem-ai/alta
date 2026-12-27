// The condition of "Operator · pulse anomaly" as the runtime evaluates it: its script, with `exec` and `trigger`. On a
// fresh install the hourly pulse has not run yet: that is quiet, never a failed run (seen in a blank VM on 2026-12-21: the
// team read Broken, and the first pulse woke the main agent over it).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const script = readFileSync("agents/automations/operator-pulse-anomaly.trigger.js", "utf8");
type Out = { fire: boolean; message?: string; state: { seen: Record<string, number>; last: string } };
const run = (said: unknown, state = {}): Promise<Out> =>
  new (Object.getPrototypeOf(async () => {}).constructor)("trigger", "exec", script)({ state }, async () => (typeof said === "string" ? said : JSON.stringify(said)));

it("no pulse yet: quiet, what was seen is kept", async () => {
  const seen = { "disk-low|/": Date.now() };
  const home = mkdtempSync(join(tmpdir(), "alta-operator-pulse-"));
  // What the program itself answers in a home where no pulse ever ran.
  const said = execFileSync("python3", ["-I", "agents/operator/operator-act", "anomalies", "--json"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, ALTA_LIFECYCLE_DIR: join(home, "lifecycle") } });
  rmSync(home, { recursive: true, force: true });
  const r = await run(said, { seen });
  expect(r).toMatchObject({ fire: false, state: { seen, last: "NO-PULSE-YET" } });
});

it("a new anomaly fires once; an old one, the Operator's own and an unreadable answer do not", async () => {
  const a = { anomaly: "disk-low(4%)", kind: "disk", target: "/", runbook: "disk-low.md", new: true };
  const first = await run({ ts: "t", anomalies: [a, { ...a, new: false }, { anomaly: "operator-run-missing(failed)", kind: "unknown", new: true }] });
  expect(first.fire).toBe(true);
  expect(first.message!.split("\n")).toHaveLength(2);
  expect((await run({ ts: "t", anomalies: [a] }, first.state)).fire).toBe(false);
  await expect(run("not json")).rejects.toThrow("unreadable");
});
