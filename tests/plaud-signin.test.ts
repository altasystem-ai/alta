// Plaud's own command line as the standard declares it (RFC 0075): the package `plaud` of pkg.install, of kind `npm`
// (a pinned version from the npm registry), and the sign-in tool `plaud` of signin.cli (its own browser flow in a
// Terminal window, `plaud logout` before another account). With the fakes only: a fake npm that links the fake plaud
// into the test home, a fake `open` that plays the Terminal window. Nothing is installed and no account is reached.
import { mkdirSync, mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, expect, it } from "vitest";
import { executorInfo as coreInfo } from "../core/runs/executors";
import { signinArgsProblems, signinTool } from "../core/runs/signin";
import { checkProblems } from "../core/steps/checks";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

// The server's modules read their environment when they load: set it first. The search path holds the fake npm, the
// folder it links into, and the fake `open` alone: the fake plaud of tests/fakes/bin is not on it until npm "installs" it.
const home = mkdtempSync(join(tmpdir(), "world-plaud-"));
const tools = join(home, "tools");
mkdirSync(tools);
symlinkSync(join(FAKES, "bin", "open"), join(tools, "open"));
Object.assign(process.env, sandboxEnv(home, { ALTA_BIN_PATH: [join(FAKES, "npm"), join(home, ".fake-npm", "bin"), tools].join(delimiter) }));

const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { executorInfo } = await import("../server/runs/registry.mjs" as any);
const pkg = (await import("../server/exec/pkg-install.mjs" as any));
const bin = (await import("../server/checks/bin.mjs" as any)).default;
const signin = (await import("../server/checks/signin.mjs" as any)).default;

