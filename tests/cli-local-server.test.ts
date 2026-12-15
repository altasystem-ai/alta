// `alta install` finds the server this Mac runs (the Alta World app picks a free port and a fresh token): the server
// keeps both in a file only this user reads, server/lib/handshake.mjs; the CLI reads it, tools/cli/src/net.ts.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { server } from "../tools/cli/src/net";
// @ts-ignore: a plain .mjs module
import { handshakeFile, writeHandshake } from "../server/lib/handshake.mjs";

const keep = { ALTA_HOME: process.env.ALTA_HOME, ALTA_TOKEN: process.env.ALTA_TOKEN, ALTA_PORT: process.env.ALTA_PORT };
afterEach(() => { for (const [k, v] of Object.entries(keep)) v === undefined ? delete process.env[k] : (process.env[k] = v); });

describe("alta finds the server of this Mac", () => {
  it("the server writes its address and token for this user only; alta uses them when told nothing", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-"));
    Object.assign(process.env, { ALTA_HOME: home }); delete process.env.ALTA_TOKEN; delete process.env.ALTA_PORT;
    const { written, remove } = await writeHandshake(home, { port: 49152, token: "tok-123" });
    expect(written).toBe(true);
    expect(statSync(handshakeFile(home)).mode & 0o777).toBe(0o600);
    const s = server(undefined);
    expect(typeof s).toBe("object");
    expect((s as { base: string }).base).toBe("http://127.0.0.1:49152");
    // An address given by hand never gets this token.
    expect(server("http://127.0.0.1:9999")).toMatch(/ALTA_TOKEN/);
    remove();
    expect(() => readFileSync(handshakeFile(home))).toThrow();
    expect(server(undefined)).toMatch(/open the app that runs it/);
  });

  it("a file left by a server that is gone, or that names another host, is not used", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-"));
    Object.assign(process.env, { ALTA_HOME: home }); delete process.env.ALTA_TOKEN; delete process.env.ALTA_PORT;
    (await writeHandshake(home, { port: 49153, token: "t" })).remove();
    const f = handshakeFile(home);
    writeFileSync(f, JSON.stringify({ schema: "alta.server/0.1", url: "http://127.0.0.1:49153", token: "t", pid: 2 ** 30 }));
    expect(server(undefined)).toMatch(/open the app that runs it/);
    writeFileSync(f, JSON.stringify({ schema: "alta.server/0.1", url: "http://example.org:80", token: "t", pid: process.pid }));
    expect(server(undefined)).toMatch(/open the app that runs it/);
  });
});

describe("one server owns the file at a time (alta-server-0.1, \"The file\")", () => {
  const ROOT = join(import.meta.dirname, "..");
  const start = async (home: string, token: string) => {
    const { launchServer, sandboxEnv } = await import("./helpers/server");
    return launchServer([], { env: sandboxEnv(home, { ALTA_TOKEN: token, ALTA_SANDBOX_HANDSHAKE: "1", ALTA_CHARTS: join(ROOT, "examples/chart-agent") }), home });
  };
  const stopped = (srv: { proc: import("node:child_process").ChildProcess }) => new Promise<void>(r => { if (srv.proc.exitCode !== null) r(); else { srv.proc.once("exit", () => r()); srv.proc.kill("SIGTERM"); } });
  const waitFor = async (ok: () => boolean) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise(r => setTimeout(r, 50)); };

  it("a second server leaves the first one's file, says so, and never removes it; the first removes its own", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-two-"));
    const file = handshakeFile(home);
    const read = () => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return null; } };
    const first = await start(home, "token-of-the-app");
    try {
      await waitFor(() => read()?.pid === first.proc.pid);
      expect(read()).toMatchObject({ url: first.base, pid: first.proc.pid });
      const second = await start(home, "token-of-the-checkout");
      try {
        await waitFor(() => second.out().includes("already owns"));
        expect(second.out()).toContain(`Another Alta server (process ${first.proc.pid}, port ${first.port}) already owns ~/.local/share/alta/server.json: this server on port ${second.port} leaves it as it is`);
        expect(second.out()).toContain(`Un autre serveur Alta (processus ${first.proc.pid}, port ${first.port}) tient déjà`);
        // Never a token in these words (the "Open:" link a server started by hand prints is its own, as before).
        expect(second.out().split("\n").filter(l => /already owns|tient déjà/.test(l)).join("\n")).not.toContain("token-of-the");
        expect(read()).toMatchObject({ url: first.base, pid: first.proc.pid, token: "token-of-the-app" });
      } finally { await stopped(second); }
      // The second server stopped: the first one's file is still there.
      expect(read()).toMatchObject({ url: first.base, pid: first.proc.pid });
    } finally { await stopped(first); }
    // The first one stopped: it removes its own file.
    expect(read()).toBeNull();
  }, 30000);

  it("a server never removes a file another one wrote over its own; a stale file of the same port is replaced", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-own-"));
    const file = handshakeFile(home);
    const { remove } = await writeHandshake(home, { port: 49160, token: "mine" });
    // Another writer took the file (same pid here, another address and token): it is not ours any more.
    writeFileSync(file, JSON.stringify({ schema: "alta.server/0.1", url: "http://127.0.0.1:49161", token: "theirs", pid: process.pid }));
    remove();
    expect(JSON.parse(readFileSync(file, "utf8")).token).toBe("theirs");
    // A live process named in a file on the port this server listens on cannot be listening there: replaced.
    writeFileSync(file, JSON.stringify({ schema: "alta.server/0.1", url: "http://127.0.0.1:49162", token: "old", pid: 1 }));
    const r = await writeHandshake(home, { port: 49162, token: "new" });
    expect(r.written).toBe(true);
    expect(JSON.parse(readFileSync(file, "utf8")).token).toBe("new");
    r.remove();
  });
});
