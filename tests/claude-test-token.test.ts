// scripts/vm-test/claude-test-token.sh, the Claude account of the real tests, played on a fake keychain and a fake Claude
// Code: a token that is kept but refused is found before a test starts, and no token reaches the screen.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT = resolve("scripts/vm-test/claude-test-token.sh");
const has = (p: string) => spawnSync(p, ["--version"]).status === 0;
const GOOD = "sk-ant-oat01-GOODgoodGOODgoodGOODgood", OLD = "sk-ant-oat01-OLDoldOLDoldOLDoldOLDold", LIMIT = "sk-ant-oat01-LIMITlimitLIMITlimit";

const SECURITY = `#!/bin/sh
if [ "$1" = -i ]; then sed -n 's/.* -w "\\(.*\\)"$/\\1/p' > "$STORE"; exit; fi
[ -f "$STORE" ] && cat "$STORE" || exit 44
`;
const CLAUDE = `#!/bin/sh
case "$1" in
  auth) echo '  "orgName": "Test organization"';;
  setup-token) printf 'Open https://claude.ai/oauth\\r\\n\\033[32msk-'; sleep 0.1; printf 'ant-oat01-GOODgoodGOODgoodGOODgood\\033[0m\\r\\nKeep it.\\r\\n';;
  -p) case "$CLAUDE_CODE_OAUTH_TOKEN" in
    *GOOD*) echo ok;;
    *LIMIT*) echo "You've hit your usage limit"; exit 1;;
    *) echo "Claude Code can't use your Claude subscription, usually because your plan has ended"; exit 1;;
  esac;;
esac
`;

describe.skipIf(!has("zsh") || !has("python3"))("claude-test-token.sh", () => {
  let dir = "", store = "";
  const run = (...args: string[]) => {
    const r = spawnSync("zsh", [SCRIPT, ...args], { encoding: "utf8", input: "", env: { ...process.env, HOME: join(dir, "home"), TMPDIR: dir, STORE: store, PATH: `${join(dir, "bin")}:${process.env.PATH}` } });
    return { code: r.status, out: r.stdout + r.stderr };
  };
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "alta-claude-token-")); store = join(dir, "store");
    for (const d of ["bin", "home", "test-home"]) mkdirSync(join(dir, d));
    for (const [n, text] of [["security", SECURITY], ["claude", CLAUDE]] as const) { writeFileSync(join(dir, "bin", n), text); chmodSync(join(dir, "bin", n), 0o755); }
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("--check asks Claude: a kept token is not enough", () => {
    expect(run("--check").code).toBe(1);
    writeFileSync(store, OLD + "\n");
    const refused = run("--check");
    expect(refused.code).toBe(1);
    expect(refused.out).toContain("plan has ended");
    expect(readFileSync(store, "utf8")).toBe(OLD + "\n");
    writeFileSync(store, GOOD + "\n");
    expect(run("--check").code).toBe(0);
  });
  it("a refused token is made again, checked, kept, and never shown", () => {
    writeFileSync(store, OLD + "\n");
    const r = run();
    expect(r.code).toBe(0);
    expect(r.out).toContain("https://claude.ai/oauth");
    expect(r.out).not.toContain("sk-ant");
    expect(readFileSync(store, "utf8")).toBe(GOOD + "\n");
  });
  it("an account at its limit is not a refusal: nothing is made", () => {
    writeFileSync(store, LIMIT + "\n");
    expect(run().code).toBe(3);
    expect(readFileSync(store, "utf8")).toBe(LIMIT + "\n");
  });
  it("--home signs Claude Code in for a temporary home, never the real one", () => {
    writeFileSync(store, GOOD + "\n");
    const home = join(dir, "test-home");
    expect(run("--home", home).code).toBe(0);
    const file = join(home, ".claude", ".credentials.json");
    expect(JSON.parse(readFileSync(file, "utf8")).claudeAiOauth.accessToken).toBe(GOOD);
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(run("--home", join(dir, "home")).code).toBe(2);
    expect(existsSync(join(dir, "home", ".claude"))).toBe(false);
  });
  it("every script of the VM test is well formed", () => {
    for (const f of ["claude-test-token", "install-app", "prepare-vm", "run"]) execFileSync("zsh", ["-n", resolve(`scripts/vm-test/${f}.sh`)]);
  });
});
