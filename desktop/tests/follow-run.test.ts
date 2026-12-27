// A run followed from a page (src/spaces/follow-run.ts): a read that fails is made again, never the end of it; a run the
// server no longer knows is shown as failed, with the reason; a page that closed is given nothing.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AltaError, type RunView } from "@altasystem/ui-core";
import { followRun } from "../src/spaces/follow-run";

const run: RunView = { id: "r1", executor: "project.run", state: "running" };
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("a run followed", () => {
  it("goes on after a read that failed, until the run answers", async () => {
    const answers = [() => Promise.reject(new AltaError(0, "network")), () => Promise.reject(new AltaError(500, "x")), () => Promise.resolve({ ...run, state: "ok" } as RunView)];
    const read = vi.fn(() => answers.shift()!()), seen: RunView[] = [];
    followRun({ run: read }, run, 1000, v => seen.push(v));
    await vi.advanceTimersByTimeAsync(2500);
    expect(seen).toEqual([]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen.map(v => v.state)).toEqual(["ok"]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(read).toHaveBeenCalledTimes(3);
  });
  it("a run the server forgot is failed, with the reason in both languages", async () => {
    const seen: RunView[] = [];
    followRun({ run: () => Promise.reject(new AltaError(404, "NotFound")) }, run, 1000, v => seen.push(v));
    await vi.advanceTimersByTimeAsync(1000);
    expect(seen).toMatchObject([{ id: "r1", state: "failed", result: { message: { en: expect.stringMatching(/restarted/), fr: expect.stringMatching(/redémarré/) } } }]);
  });
  it("stopped: nothing more is read nor given", async () => {
    const read = vi.fn(() => Promise.resolve(run)), seen: RunView[] = [];
    followRun({ run: read }, run, 1000, v => seen.push(v))();
    await vi.advanceTimersByTimeAsync(5000);
    expect([read.mock.calls.length, seen.length]).toEqual([0, 0]);
  });
});
