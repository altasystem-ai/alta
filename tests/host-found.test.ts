// What is found on the machine (server/lib/found.mjs, RFC 0015): a Postgres that is not Alta's own, read with no
// program and no sign-in. Only local stand-ins answer here: never a real Postgres.
import { afterAll, describe, expect, it } from "vitest";
import { createServer, type Server } from "node:net";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FOUND } from "../core/platform/platform";

const servers: Server[] = [];
const listen = (answer: Buffer | null) => new Promise<number>(resolve => {
  const s = createServer(c => { c.on("error", () => {}); c.once("data", () => { if (answer) c.write(answer); }); });
  servers.push(s);
  s.listen(0, "127.0.0.1", () => resolve((s.address() as { port: number }).port));
});
afterAll(() => { for (const s of servers) s.close(); });

describe("what is found on the machine", () => {
  it("knows the same words as the standard", async () => {
    const F = await import("../server/lib/found.mjs");
    expect(F.FOUND_WORDS).toEqual([...FOUND]);
  });

  it("takes for a Postgres only what answers one byte S or N to an SSLRequest", async () => {
    const F = await import("../server/lib/found.mjs");
    const [pgN, pgS, web, mute] = await Promise.all([listen(Buffer.from("N")), listen(Buffer.from("S")), listen(Buffer.from("HTTP/1.1 400 Bad Request\r\n\r\n")), listen(null)]);
    expect(await F.isPostgres(pgN)).toBe(true);
    expect(await F.isPostgres(pgS)).toBe(true);
    expect(await F.isPostgres(web)).toBe(false);
    expect(await F.isPostgres(mute, 150)).toBe(false);
    const closed = await listen(null);
    await new Promise(r => servers.pop()!.close(r));
    expect(await F.isPostgres(closed)).toBe(false);
  });

  it("leaves Alta's own Postgres out: its port is in the address file, else in its service file", async () => {
    const F = await import("../server/lib/found.mjs");
    const home = mkdtempSync(join(tmpdir(), "alta-found-"));
    expect(F.ownPort(home)).toBeNull();
    mkdirSync(join(home, "Library", "LaunchAgents"), { recursive: true });
    writeFileSync(join(home, "Library", "LaunchAgents", "ai.altasystem.postgres.plist"), "<array><string>/x/postgres</string><string>-p</string>\n<string>5434</string></array>");
    expect(F.ownPort(home)).toBe(5434);
    mkdirSync(join(home, ".config", "alta"), { recursive: true });
    writeFileSync(join(home, ".config", "alta", "database.toml"), 'provider = "existing"\nhost = "127.0.0.1"\nport = 5432\nrole = "alta"\npassword = "keychain"\n');
    expect(F.ownPort(home)).toBe(5434);
    writeFileSync(join(home, ".config", "alta", "database.toml"), 'provider = "own"\nhost = "127.0.0.1"\nport = 5433\nrole = "me"\npassword = "none"\n');
    expect(F.ownPort(home)).toBe(5433);
    const asked: number[] = [];
    const ports = await F.postgresPorts({ home, first: 5432, last: 5435, probe: async (p: number) => { asked.push(p); return p === 5432 || p === 5433; } });
    expect(asked).toEqual([5432, 5434, 5435]);
    expect(ports).toEqual([5432]);
  });

  it("probes nothing of the real machine in the sandbox: only ALTA_HOST_FOUND counts", async () => {
    const F = await import("../server/lib/found.mjs");
    const before = process.env.ALTA_HOST_FOUND;
    try {
      delete process.env.ALTA_HOST_FOUND;
      expect(F.foundOf()).toEqual([]);
      process.env.ALTA_HOST_FOUND = "postgres,other";
      expect(F.foundOf()).toEqual(["postgres"]);
      process.env.ALTA_HOST_FOUND = "";
      expect(F.foundOf()).toEqual([]);
    } finally { if (before === undefined) delete process.env.ALTA_HOST_FOUND; else process.env.ALTA_HOST_FOUND = before; }
  });
});