const MAC = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] };
const engine = () => createEngine({ caps: { install: true, setup: true }, host: MAC });
const since = (n: number) => calls(home).slice(n);
const INSTALL = ["install", "-g", "--ignore-scripts", "--no-audit", "--no-fund", "@plaud-ai/cli@0.3.21"];
const SIGNIN = { type: "signin", tool: "plaud" };
const until = async (what: () => Promise<boolean>) => { for (let i = 0; i < 100; i++) { if (await what()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };

describe("the closed tables", () => {
  it("the package: kind npm, a pinned version, a constant argv that runs no script of the package", () => {
    const p = pkg.PACKAGES.plaud;
    expect(p).toMatchObject({ kind: "npm", bin: "plaud", os: ["macos"], npm: { name: "@plaud-ai/cli", version: "0.3.21" } });
    expect(p.npm.name).toMatch(/^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9._-]*$/);
    expect(p.npm.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.argv.npmInstall(p)).toEqual(INSTALL);
    expect(pkg.argv.npmUninstall(p)).toEqual(["uninstall", "-g", "@plaud-ai/cli"]);
    // Only this kind reaches the npm registry, and the executor's row names the host.
    expect(Object.entries<any>(pkg.PACKAGES).filter(([, x]) => x.kind === "npm").map(([k]) => k)).toEqual(["plaud"]);
    expect(coreInfo("pkg.install")!.hosts).toContain(pkg.NPM_HOST);
    expect(executorInfo("pkg.install").args.pkg).toContain("plaud");
  });
  it("the sign-in tool: its own browser flow only, logout before another account, a status that asks Plaud", () => {
    const t = signinTool("plaud")!;
    expect(t).toMatchObject({ program: "plaud", pkg: "plaud", label: { en: "Plaud", fr: "Plaud" }, kept: {}, replace: { leave: ["logout"] } });
    expect(Object.keys(t.ways)).toEqual(["tool-browser"]);
    expect(t.ways["tool-browser"]!.argv).toEqual(["login"]);
    expect(t.status).toEqual({ argv: ["recordings", "list", "--limit", "1", "--json"], read: "exit-0" });
    expect(t.refresh).toBeUndefined();
    expect(signinArgsProblems({ tool: "plaud", flow: "tool-browser" })).toEqual([]);
    expect(signinArgsProblems({ tool: "plaud" })).toEqual([]);
    expect(signinArgsProblems({ tool: "plaud", flow: "link-code", hosts: "plaud.ai" })).toEqual(["flow link-code is not offered by plaud (tool-browser)"]);
    expect(signinArgsProblems({ tool: "plaud", flow: "tool-browser", hosts: "plaud.ai" })).toHaveLength(1);
    expect(checkProblems("c", SIGNIN)).toEqual([]);
    expect(checkProblems("c", { ...SIGNIN, live: true })).toEqual([]);
    expect(executorInfo("signin.cli").args.tool).toContain("plaud");
  });
});

describe("played on the fakes", () => {
  it("not installed: the proof says so, and the sign-in's card offers the install first", async () => {
    expect(await signin(SIGNIN)).toMatchObject({ status: "fail", reason: "not-installed", detail: "Plaud CLI is not installed on this machine (no plaud command)" });
    const p = await engine().plan("signin.cli", { tool: "plaud", flow: "tool-browser" });
    expect(p.card.missing).toMatchObject({ pkg: "plaud", executor: "pkg.install", args: { pkg: "plaud" } });
    expect(p.card.blocked.fr).toMatch(/Plaud CLI n'est pas installé/);
  });

  it("without npm the install's card is blocked, in both languages", () => {
    const card = pkg.default.plan({ pkg: "plaud" }, { brew: false, npm: false, installed: false, version: "0.3.21" });
    expect(card.blocked.en).toMatch(/Node\.js is not installed/);
    expect(card.blocked.fr).toMatch(/Node\.js n'est pas installé/);
  });

  it("an install npm refuses fails the run, in words, and nothing is there", async () => {
    process.env.FAKE_NPM_FAIL = "install";
    try {
      const e = engine();
      const p = await e.plan("pkg.install", { pkg: "plaud" });
      const r = await e.run(p.planId, { agree: true, wait: true });
      expect(r).toMatchObject({ state: "failed", result: { ok: false, error: "npm could not install Plaud CLI" } });
      expect(await bin({ type: "bin", name: "plaud" })).toMatchObject({ status: "fail", reason: "not-installed" });
    } finally { delete process.env.FAKE_NPM_FAIL; }
  });

  it("the install: a plan card with the command and its undo, one npm call with the constant argv, then the program is found", async () => {
    const e = engine();
    const p = await e.plan("pkg.install", { pkg: "plaud" });
    expect(p.card).toMatchObject({
      title: { en: "Install Plaud CLI", fr: "Installer Plaud CLI" },
      command: "npm install -g --ignore-scripts --no-audit --no-fund @plaud-ai/cli@0.3.21",
      reversible: true, undo: { how: "command", command: "npm uninstall -g @plaud-ai/cli" },
    });
    expect(p.card.body.en).toMatch(/registry\.npmjs\.org/);
    expect(p.card.body.fr).toMatch(/Aucun script du paquet/);
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.already).toBeUndefined();
    const n = calls(home).length;
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, pkg: "plaud", installed: true } });
    expect(since(n).map(c => [c.bin, c.argv])).toEqual([["npm", INSTALL]]);
    expect(r.log.map((l: any) => l.msg)).toContain("added 61 packages in 2s");
    expect(await bin({ type: "bin", name: "plaud" })).toEqual({ status: "pass", detail: "plaud is installed" });
    expect((await e.plan("pkg.install", { pkg: "plaud" })).card.already.fr).toMatch(/déjà installé/);
  });

  it("the sign-in: a Terminal window runs `plaud login`; the proof holds only once Plaud's program is signed in", async () => {
    const e = engine();
    expect(await signin(SIGNIN)).toEqual({ status: "fail", detail: "not signed in to Plaud CLI yet" });
    const p = await e.plan("signin.cli", { tool: "plaud", flow: "tool-browser" });
    expect(p.card).toMatchObject({ command: "plaud login", ways: ["terminal"], signin: { tool: "plaud", flow: "tool-browser", hosts: [] } });
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.missing).toBeUndefined();
    // A login nobody finished (the fake refuses it, as the real one where no browser opens): still not signed in.
    let n = calls(home).length;
    expect(await e.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok", result: { ok: true, opened: true, way: "terminal", command: "plaud login" } });
    expect(await until(async () => since(n).some(c => c.bin === "plaud" && c.argv[0] === "login"))).toBe(true);
    expect(await signin(SIGNIN)).toMatchObject({ status: "fail" });
    // The owner allows the program on Plaud's page: the fake then keeps an account.
    process.env.FAKE_PLAUD_LOGIN = "1";
    try {
      const p2 = await e.plan("signin.cli", { tool: "plaud", flow: "tool-browser" });
      n = calls(home).length;
      expect((await e.run(p2.planId, { agree: true, wait: true })).state).toBe("ok");
      expect(await until(async () => (await signin(SIGNIN)).status === "pass")).toBe(true);
      // Not signed in before: nothing to sign out of.
      expect(since(n).filter(c => c.bin === "plaud" && c.argv[0] === "logout")).toEqual([]);
      expect(await signin(SIGNIN)).toEqual({ status: "pass", detail: "signed in to Plaud CLI" });
      expect(await signin({ ...SIGNIN, live: true })).toEqual({ status: "pass", detail: "signed in to Plaud CLI, and the account answers" });
      // Another account: the program signs out of the one it has first, then its own login again.
      const p3 = await e.plan("signin.cli", { tool: "plaud", flow: "tool-browser" });
      n = calls(home).length;
      expect((await e.run(p3.planId, { agree: true, wait: true })).state).toBe("ok");
      expect(await until(async () => since(n).some(c => c.bin === "plaud" && c.argv[0] === "login"))).toBe(true);
      const mine = since(n).filter(c => c.bin === "plaud" && ["login", "logout"].includes(c.argv[0])).map(c => c.argv);
      expect(mine).toEqual([["logout"], ["login"]]);
      expect(await until(async () => (await signin(SIGNIN)).status === "pass")).toBe(true);
    } finally { delete process.env.FAKE_PLAUD_LOGIN; }
  });
});
