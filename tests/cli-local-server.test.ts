// `alta install` finds the server this Mac runs (the Alta World app picks a free port and a fresh token): the server
// keeps both in a file only this user reads, server/lib/handshake.mjs; the CLI reads it, tools/cli/src/net.ts.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { server } from "../tools/cli/src/net";
// @ts-ignore: a plain .mjs module
import { handshakeFile, writeHandshake } from "../server/lib/handshake.mjs";

const keep = { ALTA_HOME: process.env.ALTA_HOME, WORLD_TOKEN: process.env.WORLD_TOKEN, WORLD_PORT: process.env.WORLD_PORT };
afterEach(() => { for (const [k, v] of Object.entries(keep)) v === undefined ? delete process.env[k] : (process.env[k] = v); });

describe("alta finds the server of this Mac", () => {
  it("the server writes its address and token for this user only; alta uses them when told nothing", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-"));
    Object.assign(process.env, { ALTA_HOME: home }); delete process.env.WORLD_TOKEN; delete process.env.WORLD_PORT;
    const remove = writeHandshake(home, { port: 49152, token: "tok-123" });
    expect(statSync(handshakeFile(home)).mode & 0o777).toBe(0o600);
    const s = server(undefined);
    expect(typeof s).toBe("object");
    expect((s as { base: string }).base).toBe("http://127.0.0.1:49152");
    // An address given by hand never gets this token.
    expect(server("http://127.0.0.1:9999")).toMatch(/WORLD_TOKEN/);
    remove();
    expect(() => readFileSync(handshakeFile(home))).toThrow();
    expect(server(undefined)).toMatch(/open the app that runs it/);
  });

  it("a file left by a server that is gone, or that names another host, is not used", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-hs-"));
    Object.assign(process.env, { ALTA_HOME: home }); delete process.env.WORLD_TOKEN; delete process.env.WORLD_PORT;
    writeHandshake(home, { port: 49153, token: "t" })();
    const f = handshakeFile(home);
    writeFileSync(f, JSON.stringify({ schema: "alta.server/0.1", url: "http://127.0.0.1:49153", token: "t", pid: 2 ** 30 }));
    expect(server(undefined)).toMatch(/open the app that runs it/);
    writeFileSync(f, JSON.stringify({ schema: "alta.server/0.1", url: "http://example.org:80", token: "t", pid: process.pid }));
    expect(server(undefined)).toMatch(/open the app that runs it/);
  });
});
