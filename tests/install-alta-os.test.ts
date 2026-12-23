// The single Alta OS install script (alta.install/0.1, docs/standards/alta-install-0.1.md): its argv and the checker of
// its JSON output. No process is run.
import { describe, expect, it } from "vitest";
import { checkInstallOutput, installArgs, PARTS } from "../core/install/alta-os";
import { EXECUTORS } from "../core/runs/executors";

describe("Alta OS install script (contract)", () => {
  it("one command per part, the same argv on the Mac and in Docker", () => {
    expect(PARTS).toEqual(["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"]);
    expect(installArgs("machine", "plan", "docker")).toEqual(["machine", "plan", "--target", "docker", "--json"]);
    expect(() => installArgs("all" as any, "apply", "macos")).toThrow();
    // The game reaches it through the setup executors, macOS and Linux.
    for (const id of ["setup.alta-plan", "setup.alta-apply", "setup.alta-check"]) expect(EXECUTORS.find(e => e.id === id)?.os).toEqual(["macos", "linux"]);
  });
  it("checks the script's JSON: good outputs pass, bad ones are refused", () => {
    const base = { schema: "alta.install/0.1", part: "machine", target: "macos" };
    expect(checkInstallOutput({ ...base, steps: [{ id: "brew", does: "Installs Homebrew", writes: ["~/Library/x"] }] }, "machine", "plan", "macos")).toEqual([]);
    expect(checkInstallOutput({ ...base, ok: false, present: [], missing: ["brew"] }, "machine", "check", "macos")).toEqual([]);
    expect(checkInstallOutput({ ...base, ok: true, did: ["brew"], skipped: [] }, "machine", "apply", "macos")).toEqual([]);
    expect(checkInstallOutput({ ...base, steps: [{ id: "x", does: "x", writes: ["/etc/hosts"] }] }, "machine", "plan", "macos").join()).toMatch(/only under/);
    expect(checkInstallOutput({ ...base, ok: true, present: [], missing: ["brew"] }, "machine", "check", "macos").join()).toMatch(/nothing is missing/);
    expect(checkInstallOutput({ ...base, ok: false, did: [], skipped: [] }, "machine", "apply", "macos").join()).toMatch(/says why/);
    expect(checkInstallOutput({ ...base, ok: true, did: ["api_key=1"], skipped: [] }, "machine", "apply", "macos").join()).toMatch(/secret/);
    expect(checkInstallOutput({ ...base, part: "mind" }, "machine", "check", "docker").length).toBeGreaterThan(1);
  });
});
