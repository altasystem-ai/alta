// server/lib/sysdialog.mjs: the game knows when macOS's password dialog of a background install is open (an empty
// file `waiting.<pid>` the askpass helper drops in a private folder), tells the Mac app, and forgets stale marks.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const s = await import("../server/lib/sysdialog.mjs" as any);
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

afterEach(() => { s.setShell(null); s.setWaiting(null); });

describe("sysdialog", () => {
  it("a mark of a live helper counts; a mark whose process is gone is removed; other files are ignored", () => {
    const dir = mkdtempSync(join(tmpdir(), "world-dialog-"));
    writeFileSync(join(dir, `waiting.${process.pid}`), "");
    writeFileSync(join(dir, "waiting.999999"), "");
    writeFileSync(join(dir, "other"), "");
    expect(s.openDialogs(dir)).toBe(1);
    expect(existsSync(join(dir, "waiting.999999"))).toBe(false);
    expect(s.openDialogs(join(dir, "missing"))).toBe(0);
  });

  it("watches the folder: open while a helper's mark is there, closed when it goes or the helper dies", async () => {
    const dir = mkdtempSync(join(tmpdir(), "world-dialog-"));
    const seen: any[] = [];
    const off = s.onWaiting((w: any) => seen.push(w && w.what));
    const helper = spawn("/bin/sleep", ["30"]);
    const stop = s.watchAskpass(dir, "setup.base", 50);
    try {
      expect(s.waiting()).toBeNull();
      writeFileSync(join(dir, `waiting.${helper.pid}`), "");
      await wait(150);
      expect(s.waiting()).toMatchObject({ what: "password", executor: "setup.base" });
      helper.kill("SIGKILL");
      await wait(250);
      expect(s.waiting()).toBeNull();
      expect(seen).toEqual(["password", null]);
    } finally { stop(); off(); helper.kill("SIGKILL"); }
  });

  it("the Mac app is told when it opens and closes, and asked to step aside on Show me (only while one is open)", () => {
    const sent: any[] = [];
    expect(s.hasShell()).toBe(false);
    s.setShell((m: any) => sent.push(m));
    expect(s.hasShell()).toBe(true);
    expect(s.showDialog()).toBe(false);
    s.setWaiting({ what: "password", executor: "setup.base" });
    s.setWaiting({ what: "password", executor: "setup.base" }); // no change, no message
    expect(s.showDialog()).toBe(true);
    s.setWaiting(null);
    expect(sent).toEqual([
      { type: "system-dialog", waiting: true, what: "password" },
      { type: "system-dialog-show" },
      { type: "system-dialog", waiting: false, what: null },
    ]);
  });
});
