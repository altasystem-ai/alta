import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// A program the server started always ends for its run, whatever it does (server/lib/child.mjs), and its text is whole.

const dir = mkdtempSync(join(tmpdir(), "alta-end-"));
const saved = process.env.ALTA_FLOWS_HOME;
const node = process.execPath;
let child: any, proc: any, doers: any;

beforeAll(async () => {
  child = await import("../server/lib/child.mjs");
  proc = await import("../server/exec/proc.mjs");
  doers = await import("../server/flows/doers.mjs");
});
afterAll(() => { if (saved === undefined) delete process.env.ALTA_FLOWS_HOME; else process.env.ALTA_FLOWS_HOME = saved; rmSync(dir, { recursive: true, force: true }); });

// "é" is two bytes: they are written in two times.
const SPLIT = `process.stdout.write(Buffer.from([0xc3])); setTimeout(() => process.stdout.write(Buffer.from([0xa9, 0x0a])), 150)`;
// It ends at once; what it started keeps its output open for 20 s.
const LEAVES = `require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 20000)"], { stdio: "inherit", detached: true }).unref(); console.log("done")`;

describe("a program the server started", () => {
  it("is ended when it ignores the stop", async () => {
    const c = spawn(node, ["-e", `process.on("SIGTERM", () => {}); console.log("up"); setInterval(() => {}, 1000)`]);
    await new Promise(r => c.stdout.once("data", r));
    const ended = new Promise(r => child.onEnded(c, r));
    child.stopChild(c, 200);
    expect(await ended).toBe(-1);
    expect(c.signalCode).toBe("SIGKILL");
  });

  it("does not hold its run when what it started keeps its output open", async () => {
    const r = await proc.runProgram(node, ["-e", LEAVES], { timeoutMs: 60_000 });
    expect(r).toMatchObject({ code: 0, timedOut: false });
    expect(r.stdout).toBe("done\n");
  }, 15_000);

  it("is not started for a run already cancelled", async () => {
    const r = await proc.runProgram(node, ["-e", "console.log(1)"], { signal: AbortSignal.abort() });
    expect(r).toMatchObject({ aborted: true, stdout: "" });
  });

  it("gives whole characters, however its output is cut", async () => {
    expect((await proc.runProgram(node, ["-e", SPLIT], {})).stdout).toBe("é\n");
    expect((await doers.runChild([node, "-e", SPLIT], { cwd: dir, env: process.env, timeoutMs: 10_000 })).out).toBe("é\n");
  });

  it("a flow's step hears a cancel at once", async () => {
    const stop = new AbortController();
    const run = doers.runChild([node, "-e", `process.on("SIGTERM", () => {}); setTimeout(() => {}, 8000)`], { cwd: dir, env: process.env, timeoutMs: 60_000, signal: stop.signal });
    setTimeout(() => stop.abort(), 300);
    const r = await run;
    expect(r.code).toBe(-1);
    expect(r.err).toContain("cancelled");
  }, 5_000);
});
