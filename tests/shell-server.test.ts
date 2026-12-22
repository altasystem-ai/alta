// The server as the Mac app starts it (shell/main.cjs): a free port announced over IPC, --packaged, and the programs
// found with the bare PATH of an app opened from the Finder. Plus the copy of Alta OS the app makes on first start.
import { describe, expect, it, afterEach } from "vitest";
import { fork, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { request } from "node:http";
import { FAKES, ROOT, calls } from "./helpers/server";
import { altaOsDir, engineRoot, engineVersion, ensureAltaOs, MARKER } from "../server/lib/alta-os.mjs";

const SERVER = join(ROOT, "server", "server.mjs");
const procs: ChildProcess[] = [];
afterEach(() => { for (const p of procs.splice(0)) p.kill("SIGKILL"); });

/** Forks the server with an IPC channel, as the app does; resolves with its announced address and its output. */
function forkServer(args: string[], env: Record<string, string>) {
  let out = "";
  const p = fork(SERVER, args, { env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  procs.push(p);
  p.stdout!.on("data", c => { out += c; });
  p.stderr!.on("data", c => { out += c; });
  return new Promise<{ port: number; url: string; out: () => string; proc: ChildProcess }>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`no server-ready: ${out}`)), 10000);
    p.on("message", (m: any) => { if (m?.type === "server-ready") { clearTimeout(t); resolve({ port: m.port, url: m.url, out: () => out, proc: p }); } });
    p.on("exit", code => { clearTimeout(t); reject(new Error(`exited ${code}: ${out}`)); });
  });
}

const home = () => mkdtempSync(join(tmpdir(), "world-shell-"));
const base = (h: string, extra: Record<string, string> = {}) => ({
  ALTA_USER_HOME: h, ALTA_SANDBOX: "1", FAKE_LOG: join(h, "calls.jsonl"), ALTA_BIN_PATH: join(FAKES, "bin"),
  ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"), PATH: process.env.PATH ?? "", TMPDIR: process.env.TMPDIR ?? tmpdir(), ...extra,
});

