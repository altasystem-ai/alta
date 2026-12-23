// scripts/vm-test/room.sh: a Mac that cannot hold the test VM is told so before one is made, on fake tart, sysctl and df.
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const has = (p: string) => spawnSync(p, ["--version"]).status === 0;
describe.skipIf(!has("zsh") || !has("/usr/bin/python3"))("room.sh", () => {
  let dir = "";
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "alta-room-")); });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const room = ({ gb = 24, vms = [] as string[], free = 60, level = 1 }) => {
    const bin = (name: string, text: string) => { writeFileSync(join(dir, name), `#!/bin/sh\n${text}\n`); chmodSync(join(dir, name), 0o755); };
    bin("tart", `[ "$1" = get ] && echo '{"Memory":16384}' || echo '${JSON.stringify([{ Name: "off", State: "stopped" }, ...vms.map(Name => ({ Name, State: "running" }))])}'`);
    bin("sysctl", `case "$2" in hw.memsize) echo ${gb * 2 ** 30};; *) echo ${level};; esac`);
    bin("df", `echo head; echo "/dev/d 460 1 ${free} 9% 1 1 1% /"`);
    const r = spawnSync("zsh", ["-f", resolve("scripts/vm-test/room.sh")], { encoding: "utf8", env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  it("a free Mac of 24 GB has room", () => expect(room({})).toEqual({ code: 0, out: "" }));
  it.each([
    ["a Mac too small", { gb: 16 }, "this Mac has 16 GB"],
    ["another VM holds the memory", { vms: ["other"] }, "other holds 16 of this Mac's 24 GB"],
    ["two VMs run", { gb: 96, vms: ["one", "two"] }, "two VMs run already (one, two)"],
    ["the disk is full", { free: 12 }, "12 GB free on the disk"],
    ["no memory left", { level: 4 }, "out of memory now"],
  ])("%s: says so", (_, mac, says) => {
    const r = room(mac);
    expect(r.code).toBe(1);
    expect(r.out).toContain(says);
  });
});
