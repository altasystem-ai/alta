import { describe, expect, it } from "vitest";
// @ts-expect-error a plain module of the adapter
import { TIMEOUT_MS, limitMs } from "../runtimes/openclaw/exec/agent-message.mjs";

describe("agent.message: how long a turn may take", () => {
  it("is 3 minutes unless the sender allows a time of its own (a flow's step and its timeout)", () => {
    expect(limitMs({})).toBe(TIMEOUT_MS);
    expect(limitMs({ timeoutMs: 30 * 60 * 1000 })).toBe(30 * 60 * 1000);
    expect(limitMs({ timeoutMs: -1 })).toBe(TIMEOUT_MS);
    expect(limitMs({ timeoutMs: 30 * 24 * 3600 * 1000 })).toBe(48 * 3600 * 1000);
  });
});