// A test here may wait for the server to start (forkServer: up to 10 s for server-ready, a fresh node process that
// loads the whole server, slower on a busy CI runner) and then for its first probe (up to 5 s): the default 5 s test
// timeout is smaller than those waits, so a slow start failed the test while the server was still on time.
describe("the server started by the Mac app", { timeout: 20_000 }, () => {
  it("--port 0: the system picks a port, announced over IPC with the token; Host is checked against that port", async () => {
    const h = home();
    const s = await forkServer(["--port", "0", "--demo", "--packaged"], base(h));
    expect(s.port).toBeGreaterThan(0);
    const url = new URL(s.url);
    expect(url.host).toBe(`127.0.0.1:${s.port}`);
    const token = url.searchParams.get("t")!;
    expect(token.length).toBeGreaterThan(20);
    // the link with its token is never printed when the app listens
    expect(s.out()).not.toContain(token);
    const ok = await fetch(`http://127.0.0.1:${s.port}/api/game`, { headers: { "X-Alta-Token": token } });
    expect(ok.status).toBe(200);
    // fetch cannot set Host: a plain request does
    const bad = await new Promise<number>(r => request({ host: "127.0.0.1", port: s.port, path: "/api/game", headers: { "X-Alta-Token": token, Host: "127.0.0.1:8790" } },
      res => { res.resume(); r(res.statusCode!); }).end());
    expect(bad).toBe(403);
  });

  it("ends when the app (its parent) goes away", async () => {
    const s = await forkServer(["--port", "0", "--demo"], base(home()));
    const gone = new Promise(r => s.proc.on("exit", r));
    s.proc.disconnect();
    await expect(gone).resolves.toBe(0);
  });

  it("with PATH=/usr/bin:/bin (an app opened from the Finder) it finds openclaw in ~/.local/bin", async () => {
    const h = home();
    mkdirSync(join(h, ".local", "bin"), { recursive: true });
    symlinkSync(join(FAKES, "bin", "openclaw"), join(h, ".local", "bin", "openclaw"));
    const env = base(h, { PATH: "/usr/bin:/bin" });
    delete (env as any).ALTA_BIN_PATH; delete (env as any).ALTA_OPENCLAW;
    // not the demo: the server asks openclaw for the gateway's port when it starts
    const s = await forkServer(["--port", "0", "--packaged"], env);
    // Other questions of the start (a version) may come first, in any order.
    const asked = () => calls(h).map(c => c.argv.join(" "));
    for (let i = 0; i < 100 && !asked().includes("config get gateway.port"); i++) await new Promise(r => setTimeout(r, 100));
    expect(asked()).toContain("config get gateway.port");
    expect(s.out()).not.toMatch(/sandbox:/);
  });

  it("--packaged copies Alta OS (engine, modules, agents) to ~/alta_system/alta-os and names it to its children", async () => {
    const h = home();
    const s = await forkServer(["--port", "0", "--demo", "--packaged"], base(h));
    const dir = join(h, "alta_system", "alta-os");
    expect(s.out()).toContain("Alta OS: ~/alta_system/alta-os (copied)");
    expect(existsSync(join(dir, "engine", "install-alta-os.sh"))).toBe(true);
    expect(existsSync(join(dir, "engine", "scripts", "install", "alta-step"))).toBe(true);
    expect(statSync(join(dir, "engine", "install-alta-os.sh")).mode & 0o111).not.toBe(0);
    expect(existsSync(join(dir, "modules", "briefing", "sunrise.py"))).toBe(true);
    expect(existsSync(join(dir, "agents"))).toBe(true);
  });

  it("--packaged: a link of ~/.local/bin and the engine of system.toml that name the app itself are pointed at the copy", async () => {
    const h = home(), bin = join(h, ".local", "bin"), dir = join(h, "alta_system", "alta-os");
    mkdirSync(bin, { recursive: true });
    mkdirSync(join(h, ".config", "alta"), { recursive: true });
    // As an install run from inside the app left them (here the app is this checkout).
    symlinkSync(join(ROOT, "engine", "scripts", "install", "alta-step"), join(bin, "alta-step"));
    symlinkSync(join(ROOT, "engine", "scripts", "install", "no-such-command"), join(bin, "gone"));   // the copy lacks it: kept
    symlinkSync(join(FAKES, "bin", "openclaw"), join(bin, "openclaw"));                               // not the app's: kept
    writeFileSync(join(h, ".config", "alta", "system.toml"), `owner = "o"\nengine = "${join(ROOT, "engine")}"\n\n[x]\nengine = "kept"\n`);
    const s = await forkServer(["--port", "0", "--packaged"], base(h));
    expect(readlinkSync(join(bin, "alta-step"))).toBe(join(dir, "engine", "scripts", "install", "alta-step"));
    expect(readlinkSync(join(bin, "gone"))).toBe(join(ROOT, "engine", "scripts", "install", "no-such-command"));
    expect(readlinkSync(join(bin, "openclaw"))).toBe(join(FAKES, "bin", "openclaw"));
    const toml = readFileSync(join(h, ".config", "alta", "system.toml"), "utf8");
    expect(toml).toMatch(/^owner = "o"\nengine = "~\/alta_system\/alta-os\/engine"\n/);
    expect(toml).toMatch(/\[x\]\nengine = "kept"\n$/);
    expect(toml).not.toContain(join(ROOT, "engine"));
    expect(s.out()).toContain("Alta OS: ~/.local/bin/alta-step -> ~/alta_system/alta-os/engine/scripts/install/alta-step (was inside the app)");
  });
});

describe("engineRoot", () => {
  it("is the copy of Alta OS for the Mac app, never the app itself; this checkout otherwise", () => {
    expect(engineRoot({ root: "/Applications/Alta OS.app/Contents/Resources/app", app: true, env: {}, home: "/h" })).toBe("/h/alta_system/alta-os");
    expect(engineRoot({ root: "/Applications/Alta OS.app/Contents/Resources/app", app: true, env: { ALTA_OS_DIR: "/x/os" }, home: "/h" })).toBe("/x/os");
    expect(engineRoot({ root: "/src/alta", app: false, env: {}, home: "/h" })).toBe("/src/alta");
  });
});

