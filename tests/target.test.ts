// The machine's name (RFC 0004 §8): `target` in ~/.config/alta/system.toml, written by the server when it is absent
// (ensureTarget, at its start and at a guard round), read by the server. Temporary homes and the sandbox only.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, ROOT, type Running } from "./helpers/server";

process.env.ALTA_SANDBOX = "1";
const { GAME_ROOT, TARGET_RE, ensureTarget, ensureServerDir, newTarget, onlyTarget, parseTarget, readTarget, targetProblem, withTarget, withTop } = await import("../server/lib/target.mjs" as any);
const toml = (home: string) => join(home, ".config/alta/system.toml");
const NAME = /^target = "m-[a-z0-9]{6}"$/m;

function homeWith(toml: string | null) {
  const home = mkdtempSync(join(tmpdir(), "alta-target-"));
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

describe("the server names the machine when it has no name", () => {
  it("draws m- and six random lower-case letters or digits, of the grammar", () => {
    const names = new Set(Array.from({ length: 200 }, () => newTarget()));
    expect(names.size).toBeGreaterThan(190);
    for (const n of names) { expect(n).toMatch(/^m-[a-z0-9]{6}$/); expect(targetProblem(n)).toBeNull(); }
  });

  it("no system.toml: creates it (folder 700, file 600) with only the name, which is no install", () => {
    const home = homeWith(null);
    const r = ensureTarget({ home, demo: false });
    expect(r).toMatchObject({ wrote: true, problem: null, target: expect.stringMatching(/^m-[a-z0-9]{6}$/) });
    const text = readFileSync(toml(home), "utf8");
    expect(text).toMatch(NAME);
    expect(onlyTarget(text)).toBe(true);
    expect(statSync(toml(home)).mode & 0o777).toBe(0o600);
    expect(statSync(join(home, ".config/alta")).mode & 0o777).toBe(0o700);
    expect(readdirSync(join(home, ".config/alta"))).toEqual(["system.toml"]);
  });

  it("a system.toml with other keys and tables: the name is added before the first table, the rest kept", () => {
    const old = '# kept\nschema = 1\nowner = "me"\nrepair = "ask"\n\n[agents.main]\nemoji = "x"\ntarget = "m-intable"\n';
    const home = homeWith(old);
    const r = ensureTarget({ home, demo: false });
    const text = readFileSync(toml(home), "utf8");
    expect(r.wrote).toBe(true);
    expect(text).toBe(old.replace("[agents.main]", `target = "${r.target}"\n[agents.main]`));
    expect(statSync(toml(home)).mode & 0o777).toBe(0o600);
    expect(onlyTarget(text)).toBe(false);
    expect(withTarget('owner = "me"', "m-abc123")).toBe('owner = "me"\ntarget = "m-abc123"\n');
  });

  it("a name that is there is never rewritten: valid, renamed, or not a name (then said, and kept)", () => {
    for (const [text, target] of [['owner = "me"\ntarget = "m-4f9q2z"\n', "m-4f9q2z"], ['target = "studio-mac"\n', "studio-mac"]]) {
      const home = homeWith(text);
      expect(ensureTarget({ home, demo: false })).toEqual({ target, problem: null, wrote: false });
      expect(readFileSync(toml(home), "utf8")).toBe(text);
    }
    for (const bad of ['target = "Mac Mini"\n', 'target = "local"\n', "target = 7\n", "target = 'm-abc123'\n"]) {
      const home = homeWith(bad);
      expect(ensureTarget({ home, demo: false })).toMatchObject({ target: null, wrote: false, problem: expect.stringMatching(/target in system\.toml/) });
      expect(readFileSync(toml(home), "utf8")).toBe(bad);
    }
  });

  it("writes nothing in demo, outside a temporary home under the sandbox, or where system.toml cannot be read", () => {
    const home = homeWith(null);
    expect(ensureTarget({ home, demo: true })).toMatchObject({ target: null, wrote: false });
    expect(existsSync(join(home, ".config"))).toBe(false);
    const notTemp = join(ROOT, "tests", "fixtures", "no-such-home");
    expect(ensureTarget({ home: notTemp, demo: false })).toMatchObject({ target: null, wrote: false });
    expect(existsSync(notTemp)).toBe(false);
    const folder = homeWith(null);
    mkdirSync(toml(folder), { recursive: true });
    expect(ensureTarget({ home: folder, demo: false })).toMatchObject({ target: null, wrote: false });
  });

  it("a system.toml with only the name is no install for the fresh start", async () => {
    const { activeInstall } = await import("../server/checks/fresh.mjs" as any);
    expect(activeInstall(homeWith('# the name\ntarget = "m-abc123"\n'))).toEqual([]);
    expect(activeInstall(homeWith('owner = "me"\ntarget = "m-abc123"\n'))).toEqual(["~/.config/alta/system.toml"]);
  });
});

describe("where the guard job finds the server: server_dir", () => {
  const game = () => { const d = mkdtempSync(join(tmpdir(), "alta-game-")); mkdirSync(join(d, "server")); writeFileSync(join(d, "server/server.mjs"), ""); return d; };

  it("no system.toml: written with the folder of this server's game, which is no install", async () => {
    const home = homeWith(null), root = game();
    expect(ensureServerDir({ home, demo: false, root })).toEqual({ dir: root, wrote: true, problem: null });
    const text = readFileSync(toml(home), "utf8");
    expect(text).toContain(`server_dir = "${root}"\n`);
    expect(statSync(toml(home)).mode & 0o777).toBe(0o600);
    expect(onlyTarget(text)).toBe(true);
    expect(onlyTarget(`${text}target = "m-abc123"\n`)).toBe(true);
    const { activeInstall } = await import("../server/checks/fresh.mjs" as any);
    expect(activeInstall(home)).toEqual([]);
    expect(GAME_ROOT).toBe(ROOT);
  });

  it("an install's system.toml: added before the first table; a server_dir gone is replaced; one that holds a server is kept", () => {
    const root = game(), other = game();
    const old = 'owner = "me"\n\n[agents.main]\nemoji = "x"\n';
    const home = homeWith(old);
    expect(ensureServerDir({ home, demo: false, root }).wrote).toBe(true);
    expect(readFileSync(toml(home), "utf8")).toBe(old.replace("[agents.main]", `server_dir = "${root}"\n[agents.main]`));
    const gone = homeWith('owner = "me"\nserver_dir = "/no/such/app"\n');
    expect(ensureServerDir({ home: gone, demo: false, root })).toEqual({ dir: root, wrote: true, problem: null });
    expect(readFileSync(toml(gone), "utf8")).toBe(`owner = "me"\nserver_dir = "${root}"\n`);
    const kept = homeWith(`server_dir = "${other}"\n`);
    expect(ensureServerDir({ home: kept, demo: false, root })).toEqual({ dir: other, wrote: false, problem: null });
    expect(ensureServerDir({ home: kept, demo: false, root, packaged: true })).toEqual({ dir: root, wrote: true, problem: null });
    expect(readFileSync(toml(kept), "utf8")).toBe(`server_dir = "${root}"\n`);
    expect(ensureServerDir({ home: kept, demo: false, root, packaged: true }).wrote).toBe(false);
    expect(withTop('a = 1\nserver_dir = "x"\n[t]\nserver_dir = "y"\n', "server_dir", "z")).toBe('a = 1\nserver_dir = "z"\n[t]\nserver_dir = "y"\n');
  });

  it("writes nothing in demo, for a folder with no server, or one a TOML string cannot hold", () => {
    const home = homeWith(null);
    expect(ensureServerDir({ home, demo: true, root: game() }).wrote).toBe(false);
    expect(ensureServerDir({ home, demo: false, root: mkdtempSync(join(tmpdir(), "alta-empty-")) })).toMatchObject({ wrote: false, problem: expect.stringMatching(/no server/) });
    const odd = join(tmpdir(), `alta-"odd-${process.pid}`);
    mkdirSync(join(odd, "server"), { recursive: true }); writeFileSync(join(odd, "server/server.mjs"), "");
    expect(ensureServerDir({ home, demo: false, root: odd })).toMatchObject({ wrote: false, problem: expect.stringMatching(/cannot be written/) });
    expect(existsSync(toml(home))).toBe(false);
  });
});

describe("the server at its start", () => {
  const running: Running[] = [];
  afterAll(() => { for (const s of running) s.stop(); });

  it("names a machine that has none, and says so", async () => {
    const env = sandboxEnv();
    const s = await launchServer([], { env }); running.push(s);
    const text = readFileSync(toml(env.ALTA_USER_HOME), "utf8");
    expect(text).toMatch(NAME);
    expect(s.out()).toContain(`This machine is named ${parseTarget(text)}`);
    expect(text).toContain(`server_dir = "${ROOT}"`);
    expect(s.out()).toContain(`The guard job runs the server in ${ROOT}`);
  }, 20000);

  it("in --demo, writes nothing", async () => {
    const env = sandboxEnv();
    const s = await launchServer(["--demo"], { env }); running.push(s);
    expect(existsSync(toml(env.ALTA_USER_HOME))).toBe(false);
  }, 20000);
});
