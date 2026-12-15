// The server's error journal (docs/standards/runs-routes-checks.md, "The error journal") and `alta diagnose`: every
// answer 500 and every failed run, one line each, with no secret, no request body, no query and no argument value.
// In a temporary home, with the fake programs.
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { diagnose, diagnoseLines, errorsFile, readErrors } from "../tools/cli/src/diagnose";

const home = mkdtempSync(join(tmpdir(), "alta-errors-"));
const SECRET = "sk-ant-api03-never-in-the-journal-0123456789";
Object.assign(process.env, sandboxEnv(home), { ALTA_TEST_API_KEY: "a-secret-of-the-environment-42" });
const { createErrorLog, setErrorLog, ERRORS_MAX_BYTES } = await import("../server/lib/errors.mjs" as any);
const { handler, fail, send, readBody } = await import("../server/http.mjs" as any);
const { setListenPort } = await import("../server/lib/mode.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);

const file = join(home, "logs", "errors.jsonl");
const lines = () => existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
setErrorLog(createErrorLog({ file, home }));

describe("the error journal", () => {
  it("filters secrets, the home folder and control characters; keeps where it broke", () => {
    const log = createErrorLog({ file: join(home, "unit.jsonl"), home });
    const e = new TypeError(`bad key ${SECRET} and a-secret-of-the-environment-42 in ${home}/x\u0007`);
    log.record("http", e, { method: "GET", route: "/api/x", status: 500 });
    log.record("run", "plain text", { executor: "agent.message", run: "r1", state: "failed" }, ["hidden-value"]);
    log.record("nope", e);
    const got = readFileSync(join(home, "unit.jsonl"), "utf8");
    expect(got).not.toContain(SECRET);
    expect(got).not.toContain("a-secret-of-the-environment-42");
    expect(got).not.toContain(home);
    const [a, b, ...rest] = got.trim().split("\n").map(l => JSON.parse(l));
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ kind: "http", method: "GET", route: "/api/x", status: 500, name: "TypeError", message: expect.stringContaining("[redacted]") });
    expect(a.message).toContain("~/x");
    expect(a.stack.length).toBeGreaterThan(0);
    expect(b).toMatchObject({ kind: "run", executor: "agent.message", run: "r1", state: "failed", name: "string", message: "plain text" });
    expect((statSync(join(home, "unit.jsonl")).mode & 0o777).toString(8)).toBe("600");
  });

  it("starts a new file past its size, keeping the one before", () => {
    const f = join(home, "big.jsonl");
    writeFileSync(f, "x".repeat(ERRORS_MAX_BYTES + 1));
    createErrorLog({ file: f }).record("process", new Error("after"));
    expect(statSync(join(home, "big.1.jsonl")).size).toBe(ERRORS_MAX_BYTES + 1);
    expect(JSON.parse(readFileSync(f, "utf8"))).toMatchObject({ kind: "process", message: "after" });
  });

  it("a demo writes nothing: it says the error", () => {
    const said: string[] = [];
    createErrorLog({ file: null, echo: (m: string) => said.push(m) }).record("http", new Error("demo boom"), { route: "/api/y" });
    expect(said).toEqual(["[alta] http error: /api/y demo boom"]);
  });
});

