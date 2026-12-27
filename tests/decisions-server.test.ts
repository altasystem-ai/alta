// The owner's queue of decisions on the server (server/decisions/, server/routes/decisions.mjs; alta-decisions-0.1):
// a sandboxed server with --allow-flows and a temporary home holding a flow of ideas, a pick, drafts and an agreeable
// review, all by scripts. The queue is built from the runs, a pick is answered through the flows API, a standing
// agreement answers the review within its limit, then the item is asked again; the budget is written in [notify]; the
// demo serves its own queue and refuses every action. The pure rules are tested in decisions.test.ts and agreements.test.ts.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, startServer, type Running } from "./helpers/server";
import { main, EXIT } from "../tools/cli/src/world/cli";

const T = { "X-Alta-Token": "test-token" };
const PAGE = { "Sec-Fetch-Site": "same-origin" };
let srv: Running;
let home = "";
let flowDir = "";

async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}, base = srv.base) {
  const h: Record<string, string> = { ...T, ...headers };
  if (method !== "GET") { h.Origin ??= base; h["Content-Type"] ??= "application/json"; }
  const r = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const get = (p: string) => call("GET", p);
async function until<V>(f: () => Promise<V>, ok: (v: V) => boolean, ms = 10000): Promise<V> {
  const end = Date.now() + ms;
  for (;;) { const v = await f(); if (ok(v) || Date.now() > end) return v; await new Promise(r => setTimeout(r, 150)); }
}
const queue = () => get("/api/decisions");
const openItem = (id: string) => until(queue, q => q.body?.open?.some((d: any) => d.id === id));
const closedItem = (id: string) => until(queue, q => q.body?.closed?.some((c: any) => c.id === id));
const journal = () => existsSync(join(home, ".local/state/alta/decisions/journal.jsonl")) ? readFileSync(join(home, ".local/state/alta/decisions/journal.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)) : [];

const FLOW = {
  schema: "alta.flow/0.1", id: "weekly-posts", version: "0.1.0", chart: "social-posts",
  title: { en: "Posts of the week", fr: "Les posts de la semaine" },
  inputs: { bad: { kind: "text", required: false, label: { en: "Write a broken list", fr: "Écrire une liste cassée" } } },
  steps: [
    { id: "ideas", title: { en: "Propose ideas", fr: "Proposer des idées" }, by: "script", run: "scripts/ideas.mjs", reads: ["bad"], writes: ["ideas"], timeout: "1m" },
    { id: "choose", title: { en: "Choose the ideas", fr: "Choisir les idées" }, by: "human", ask: "pick", items: "ideas", pick: { min: 1, max: 2 }, after: ["ideas"], writes: ["kept"], timeout: "3d" },
    { id: "drafts", title: { en: "Draft the posts", fr: "Rédiger les posts" }, by: "script", run: "scripts/drafts.mjs", after: ["choose"], reads: ["kept"], writes: ["posts"], timeout: "1m" },
    { id: "review", title: { en: "Review the drafts", fr: "Relire les brouillons" }, by: "human", ask: "review", agreeable: true, after: ["drafts"], reads: ["posts"], verdict: { back: "drafts", max: 3 }, timeout: "3d" },
  ],
  outputs: ["posts"],
};
const IDEAS = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
const items = step.inputs.bad ? [{ id: "Not An Id", title: "x" }] : [{ id: "idea-1", title: "Spring collection", file: "idea-1.md" }, { id: "idea-2", title: "Linen shirt" }, { id: "idea-3", title: "Behind the scenes" }];
writeFileSync(join(step.writes.ideas, "idea-1.md"), "one\\n");
writeFileSync(join(step.writes.ideas, "items.json"), JSON.stringify({ items }));
console.log(JSON.stringify({ note: "ideas" }));
`;
const DRAFTS = `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const step = JSON.parse(readFileSync(0, "utf8"));
const kept = JSON.parse(readFileSync(join(step.reads.kept, "picked.json"), "utf8"));
writeFileSync(join(step.writes.posts, "posts-" + Date.now() + ".md"), kept.picked.map(x => x.title).join("\\n"));
console.log(JSON.stringify({ note: kept.picked.length + " drafts" }));
`;

async function startRun(inputs: Record<string, string> = {}) {
  const r = await call("POST", "/api/flows/weekly-posts/runs", { inputs, title: "Week 51" });
  expect(r.status).toBe(201);
  return r.body.run.id as string;
}

beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-decisions-"));
  flowDir = join(home, "src/weekly-posts");
  mkdirSync(join(flowDir, "scripts"), { recursive: true });
  writeFileSync(join(flowDir, "flow.json"), JSON.stringify(FLOW, null, 2));
  writeFileSync(join(flowDir, "scripts/ideas.mjs"), IDEAS);
  writeFileSync(join(flowDir, "scripts/drafts.mjs"), DRAFTS);
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/system.toml"), 'target = "m-test01"\n');
  const env = sandboxEnv(home, { ALTA_EVENTS_HOME: join(home, "events"), INNGEST_BASE_URL: "http://127.0.0.1:9" });
  const add = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), "add", flowDir], { env: { ...process.env, ...env }, encoding: "utf8" });
  expect(add.status, add.stderr).toBe(0);
  srv = await launchServer(["--allow-flows"], { env, home });
  const d = await get("/api/flows/weekly-posts/digests");
  expect((await call("POST", "/api/flows/weekly-posts/approve", { files: d.body.files })).status).toBe(200);
}, 30000);
afterAll(async () => { await srv?.stop(); rmSync(home, { recursive: true, force: true }); });

describe("the queue", () => {
  it("is built at the server's start, empty, mode 600, with the machine's name and the budget's defaults", async () => {
    const q = await until(queue, v => v.status === 200);
    expect(q.body).toMatchObject({ format: "alta.decisions/0.1", target: "m-test01", open: [], closed: [], notify: { perDay: 4, quiet: "21:00-08:00", gap: "2h", used: 0 } });
    expect(statSync(join(home, ".local/state/alta/decisions.json")).mode & 0o777).toBe(0o600);
    expect((await get("/api/decisions?space=Not_A_Space")).status).toBe(400);
  });

  let run = "";
  it("holds a pick with its count, never its items; the flows API shows the count too", async () => {
    run = await startRun();
    const q = await openItem(`step:${run}:choose`);
    const d = q.body.open.find((x: any) => x.id === `step:${run}:choose`);
    expect(d).toMatchObject({ kind: "step", chart: "social-posts", ask: "pick", count: 3, subject: "Week 51", reminded: 0, ref: { run, flow: "weekly-posts", key: "choose" } });
    expect(JSON.stringify(q.body)).not.toContain("Spring collection");
    const rows = (await get("/api/flows")).body.asking;
    expect(rows.find((r: any) => r.key === "choose")).toMatchObject({ run, ask: "pick", count: 3 });
    const ev = readFileSync(join(home, "events/events.jsonl"), "utf8");
    expect(ev).toContain(`"name":"decision.opened"`);
    expect(ev).toContain(`"decision":"step:${run}:choose"`);
  });

  it("carries waiting { total, spaces } in both forms, all spaces and one space, as the standard says (alta-decisions-0.1 §1)", async () => {
    const all = await queue();
    expect(all.status).toBe(200);
    const open = all.body.open.filter((d: any) => !d.later);
    expect(all.body.waiting).toEqual({ total: open.length, spaces: {} });
    expect(all.body.waiting.total).toBeGreaterThan(0);
    const one = await get("/api/decisions?space=studio");
    expect(one.status).toBe(200);
    expect(one.body).toMatchObject({ open: [], waiting: { total: 0, spaces: {} } });
  });

  it("never serves a file that fails the standard: a queue written without waiting (an earlier version) is built again", async () => {
    const file = join(home, ".local/state/alta/decisions.json");
    const old = JSON.parse(readFileSync(file, "utf8"));
    delete old.waiting;
    writeFileSync(file, JSON.stringify(old));
    for (const path of ["/api/decisions", "/api/decisions?space=studio"]) {
      const r = await get(path);
      expect(r.status, path).toBe(200);
      expect(r.body.waiting, path).toBeDefined();
    }
    expect(JSON.parse(readFileSync(file, "utf8")).waiting).toEqual((await queue()).body.waiting);
  });

  it("says what a pick offers, as the engine reads it: its items, their folder, its bounds; 404 for an instance that is not a pick", async () => {
    const v = await get(`/api/flows/runs/${run}/pick?key=choose`);
    expect(v).toMatchObject({ status: 200, body: {
      key: "choose", folder: "work/ideas", min: 1, max: 2, verdict: false,
      items: [{ id: "idea-1", title: "Spring collection", file: "idea-1.md" }, { id: "idea-2", title: "Linen shirt" }, { id: "idea-3", title: "Behind the scenes" }],
    } });
    // An item's file is read with the run's file view, under the folder given.
    expect((await get(`/api/flows/runs/${run}/file?path=${encodeURIComponent(`${v.body.folder}/idea-1.md`)}`)).body.text).toBe("one\n");
    expect((await get(`/api/flows/runs/${run}/pick?key=ideas`)).status).toBe(404);
    expect((await get(`/api/flows/runs/${run}/pick?key=nothing`)).status).toBe(404);
    expect((await get(`/api/flows/runs/${run}/pick`)).status).toBe(404);
  });

  it("refuses a pick out of its bounds, then keeps a subset: picked.json, by owner, closed as picked", async () => {
    const answer = (body: unknown) => call("POST", `/api/flows/runs/${run}/answer`, body, PAGE);
    expect((await answer({ key: "choose", picked: ["idea-9"] })).body.problems[0]).toMatch(/idea-9 is not one of the items/);
    expect((await answer({ key: "choose", picked: ["idea-1", "idea-2", "idea-3"] })).status).toBe(400);
    expect((await answer({ key: "choose", picked: ["idea-1", "idea-1"] })).status).toBe(400);
    const ok = await answer({ key: "choose", picked: ["idea-3", "idea-1"], comment: "these two" });
    expect(ok.status).toBe(200);
    const picked = JSON.parse(readFileSync(join(home, ".local/state/alta/flows/runs", run, "work/kept/picked.json"), "utf8"));
    expect(picked).toEqual({ picked: [{ id: "idea-1", title: "Spring collection", file: "idea-1.md" }, { id: "idea-3", title: "Behind the scenes" }], left: ["idea-2"], comment: "these two" });
    const q = await closedItem(`step:${run}:choose`);
    expect(q.body.closed.find((c: any) => c.id === `step:${run}:choose`)).toMatchObject({ outcome: "picked", by: "owner" });
    const detail = (await get(`/api/flows/runs/${run}`)).body.run;
    expect(detail.steps.choose).toMatchObject({ state: "done", by: "owner", note: { en: "2 of 3 kept", fr: "2 sur 3 gardés" }, picked: 2 });
    const ev = readFileSync(join(home, "events/events.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(ev.find((e: any) => e.name === "person.answered" && e.data.step === "choose")?.data.picked).toBe(2);
    expect(ev.find((e: any) => e.name === "decision.closed" && e.data.decision === `step:${run}:choose`)?.data).toMatchObject({ outcome: "picked", by: "owner", picked: 2 });
  });

  it("fails the step that wrote a malformed items.json: the owner is never asked to choose among nothing", async () => {
    const bad = await startRun({ bad: "yes" });
    const d = await until(() => get(`/api/flows/runs/${bad}`), v => v.body?.run?.state === "failed");
    expect(d.body.run.steps.ideas.error).toMatchObject({ en: "ideas wrote no valid items.json under ideas" });
    expect((await queue()).body.open.some((x: any) => x.id === `step:${bad}:choose`)).toBe(false);
  });

  it("puts an open item aside, 7 days at most; 404 for an item not open", async () => {
    await openItem(`step:${run}:review`);
    const until7 = new Date(Date.now() + 2 * 86_400_000).toISOString();
    expect((await call("POST", "/api/decisions/later", { id: `step:${run}:review`, until: until7 })).status).toBe(200);
    expect((await queue()).body.open.find((x: any) => x.id === `step:${run}:review`).later).toBe(until7);
    expect((await call("POST", "/api/decisions/later", { id: `step:${run}:review`, until: new Date(Date.now() + 9 * 86_400_000).toISOString() })).status).toBe(400);
    expect((await call("POST", "/api/decisions/later", { id: "step:nothing-here:review", until: until7 })).status).toBe(404);
  });

  it("answers 400, never a 500, to a body that is not an object", async () => {
    for (const body of [null, [], 7, "later"]) expect((await call("POST", "/api/decisions/later", body)).status).toBe(400);
  });

  it("writes [notify] and nothing else of system.toml; refuses a budget out of bounds", async () => {
    expect((await call("POST", "/api/decisions/notify", { perDay: 13 })).status).toBe(400);
    const before = readFileSync(join(home, ".config/alta/system.toml"), "utf8");
    const r = await call("POST", "/api/decisions/notify", { perDay: 2, quiet: "22:00-07:00" });
    expect(r.status).toBe(200);
    expect(r.body.notify).toEqual({ perDay: 2, quiet: "22:00-07:00", gap: "2h" });
    expect(readFileSync(join(home, ".config/alta/system.toml"), "utf8")).toBe(`${before}\n[notify]\nper_day = 2\nquiet = "22:00-07:00"\n`);
    const q = await until(queue, v => v.body?.notify?.perDay === 2);
    expect(q.body.notify).toMatchObject({ perDay: 2, quiet: "22:00-07:00" });
  });
});

describe("standing agreements", () => {
  let first = "";
  it("offers the flow's digest; a give needs the capability's route, the digest shown and limits", async () => {
    first = (await get("/api/flows/runs")).body.runs.find((r: any) => r.state === "asking").id;
    const offer = await get("/api/agreements/offer?chart=social-posts&flow=weekly-posts&step=review");
    expect(offer.body.problems).toEqual([]);
    expect(offer.body.digest).toMatch(/^[0-9a-f]{64}$/);
    // The pick is never agreeable.
    expect((await get("/api/agreements/offer?chart=social-posts&flow=weekly-posts&step=choose")).body.problems.join(" ")).toMatch(/only a review marked agreeable/);
    const base = { chart: "social-posts", flow: "weekly-posts", step: "review", limits: { uses: 1, per: "7d" }, until: new Date(Date.now() + 30 * 86_400_000).toISOString() };
    const changed = await call("POST", "/api/agreements/give", { ...base, digest: "0".repeat(64) });
    expect(changed).toMatchObject({ status: 409, body: { error: "changed", digest: offer.body.digest } });
    expect((await call("POST", "/api/agreements/give", { ...base, digest: offer.body.digest, answer: "no" })).status).toBe(400);
    expect((await call("POST", "/api/agreements/give", { ...base, until: new Date(Date.now() + 120 * 86_400_000).toISOString(), digest: offer.body.digest })).status).toBe(400);
    const given = await call("POST", "/api/agreements/give", { ...base, digest: offer.body.digest });
    expect(given.status).toBe(200);
    expect(given.body.agreement).toMatchObject({ id: expect.stringMatching(/^a_[a-z0-9]{8}$/), answer: "yes", givenAt: expect.any(String) });
    expect(statSync(join(home, ".config/alta/agreements.json")).mode & 0o777).toBe(0o600);
  });

  it("answers the review yes as the owner would, by agreement, once; the next is asked as usual", async () => {
    const q = await closedItem(`step:${first}:review`);
    const c = q.body.closed.find((x: any) => x.id === `step:${first}:review`);
    expect(c).toMatchObject({ outcome: "yes", by: "agreement", agreement: expect.stringMatching(/^a_/) });
    const done = await until(() => get(`/api/flows/runs/${first}`), v => v.body?.run?.state === "done");
    expect(done.body.run.steps.review).toMatchObject({ state: "done", verdict: "yes", by: "agreement" });
    const list = (await get("/api/agreements")).body;
    expect(list.agreements[0]).toMatchObject({ used: 1 });
    expect(journal().map(l => l.result)).toEqual(["given", "used"]);

    // A second run: the agreement answered once in 7 days, so the review is asked, and the journal says so once.
    const second = await startRun();
    await openItem(`step:${second}:choose`);
    expect((await call("POST", `/api/flows/runs/${second}/answer`, { key: "choose", picked: ["idea-2"] })).status).toBe(200);
    await openItem(`step:${second}:review`);
    await until(async () => journal(), l => l.some(x => x.result === "over"));
    await new Promise(r => setTimeout(r, 1500));
    expect((await queue()).body.open.some((x: any) => x.id === `step:${second}:review`)).toBe(true);
    expect(journal().filter(l => l.result === "over")).toHaveLength(1);
    // Answered from another program than a page: the command line.
    expect((await call("POST", `/api/flows/runs/${second}/answer`, { key: "review", decision: "yes" })).status).toBe(200);
    const closed = await closedItem(`step:${second}:review`);
    expect(closed.body.closed.find((x: any) => x.id === `step:${second}:review`)).toMatchObject({ outcome: "yes", by: "cli" });
  }, 30000);

  it("pauses, resumes and takes one back; nothing it answered is undone", async () => {
    expect((await call("POST", "/api/agreements/pause")).body).toEqual({ paused: true });
    expect((await get("/api/agreements")).body.paused).toBe(true);
    expect((await call("POST", "/api/agreements/resume")).body).toEqual({ paused: false });
    const id = (await get("/api/agreements")).body.agreements[0].id;
    expect((await call("POST", "/api/agreements/revoke", { id })).status).toBe(200);
    expect((await call("POST", "/api/agreements/revoke", { id })).status).toBe(404);
    expect((await get("/api/agreements")).body.agreements).toEqual([]);
    expect(journal().at(-1)).toMatchObject({ result: "revoked", agreement: id, chart: "social-posts", flow: "weekly-posts", step: "review" });
    expect(Object.keys(journal().at(-1)).sort()).toEqual(["agreement", "at", "chart", "flow", "result", "step", "verb"]);
  });

  it("refuses to write over a broken agreements file, and uses none of it", async () => {
    writeFileSync(join(home, ".config/alta/agreements.json"), JSON.stringify({ schema: "alta.agreements/0.1", paused: false, agreements: [{ id: "x" }] }), { mode: 0o600 });
    const r = await call("POST", "/api/agreements/pause");
    expect(r.status).toBe(409);
    expect((await get("/api/agreements")).body.problems.length).toBeGreaterThan(0);
    rmSync(join(home, ".config/alta/agreements.json"));
  });
});

describe("alta decisions and alta agreements", () => {
  const token = process.env.ALTA_TOKEN;
  beforeAll(() => { process.env.ALTA_TOKEN = "test-token"; });
  afterAll(() => { if (token === undefined) delete process.env.ALTA_TOKEN; else process.env.ALTA_TOKEN = token; });
  async function alta(...argv: string[]) {
    const out: string[] = [], err: string[] = [];
    const code = await main([...argv, "--server", srv.base], { out: x => out.push(x), err: x => err.push(x), cwd: home });
    return { code, out: out.join("\n"), err: err.join("\n") };
  }

  it("shows the queue as the server wrote it, and its budget", async () => {
    const r = await alta("decisions");
    expect(r.code).toBe(EXIT.ok);
    expect(r.out).toMatch(/^(\d+ waiting|nothing waiting)/);
    expect(r.out).toMatch(/closed in the last 7 days: \d+/);
    expect(r.out).toContain("messages outside the apps: 2 a day at most");
    expect(JSON.parse((await alta("decisions", "--json")).out).format).toBe("alta.decisions/0.1");
    expect((await alta("decisions", "notify", "--interval", "30m")).out).toMatch(/^written in ~\/\.config\/alta\/system\.toml \[notify\]/);
    expect((await alta("decisions", "later", "x", "9d")).code).toBe(EXIT.usage);
  });

  it("gives an agreement with the digest the server reads now, lists it, takes it back", async () => {
    const g = await alta("agreements", "give", "machine/social-posts", "weekly-posts", "review", "--uses", "2", "--per", "7d", "--until", new Date(Date.now() + 20 * 86_400_000).toISOString().slice(0, 10));
    expect(g.err).toBe("");
    const id = /given: (a_[a-z0-9]+)/.exec(g.out)![1];
    expect((await alta("agreements", "list")).out).toMatch(new RegExp(`^${id}  machine/social-posts weekly-posts review  \\d of 2 in the last 7d`, "m"));
    const pick = await alta("agreements", "give", "machine/social-posts", "weekly-posts", "choose", "--uses", "2", "--per", "7d", "--until", "2027-01-01");
    expect(pick.code).toBe(1);
    expect((await alta("agreements", "revoke", id)).out).toContain(`taken back: ${id}`);
  });
});

describe("the budget's file and the digest (server/decisions/notify.mjs)", () => {
  it("reads and writes [notify] only, keeping the rest of system.toml", async () => {
    const { parseNotify, withNotify } = await import("../server/decisions/notify.mjs" as any);
    const text = 'target = "m-1"\n\n[notify]\nper_day = 3 # a day\ngap = "30m"\n\n[other]\nx = 1\n';
    expect(parseNotify(text)).toEqual({ settings: { perDay: 3, gap: "30m" }, problems: [] });
    expect(parseNotify('[notify]\nper_day = 40\n').problems).toEqual(["perDay: 0 to 12"]);
    expect(withNotify(text, { gap: "1h", quiet: "20:00-07:00" })).toBe('target = "m-1"\n\n[notify]\nper_day = 3 # a day\ngap = "1h"\nquiet = "20:00-07:00"\n\n[other]\nx = 1\n');
    expect(withNotify("", { perDay: 0 })).toBe("[notify]\nper_day = 0\n");
  });

  it("sends one digest of counts and spaces' titles when due, counts the reminders, then waits for the gap", async () => {
    const h = mkdtempSync(join(tmpdir(), "alta-notify-"));
    try {
      mkdirSync(join(h, ".config/alta"), { recursive: true });
      writeFileSync(join(h, ".config/alta/spaces.json"), JSON.stringify({ spaces: [{ id: "acme", title: "Acme" }, { id: "studio", title: "Studio" }] }));
      const { maybeTell, N } = await import("../server/decisions/notify.mjs" as any);
      const item = (id: string, space: string, since: string) => ({ id, kind: "block", space, title: { en: "Brand voice" }, ask: "confirm", since, reminded: 0, ref: { space, block: id.split(":")[2] } });
      const q = { format: "alta.decisions/0.1", at: "2026-12-14T10:00:00Z", target: "m-1", closed: [], notify: { perDay: 4, quiet: "21:00-08:00", gap: "2h", used: 0 },
        open: [item("block:acme:voice", "acme", "2026-12-13T09:00:00Z"), item("block:acme:offer", "acme", "2026-12-14T09:00:00Z"), item("block:studio:voice", "studio", "2026-12-14T09:30:00Z")] };
      const said: string[] = [];
      const send = (t: string) => { said.push(t); return { ok: true }; };
      const settings = N.notifySettings({});
      const a = maybeTell(q, { now: "2026-12-14T10:00:00Z", send, tz: "UTC", settings, home: h });
      expect(said).toEqual(["3 decisions are waiting: 2 for Acme, 1 for Studio.\nWaiting for 1 day: Confirm (Acme)."]);
      expect(a.open[0].reminded).toBe(1);
      expect(a.notify).toMatchObject({ used: 1 });
      const b = maybeTell({ ...a, open: [...a.open, item("block:acme:prices", "acme", "2026-12-14T10:10:00Z")] }, { now: "2026-12-14T10:15:00Z", send, tz: "UTC", settings, home: h });
      expect(said).toHaveLength(1);
      expect(b.notify.next).toBe("2026-12-14T12:00:00.000Z");
      // No channel: nothing leaves, nothing is counted.
      const c = maybeTell(q, { now: "2026-12-14T13:00:00Z", send: null, tz: "UTC", settings, home: h });
      expect(c.open[0].reminded).toBe(0);
    } finally { rmSync(h, { recursive: true, force: true }); }
  });
});

describe("an answer its engine has not taken yet", () => {
  it("is kept, counted as held, and asked of nobody again; the run asks again only at the step's next attempt", async () => {
    const run = await startRun(), file = join(home, ".local/state/alta/flows/ledger", run, "run.json"), id = `step:${run}:choose`;
    await openItem(id);
    // The run as the engine that is stopped left it (INNGEST_BASE_URL answers nothing here).
    const kept = JSON.parse(readFileSync(file, "utf8"));
    writeFileSync(file, JSON.stringify({ ...kept, engine: "inngest" }));
    const r = await call("POST", `/api/flows/runs/${run}/answer`, { key: "choose", picked: ["idea-2"] }, PAGE);
    expect(r).toMatchObject({ status: 200, body: { run: { state: "asking", asking: 0, held: 1 } } });
    const q = await closedItem(id);
    expect(q.body.closed.find((c: any) => c.id === id)).toMatchObject({ outcome: "picked", by: "owner" });
    expect(q.body.open.some((d: any) => d.id === id)).toBe(false);
    const flows = (await get("/api/flows")).body;
    expect(flows.asking.some((a: any) => a.run === run)).toBe(false);
    expect((await get(`/api/flows/runs/${run}`)).body.summary).toMatchObject({ asking: 0, held: 1 });
    // The step asks again (another attempt): the answer given to the attempt before holds nothing.
    writeFileSync(file, JSON.stringify({ ...kept, engine: "inngest", steps: { ...kept.steps, choose: { ...kept.steps.choose, attempt: kept.steps.choose.attempt + 1 } } }));
    const again = (await get(`/api/flows/runs/${run}`)).body.summary;
    expect(again.asking).toBe(1);
    expect(again.held).toBeUndefined();
    // A step that failed and begins again later: why is in the summary, until the run ends.
    const wait = { ...kept, engine: "inngest", state: "running", steps: { ...kept.steps, choose: { ...kept.steps.choose, state: "waiting", tries: 1, error: "The brain does not answer." } } };
    writeFileSync(file, JSON.stringify(wait));
    expect((await get(`/api/flows/runs/${run}`)).body.summary).toMatchObject({ state: "running", again: "The brain does not answer." });
    writeFileSync(file, JSON.stringify({ ...wait, state: "cancelled", endedAt: kept.startedAt }));
    expect((await get(`/api/flows/runs/${run}`)).body.summary.again).toBeUndefined();
  });
});

describe("the demo", () => {
  let demo: Running;
  beforeAll(async () => { demo = await startServer(); }, 20000);
  afterAll(() => demo?.stop());
  it("serves its own queue, filtered by space, and refuses every action", async () => {
    const q = await call("GET", "/api/decisions", undefined, {}, demo.base);
    expect(q.status).toBe(200);
    expect(q.body.format).toBe("alta.decisions/0.1");
    const bakery = await call("GET", "/api/decisions?space=bakery", undefined, {}, demo.base);
    expect(bakery.body.open.length).toBeGreaterThan(0);
    expect(bakery.body.open.every((d: any) => d.space === "bakery")).toBe(true);
    // What waits, as the server counts it: the item put aside is not counted.
    expect(q.body.waiting).toEqual({ total: 3, spaces: { bakery: 2 } });
    expect(bakery.body.waiting).toEqual({ total: 2, spaces: { bakery: 2 } });
    for (const p of ["/api/decisions/later", "/api/decisions/notify", "/api/agreements/revoke", "/api/agreements/pause"])
      expect((await call("POST", p, {}, {}, demo.base)).status, p).toBe(403);
  });
});
