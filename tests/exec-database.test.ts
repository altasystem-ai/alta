// The executor database.create { name, database, feature? } (docs/standards/alta-chart-extensions-0.2.md §4a, RFC 0015): the
// chart's own database in the Postgres the owner's need is bound to. A temporary home and the fake alta-database of
// tests/fakes: `plan` only reads, `run` launches the exact argv, the proof `database { name }` passes afterwards.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-exec-database-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { default: exec, createArgv, RESERVED } = await import("../server/exec/database-create.mjs" as any);

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const caps = { ask: true, install: true, setup: true, forge: false, pay: false, repair: false };
const engine = () => createEngine({ caps, host: mac });
const pg = (s: object) => writeFileSync(join(home, ".fake-database.json"), JSON.stringify(s));
const check = async (c: object) => (await runCheck(c, { home })).status;
const created = () => calls(home).filter((c: any) => c.bin === "alta-database" && c.argv[0] === "create").map((c: any) => c.argv);

describe("database.create", () => {
  it("refuses a name that is not a chart's, another word than own or existing, an unknown feature or argument", () => {
    expect(exec.validate({ name: "notes", database: "own" })).toEqual([]);
    expect(exec.validate({ name: "notes", database: "existing", feature: "vector" })).toEqual([]);
    for (const name of [...RESERVED, "Notes", "1notes", "notes; drop", "a".repeat(32), ""]) expect(exec.validate({ name, database: "own" }), name).toHaveLength(1);
    expect(exec.validate({ name: "notes", database: "sqlite" })).toHaveLength(1);
    expect(exec.validate({ name: "notes", database: "own", feature: "gis" })).toHaveLength(1);
    expect(exec.validate({ name: "notes", database: "own", host: "example.org" })).toHaveLength(1);
    expect(createArgv({ name: "notes", database: "own", feature: "vector" })).toEqual(["create", "notes", "--feature", "vector"]);
  });

  it("creates the database with a constant argv, once; the proof passes afterwards", async () => {
    pg({ provider: "own", databases: ["gbrain"] });
    expect(await check({ type: "database", provider: "postgres-own", name: "notes" })).toBe("fail");
    const e = engine();
    const plan = await e.plan("database.create", { name: "notes", database: "own", feature: "vector" });
    expect(plan.card.command).toBe("alta-database create notes --feature vector");
    expect(plan.card.body.fr).toContain("le Postgres d'Alta");
    expect(plan.card.blocked).toBeUndefined();
    expect(created()).toEqual([]);
    const r = await e.run(plan.planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    expect(created()).toEqual([["create", "notes", "--feature", "vector"]]);
    expect(await check({ type: "database", provider: "postgres-own", name: "notes", feature: "vector" })).toBe("pass");
    // again: it is there, nothing is run
    const again = await e.plan("database.create", { name: "notes", database: "own", feature: "vector" });
    expect(again.card.already?.en).toMatch(/is there/);
    expect((await e.run(again.planId, { agree: true, wait: true })).state).toBe("ok");
    expect(created()).toHaveLength(1);
  });

  it("is blocked, and runs nothing, when the owner's database is another one or does not let Alta in", async () => {
    pg({ provider: "existing", access: false, password: "x", databases: [] });
    const e = engine();
    const other = await e.plan("database.create", { name: "ledger", database: "own" });
    expect(other.card.blocked.en).toMatch(/another one/);
    const locked = await e.plan("database.create", { name: "ledger", database: "existing" });
    expect(locked.card.blocked.fr).toMatch(/ne laisse pas entrer Alta/);
    expect(locked.card.body.en).toContain("the Postgres already on this machine");
    expect(created().filter((a: string[]) => a[1] === "ledger")).toEqual([]);
  });
});
