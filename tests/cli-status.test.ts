// `alta status` (RFC 0004 §"How it is shown", lot 1f): it reads this machine's alta.system/1 document from its server
// (GET /api/system) and prints sync and health per release, per object of one release with what differs, or the todos,
// always with the time the document was computed (an old document is never shown as fresh); `--json` prints the
// document as the server serves it. The output alta.status/1 is gone. `--history` still reads the records here.
// A temporary home, the fakes, the sandbox, a test server; nothing runs on this machine.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, pastFirstDocument, sandboxEnv, ROOT, type Running } from "./helpers/server";
import { main, EXIT } from "../tools/cli/src/world/cli";
import { ageWords, systemLines } from "../tools/cli/src/release";

const EXAMPLE = JSON.parse(readFileSync(join(ROOT, "examples/system/system.json"), "utf8"));
const NOW = Date.parse("2026-12-07T16:40:00Z"); // three hours after the example's `at`

describe("the lines of a document", () => {
  it("one line per release, with the time it was read and how old it is", () => {
    const l = systemLines(EXAMPLE, {}, NOW);
    expect(l[0]).toBe("mac-mini: read at 2026-12-07 13:40 UTC (3 h ago); repairs: auto");
    expect(l[1]).toMatch(/^CHART +VERSION +REV +SYNC +HEALTH$/);
    expect(l[2]).toMatch(/^morning-brief +0\.4\.0 +2 +Not as wanted +Broken$/);
    expect(l).toContain("outside any chart: Helper (agent)");
    expect(l.at(-1)).toBe("2 to do: alta status --todo");
  });
  it("one release: one line per object, by its title, with what differs", () => {
    const l = systemLines(EXAMPLE, { chart: "morning-brief" }, NOW);
    expect(l[1]).toBe("morning-brief 0.4.0, revision 2: Not as wanted, Broken");
    expect(l[2]).toMatch(/^KIND +OBJECT +SYNC +HEALTH +SINCE +WHAT DIFFERS$/);
    expect(l.find(x => x.includes("Morning brief"))).toMatch(/^automation +Morning brief +Not as wanted +Works +2026-12-07 09:12 UTC +It was changed outside of its chart; wanted on, seen off; turned off in the runtime$/);
    expect(l.find(x => x.includes("Its chat channel"))).toMatch(/Broken .*A sign-in is missing; token refused$/);
    // A proof with no sync of its own says so with a dash.
    expect(l.find(x => x.includes("The agent exists"))).toMatch(/^proof +The agent exists +- +Works/);
    expect(l.join("\n")).not.toMatch(/mac-mini\/morning-brief\//); // words, not ids
    expect(l.at(-1)).toBe("2 to do: alta status morning-brief --todo");
  });
  it("the todos, by their title, their reason and why they are not done by themselves", () => {
    const l = systemLines(EXAMPLE, { todo: true }, NOW);
    expect(l[1]).toMatch(/^CHART +TO DO +WHY$/);
    expect(l[2]).toMatch(/^morning-brief +Reconnect Telegram +A sign-in is missing \(a person must act\)$/);
    expect(l).toHaveLength(4);
    expect(systemLines({ ...EXAMPLE, todo: [] }, { todo: true }, NOW).slice(1)).toEqual(["nothing to do"]);
  });
  it("a pin, an older revision still on the machine, an empty machine", () => {
    const r = { ...EXAMPLE.releases[0], pinned: true, observedRevision: 1 };
    expect(systemLines({ ...EXAMPLE, releases: [r] }, {}, NOW)[2]).toMatch(/^morning-brief +0\.4\.0 +2 \(objects at 1\) +Not as wanted +Broken +pinned$/);
    expect(systemLines({ ...EXAMPLE, releases: [], outside: [], todo: [] }, {}, NOW).slice(1)).toEqual(["no release on this machine"]);
  });
  it("how old, in words", () => {
    const at = "2026-12-07T13:40:00Z", t = Date.parse(at);
    expect(ageWords(at, t + 20_000)).toBe("just now");
    expect(ageWords(at, t + 5 * 60_000)).toBe("5 min ago");
    expect(ageWords(at, t + 3 * 3600_000)).toBe("3 h ago");
    expect(ageWords(at, t + 5 * 86400_000)).toBe("5 days ago");
    expect(ageWords(at, t - 3600_000)).toMatch(/clock/);
  });
});

describe("alta status, through a test server", () => {
  let srv: Running, home = "";
  const docPath = () => join(home, ".local/state/alta/system.json");
  const was = { token: process.env.ALTA_TOKEN, home: process.env.ALTA_USER_HOME };
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main([...argv, ...(argv.includes("--history") ? [] : ["--server", srv.base])], { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: ROOT });
    return { code, out, err };
  };
  beforeAll(async () => {
    const env = sandboxEnv();
    home = env.ALTA_USER_HOME;
    srv = await launchServer([], { env, home });
  await pastFirstDocument(home);
    process.env.ALTA_TOKEN = "test-token";
    process.env.ALTA_USER_HOME = home;
  }, 30000);
  afterAll(async () => {
    await srv?.stop();
    for (const [k, v] of [["ALTA_TOKEN", was.token], ["ALTA_USER_HOME", was.home]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });   // the server just killed may still be writing there
  });

  it("a machine with no name, then no document yet: says so, exit 1", async () => {
    // The server named the machine at its start (RFC 0004 §8); with the name gone, `alta status` says so.
    expect(readFileSync(join(home, ".config/alta/system.toml"), "utf8")).toMatch(/^target = "m-[a-z0-9]{6}"$/m);
    rmSync(join(home, ".config/alta/system.toml"));
    const a = await alta("status");
    expect(a.code).toBe(EXIT.problems);
    expect(a.err).toMatch(/no name yet.*system\.toml/);
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/system.toml"), 'target = "mac-mini"\n');
    const b = await alta("status");
    expect(b.code).toBe(EXIT.problems);
    expect(b.err).toMatch(/no state document for this machine yet/);
  });

  it("the releases, one release, the todos: the document's words and its time", async () => {
    mkdirSync(join(home, ".local/state/alta"), { recursive: true });
    writeFileSync(docPath(), JSON.stringify(EXAMPLE));
    const all = await alta("status");
    expect(all.code, all.err).toBe(EXIT.ok);
    expect(all.out).toMatch(/^mac-mini: read at 2026-12-07 13:40 UTC \(\d+ (h|days) ago\); repairs: auto\n/);
    expect(all.out).toMatch(/\nmorning-brief +0\.4\.0 +2 +Not as wanted +Broken\n/);
    const one = await alta("status", "morning-brief");
    expect(one.code).toBe(EXIT.ok);
    expect(one.out).toMatch(/\nautomation +Morning brief +Not as wanted +Works .*wanted on, seen off/);
    const todo = await alta("status", "--todo");
    expect(todo.out).toMatch(/Turn the morning brief back on +It was changed outside of its chart \(a person must act\)/);
    expect((await alta("status", "morning-brief", "--todo")).out).toMatch(/Reconnect Telegram/);
    const none = await alta("status", "teaser-editor");
    expect(none.code).toBe(EXIT.problems);
    expect(none.err).toMatch(/no release of teaser-editor on this machine/);
    expect((await alta("status", "Not_A_Chart")).code).toBe(EXIT.usage);
  });

  it("--json prints the document as the server serves it: alta.system/1, no alta.status/1", async () => {
    const j = await alta("status", "--json");
    expect(j.code).toBe(EXIT.ok);
    expect(JSON.parse(j.out)).toEqual(EXAMPLE);
    expect(j.out).not.toMatch(/alta\.status/);
  });

  it("a document that fails its check is never printed", async () => {
    writeFileSync(docPath(), JSON.stringify({ ...EXAMPLE, secret: "x" }));
    const r = await alta("status", "--json");
    expect(r.out).not.toMatch(/"secret": "x"/);
  });

  it("--history still reads this machine's records, and takes no --todo nor --server", async () => {
    expect((await alta("status", "--history", "morning-brief")).err).toMatch(/no release of morning-brief on this machine/);
    expect((await alta("status", "--history", "morning-brief", "--todo")).code).toBe(EXIT.usage);
  });
});
