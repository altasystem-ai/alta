// Telemetry (docs/oss/TELEMETRY.md): off until answered, DO_NOT_TRACK wins, nothing without a project key, and a
// payload holds only the allowed fields. A fake capture endpoint on 127.0.0.1 counts every request it gets; a
// temporary home holds the answer. Nothing here reads or writes the real home, and nothing leaves 127.0.0.1.
import { createServer, type Server } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ALLOWED_PROPERTIES, CAPTURE_PATH, TELEMETRY_EVENTS, cleanProps, doNotTrack, payloadFor, readState, status, telemetryFile, track, writeAnswer,
} from "../core/telemetry/telemetry";
import { main } from "../tools/cli/src/world/cli";
import { mayAsk, parseAnswer, telemetryCommand } from "../tools/cli/src/telemetry";

let server: Server;
let host = "";
const got: { url: string; body: any; headers: Record<string, unknown> }[] = [];
let home = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    let data = "";
    req.on("data", c => { data += c; });
    req.on("end", () => {
      got.push({ url: req.url ?? "", body: JSON.parse(data || "null"), headers: req.headers });
      res.writeHead(200, { "Content-Type": "application/json" }).end('{"status":"Ok"}');
    });
  });
  await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
  host = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(() => new Promise<void>(r => server.close(() => r())));
beforeEach(() => {
  got.length = 0;
  if (home) rmSync(home, { recursive: true, force: true });
  home = mkdtempSync(join(tmpdir(), "alta-telemetry-"));
});

const KEY = "phc_test_key_not_real_0001";
const env = (more: Record<string, string> = {}) => ({ ALTA_HOME: home, ALTA_TELEMETRY_HOST: host, ALTA_TEST_HTTP: "1", ALTA_TELEMETRY_KEY: KEY, ...more });
const ctx = (e: Record<string, string | undefined>) => ({ app: "cli" as const, version: "0.3.0", env: e });

describe("telemetry is off until the person answers", () => {
  it("sends nothing when never answered, even with a key", async () => {
    const r = await track("install.completed", {}, ctx(env()));
    expect(r).toEqual({ sent: false, reason: "not-answered" });
    expect(existsSync(telemetryFile(env()))).toBe(false);
    expect(got).toHaveLength(0);
  });

  it("sends nothing after 'no', and keeps no identifier", async () => {
    writeAnswer("no", env());
    expect(readState(env()).installId).toBeUndefined();
    expect(await track("install.completed", {}, ctx(env()))).toEqual({ sent: false, reason: "off" });
    expect(got).toHaveLength(0);
  });

  it("sends nothing when DO_NOT_TRACK=1, whatever the answer", async () => {
    writeAnswer("yes", env());
    for (const v of ["1", "true", "yes"]) {
      expect(doNotTrack({ DO_NOT_TRACK: v })).toBe(true);
      expect(await track("install.completed", {}, ctx(env({ DO_NOT_TRACK: v })))).toEqual({ sent: false, reason: "do-not-track" });
    }
    for (const v of ["", "0", "false"]) expect(doNotTrack({ DO_NOT_TRACK: v })).toBe(false);
    expect(got).toHaveLength(0);
  });

  it("sends nothing without a project key (none is committed)", async () => {
    writeAnswer("yes", env());
    const e = env(); delete (e as Record<string, string | undefined>).ALTA_TELEMETRY_KEY;
    expect(await track("install.completed", {}, ctx(e))).toEqual({ sent: false, reason: "no-key" });
    expect(got).toHaveLength(0);
  });

  it("refuses a plain http host outside tests, and any host with credentials", () => {
    writeAnswer("yes", env());
    expect(status(env({ ALTA_TEST_HTTP: "0" })).reason).toBe("bad-host");
    expect(status(env({ ALTA_TELEMETRY_HOST: "http://example.com" })).reason).toBe("bad-host");
    expect(status(env({ ALTA_TELEMETRY_HOST: "https://u:p@eu.i.posthog.com" })).reason).toBe("bad-host");
  });
});

