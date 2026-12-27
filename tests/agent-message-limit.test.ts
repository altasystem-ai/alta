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

import { parseAnswer } from "../core/flows/run";

describe("a step's outcome", () => {
  it("is read from an object written over several lines, fenced or not", () => {
    expect(parseAnswer('Checked.\n{\n  "verdict": "yes",\n  "comment": "all good"\n}', true)).toEqual({ ok: true, verdict: "yes", comment: "all good" });
    expect(parseAnswer('Done.\n```json\n{\n  "note": "written"\n}\n```', false)).toEqual({ ok: true, note: "written" });
    expect(parseAnswer('{"verdict":"no","comment":"use u"}', true)).toEqual({ ok: true, verdict: "no", comment: "use u" });
    expect(parseAnswer("no json here", true)).toEqual({ ok: false, error: { en: "the answer gives no verdict", fr: "la réponse ne donne pas de verdict" } });
  });
});
