// The game's save written by several requests at once (server/save.mjs writeSave): each write has a file of its own
// before it takes the save's place, so none fails and the save holds one whole write.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("the save written by several requests at once", () => {
  it("never fails, and keeps one whole write", async () => {
    process.env.ALTA_USER_HOME = mkdtempSync(join(tmpdir(), "alta-save-"));
    process.env.ALTA_SANDBOX = "1";
    const { readSave, writeSave } = await import("../server/save.mjs" as any);
    const r = await Promise.allSettled(Array.from({ length: 40 }, (_, i) => writeSave({ v: 2, lang: i % 2 ? "en" : "fr" })));
    expect(r.filter(x => x.status === "rejected")).toEqual([]);
    expect(["en", "fr"]).toContain((await readSave()).lang);
  });
});