describe("every answer 500 of the server", () => {
  let server: Server, base = "";
  const routes = [
    { method: "GET", path: "/api/throws/:id", handler: () => { throw new Error(`broke ${SECRET}`); } },
    { method: "GET", path: "/api/fails", handler: (_q: unknown, res: unknown) => fail(res, new RangeError("caught by the route")) },
    { method: "GET", path: "/api/refuses", handler: (_q: unknown, res: unknown) => fail(res, Object.assign(new Error("no"), { status: 409 })) },
    { method: "GET", path: "/api/bare", handler: (_q: unknown, res: unknown) => send(res, 503, { error: "busy" }) },
    { method: "POST", path: "/api/body", handler: async (req: unknown) => { await readBody(req); throw new Error("after the body"); } },
  ];
  beforeAll(async () => {
    server = createServer(handler(routes));
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    const port = (server.address() as any).port;
    setListenPort(port);
    base = `http://127.0.0.1:${port}`;
  });
  afterAll(() => server.close());
  const get = (p: string) => fetch(base + p, { headers: { "x-alta-token": "test-token" } });

  it("is journaled once, with the route's pattern, never the address as typed, the query or the body", async () => {
    const before = lines().length;
    expect((await get("/api/throws/space-7?token=q-value-9")).status).toBe(500);
    expect((await get("/api/fails")).status).toBe(500);
    expect((await get("/api/refuses")).status).toBe(409);
    expect((await get("/api/bare")).status).toBe(503);
    const r = await fetch(base + "/api/body", { method: "POST", headers: { "x-alta-token": "test-token", origin: base, "content-type": "application/json" }, body: JSON.stringify({ text: "a private instruction" }) });
    expect(r.status).toBe(500);
    const got = lines().slice(before);
    expect(got).toHaveLength(4);
    expect(got[0]).toMatchObject({ kind: "http", method: "GET", route: "/api/throws/:id", status: 500, name: "Error", message: "broke [redacted]" });
    expect(got[0].stack.join("\n")).toContain("errors-journal.test");
    expect(got[1]).toMatchObject({ route: "/api/fails", status: 500, name: "RangeError", message: "caught by the route" });
    expect(got[2]).toMatchObject({ route: "/api/bare", status: 503, name: "none", message: "answered without an error" });
    expect(got[3]).toMatchObject({ method: "POST", route: "/api/body", message: "after the body" });
    const text = JSON.stringify(got);
    for (const s of [SECRET, "space-7", "q-value-9", "a private instruction", "test-token"]) expect(text).not.toContain(s);
  });
});

describe("every failed run of an executor", () => {
  it("is journaled with the executor and the run, never an argument", async () => {
    process.env.FAKE_OPENCLAW_FAIL = "agent";
    const before = lines().length;
    const e = createEngine({ caps: { ask: true }, host: { os: "macos", arch: "arm64", mode: "local", has: ["gui"] } });
    const r = await e.direct("agent.message", { agent: "main", text: "a private instruction" });
    delete process.env.FAKE_OPENCLAW_FAIL;
    expect(r.state).toBe("failed");
    const got = lines().slice(before);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ kind: "run", executor: "agent.message", run: r.id, state: "failed" });
    expect(JSON.stringify(got)).not.toContain("a private instruction");
  });
});

describe("alta diagnose", () => {
  it("reads the journal, newest first, and says where it broke", () => {
    const env = { ALTA_SAVE_DIR: join(home, "save") };
    expect(errorsFile(env)).toBe(join(home, "save", "logs", "errors.jsonl"));
    const out: string[] = [];
    expect(diagnose({}, { out: s => out.push(s), err: s => out.push(s) }, env)).toBe(0);
    expect(out.join("\n")).toContain("no error written yet");

    const { lines: all, skipped } = readErrors(file);
    expect(skipped).toBe(0);
    const text = diagnoseLines(file, all, { last: 2, now: Date.parse(all.at(-1)!.at) }).join("\n");
    expect(text).toContain(`error journal: ${file}`);
    expect(text).toMatch(/last 24 hours: \d+ \(server answers 500: \d+, failed runs: 1, server stops: 0\)/);
    expect(text).toContain("the last 2, newest first:");
    expect(text).toContain("run of agent.message");
    expect(text).not.toMatch(/\byou\b/i);
  });

  it("--json gives the whole lines; an unreadable line is skipped", () => {
    const dir = join(home, "save2");
    const f = join(dir, "logs", "errors.jsonl");
    createErrorLog({ file: f }).record("process", new Error("stopped"));
    writeFileSync(f, readFileSync(f, "utf8") + "not json\n");
    const out: string[] = [];
    diagnose({ json: true, last: 10 }, { out: s => out.push(s), err: s => out.push(s) }, { ALTA_SAVE_DIR: dir });
    const doc = JSON.parse(out[0]);
    expect(doc).toMatchObject({ schema: "alta.diagnose/0.1", total: 1, skipped: 1, errors: [{ kind: "process", message: "stopped" }] });
  });
});
