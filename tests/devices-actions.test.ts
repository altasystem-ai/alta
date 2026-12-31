// Actions from a paired device (alta-devices-0.1 §6): a key runs once, whatever the cuts; the review of a real run on the
// local engine read and answered from the devices' host. Temporary homes only.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";

const key = (c: string) => c.repeat(24);

describe("the ledger", () => {
  let mod: any;
  beforeAll(async () => { mod = await import("../server/devices/actions.mjs" as string); });
  const home = () => mkdtempSync(join(tmpdir(), "alta-act-"));

  it("acts once per key: again gives the same answer, after a restart too", async () => {
    const h = home(); let n = 0;
    const act = async () => ({ status: 200, body: { n: ++n } });
    const a = mod.actionLedger({ home: h });
    expect(await a.once("d-1", key("a"), { x: 1, y: 2 }, act)).toEqual({ status: 200, body: { n: 1 } });
    expect(await a.once("d-1", key("a"), { y: 2, x: 1 }, act)).toEqual({ status: 200, body: { n: 1 } });
    expect(await mod.actionLedger({ home: h }).once("d-1", key("a"), { x: 1, y: 2 }, act)).toEqual({ status: 200, body: { n: 1 } });
    expect((await a.once("d-1", key("a"), { x: 9 }, act)).body.reason).toBe("KeyReused");
    expect((await a.once("d-1", "short", {}, act)).status).toBe(400);
    expect(n).toBe(1);
    // Another device's key is its own.
    await a.once("d-2", key("a"), { x: 1, y: 2 }, act);
    expect(n).toBe(2);
  });

  it("two at the same time act once", async () => {
    const a = mod.actionLedger({ home: home() }); let n = 0;
    const act = () => new Promise(r => setTimeout(() => r({ status: 200, body: { n: ++n } }), 30));
    const all = await Promise.all([1, 2, 3].map(() => a.once("d-1", key("b"), {}, act)));
    expect(all).toEqual([1, 2, 3].map(() => ({ status: 200, body: { n: 1 } })));
  });

  it("stopped while it acted: to check, never tried again", async () => {
    const h = home(); let n = 0;
    void mod.actionLedger({ home: h }).once("d-1", key("c"), {}, () => { n++; return new Promise(() => {}); });
    await new Promise(r => setTimeout(r, 10));
    const again = await mod.actionLedger({ home: h }).once("d-1", key("c"), {}, async () => { n++; return { status: 200, body: {} }; });
    expect(again).toMatchObject({ status: 409, body: { reason: "ToCheck" } });
    expect(n).toBe(1);
  });
});

