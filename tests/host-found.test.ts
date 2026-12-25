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
    expect(await F.isPostgres(mute, 50)).toBeNull();   // silence says nothing
    const closed = await listen(null);
    await new Promise(r => servers.pop()!.close(r));
    expect(await F.isPostgres(closed)).toBe(false);
  });

  it("one silence is not an absence: an answer read late counts, and a Postgres known before stays while it says nothing", async () => {
    const F = await import("../server/lib/found.mjs");
    const slow = await new Promise<number>(resolve => {
      const s = createServer(c => { c.on("error", () => {}); c.once("data", () => setTimeout(() => c.write("N"), 250)); });
      servers.push(s);
      s.listen(0, "127.0.0.1", () => resolve((s.address() as { port: number }).port));
    });
    expect(await F.isPostgres(slow, 150)).toBe(true);
    const home = mkdtempSync(join(tmpdir(), "alta-found-")), ask = (answer: boolean | null, known: number[]) => F.postgresPorts({ home, first: 5432, last: 5432, known, probe: async () => answer });
    expect(await ask(null, [5432])).toEqual([5432]);
    expect(await ask(null, [])).toEqual([]);
    expect(await ask(false, [5432])).toEqual([]);   // nothing listens there any more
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

  it("says which Postgres it is from its command line: the version, what installed it; only the port when nothing is known", async () => {
    const F = await import("../server/lib/found.mjs");
    for (const [command, said] of [
      ["/opt/homebrew/opt/postgresql@18/bin/postgres -D /opt/homebrew/var/postgresql@18", { version: "18", by: "Homebrew" }],
      ["/usr/local/Cellar/postgresql@14/14.5/bin/postgres -D /usr/local/var/postgres", { version: "14", by: "Homebrew" }],
      ["/usr/local/opt/postgresql/bin/postgres -D /usr/local/var/postgres", { by: "Homebrew" }],
      ["/Applications/Postgres.app/Contents/Versions/17/bin/postgres -D /Users/ana/Library/x -p 5432", { version: "17", by: "Postgres.app" }],
      ["/Library/PostgreSQL/16/bin/postgres -D /Library/PostgreSQL/16/data", { version: "16", by: "EDB" }],
      ["/Applications/Docker.app/Contents/MacOS/com.docker.backend services", { by: "Docker" }],
      ["/usr/lib/postgresql/16/bin/postgres -D /var/lib/postgresql/16/main", { version: "16" }],
      ["/Users/ana/src/pg/bin/postgres -D /Users/ana/data", {}],
    ] as const) expect(F.postgresOf(command), command).toEqual(said);
    const read = (pids: number[]) => ({ listening: async () => pids, commands: async () => [{ pid: 7, command: "/opt/homebrew/opt/postgresql@18/bin/postgres -D /x" }, { pid: 8, command: "/bin/other" }] });
    expect(await F.postgresFacts(5432, read([7]))).toEqual({ port: 5432, version: "18", by: "Homebrew" });
    expect(await F.postgresFacts(5432, read([]))).toEqual({ port: 5432 });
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
