import { describe, expect, it } from "vitest";
// @ts-expect-error a plain module of the runtime
import { BUSY_ERROR, bindQuietly } from "../runtimes/openclaw/exec/mind-bind.mjs";

const LOCK = "StateDatabaseAccessError: OpenClaw state has a schema lock held by sqlite-maintenance process 1238; retry when it finishes.";
// OpenClaw 2026.12.10, while its Gateway migrates the state after an update.
const MAINTENANCE = "Config health-state write failed: OpenClaw state is undergoing offline maintenance by sqlite-maintenance process 61929, started 2026-12-14T11:37:38.835Z; retry when it finishes.";
const STARTING = "Gateway service is still starting after 45s. Last observed startup phase: startup migration. Run openclaw gateway status --deep.";
const claude = { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" };

/**
 * A fake pseudo-terminal: the first `starting` runs of `gateway start` answer "still starting" (exit 2), then the
 * login fails `locked` times on OpenClaw's lock (`line`), then answers `code`.
 */
const fake = ({ starting = 0, locked = 0, code = 0, line = LOCK } = {}) => {
  const calls: string[] = [];
  const run = async (_path: string, args: string[], o: { onLine?: (l: string) => void }) => {
    calls.push(args.slice(0, 2).join(" "));
    if (args[0] === "gateway" && args[1] === "start" && starting-- > 0) { o.onLine?.(STARTING); return { code: 2 }; }
    if (args[0] !== "models") return { code: 0 };
    if (locked-- > 0) { o.onLine?.(line); return { code: 1 }; }
    return { code };
  };
  return { calls, run };
};
const bind = (f: ReturnType<typeof fake>) => bindQuietly("/x/openclaw", claude, { run: f.run, waitMs: 1, os: "darwin" });

describe("the quiet bind of OpenClaw to Claude", () => {
  it("waits for the Gateway to be ready, stops it, signs in and starts it again", async () => {
    const f = fake();
    expect(await bind(f)).toMatchObject({ ok: true, way: "pty" });
    expect(f.calls).toEqual(["gateway start", "gateway stop", "models auth", "gateway start"]);
  });
  it("never stops a Gateway still in its startup migration: it waits until it serves", async () => {
    const f = fake({ starting: 2 });
    expect(await bind(f)).toMatchObject({ ok: true });
    expect(f.calls).toEqual(["gateway start", "gateway start", "gateway start", "gateway stop", "models auth", "gateway start"]);
  });
  it("changes nothing and says to try again when the Gateway is still migrating after the wait", async () => {
    const f = fake({ starting: 100 });
    expect(await bind(f)).toMatchObject({ ok: false, busy: true, error: BUSY_ERROR });
    expect(f.calls).not.toContain("gateway stop");
    expect(f.calls).not.toContain("models auth");
  });
  it("runs the login again when OpenClaw's state is locked by its own upkeep", async () => {
    for (const line of [LOCK, MAINTENANCE]) {
      const f = fake({ locked: 2, line });
      expect(await bind(f)).toMatchObject({ ok: true, way: "pty" });
      expect(f.calls.filter(c => c === "models auth")).toHaveLength(3);
    }
  });
  it("gives up with a word to try again, the Gateway started again, no Terminal window", async () => {
    const f = fake({ locked: 100, line: MAINTENANCE });
    expect(await bind(f)).toMatchObject({ ok: false, busy: true, error: BUSY_ERROR });
    expect(f.calls.filter(c => c === "models auth")).toHaveLength(7);
    expect(f.calls.at(-1)).toBe("gateway start");
  });
  it("leaves a Gateway still starting after the sign-in alone: no restart", async () => {
    let starts = 0;
    const calls: string[] = [];
    const run = async (_p: string, args: string[]) => {
      calls.push(args.slice(0, 2).join(" "));
      return { code: args[1] === "start" && ++starts === 2 ? 2 : 0 };
    };
    expect(await bindQuietly("/x/openclaw", claude, { run, waitMs: 1, os: "darwin" })).toMatchObject({ ok: true });
    expect(calls).not.toContain("gateway restart");
  });
  it("does not try again a login that failed for another reason: a Terminal window follows", async () => {
    const f = fake({ code: 1 });
    expect(await bind(f)).toBeNull();
    expect(f.calls.filter(c => c === "models auth")).toHaveLength(1);
  });
});