describe("a review, from a device", () => {
  const HOST = "mac.example.ts.net";
  let s: Running, home = "", token = "";
  const FLOW = {
    schema: "alta.flow/0.1", id: "short-post", version: "0.1.0", title: { en: "A post", fr: "Un post" },
    inputs: { subject: { kind: "text", label: { en: "Subject", fr: "Sujet" } }, picture: { kind: "text", required: false, label: { en: "With a picture", fr: "Avec une image" } } },
    steps: [
      { id: "draft", title: { en: "Draft", fr: "Rédiger" }, by: "script", run: "scripts/draft.mjs", reads: ["subject", "picture"], writes: ["post"], timeout: "1m" },
      { id: "review", title: { en: "Review", fr: "Relire" }, by: "human", ask: "review", after: ["draft"], reads: ["subject", "post"], verdict: { back: "draft", max: 3 }, timeout: "3d" },
    ],
    outputs: ["post"],
  };
  const DRAFT = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
writeFileSync(join(step.writes.post, "post.md"), "About " + step.inputs.subject);
if (step.inputs.picture) writeFileSync(join(step.writes.post, "p.png"), step.inputs.picture === "good" ? Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 1]) : Buffer.from([137, 80, 0, 1]));
console.log(JSON.stringify({ note: "draft" }));
`;
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) => new Promise<{ code: number; body: any }>((done, fail) => {
    const r = request({ host: "127.0.0.1", port: s.port, method, path, headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers } }, res => {
      let out = ""; res.on("data", c => { out += c; }); res.on("end", () => done({ code: res.statusCode!, body: JSON.parse(out) }));
    });
    r.on("error", fail); r.end(body === undefined ? undefined : JSON.stringify(body));
  });
  const page = (m: string, p: string, b?: unknown) => call(m, p, { "X-Alta-Token": "test-token", Origin: s.base }, b);
  const dev = (m: string, p: string, b?: unknown) => call(m, p, { Host: HOST, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, b);
  async function until<V>(f: () => Promise<V>, ok: (v: V) => boolean, ms = 10000) { for (const end = Date.now() + ms; ;) { const v = await f(); if (ok(v) || Date.now() > end) return v; await new Promise(r => setTimeout(r, 100)); } }
  const start = async (inputs: Record<string, string>) => {
    const r = await page("POST", "/api/flows/short-post/runs", { inputs });
    expect(r.code, JSON.stringify(r.body)).toBe(201);
    const id = `step:${r.body.run.id}:review`;
    await until(() => dev("GET", "/device/decisions"), q => q.body.open?.some((d: any) => d.id === id));
    return { run: r.body.run.id as string, id };
  };
  const item = (id: string) => dev("GET", `/device/decisions/item?id=${encodeURIComponent(id)}`);
  const answer = (k: string, input: unknown) => dev("POST", "/device/actions", { key: key(k), action: "decision.review", input });
  const step = async (run: string) => (await page("GET", `/api/flows/runs/${run}`)).body.run.steps.review;

  beforeAll(async () => {
    home = mkdtempSync(join(tmpdir(), "alta-act-"));
    const dir = join(home, "src/short-post");
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(join(dir, "flow.json"), JSON.stringify(FLOW));
    writeFileSync(join(dir, "scripts/draft.mjs"), DRAFT);
    const env = sandboxEnv(home, { ALTA_EVENTS_HOME: join(home, "events"), INNGEST_BASE_URL: "http://127.0.0.1:9" });
    const add = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), "add", dir], { env: { ...process.env, ...env }, encoding: "utf8" });
    expect(add.status, add.stderr).toBe(0);
    s = await launchServer(["--allow-flows", "--device-origin", `https://${HOST}`], { env, home });
    const d = await page("GET", "/api/flows/short-post/digests");
    expect((await page("POST", "/api/flows/short-post/approve", { files: d.body.files })).code).toBe(200);
    const { code } = (await page("POST", "/api/devices/pairings", {})).body;
    token = (await dev("POST", "/device/pair", { code, name: "Phone", platform: "android" })).body.token;
  }, 30000);
  afterAll(async () => { await s?.stop(); rmSync(home, { recursive: true, force: true }); });

  it("shows what is reviewed, takes the yes once, and records it as the owner's", async () => {
    const { run, id } = await start({ subject: "rain" });
    const v = await item(id);
    expect(v.body).toMatchObject({ whole: true, shows: [{ name: "subject", text: "rain" }, { name: "post", path: "work/post/post.md", text: "About rain" }] });
    const yes = { id, decision: "yes", seen: v.body.seen };
    const one = await answer("d", yes);
    expect(one).toEqual({ code: 200, body: { ok: true, id, decision: "yes" } });
    expect(await answer("d", yes)).toEqual(one);
    expect((await answer("e", yes)).body.reason).toBe("NotOpen");
    expect(await until(() => step(run), x => x.state === "done")).toMatchObject({ verdict: "yes", by: "owner" });
  }, 20000);

  it("refuses a yes to files that changed, and to what the device cannot show; a no is taken", async () => {
    const a = await start({ subject: "wind" });
    const { seen } = (await item(a.id)).body;
    const flows = (readdirSync(home, { recursive: true }) as string[]).find(p => p.includes(a.run) && p.endsWith("work/post/post.md"))!;
    writeFileSync(join(home, flows), "Something else");
    expect((await answer("f", { id: a.id, decision: "yes", seen })).body.reason).toBe("Changed");

    const b = await start({ subject: "sun", picture: "yes" });
    const v = (await item(b.id)).body;
    expect(v.whole).toBe(false);
    expect((await answer("g", { id: b.id, decision: "yes", seen: v.seen })).body.reason).toBe("Unseen");
    expect((await answer("h", { id: b.id, decision: "no", comment: "No picture", seen: v.seen })).code).toBe(200);
  }, 30000);

  it("gives a picture by its bytes, only the one shown, and takes a yes to it", async () => {
    const { id } = await start({ subject: "snow", picture: "good" });
    const v = (await item(id)).body;
    expect(v).toMatchObject({ whole: true, unlock: "open" });
    const path = "work/post/p.png";
    expect(v.shows.find((x: any) => x.path === path)).toMatchObject({ binary: true, image: "image/png" });
    const get = (p: string, seen = v.seen) => new Promise<{ code: number; type?: string; size: number }>((done, fail) => {
      const r = request({ host: "127.0.0.1", port: s.port, path: `/device/decisions/picture?${new URLSearchParams({ id, path: p, seen })}`, headers: { Host: HOST, Authorization: `Bearer ${token}` } }, res => {
        let size = 0; res.on("data", c => { size += c.length; }); res.on("end", () => done({ code: res.statusCode!, type: res.headers["content-type"], size }));
      });
      r.on("error", fail); r.end();
    });
    expect(await get(path)).toEqual({ code: 200, type: "image/png", size: 10 });
    expect((await get("work/post/post.md")).code).toBe(404);
    expect((await get("../run.json")).code).toBe(404);
    expect((await get(path, "old")).code).toBe(409);
    expect((await answer("k", { id, decision: "yes", seen: v.seen })).code).toBe(200);
  }, 20000);

  it("asks for the owner again when the run then sends, spends, or does not say", async () => {
    const { unlockFor } = await import("../server/devices/decisions.mjs" as string);
    const after = (s: object, between: object[] = []) => unlockFor({ steps: [{ id: "review", by: "human", ask: "review" }, ...between, { id: "next", by: "script", after: ["review"], ...s }] }, "review");
    expect(after({})).toBe("open");
    expect(after({ service: "crm" })).toBe("each");
    expect(after({ spends: "service" })).toBe("each");
    expect(after({ by: "agent" })).toBe("each");
    expect(after({ by: "agent", tools: ["channel.send"] })).toBe("each");
    expect(after({ by: "agent", tools: [] })).toBe("open");
  });

  it("only the closed list, only with a device's token", async () => {
    expect((await dev("POST", "/device/actions", { key: key("i"), action: "setup.base", input: {} })).code).toBe(400);
    expect((await dev("POST", "/device/actions", { key: key("i"), action: "constructor", input: {} })).code).toBe(400);
    expect((await item("todo:machine/x:y")).code).toBe(404);
    const was = token; token = "";
    expect((await dev("GET", "/device/decisions")).code).toBe(401);
    expect((await dev("POST", "/device/actions", { key: key("j"), action: "decision.review", input: {} })).code).toBe(401);
    token = was;
  });
});
