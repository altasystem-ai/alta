// The worker of the flows follows an update of Alta (runners/inngest/update.mjs): it ends once the copy it runs from
// holds other files, whole, and between two steps; its service starts it again.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const { copyFiles, followUpdate } = await import("../runners/inngest/update.mjs" as any);

describe("the worker follows an update of Alta", () => {
  it("reads the fingerprint of the copy: null while it is refreshed, undefined in a checkout", () => {
    const root = mkdtempSync(join(tmpdir(), "worker-update-"));
    expect(copyFiles(root)).toBeUndefined();
    writeFileSync(join(root, ".alta-copy.json"), JSON.stringify({ engine: null, files: null }));
    expect(copyFiles(root)).toBeNull();
    writeFileSync(join(root, ".alta-copy.json"), JSON.stringify({ engine: "1.0.0", files: "abc" }));
    expect(copyFiles(root)).toBe("abc");
  });

  const at = (first: string | null | undefined) => {
    let files = first, left = 0;
    const u = followUpdate({ files: () => files, leave: () => { left++; } });
    return { u, set: (f: string | null | undefined) => { files = f; }, left: () => left };
  };

  it("leaves once, only when the copy is whole and other", () => {
    const w = at("a");
    w.u.look(); expect(w.left()).toBe(0);
    w.set(null); w.u.look(); expect(w.left()).toBe(0);
    w.set("b"); w.u.look(); w.u.look(); expect(w.left()).toBe(1);
  });

  it("lets the steps going on end first, and leaves at the end of the last one", () => {
    const w = at("a"), one = w.u.began(), two = w.u.began();
    w.set("b"); w.u.look(); one(); one(); expect(w.left()).toBe(0);
    two(); expect(w.left()).toBe(1);
  });

  it("started while the copy was being refreshed: starts again on the whole copy; a checkout is never left", () => {
    const w = at(null); w.set("b"); w.u.look(); expect(w.left()).toBe(1);
    const c = at(undefined); c.u.look(); expect(c.left()).toBe(0);
  });
});
