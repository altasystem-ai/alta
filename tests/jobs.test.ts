// Jobs on disk (server/lib/jobs.mjs): a job's state survives in ~/.local/state/alta/jobs/<id>.json, mode 600, and a
// job that was running under a server that is gone reads as `unknown` (lost at a restart), never as running forever.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-jobs-"));
Object.assign(process.env, sandboxEnv(home));
const { startJob, jobState, jobRecord, whenJobEnds } = await import("../server/lib/jobs.mjs" as any);
const dir = join(home, ".local/state/alta/jobs");

describe("jobs", () => {
  it("a job is kept on disk while it runs and after it ends, never with more than its state", () => {
    const j = startJob();
    expect(jobState(j.id)).toEqual({ running: true });
    const f = join(dir, `${j.id}.json`);
    expect(statSync(f).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(f, "utf8"))).toMatchObject({ id: j.id, state: "running" });
    j.end(false, "the download stopped");
    expect(jobState(j.id)).toEqual({ running: false, ok: false, error: "the download stopped" });
    expect(jobRecord(j.id)).toMatchObject({ state: "failed", error: "the download stopped" });
    expect(Object.keys(JSON.parse(readFileSync(f, "utf8"))).sort()).toEqual(["endedAt", "error", "id", "server", "startedAt", "state"]);
  });

  it("a job running under another server process is unknown (lost at a restart)", () => {
    const id = "abcdefghijkl";
    writeFileSync(join(dir, `${id}.json`), JSON.stringify({ id, state: "running", startedAt: "2026-12-01T00:00:00Z", server: "1-dead" }), { mode: 0o600 });
    expect(jobRecord(id)).toMatchObject({ state: "unknown" });
    expect(jobState(id)).toEqual({ running: false, lost: true });
    expect(jobState("../../etc")).toBeUndefined();
  });

  it("keeps twenty files; the older ones go to the archive", () => {
    for (let i = 0; i < 25; i++) startJob().end(true);
    expect(readdirSync(dir).filter(f => f.endsWith(".json")).length).toBeLessThanOrEqual(20);
    const archive = join(home, ".local/share/archive");
    expect(readdirSync(archive).flatMap(d => readdirSync(join(archive, d, "alta-jobs"))).length).toBeGreaterThan(0);
  });

  it("a job that still runs is never one of those that leave, however many came after it", async () => {
    const long = startJob();
    for (let i = 0; i < 30; i++) startJob().end(true);
    expect(jobState(long.id)).toEqual({ running: true });
    expect(readdirSync(dir)).toContain(`${long.id}.json`);
    const ended = whenJobEnds(long.id);
    long.end(true);
    expect(await ended).toEqual({ running: false, ok: true });
  });
});