describe("ensureAltaOs", () => {
  const root = (engine = "0.5.0", app = "1.0.0") => {
    const r = mkdtempSync(join(tmpdir(), "world-app-"));
    for (const p of ["engine", "modules", "agents"]) { mkdirSync(join(r, p)); writeFileSync(join(r, p, "a.txt"), p); }
    writeFileSync(join(r, "engine", "chart.json"), JSON.stringify({ id: "alta-os", version: engine }));
    writeFileSync(join(r, "package.json"), JSON.stringify({ version: app }));
    return r;
  };
  it("copies once, then leaves its own copy alone until the engine changes", () => {
    const r = root(), dir = join(home(), "alta-os");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("copied");
    expect(JSON.parse(readFileSync(join(dir, MARKER), "utf8"))).toMatchObject({ engine: "0.5.0" });
    writeFileSync(join(dir, "engine", "kept.txt"), "written by the engine");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
    writeFileSync(join(r, "engine", "chart.json"), JSON.stringify({ id: "alta-os", version: "0.6.0" }));
    writeFileSync(join(r, "engine", "a.txt"), "new");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    expect(readFileSync(join(dir, "engine", "a.txt"), "utf8")).toBe("new");
    expect(existsSync(join(dir, "engine", "kept.txt"))).toBe(true); // nothing is deleted
  });
  it("a first copy cut short is made again at the next start, never taken for the owner's own folder", () => {
    const r = root(), dir = join(home(), "alta-os");
    // The app carries a link to nothing: the copy stops on the way.
    const locked = join(r, "modules", "link");
    symlinkSync(join(r, "nowhere"), locked);
    expect(() => ensureAltaOs({ root: r, dir })).toThrow();
    expect(existsSync(dir)).toBe(true);
    rmSync(locked);
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    expect(readFileSync(join(dir, "agents", "a.txt"), "utf8")).toBe("agents");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
  });
  it("refreshes its copy when the carried files change under the same engine version", () => {
    const r = root(), dir = join(home(), "alta-os");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("copied");
    writeFileSync(join(dir, "engine", "kept.txt"), "written by the engine"); // the copy's own extras do not count
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
    writeFileSync(join(r, "engine", "a.txt"), "fixed");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    expect(readFileSync(join(dir, "engine", "a.txt"), "utf8")).toBe("fixed");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
  });
  it("two apps of different versions carrying the same engine share the copy, never re-copy it in turn", () => {
    const dir = join(home(), "alta-os"), world = root("0.5.0", "1.0.0"), company = root("0.5.0", "3.2.0");
    expect(ensureAltaOs({ root: world, dir }).state).toBe("copied");
    expect(ensureAltaOs({ root: company, dir }).state).toBe("ours");
    expect(ensureAltaOs({ root: world, dir }).state).toBe("ours");
    expect(engineVersion(company)).toBe("0.5.0");
  });
  it("carries what the flows' worker runs when the app has it, without node_modules; a change there refreshes the copy", () => {
    const r = root(), dir = join(home(), "alta-os");
    for (const p of ["runners/inngest", "server/flows", "core/flows"]) { mkdirSync(join(r, p), { recursive: true }); writeFileSync(join(r, p, "a.mjs"), p); }
    mkdirSync(join(r, "runners/inngest/node_modules/inngest"), { recursive: true });
    writeFileSync(join(r, "runners/inngest/node_modules/inngest/index.js"), "sdk");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("copied");
    for (const p of ["runners/inngest", "server/flows", "core/flows"]) expect(readFileSync(join(dir, p, "a.mjs"), "utf8")).toBe(p);
    expect(existsSync(join(dir, "runners/inngest/node_modules"))).toBe(false);
    // The packages the module installed in the copy stay, and do not count as a change.
    mkdirSync(join(dir, "runners/inngest/node_modules/inngest"), { recursive: true });
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
    writeFileSync(join(r, "runners/inngest/a.mjs"), "fixed");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    expect(readFileSync(join(dir, "runners/inngest/a.mjs"), "utf8")).toBe("fixed");
    expect(existsSync(join(dir, "runners/inngest/node_modules/inngest"))).toBe(true);
  });
  it("never touches a folder that is not its copy (an Alta OS checkout)", () => {
    const r = root(), dir = join(home(), "alta-os");
    mkdirSync(join(dir, "engine"), { recursive: true });
    writeFileSync(join(dir, "engine", "a.txt"), "theirs");
    expect(ensureAltaOs({ root: r, dir }).state).toBe("theirs");
    expect(readFileSync(join(dir, "engine", "a.txt"), "utf8")).toBe("theirs");
    expect(existsSync(join(dir, MARKER))).toBe(false);
  });
  it("a copy made under the marker's old name is its own: refreshed, and marked with today's name", () => {
    const r = root("0.9.0"), dir = join(home(), "alta-os");
    mkdirSync(join(r, "runners/inngest"), { recursive: true });
    writeFileSync(join(r, "runners/inngest/worker.mjs"), "worker");
    mkdirSync(join(dir, "engine"), { recursive: true });
    writeFileSync(join(dir, "engine", "kept.txt"), "written by the engine");
    writeFileSync(join(dir, ".world-copy.json"), JSON.stringify({ from: "alta-world", engine: "0.8.0", files: "0000", at: "2026-12-01T00:00:00.000Z" }));
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    expect(readFileSync(join(dir, "runners/inngest/worker.mjs"), "utf8")).toBe("worker");
    expect(readFileSync(join(dir, "engine", "kept.txt"), "utf8")).toBe("written by the engine");
    expect(JSON.parse(readFileSync(join(dir, MARKER), "utf8")).engine).toBe("0.9.0");
    expect(existsSync(join(dir, ".world-copy.json"))).toBe(false);
    expect(ensureAltaOs({ root: r, dir }).state).toBe("ours");
  });
  it("copies a link the app carries as the file it points to, over an older copy that holds a plain file there", () => {
    // agents/automations/*.md are links in the repository (../guardian/automation/…). A copy of them as links would
    // point into the app, and Node's cpSync cannot lay a link over the plain file an older copy holds (EEXIST).
    const r = root(), dir = join(home(), "alta-os");
    mkdirSync(join(r, "agents", "automation"));
    writeFileSync(join(r, "agents", "automation", "plan.md"), "the plan");
    mkdirSync(join(r, "agents", "automations"));
    symlinkSync("../automation/plan.md", join(r, "agents", "automations", "guardian-plan.md"));
    mkdirSync(join(dir, "agents", "automations"), { recursive: true });
    writeFileSync(join(dir, "agents", "automations", "guardian-plan.md"), "an older plan");
    writeFileSync(join(dir, MARKER), JSON.stringify({ from: "alta-world", app: "0.1.0", files: "older" }));
    expect(ensureAltaOs({ root: r, dir }).state).toBe("updated");
    const copied = join(dir, "agents", "automations", "guardian-plan.md");
    expect(statSync(copied).isFile()).toBe(true);
    expect(readFileSync(copied, "utf8")).toBe("the plan");
  });
  it("ALTA_OS_DIR (absolute) names the folder", () => {
    expect(altaOsDir({ ALTA_OS_DIR: "/x/y" }, "/h")).toBe("/x/y");
    expect(altaOsDir({ ALTA_OS_DIR: "rel" }, "/h")).toBe("/h/alta_system/alta-os");
    expect(altaOsDir({}, "/h")).toBe("/h/alta_system/alta-os");
  });
});

