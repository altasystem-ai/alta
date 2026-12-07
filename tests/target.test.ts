// The machine's name (RFC 0004 §8): `target` in ~/.config/alta/system.toml, written by the installer (alta-bootstrap
// O4), read by the server. Temporary homes only.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const { TARGET_RE, parseTarget, readTarget, targetProblem } = await import("../server/lib/target.mjs" as any);

function homeWith(toml: string | null) {
  const home = mkdtempSync(join(tmpdir(), "world-target-"));
  if (toml !== null) {
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/system.toml"), toml);
  }
  return home;
}

describe("the machine's name", () => {
  it("has the grammar of alta-runtime §3.1, and the installer's names fit it", () => {
    expect(TARGET_RE.source).toBe("^[a-z][a-z0-9-]{0,31}$");
    for (const ok of ["m-a1b2c3", "mac-mini", "m", "a" + "b".repeat(31)]) expect(targetProblem(ok)).toBeNull();
    for (const bad of ["", "M-abc", "1mac", "-mac", "mac_mini", "a" + "b".repeat(32), "mac mini", 7, null])
      expect(targetProblem(bad)).toMatch(/not a machine name/);
  });

  it("never takes the word `local`, which stays 'this machine' in a verb's context", () => {
    expect(targetProblem("local")).toMatch(/local/);
  });

  it("reads the top-level key only, in double quotes, comments and tables around it", () => {
    expect(parseTarget('# c\nschema = 1\ntarget = "m-x7k2p9"  # renamed later\nowner = "me"\n')).toBe("m-x7k2p9");
    expect(parseTarget('owner = "me"\n\n[agents.main]\ntarget = "m-zzzzzz"\n')).toBeUndefined();
    expect(parseTarget('owner = "me"\n')).toBeUndefined();
    expect(parseTarget("target = 'm-single'\n")).toBe(null);
  });

  it("gives the owner's name when it is valid, a renamed one too", () => {
    expect(readTarget(homeWith('owner = "me"\ntarget = "m-4f9q2z"\n'))).toEqual({ target: "m-4f9q2z", problem: null });
    expect(readTarget(homeWith('target = "studio-mac"\n'))).toEqual({ target: "studio-mac", problem: null });
  });

  it("says why when there is no name: no file, no key, a bad value", () => {
    expect(readTarget(homeWith(null))).toEqual({ target: null, problem: expect.stringMatching(/no system\.toml/) });
    expect(readTarget(homeWith('owner = "me"\n'))).toEqual({ target: null, problem: expect.stringMatching(/no target/) });
    expect(readTarget(homeWith('target = "Mac Mini"\n'))).toEqual({ target: null, problem: expect.stringMatching(/not a machine name/) });
    expect(readTarget(homeWith("target = 'm-abc'\n"))).toEqual({ target: null, problem: expect.stringMatching(/double quotes/) });
  });
});
