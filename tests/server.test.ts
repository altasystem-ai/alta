import { describe, expect, it } from "vitest";
// @ts-ignore: plain JS module
import { cleanSave } from "../server/server.mjs";

describe("save whitelist", () => {
  it("keeps known fields with their shapes, drops the rest", () => {
    const out = cleanSave({
      universe: "space", lang: "fr", introSeen: true, token: "secret",
      ticked: { "core.wake/name": true, "BAD KEY": true, "core.wake/other": "yes" },
      answers: { "answers.wake.mind": "calm", "core.voice/mode": "x".repeat(500), "../etc": "x", "answers.n": 3 },
      tracked: ["core.wake", "../x", 4],
    });
    expect(out).not.toHaveProperty("token");
    expect(out.universe).toBe("space");
    expect(out.lang).toBe("fr");
    expect(out.introSeen).toBe(true);
    expect(out.ticked).toEqual({ "core.wake/name": true });
    expect(Object.keys(out.answers)).toEqual(["answers.wake.mind", "core.voice/mode"]);
    expect(out.answers["core.voice/mode"]).toHaveLength(200);
    expect(out.tracked).toEqual(["core.wake"]);
  });
  it("refuses a malformed universe id and an unknown language", () => {
    expect(cleanSave({ universe: "../etc", lang: "de" })).toEqual({});
  });
});
