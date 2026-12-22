// scripts/vm-test/accounts.mjs, the accounts of the real tests, on a fake keychain, a fake rmapi and a fake VM: what is
// missing or refused is said before a test starts, and no secret reaches the screen.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const PROGRAMS = {
  // One file per service, as the keychain holds it.
  security: `#!/bin/sh
if [ "$1" = -i ]; then read -r l; s=$(echo "$l" | sed 's/.* -s \\([^ ]*\\) .*/\\1/'); echo "$l" | sed 's/.* -w "\\(.*\\)"$/\\1/' > "$STORE/$s"; exit; fi
cat "$STORE/$3" 2>/dev/null || exit 44
`,
  rmapi: `#!/bin/sh
case "$1" in
  account) grep -q GOOD "$RMAPI_CONFIG" && echo "User: a@example.com, SyncVersion: 1.5" || { echo "failed to authenticate"; exit 1; };;
  ls) read -r code; [ "$code" = abcdefgh ] || { echo "wrong code"; exit 2; }; printf 'devicetoken: GOOD\\nusertoken: x\\n' > "$RMAPI_CONFIG";;
esac
`,
  vmssh: `#!/bin/sh
shift; HOME="$VM_HOME" exec /bin/sh -c "$1"
`,
};

describe("test:accounts", () => {
  let dir = "";
  const run = (...args: string[]) => {
    const r = spawnSync(process.execPath, [resolve("scripts/vm-test/accounts.mjs"), ...args], {
      encoding: "utf8", input: "",
      env: { ...process.env, HOME: join(dir, "home"), VM_HOME: join(dir, "vm"), VM_SSH: join(dir, "bin", "vmssh"), STORE: join(dir, "store"), PATH: `${join(dir, "bin")}:${process.env.PATH}` },
    });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  const put = (id: string, text: string) => writeFileSync(join(dir, "store", `alta-test-${id}`), Buffer.from(text).toString("base64") + "\n");
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "alta-accounts-"));
    for (const d of ["bin", "home", "vm", "store"]) mkdirSync(join(dir, d));
    for (const [n, text] of Object.entries(PROGRAMS)) { writeFileSync(join(dir, "bin", n), text); chmodSync(join(dir, "bin", n), 0o755); }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("says missing, refused and ready apart", () => {
    expect(run("--check", "--only", "remarkable")).toMatchObject({ code: 1, out: "reMarkable: missing\n" });
    put("remarkable", "devicetoken: OLD\n");
    expect(run("--check", "--only", "remarkable", "--json").out).toContain('"refused"');
    put("remarkable", "devicetoken: GOOD\nusertoken: x\n");
    expect(run("--check", "--only", "remarkable")).toMatchObject({ code: 0, out: "reMarkable: ready\n" });
  });
  it("without a person at a terminal, says who connects it instead of waiting", () => {
    const r = run("--only", "remarkable");
    expect(r.code).toBe(1);
    expect(r.out).toContain("npm run test:accounts -- --connect remarkable");
  });
  it("--vm puts the pairing where rmapi reads it, and shows nothing of it", () => {
    const conf = "devicetoken: GOOD\nusertoken: x\n";
    put("remarkable", conf);
    const r = run("--vm", "alta-test", "--only", "remarkable");
    expect(r).toMatchObject({ code: 0, out: "reMarkable: signed in on alta-test\n" });
    expect(readFileSync(join(dir, "vm", "Library", "Application Support", "rmapi", "rmapi.conf"), "utf8")).toBe(conf);
    expect(existsSync(join(dir, "home", "Library"))).toBe(false);
  });
  it("--vm fails on an account the test asked for and does not have", () => {
    expect(run("--vm", "alta-test", "--only", "remarkable").code).toBe(1);
  });
  it("refuses an account it does not know", () => expect(run("--check", "--only", "nope").code).toBe(2));
});