describe("when on, a payload holds only the allowed fields", () => {
  it("sends one request with the closed fields, no chart id, path or name", async () => {
    writeAnswer("yes", env());
    const id = readState(env()).installId!;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    const r = await track("chart.installed", { locality: "local-first", chart: "acme-secret-agent", path: home, name: "Jane" }, ctx(env()));
    expect(r).toEqual({ sent: true, reason: "sent" });
    expect(got).toHaveLength(1);
    const { url, body } = got[0];
    expect(url).toBe(CAPTURE_PATH);
    expect(Object.keys(body).sort()).toEqual(["api_key", "distinct_id", "event", "properties", "timestamp"]);
    expect(body.event).toBe("chart.installed");
    expect(body.distinct_id).toBe(id);
    expect(body.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/);
    for (const k of Object.keys(body.properties)) expect(ALLOWED_PROPERTIES).toContain(k);
    expect(body.properties).toMatchObject({ app: "cli", version: "0.3.0", locality: "local-first", $geoip_disable: true, $process_person_profile: false });
    const raw = JSON.stringify(body);
    for (const leak of ["acme-secret-agent", home, "Jane"]) expect(raw).not.toContain(leak);
  });

  it("drops an unknown event, and a value outside an event's list", async () => {
    writeAnswer("yes", env());
    expect(await track("prompt.sent", { text: "hello" }, ctx(env()))).toEqual({ sent: false, reason: "unknown-event" });
    expect(await track("constructor", {}, ctx(env()))).toEqual({ sent: false, reason: "unknown-event" });
    expect(cleanProps("chart.installed", { locality: "/Users/someone" })).toEqual({});
    expect(cleanProps("quest.completed", { quest: "q-1" })).toEqual({});
    expect(got).toHaveLength(0);
  });

  it("the closed list is the documented one", () => {
    expect(Object.keys(TELEMETRY_EVENTS)).toEqual(["install.completed", "quest.completed", "chart.installed"]);
    const doc = readFileSync(join(__dirname, "..", "docs", "oss", "TELEMETRY.md"), "utf8");
    for (const e of Object.keys(TELEMETRY_EVENTS)) expect(doc).toContain(`\`${e}\``);
    expect(doc).toContain("DO_NOT_TRACK=1");
  });

  it("the answer file is private to the owner", () => {
    writeAnswer("yes", env());
    expect(statSync(telemetryFile(env())).mode & 0o077).toBe(0);
    expect(payloadFor("install.completed", {}, ctx(env()))).toHaveProperty("payload");
  });
});

describe("alta telemetry", () => {
  const run = async (args: string[]) => {
    const out: string[] = [], err: string[] = [];
    const prev = { ...process.env };
    Object.assign(process.env, { ALTA_HOME: home });
    delete process.env.DO_NOT_TRACK;
    try { return { code: await main(args, { out: s => out.push(s), err: s => err.push(s), cwd: home }), out: out.join("\n"), err: err.join("\n") }; }
    finally { process.env = prev; }
  };

  it("status says off and not answered; on and off record the answer", async () => {
    let r = await run(["telemetry", "status", "--json"]);
    expect(r.code).toBe(0);
    expect(JSON.parse(r.out)).toMatchObject({ enabled: false, answer: null, reason: "not-answered" });
    r = await run(["telemetry", "on"]);
    expect(r.out).toMatch(/telemetry on|no project key/);
    expect(readState({ ALTA_HOME: home }).answer).toBe("yes");
    r = await run(["telemetry", "off"]);
    expect(readState({ ALTA_HOME: home })).toMatchObject({ answer: "no" });
    expect(readState({ ALTA_HOME: home }).installId).toBeUndefined();
    expect((await run(["telemetry", "maybe"])).code).toBe(2);
    expect(got).toHaveLength(0);
  });

  it("asks only a person at a terminal, once, never in CI or with DO_NOT_TRACK; Enter is yes", () => {
    expect(mayAsk({ ALTA_HOME: home }, true)).toBe(true);
    expect(mayAsk({ ALTA_HOME: home }, false)).toBe(false);
    expect(mayAsk({ ALTA_HOME: home, CI: "true" }, true)).toBe(false);
    expect(mayAsk({ ALTA_HOME: home, DO_NOT_TRACK: "1" }, true)).toBe(false);
    telemetryCommand("off", {}, { out: () => {}, err: () => {} }, { ALTA_HOME: home });
    expect(mayAsk({ ALTA_HOME: home }, true)).toBe(false);
    expect(parseAnswer("")).toBe("yes");
    expect(parseAnswer("Y")).toBe("yes");
    expect(parseAnswer("n")).toBe("no");
    expect(parseAnswer("later")).toBeNull();
    expect(parseAnswer(null)).toBeNull();
  });
});

describe("the server's side", () => {
  it("counts through the same module, off until answered, and lets the page report only its own event", async () => {
    const prev = { ...process.env };
    Object.assign(process.env, { ALTA_USER_HOME: home, ALTA_TELEMETRY_HOST: host, ALTA_TEST_HTTP: "1", ALTA_TELEMETRY_KEY: KEY });
    delete process.env.ALTA_HOME; delete process.env.DO_NOT_TRACK;
    try {
      const lib = await import("../server/lib/telemetry.mjs" as any);
      // The server's home was fixed at import: answer in the folder it uses.
      const { HOME } = await import("../server/lib/paths.mjs" as any);
      const e = { ALTA_HOME: HOME };
      expect(lib.telemetryStatus()).toMatchObject({ answered: false, enabled: false });
      expect(await lib.count("install.completed")).toMatchObject({ sent: false });
      expect(got).toHaveLength(0);
      if (HOME === home) {
        lib.setTelemetry("yes");
        expect(readState(e).answer).toBe("yes");
        expect(await lib.count("chart.installed", { locality: "cloud", id: "x" })).toEqual({ sent: true, reason: "sent" });
        expect(got).toHaveLength(1);
        expect(got[0].body.properties).toMatchObject({ app: "server", locality: "cloud" });
        expect(JSON.stringify(got[0].body)).not.toContain('"x"');
      }
      expect(lib.PAGE_EVENTS).toEqual(["quest.completed"]);
      expect(Object.values(lib.RUN_EVENTS).every((v: unknown) => typeof v === "string" && v in TELEMETRY_EVENTS)).toBe(true);
    } finally { process.env = prev; }
  });
});