describe("the Mac app's files (electron-builder.yml)", () => {
  it("carry every lock file of the carried folders (electron-builder leaves package-lock.json out of `files`)", async () => {
    const { parseYaml } = await import("../scripts/ci/yaml-lite.mjs");
    const { execFileSync } = await import("node:child_process");
    const yml = parseYaml(readFileSync(join(ROOT, "electron-builder.yml"), "utf8"), "electron-builder.yml");
    const carried = new Set(yml.files.filter((f: string) => !f.startsWith("!")).map((f: string) => f.split("/")[0]));
    const extra = new Set((yml.extraResources || []).map((r: { from: string }) => r.from));
    const locks = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n")
      .filter(f => f.includes("/") && /(^|\/)package-lock\.json$/.test(f) && carried.has(f.split("/")[0]));
    expect(locks.length).toBeGreaterThan(0);
    expect(locks.filter(f => !extra.has(f))).toEqual([]);
  });
  it("hold every top folder the server and the core import from", async () => {
    const { parseYaml } = await import("../scripts/ci/yaml-lite.mjs");
    const { readdirSync } = await import("node:fs");
    const { dirname, relative, resolve } = await import("node:path");
    const files: string[] = parseYaml(readFileSync(join(ROOT, "electron-builder.yml"), "utf8"), "electron-builder.yml").files;
    const packed = new Set(files.filter(f => !f.startsWith("!")).map(f => f.split("/")[0]));
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap(e =>
      e.name === "node_modules" ? [] : e.isDirectory() ? walk(join(d, e.name)) : /\.(mjs|ts)$/.test(e.name) ? [join(d, e.name)] : []);
    const missing = new Set<string>();
    for (const f of [...walk(join(ROOT, "server")), ...walk(join(ROOT, "core"))]) {
      for (const m of readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?\s*"(\.\.?\/[^"]+)"/g)) {
        const top = relative(ROOT, resolve(dirname(f), m[1])).split("/")[0];
        if (!packed.has(top)) missing.add(`${top} (imported by ${relative(ROOT, f)})`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
