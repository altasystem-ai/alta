import { describe, expect, it } from "vitest";
import { checkSupport, compareVersions, hostOf, HOST_CONDS, onHost, pick, REF_HOSTS, refHost, supports, type Host, type HostCond, type Support } from "../core/platform/platform";

const mac: Host = { os: "macos", arch: "arm64", version: "15.2", mode: "local", has: ["gui", "audio", "keychain", "terminal"] };
const cloud: Host = { os: "linux", arch: "x64", mode: "hosted", has: [] };

describe("platform: supports()", () => {
  it("no support declared runs everywhere", () => {
    expect(supports(undefined, mac)).toEqual({ ok: true });
    expect(supports(null, cloud)).toEqual({ ok: true });
  });
  it("refuses another system, another arch, an old version", () => {
    const s: Support = { platforms: [{ os: "macos", arch: ["arm64"], min: "14" }] };
    expect(supports(s, mac).ok).toBe(true);
    expect(supports(s, cloud)).toMatchObject({ ok: false, reason: "os" });
    expect(supports(s, { ...mac, arch: "x64" })).toMatchObject({ ok: false, reason: "arch" });
    expect(supports(s, { ...mac, version: "13.6" })).toMatchObject({ ok: false, reason: "version" });
  });
  it("hosted defaults to ok only for linux without needs", () => {
    expect(supports({ platforms: [{ os: "linux" }] }, cloud).ok).toBe(true);
    expect(supports({ platforms: [{ os: "linux" }], needs: ["gpu"] }, cloud)).toMatchObject({ ok: false, reason: "hosted" });
    expect(supports({ platforms: [{ os: "linux" }], hosted: "no" }, cloud)).toMatchObject({ ok: false, reason: "hosted" });
    expect(supports({ platforms: [{ os: "linux" }], hosted: "limited", notes: { linux: { en: "x" } } }, cloud).ok).toBe(true);
  });
  it("refuses a host that lacks a need", () => {
    expect(supports({ platforms: [{ os: "macos" }], needs: ["keychain"] }, mac).ok).toBe(true);
    expect(supports({ platforms: [{ os: "macos" }], needs: ["gpu"] }, mac)).toMatchObject({ ok: false, reason: "needs", detail: "needs gpu" });
  });
  it("compares versions and describes a Node host", () => {
    expect(compareVersions("14.2", "14.10")).toBeLessThan(0);
    expect(compareVersions("15", "15.0.0")).toBe(0);
    expect(hostOf("darwin", "arm64", "local", [])).toEqual({ os: "macos", arch: "arm64", mode: "local", has: [] });
    expect(hostOf("linux", "x64", "hosted", []).os).toBe("linux");
  });
});

describe("platform: pick()", () => {
  it("a single value is for every system; a table gives each system its row", () => {
    expect(pick("brew install x", "linux")).toBe("brew install x");
    expect(pick({ macos: "a", linux: "b" }, "linux")).toBe("b");
    expect(pick({ macos: "a" }, "windows")).toBeNull();
    expect(pick(null, "macos")).toBeNull();
    expect(pick([1, 2], "macos")).toEqual([1, 2]);
    expect(pick({ do: "x" }, "macos")).toEqual({ do: "x" });
  });
});

describe("platform: checkSupport()", () => {
  it("accepts a good declaration and its per-system tables", () => {
    expect(checkSupport({ platforms: [{ os: "macos", arch: ["arm64"] }, { os: "linux" }], hosted: "ok" }, { install: { macos: [1], linux: [2] }, verify: [3] })).toEqual([]);
  });
  it("refuses empty, repeated or unknown platforms", () => {
    expect(checkSupport({ platforms: [] })).toEqual(["support.platforms must not be empty"]);
    expect(checkSupport(undefined)).toEqual(["support missing"]);
    expect(checkSupport({ platforms: [{ os: "macos" }, { os: "macos" }] })).toContain("support.platforms: macos listed twice");
    expect(checkSupport({ platforms: [{ os: "beos" }] })[0]).toMatch(/unknown os/);
    expect(checkSupport({ platforms: [{ os: "macos", arch: ["sparc"] }] })[0]).toMatch(/arch/);
    expect(checkSupport({ platforms: [{ os: "macos", min: "fourteen" }] })[0]).toMatch(/dotted/);
  });
  it("a per-system table covers exactly the declared systems", () => {
    expect(checkSupport({ platforms: [{ os: "macos" }, { os: "linux" }] }, { install: { macos: [] } })).toEqual(["install: missing linux"]);
    expect(checkSupport({ platforms: [{ os: "macos" }] }, { install: { macos: [], windows: [] } })).toEqual(["install: windows is not a declared system"]);
  });
  it("hosted ok cannot have a local-only need; limited needs a linux note", () => {
    expect(checkSupport({ platforms: [{ os: "linux" }], hosted: "ok", needs: ["keychain"] })[0]).toMatch(/local-only/);
    expect(checkSupport({ platforms: [{ os: "macos" }], hosted: "ok" })).toContain("support.hosted cannot be ok without linux");
    expect(checkSupport({ platforms: [{ os: "linux" }], hosted: "limited" })).toContain("support.hosted limited needs notes.linux");
    expect(checkSupport({ platforms: [{ os: "linux" }], notes: { macos: { en: "x" } } })[0]).toMatch(/not a declared system/);
  });
});

describe("platform: host conditions (ONBOARDING-V2 §4.3)", () => {
  it("onHost: the table of conditions by host", () => {
    const local = REF_HOSTS.local, free = REF_HOSTS["hosted-free"], paid = REF_HOSTS["hosted-paid"];
    const unknownTier: Host = { ...free, tier: undefined };
    const rows: [HostCond | undefined, Host | undefined, boolean][] = [
      [undefined, local, true], [undefined, free, true], [undefined, undefined, true],
      ["local", local, true], ["local", undefined, true], ["local", free, false],
      ["hosted", local, false], ["hosted", free, true], ["hosted", paid, true], ["hosted", unknownTier, true],
      ["hosted-free", free, true], ["hosted-free", paid, false], ["hosted-free", local, false], ["hosted-free", unknownTier, false],
      ["hosted-paid", paid, true], ["hosted-paid", free, false], ["hosted-paid", unknownTier, false],
    ];
    for (const [c, h, want] of rows) expect(onHost(c, h), `${c} on ${h?.mode}/${h?.tier}`).toBe(want);
  });
  it("reference hosts and ?host= values", () => {
    expect(HOST_CONDS).toEqual(["local", "hosted", "hosted-free", "hosted-paid"]);
    expect(refHost("hosted")).toBe(REF_HOSTS["hosted-free"]);
    expect(refHost("hosted-paid")?.tier).toBe("paid");
    expect(refHost("local")?.mode).toBe("local");
    expect(refHost("cloud")).toBeUndefined();
    expect(REF_HOSTS["hosted-free"]).toMatchObject({ os: "linux", arch: "x64", has: [] });
  });
});
