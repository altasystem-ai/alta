// OpenClaw's commands lock its state against each other while they start (2026.12.18): a check met by that lock is asked
// again, two run at a time at most, and a state that stays locked says nothing: unverifiable, never failed nor passed.
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const { LOCKS, ask } = await import("../runtimes/openclaw/lib/oc.mjs" as any);
const check = async (type: string) => (await import(`../runtimes/openclaw/checks/${type}.mjs`)).default;

// The words of the real one, each on the stream and with the exit code it uses.
const LOCK = "Config health-state write failed: OpenClaw state has a schema lock held by sqlite-maintenance process 3970, started 2026-12-22T23:05:20.154Z; retry when it finishes.";

let dir: string, openclaw: string;
const wait = LOCKS.waitMs;
/** A program refused by the lock its first `locked` runs, then answering `out`; it writes when each run starts and ends. */
const program = (locked: number, out: unknown) => {
  openclaw = join(dir, "openclaw");
  writeFileSync(openclaw, `#!/usr/bin/env node
const fs = require("node:fs"), log = ${JSON.stringify(join(dir, "runs"))};
fs.appendFileSync(log, "+");
const n = fs.readFileSync(log, "utf8").split("+").length - 1;
setTimeout(() => {
  fs.appendFileSync(log, "-");
  if (n <= ${locked}) { console.error(${JSON.stringify(LOCK)}); process.exit(1); }
  console.log(${JSON.stringify(JSON.stringify(out))});
}, 100);
`);
  chmodSync(openclaw, 0o755);
};
const runs = () => readFileSync(join(dir, "runs"), "utf8");

beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "alta-locked-")); LOCKS.waitMs = 5; });
afterEach(() => { LOCKS.waitMs = wait; });

describe("a check while OpenClaw's state is locked", () => {
  it("asks again until the lock opens", async () => {
    program(3, [{ id: "main" }]);
    expect(await (await check("agent"))({ id: "main" }, { openclaw })).toMatchObject({ status: "pass" });
    expect(runs().split("+").length - 1).toBe(4);
  });
  it("runs two commands at once at most", async () => {
    program(0, {});
    await Promise.all([1, 2, 3, 4, 5].map(i => ask(openclaw, ["config", "get", `a${i}`])));
    let going = 0, most = 0;
    for (const c of runs()) { going += c === "+" ? 1 : -1; most = Math.max(most, going); }
    expect(most).toBe(2);
  });
  it("is unverifiable when the lock never opens, whatever is asked", async () => {
    program(1000, {});
    const asked: [string, Record<string, unknown>][] = [
      ["agent", { id: "main" }], ["config", { path: "gateway.mode" }], ["channel", { id: "telegram", state: "default" }],
      ["mcp", { server: "alta" }], ["permission", { name: "microphone" }], ["transcription", { local: true }],
    ];
    for (const [type, k] of asked) expect(await (await check(type))(k, { openclaw }), type).toMatchObject({ status: "unverifiable" });
  });
  it("does not run again a command refused for another reason", async () => {
    openclaw = join(dir, "openclaw");
    writeFileSync(openclaw, `#!/bin/sh\nprintf + >> "${join(dir, "runs")}"\necho "Config path not found" >&2\nexit 1\n`);
    chmodSync(openclaw, 0o755);
    expect(await (await check("config"))({ path: "gateway.mode" }, { openclaw })).toMatchObject({ status: "fail" });
    expect(runs()).toBe("+");
  });
});
