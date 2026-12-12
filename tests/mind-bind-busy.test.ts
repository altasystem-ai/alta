import { describe, expect, it } from "vitest";
// @ts-expect-error a plain module of the runtime
import { bindQuietly } from "../runtimes/openclaw/exec/mind-bind.mjs";

const LOCK = "StateDatabaseAccessError: OpenClaw state has a schema lock held by sqlite-maintenance process 1238; retry when it finishes.";
const claude = { args: ["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"], label: "Claude" };

/** A fake pseudo-terminal: the login fails `locked` times on OpenClaw's lock, then answers `code`. */
const fake = (locked: number, code = 0) => {
  const calls: string[] = [];
  const run = async (_path: string, args: string[], o: { onLine?: (l: string) => void }) => {
    calls.push(args.slice(0, 2).join(" "));
    if (args[0] !== "models") return { code: 0 };
    if (locked-- > 0) { o.onLine?.(LOCK); return { code: 1 }; }
    return { code };
  };
  return { calls, run };
};

describe("the quiet bind of OpenClaw to Claude", () => {
  it("runs the login again when OpenClaw's state is locked by its own upkeep", async () => {
    const f = fake(2);
    const r = await bindQuietly("/x/openclaw", claude, { run: f.run, waitMs: 1, os: "darwin" });
    expect(r).toMatchObject({ ok: true, way: "pty" });
    expect(f.calls).toEqual(["gateway stop", "models auth", "models auth", "models auth", "gateway start"]);
  });
  it("gives up after three more tries, with the Gateway started again", async () => {
    const f = fake(10);
    expect(await bindQuietly("/x/openclaw", claude, { run: f.run, waitMs: 1, os: "darwin" })).toBeNull();
    expect(f.calls.filter(c => c === "models auth")).toHaveLength(4);
    expect(f.calls.at(-1)).toBe("gateway start");
  });
  it("does not try again a login that failed for another reason", async () => {
    const f = fake(0, 1);
    expect(await bindQuietly("/x/openclaw", claude, { run: f.run, waitMs: 1, os: "darwin" })).toBeNull();
    expect(f.calls.filter(c => c === "models auth")).toHaveLength(1);
  });
});
