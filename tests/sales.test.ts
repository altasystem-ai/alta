// The chart sales (modules/sales): the sales member of a space, Milo. Its lint, its flows, its install plan, the
// contract it holds with the lead, the guard rails held outside the agent's words, and its scripts run as the engine
// runs them: the search against a fake OpenStreetMap, the check of the addresses and of the follow-ups due from the
// runs before, the sending against a fake mail server on this machine, and the replies read through a fake
// alta-google. Everything in a temporary home; no network, no real mailbox.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";
import { errorOf } from "./helpers/said-en";

const HOME = mkdtempSync(join(tmpdir(), "alta-sales-"));
Object.assign(process.env, sandboxEnv(HOME));

const { chartProblems } = await import("../core/charts/chart");
await import("../core/os/extension");
const { installPlan } = await import("../core/charts/plan");
const { riskOf } = await import("../core/charts/risk");
const { checkFlow } = await import("../core/flows/flow");
const { itemsProblems } = await import("../core/flows/pick");
const { readChartFolder } = await import("../packages/sdk/src/node");

const ROOT = join(import.meta.dirname, "..");
const MODULE = join(ROOT, "modules/sales");
const chart = () => chartAt(join(MODULE, "chart.json"));
const flowOf = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8"));
const FLOWS = ["outreach", "replies", "sales-week"];
const LEAD = { blocks: ["offer", "audience", "positioning", "goals", "voice", "material"], report: "chart.team-lead.report.requested" };

describe("the chart passes alta lint --strict", () => {
  it("no error and no warning, with its files", () => {
    const problems = chartProblems(chart(), { files: readChartFolder(MODULE), folder: "sales" } as never);
    expect(problems.map(p => `${p.level ?? "error"} ${p.rule} ${p.field}: ${p.msg}`)).toEqual([]);
  });
  it("every flow passes, with its files and the chart's agent", () => {
    for (const id of FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      const flow = flowOf(id);
      expect(flow.chart, id).toBe("sales");
      expect(checkFlow(flow, { files, agents: ["sales"] }), id).toEqual([]);
    }
  });
  it("each flow carries the same lib.mjs", () => {
    const a = readFileSync(join(MODULE, "flows/outreach/scripts/lib.mjs"), "utf8");
    expect(readFileSync(join(MODULE, "flows/replies/scripts/lib.mjs"), "utf8")).toBe(a);
  });
});

describe("the contract with the lead", () => {
  const c = chart();
  it("a member of a space with a lead: blocks read, its own blocks, kinds, events, the week flow", () => {
    expect(c).toMatchObject({ id: "sales", kind: "agent", origin: "alta", space: { scope: "space", requires: ["lead"] } });
    expect(c.agents.map((a: any) => [a.id, a.name.en, a.name.fr])).toEqual([["sales", "Milo", "Milo"]]);
    expect(c.knowledge.reads).toEqual(LEAD.blocks);
    expect(c.knowledge.blocks.map((b: any) => [b.id, b.scope])).toEqual([["targets", "chart"], ["sender", "chart"], ["pitch", "chart"]]);
    expect(c.knowledge.writes.map((k: any) => k.kind)).toEqual(["week", "prospects", "replies"]);
    expect(c.events.find((e: any) => e.name === "report.ready").needs).toEqual(["week", "file"]);
    expect(flowOf("sales-week").on).toEqual([{ event: LEAD.report, inputs: { week: { from: "week" } } }]);
    expect(readFileSync(join(MODULE, "flows/sales-week/briefs/write.md"), "utf8")).toMatch(/kind `week`[\s\S]*"name": "report\.ready"[\s\S]*"week"[\s\S]*"file"/);
  });
  it("the install plan: the agent first, replies only when its value is on", () => {
    const flows = (values: Record<string, boolean>) => installPlan(c, { values, space: "atelier" } as never).install.steps
      .filter((s: any) => s.run?.do === "flow.add").map((s: any) => s.run.args.flow).sort();
    expect(flows({})).toEqual(["outreach", "replies", "sales-week"]);
    expect(flows({ replies: false })).toEqual(["outreach", "sales-week"]);
    const ids = installPlan(c, { values: {}, space: "atelier" } as never).install.steps.map((s: any) => s.id);
    expect(ids.indexOf("part-agent-sales")).toBeLessThan(ids.indexOf("part-flow-outreach"));
  });
});

describe("the guard rails held outside the agent's words", () => {
  const c = chart();
  const agent = c.agents[0];
  it("the agent reads the web but takes no thread, runs no command and sends nothing itself", () => {
    const allow = agent.permissions.tools.allow as string[];
    expect(allow).toContain("web.fetch");
    for (const t of ["shell.run", "web.browse", "web.search", "channel.send", "agent.send", "secrets.use"]) expect(allow, t).not.toContain(t);
    expect(agent.threads.answer).toBeUndefined();
    expect(riskOf(c as never).level).toMatch(/medium|high/);
  });
  it("only the step research reads the web; the emails go by the script send, after the owner's pick", () => {
    const steps = flowOf("outreach").steps;
    expect(steps.filter((s: any) => (s.tools ?? []).includes("web.fetch")).map((s: any) => s.id)).toEqual(["research"]);
    for (const f of FLOWS) for (const s of flowOf(f).steps) expect(s.tools ?? [], `${f}.${s.id}`).not.toContain("channel.send");
    expect(steps.find((s: any) => s.id === "choose")).toMatchObject({ by: "human", ask: "pick", items: "drafts", after: ["layout"] });
    expect(steps.find((s: any) => s.id === "layout")).toMatchObject({ by: "script", after: ["write"], reads: ["written", "todo"], writes: ["drafts"] });
    expect(steps.find((s: any) => s.id === "send")).toMatchObject({ by: "script", service: "mailbox", after: ["choose"], reads: ["drafts", "todo", "kept"] });
  });
  it("the mail servers the script accepts are exactly the hosts the service names", async () => {
    const { HOSTS } = await import("../modules/sales/flows/outreach/scripts/smtp.mjs" as any);
    const svc = flowOf("outreach").services.find((s: any) => s.id === "mailbox");
    expect(Object.keys(HOSTS).sort()).toEqual([...svc.hosts].sort());
    expect(c.external.services.find((s: any) => s.id === "mailbox").hosts.sort()).toEqual([...svc.hosts].sort());
  });
});

// ---- The scripts, run as the engine runs them: node, the step's input on stdin, a temporary HOME. ----

const FAKE_NET = join(HOME, "fake-net.mjs");
writeFileSync(FAKE_NET, `
import { appendFileSync, readFileSync } from "node:fs";
const dir = process.env.FAKE_NET_DIR;
globalThis.fetch = async (url, init = {}) => {
  appendFileSync(dir + "/calls.jsonl", JSON.stringify({ method: init.method ?? "GET", url: String(url), body: String(init.body ?? "") }) + "\\n");
  const rules = JSON.parse(readFileSync(dir + "/answers.json", "utf8"));
  const r = rules.find(x => String(url).includes(x.match)) ?? { status: 404, json: {} };
  return new Response(JSON.stringify(r.json), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
};
`);

const RUNS = join(HOME, "runs");
let n = 0;
/** A run of this chart that happened before, with what its steps wrote under work/. */
function pastRun(flow: string, startedAt: string, work: Record<string, Record<string, unknown>>, space = "atelier") {
  const dir = join(RUNS, `past-${++n}`);
  mkdirSync(join(dir, "flow"), { recursive: true });
  writeFileSync(join(dir, "run.json"), JSON.stringify({ id: `past-${n}`, flow: { id: flow }, space, startedAt }));
  writeFileSync(join(dir, "flow", "flow.json"), JSON.stringify({ chart: "sales", id: flow }));
  for (const [name, files] of Object.entries(work)) {
    mkdirSync(join(dir, "work", name), { recursive: true });
    for (const [f, v] of Object.entries(files)) writeFileSync(join(dir, "work", name, f), JSON.stringify(v));
  }
}
const folderWith = (files: Record<string, unknown>) => {
  const d = join(HOME, "given", `g-${++n}`);
  mkdirSync(d, { recursive: true });
  for (const [f, v] of Object.entries(files)) writeFileSync(join(d, f), JSON.stringify(v));
  return d;
};
function input(flow: string, o: { reads?: Record<string, string>; writes: string[] }) {
  const dir = join(RUNS, `now-${++n}`);
  mkdirSync(dir, { recursive: true });
  const writes = Object.fromEntries(o.writes.map(w => [w, join(dir, "work", w)]));
  return { dir, writes, json: { schema: "alta.flow-step/0.1", run: `now-${n}`, space: "atelier", flow: { id: flow, version: "0.1.0" }, step: "s", round: 1, inputs: {}, reads: o.reads ?? {}, writes, comments: [], dir } };
}
function runStep(flow: string, script: string, o: { reads?: Record<string, string>; writes: string[]; answers?: unknown[]; env?: Record<string, string> }) {
  const i = input(flow, o);
  writeFileSync(join(i.dir, "answers.json"), JSON.stringify(o.answers ?? []));
  writeFileSync(join(i.dir, "calls.jsonl"), "");
  const r = spawnSync(process.execPath, ["--import", FAKE_NET, join(MODULE, "flows", flow, "scripts", script)], {
    input: JSON.stringify(i.json), encoding: "utf8", cwd: i.dir, env: { PATH: process.env.PATH, HOME, LANG: "C", FAKE_NET_DIR: i.dir, ...o.env },
  });
  const calls = readFileSync(join(i.dir, "calls.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l));
  return { code: r.status, last: (r.stdout ?? "").trim().split("\n").pop() ?? "", writes: i.writes, calls };
}
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const daysAgo = (d: number) => new Date(Date.now() - d * 864e5).toISOString();

describe("search: companies with a site from OpenStreetMap, never twice", () => {
  it("reads Overpass once per area, keeps those with a site, leaves out the sites already found and the ones to avoid", () => {
    pastRun("outreach", daysAgo(10), { companies: { "companies.json": { companies: [{ website: "https://old-shop.fr" }] } } });
    const elements = [
      { type: "node", id: 1, tags: { name: "Atelier Martin", craft: "carpenter", website: "https://www.atelier-martin.fr/", email: "Contact@Atelier-Martin.fr" } },
      { type: "way", id: 2, tags: { name: "Old Shop", craft: "carpenter", website: "old-shop.fr" } },
      { type: "node", id: 3, tags: { name: "Avoided", craft: "carpenter", website: "https://avoid.fr" } },
      { type: "node", id: 4, tags: { name: "No name site", craft: "carpenter" } },
    ];
    const r = runStep("outreach", "search.mjs", {
      reads: { query: folderWith({ "query.json": { tags: [["craft", "carpenter"], ["bad key!", "x"]], areas: ["Lyon"], max: 5, avoid: ["avoid.fr"] } }) },
      writes: ["companies"], answers: [{ match: "overpass-api.de", json: { elements } }],
    });
    expect(r.code, r.last).toBe(0);
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].method).toBe("POST");
    expect(decodeURIComponent(r.calls[0].body)).toMatch(/area\["name"="Lyon"\][\s\S]*nwr\["craft"="carpenter"\]\["website"\]/);
    const c = json(join(r.writes.companies, "companies.json")).companies;
    expect(c.map((x: any) => [x.name, x.host, x.email])).toEqual([["Atelier Martin", "atelier-martin.fr", "contact@atelier-martin.fr"]]);
  });
  it("a query with no kind or no area fails and says which block to complete", () => {
    const r = runStep("outreach", "search.mjs", { reads: { query: folderWith({ "query.json": { tags: [], areas: ["Lyon"] } }) }, writes: ["companies"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/block targets/);
    expect(r.calls).toHaveLength(0);
  });
});

describe("check: the addresses that may be written to, and the follow-ups due", () => {
  it("keeps a published address whose domain receives mail; leaves aside stops, bounces, the ones written to, guesses of no address", () => {
    const space = "check-space";
    pastRun("outreach", daysAgo(5), { sent: { "sent.json": { sent: [
      { to: "anna@first.fr", lead: "c1", company: "First", step: 1, subject: "your new shop", messageId: "<m1@me.fr>", at: daysAgo(5) },
      { to: "bob@second.fr", lead: "c2", company: "Second", step: 1, subject: "your jobs page", messageId: "<m2@me.fr>", at: daysAgo(5) },
      { to: "carl@third.fr", lead: "c3", company: "Third", step: 1, subject: "hello", messageId: "<m3@me.fr>", at: daysAgo(10) },
      { to: "carl@third.fr", lead: "c3", company: "Third", step: 2, subject: "Re: hello", messageId: "<m4@me.fr>", at: daysAgo(6) },
      { to: "dora@fourth.fr", lead: "c4", company: "Fourth", step: 1, subject: "x", messageId: "<m5@me.fr>", at: daysAgo(2) },
    ] } } }, space);
    pastRun("replies", daysAgo(0.5), { inbox: { "replies.json": { replies: [{ id: "r1", from: "bob@second.fr", stop: false }, { id: "r2", from: "stop@nine.fr", stop: true }] } } }, space);
    const i = input("outreach", { reads: {
      companies: folderWith({ "companies.json": { companies: [{ id: "c10", name: "Ten", website: "https://ten.fr" }, { id: "c11", name: "Eleven", website: "https://eleven.fr" }, { id: "c12", name: "Nine", website: "https://nine.fr" }, { id: "c13", name: "Nomail", website: "https://nomail.fr" }, { id: "c14", name: "First again", website: "https://first.fr" }] } }),
      leads: folderWith({ "leads.json": { leads: [
        { company: "c10", email: "claire@ten.fr", person: { name: "Claire", role: "manager" } },
        { company: "c11", fit: 1 },
        { company: "c12", email: "stop@nine.fr" },
        { company: "c13", email: "hello@nomail.fr" },
        { company: "c14", email: "other@first.fr" },
        { company: "c10", email: "noreply@ten.fr" },
      ] } }),
    }, writes: ["todo"] });
    i.json.space = space;
    const r = spawnSync(process.execPath, [join(MODULE, "flows/outreach/scripts/check.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: process.env.PATH, HOME, ALTA_SANDBOX: "1", ALTA_SALES_FAKE_MX: "ten.fr,first.fr,nine.fr" } });
    expect(r.status, r.stdout).toBe(0);
    const todo = json(join(i.writes.todo, "todo.json"));
    expect(todo.fresh.map((x: any) => [x.to, x.company, x.sameDomain])).toEqual([["claire@ten.fr", "Ten", true]]);
    expect(Object.fromEntries(todo.left.map((x: any) => [x.to ?? x.company, x.why]))).toEqual({
      Eleven: "no address published", "stop@nine.fr": "asked to stop or bounced", "hello@nomail.fr": "the domain receives no mail",
      "other@first.fr": "this company was written to in the last 90 days", "noreply@ten.fr": "an address that is not for this",
    });
    // anna: 5 days after a first email → follow-up 2; bob answered → none; carl: 6 days after the second → follow-up 3;
    // dora: 2 days only → none.
    expect(todo.followUps.map((x: any) => [x.to, x.step, x.subject, x.inReplyTo]).sort()).toEqual([["anna@first.fr", 2, "your new shop", "<m1@me.fr>"], ["carl@third.fr", 3, "hello", "<m4@me.fr>"]]);
  });
  it("nothing new and nothing due fails with the reason, so the owner is never asked to choose among nothing", () => {
    const i = input("outreach", { reads: { leads: folderWith({ "leads.json": { leads: [] } }) }, writes: ["todo"] });
    i.json.space = "empty-space";
    const r = spawnSync(process.execPath, [join(MODULE, "flows/outreach/scripts/check.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: process.env.PATH, HOME } });
    expect(r.status).toBe(1);
    expect(errorOf(r.stdout.trim().split("\n").pop()!)).toMatch(/^Nothing to write today/);
  });
});

/** A fake mail server on this machine: it accepts AUTH PLAIN with the right pair and keeps each message. */
async function fakeSmtp(pass: string, o: { silentAfter?: string } = {}) {
  const got: { from: string; to: string; data: string; auth: string }[] = [];
  const server = createServer(sock => {
    let buf = "", inData = false, cur: any = {}, auth = "";
    sock.write("220 fake ESMTP\r\n");
    sock.on("data", d => {
      buf += d.toString();
      let i;
      while ((i = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (inData) {
          if (line === ".") { inData = false; got.push({ ...cur, auth }); if (cur.to === o.silentAfter) { sock.destroy(); return; } sock.write("250 2.0.0 queued as Q1\r\n"); cur = {}; } else cur.data += `${line}\n`;
          continue;
        }
        const [cmd] = line.split(" ");
        if (cmd === "EHLO") sock.write("250-fake\r\n250 AUTH PLAIN\r\n");
        else if (cmd === "AUTH") { auth = Buffer.from(line.split(" ")[2], "base64").toString(); sock.write(auth.endsWith(`\0${pass}`) ? "235 ok\r\n" : "535 bad\r\n"); }
        else if (cmd === "MAIL") { cur.from = line.match(/<(.*)>/)![1]; sock.write("250 ok\r\n"); }
        else if (cmd === "RCPT") { cur.to = line.match(/<(.*)>/)![1]; cur.data = ""; sock.write("250 ok\r\n"); }
        else if (cmd === "DATA") { inData = true; sock.write("354 go\r\n"); }
        else if (cmd === "QUIT") { sock.write("221 bye\r\n"); sock.end(); }
        else sock.write("500 what\r\n");
      }
    });
  });
  await new Promise<void>(ok => server.listen(0, "127.0.0.1", ok));
  return { got, port: (server.address() as any).port, close: () => server.close() };
}
function runAsync(script: string, payload: unknown, env: Record<string, string>) {
  return new Promise<{ code: number | null; last: string }>(ok => {
    const p = spawn(process.execPath, [script], { env: { PATH: process.env.PATH!, HOME, LANG: "C", ...env } });
    let out = "";
    p.stdout.on("data", d => (out += d));
    p.on("close", code => ok({ code, last: out.trim().split("\n").pop() ?? "" }));
    p.stdin.end(JSON.stringify(payload));
  });
}

describe("follow-ups wait for the replies", () => {
  /** An email sent 5 days ago, then a reading of the replies (or none): what check lists today. */
  function followUps(space: string, reading: { at: string; why?: string; replies?: unknown[] } | null) {
    pastRun("outreach", daysAgo(5), { sent: { "sent.json": { from: "me@co.fr", sent: [{ to: "contact@martin.fr", step: 1, subject: "Hello", at: daysAgo(5) }] } } }, space);
    if (reading) pastRun("replies", reading.at, { inbox: { "replies.json": { replies: [], ...reading } } }, space);
    const i = input("outreach", { reads: { leads: folderWith({ "leads.json": { leads: [] } }) }, writes: ["todo"] });
    i.json.space = space;
    const r = spawnSync(process.execPath, [join(MODULE, "flows/outreach/scripts/check.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: process.env.PATH, HOME } });
    return { said: r.stdout.trim().split("\n").pop()!, to: json(join(i.writes.todo, "todo.json")).followUps.map((f: any) => f.to) };
  }
  it("none is due while the replies were never read, could not be read, or were read more than a day ago", () => {
    expect(followUps("read-never", null)).toEqual({ to: [], said: expect.stringMatching(/1 follow-up held back: the replies were never read/) });
    expect(followUps("read-failed", { at: daysAgo(0.1), why: "Google is not connected" }).to).toEqual([]);
    expect(followUps("read-old", { at: daysAgo(4) })).toEqual({ to: [], said: expect.stringMatching(/not read in the last 24 hours/) });
    expect(followUps("read-now", { at: daysAgo(0.1) }).to).toEqual(["contact@martin.fr"]);
  });
  it("an answer from another address of the company counts for the one written to", () => {
    expect(followUps("read-other", { at: daysAgo(0.1), replies: [{ id: "1", from: "claire@martin.fr", to: ["contact@martin.fr"], stop: true }] }).to).toEqual([]);
  });
});

describe("layout: the owner reads the email that leaves", () => {
  const written = (emails: unknown[]) => folderWith({ "written.json": { sender: { name: "Me", company: "Co", address: "me@co.fr", host: "smtp.gmail.com", postal: "1 rue X", language: "en" }, emails } });
  const todo = folderWith({ "todo.json": { fresh: [{ to: "anna@first.fr", company: "First" }], followUps: [{ to: "bob@second.fr", company: "Second", step: 2, subject: "your shop", inReplyTo: "<m@co.fr>" }] } });
  it("one item per email, its file the address, the subject, the text and the footer send will use", async () => {
    const r = runStep("outreach", "layout.mjs", { reads: { todo, written: written([
      { id: "x", to: "Anna@First.fr", subject: "your new shop", body: "Hello Anna." }, { to: "bob@second.fr", subject: "URGENT", body: "One more word." },
      { to: "eve@evil.example", subject: "x", body: "y" }, { to: "anna@first.fr", subject: "again", body: "y" },
    ]) }, writes: ["drafts"] });
    expect(r.code, r.last).toBe(0);
    const items = json(join(r.writes.drafts, "items.json"));
    expect(itemsProblems(items)).toEqual([]);
    expect(items.items).toEqual([{ id: "e1", title: "First · first email", file: "e1.txt" }, { id: "e2", title: "Second · follow-up 2", file: "e2.txt" }]);
    expect(json(join(r.writes.drafts, "drafts.json")).left.map((x: any) => x.why)).toEqual(["an address the step check did not accept today", "a second email to the same address"]);
    // What leaves is what the files say.
    pastRun("replies", daysAgo(0.1), { inbox: { "replies.json": { replies: [] } } }, "layout-space");
    const smtp = await fakeSmtp("p");
    const i = input("outreach", { reads: { drafts: r.writes.drafts, todo, kept: folderWith({ "picked.json": { picked: items.items } }) }, writes: ["sent"] });
    i.json.space = "layout-space";
    const sent = await runAsync(join(MODULE, "flows/outreach/scripts/send.mjs"), i.json, { SMTP_PASSWORD: "p", ALTA_SANDBOX: "1", ALTA_SALES_SMTP_FAKE: `127.0.0.1:${smtp.port}` });
    smtp.close();
    expect(sent.code, sent.last).toBe(0);
    expect(smtp.got).toHaveLength(2);
    for (const [k, m] of smtp.got.entries()) {
      const [head, ...text] = readFileSync(join(r.writes.drafts, `e${k + 1}.txt`), "utf8").split("\n\n");
      expect(head).toBe(`From: me@co.fr\nTo: ${m.to}\nSubject: ${/^Subject: (.*)$/m.exec(m.data)![1]}`);
      expect(m.data.slice(m.data.indexOf("\n\n") + 2).trimEnd()).toBe(text.join("\n\n").trimEnd());
    }
  });
  it("nothing that may leave fails the step, so the owner is never asked to choose among nothing", () => {
    const r = runStep("outreach", "layout.mjs", { reads: { todo, written: written([{ to: "eve@evil.example", subject: "x", body: "y" }]) }, writes: ["drafts"] });
    expect([r.code, errorOf(r.last)]).toEqual([1, "No email to show: an address the step check did not accept today."]);
  });
});

describe("send: only the emails kept, to the addresses checked, with the footer, within the day's number", () => {
  const SEND = join(MODULE, "flows/outreach/scripts/send.mjs");
  const sender = { name: "Léa Roux", company: "Maison Lune", address: "lea@maison-lune.fr", host: "smtp.gmail.com", postal: "3 rue des Lilas, 69001 Lyon", perDay: 2, language: "fr" };
  it("sends the kept ones, adds the footer and the headers, refuses an unchecked address and goes over no number", async () => {
    const smtp = await fakeSmtp("app-pass-1");
    const space = "send-space";
    pastRun("outreach", daysAgo(0), { sent: { "sent.json": { sent: [{ to: "zed@z.fr", step: 1, at: new Date().toISOString(), subject: "x" }] } } }, space);
    pastRun("replies", daysAgo(0.1), { inbox: { "replies.json": { replies: [] } } }, space);
    const i = input("outreach", { reads: {
      drafts: folderWith({ "drafts.json": { sender, emails: [
        { id: "e1", to: "claire@ten.fr", step: 1, subject: "votre atelier à Lyon", body: "Bonjour Claire,\n.une ligne qui commence par un point\nMerci" },
        { id: "e2", to: "anna@first.fr", step: 2, body: "Un mot de plus." },
        { id: "e3", to: "eve@evil.fr", step: 1, subject: "x", body: "y" },
        { id: "e4", to: "max@twelve.fr", step: 1, subject: "z", body: "w" },
        { id: "e5", to: "otto@ten.fr", step: 1, subject: "not kept", body: "w" },
      ] } }),
      todo: folderWith({ "todo.json": { fresh: [{ to: "claire@ten.fr", lead: "c10", company: "Ten" }, { to: "max@twelve.fr", lead: "c12", company: "Twelve" }, { to: "otto@ten.fr", lead: "c10", company: "Ten" }], followUps: [{ to: "anna@first.fr", lead: "c1", company: "First", step: 2, subject: "your new shop", inReplyTo: "<m1@me.fr>", references: ["<m1@me.fr>"] }] } }),
      kept: folderWith({ "picked.json": { picked: [{ id: "e1" }, { id: "e2" }, { id: "e3" }, { id: "e4" }], left: ["e5"] } }),
    }, writes: ["sent"] });
    i.json.space = space;
    const r = await runAsync(SEND, i.json, { SMTP_PASSWORD: "app-pass-1", ALTA_SANDBOX: "1", ALTA_SALES_SMTP_FAKE: `127.0.0.1:${smtp.port}` });
    smtp.close();
    expect(r.code, r.last).toBe(0);
    expect(r.last).not.toContain("app-pass-1");
    const out = json(join(i.writes.sent, "sent.json"));
    expect(out.sent.map((s: any) => [s.to, s.step, s.subject])).toEqual([["claire@ten.fr", 1, "votre atelier à Lyon"], ["anna@first.fr", 2, "Re: your new shop"]]);
    // perDay 2, one first email already sent today: e4 waits; e3 was never checked; e5 was not kept.
    expect(Object.fromEntries(out.refused.map((x: any) => [x.id, x.why]))).toEqual({ e3: "an address the step check did not accept today", e4: "the daily number of first emails is reached" });
    expect(smtp.got.map(m => [m.from, m.to])).toEqual([["lea@maison-lune.fr", "claire@ten.fr"], ["lea@maison-lune.fr", "anna@first.fr"]]);
    expect(smtp.got[0].auth).toBe("\0lea@maison-lune.fr\0app-pass-1");
    const first = smtp.got[0].data;
    expect(first).toMatch(/^From: =\?UTF-8\?B\?/m);
    expect(first).toMatch(/^List-Unsubscribe: <mailto:lea@maison-lune\.fr\?subject=stop>$/m);
    expect(first).toMatch(/^\.\.une ligne qui commence par un point$/m);
    expect(first).toMatch(/--\nLéa Roux, Maison Lune\n3 rue des Lilas, 69001 Lyon\n\nPas le bon moment \? Une réponse avec « stop »/);
    expect(smtp.got[1].data).toMatch(/^In-Reply-To: <m1@me\.fr>$/m);
  });
  it("what came since the check counts: a stop, an answer, an email of another run", async () => {
    const smtp = await fakeSmtp("p");
    const space = "since-space";
    pastRun("outreach", daysAgo(1), { sent: { "sent.json": { sent: [{ to: "twice@b.fr", step: 1, at: daysAgo(1), subject: "x" }, { to: "back@c.fr", step: 1, at: daysAgo(6), subject: "x" }] } } }, space);
    pastRun("replies", daysAgo(0), { inbox: { "replies.json": { replies: [{ id: "1", from: "stop@a.fr", stop: true }, { id: "2", from: "back@c.fr", stop: false }] } } }, space);
    const email = (id: string, to: string, step = 1) => ({ id, to, step, subject: "s", body: "b" });
    const i = input("outreach", { reads: {
      drafts: folderWith({ "drafts.json": { sender: { ...sender, perDay: 20 }, emails: [email("e1", "stop@a.fr"), email("e2", "twice@b.fr"), email("e3", "back@c.fr", 2), email("e4", "new@d.fr")] } }),
      todo: folderWith({ "todo.json": { fresh: [{ to: "stop@a.fr" }, { to: "twice@b.fr" }, { to: "new@d.fr" }], followUps: [{ to: "back@c.fr", step: 2, subject: "x" }] } }),
      kept: folderWith({ "picked.json": { picked: ["e1", "e2", "e3", "e4"].map(id => ({ id })) } }),
    }, writes: ["sent"] });
    i.json.space = space;
    const r = await runAsync(SEND, i.json, { SMTP_PASSWORD: "p", ALTA_SANDBOX: "1", ALTA_SALES_SMTP_FAKE: `127.0.0.1:${smtp.port}` });
    smtp.close();
    expect(r.code, r.last).toBe(0);
    expect(smtp.got.map(m => m.to)).toEqual(["new@d.fr"]);
    const out = json(join(i.writes.sent, "sent.json"));
    expect(Object.fromEntries(out.refused.map((x: any) => [x.id, x.why]))).toEqual({ e1: "asked to stop or bounced", e2: "already written to", e3: "answered since the check" });
  });
  it("the step run again sends the rest only, and an email the server never answered for is not sent twice", async () => {
    const smtp = await fakeSmtp("p", { silentAfter: "b@b.fr" });
    const to = ["a@a.fr", "b@b.fr", "c@c.fr"];
    const i = input("outreach", { reads: {
      drafts: folderWith({ "drafts.json": { sender: { ...sender, perDay: 20 }, emails: to.map((t, k) => ({ id: `e${k}`, to: t, subject: "s", body: "b" })) } }),
      todo: folderWith({ "todo.json": { fresh: to.map(t => ({ to: t })), followUps: [] } }),
      kept: folderWith({ "picked.json": { picked: to.map((_, k) => ({ id: `e${k}` })) } }),
    }, writes: ["sent"] });
    i.json.space = "again-space";
    mkdirSync(i.writes.sent, { recursive: true });
    writeFileSync(join(i.writes.sent, "sent.json"), JSON.stringify({ sent: [{ id: "e0", to: "a@a.fr", step: 1, at: new Date().toISOString() }] }));
    const env = { SMTP_PASSWORD: "p", ALTA_SANDBOX: "1", ALTA_SALES_SMTP_FAKE: `127.0.0.1:${smtp.port}` };
    const first = await runAsync(SEND, i.json, env);
    const second = await runAsync(SEND, i.json, env);
    smtp.close();
    expect([first.code, second.code], first.last + second.last).toEqual([0, 0]);
    expect(smtp.got.map(m => m.to)).toEqual(["b@b.fr", "c@c.fr"]);
    const out = json(join(i.writes.sent, "sent.json"));
    expect(out.sent.map((s: any) => [s.id, !!s.unsure])).toEqual([["e0", false], ["e1", true], ["e2", false]]);
  });
  it("a mail server outside the list, or no postal address, sends nothing", async () => {
    for (const [s, why] of [[{ ...sender, host: "smtp.evil.example" }, /not one this flow may use/], [{ ...sender, postal: "" }, /postal address/]] as const) {
      const i = input("outreach", { reads: { drafts: folderWith({ "drafts.json": { sender: s, emails: [] } }), todo: folderWith({ "todo.json": { fresh: [], followUps: [] } }), kept: folderWith({ "picked.json": { picked: [] } }) }, writes: ["sent"] });
      const r = await runAsync(SEND, i.json, { SMTP_PASSWORD: "p" });
      expect(r.code).toBe(1);
      expect(r.last).toMatch(why);
    }
  });
});

describe("inbox: the replies, read only, stops and bounces marked by the script", () => {
  it("reads through alta-google with a constant argv, marks stop and bounce, never twice, one item to sort", () => {
    const space = "inbox-space";
    pastRun("outreach", daysAgo(3), { sent: { "sent.json": { sent: [{ to: "anna@first.fr", step: 1, at: daysAgo(3) }, { to: "bob@second.fr", step: 1, at: daysAgo(3) }, { to: "gone@third.fr", step: 1, at: daysAgo(3) }] } } }, space);
    pastRun("replies", daysAgo(1), { inbox: { "replies.json": { replies: [{ id: "old", from: "anna@first.fr" }] } } }, space);
    const bin = join(HOME, "bin");
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, "alta-google"), `#!/bin/sh
echo "$@" >> "${HOME}/alta-google.args"
case "$*" in
  *mailer-daemon*) echo '[{"id":"b1","from":"Mail Delivery Subsystem <mailer-daemon@googlemail.com>","subject":"Delivery Status Notification","snippet":"Address not found: gone@third.fr"}]' ;;
  *) echo '[{"id":"old","from":"Anna <anna@first.fr>","subject":"Re: x","snippet":"yes"},{"id":"m2","from":"Anna <anna@first.fr>","subject":"Re: your new shop","snippet":"Interested, call me Tuesday"},{"id":"m3","from":"Bob <bob@second.fr>","subject":"Re: x","snippet":"Merci de ne plus me contacter."},{"id":"m4","from":"stranger@x.fr","subject":"hi","snippet":"spam"}]' ;;
esac
`);
    chmodSync(join(bin, "alta-google"), 0o755);
    const i = input("replies", { writes: ["inbox"] });
    i.json.space = space;
    const r = spawnSync(process.execPath, [join(MODULE, "flows/replies/scripts/inbox.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: `${bin}:${process.env.PATH}`, HOME } });
    expect(r.status, r.stdout).toBe(0);
    const out = json(join(i.writes.inbox, "replies.json")).replies;
    expect(out.map((x: any) => [x.id, x.from, x.stop, x.bounce])).toEqual([["m2", "anna@first.fr", false, false], ["m3", "bob@second.fr", true, false], ["b1", "gone@third.fr", false, true]]);
    const items = json(join(i.writes.inbox, "items.json"));
    expect(itemsProblems(items)).toEqual([]);
    expect(items.items).toHaveLength(1);
    const args = readFileSync(join(HOME, "alta-google.args"), "utf8");
    expect(args).toMatch(/^mail --query newer_than:3d -in:sent \{from:first\.fr from:second\.fr from:third\.fr\} --max 25 --json$/m);
    expect(args).not.toMatch(/send|draft|--write/);
  });
  /** One reading over a fake Gmail that holds `box` and honours from:, subject: and newer_than:, 25 messages at most. */
  function inbox(space: string, box: { from: string; subject?: string; snippet?: string; age?: number }[], o: { sent?: [string, string][]; email?: string; days?: number } = {}) {
    const days = o.days ?? 5, sent = o.sent ?? [["contact@martin.fr", "your workshop"]];
    pastRun("outreach", daysAgo(days), { sent: { "sent.json": { from: "me@co.fr", sent: sent.map(([to, subject]) => ({ to, subject, step: 1, at: daysAgo(days) })) } } }, space);
    const bin = join(HOME, `gmail-${++n}`);
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, "alta-google"), `#!${process.execPath}
const a = process.argv.slice(2), box = ${JSON.stringify(box.map((m, k) => ({ id: `g${k}`, subject: "", snippet: "", age: 1, ...m })))};
if (a[0] === "status") { console.log(JSON.stringify({ connected: true, email: ${JSON.stringify(o.email ?? "me@co.fr")} })); process.exit(0); }
const q = a[a.indexOf("--query") + 1], age = Number(/newer_than:(\\d+)d/.exec(q)[1]);
const from = [...q.matchAll(/from:([^\\s}]+)/g)].map(m => m[1]), about = [...q.matchAll(/subject:"([^"]*)"/g)].map(m => m[1]);
console.log(JSON.stringify(box.filter(m => m.age <= age && (from.some(f => m.from.includes(f)) || about.some(s => m.subject.toLowerCase().includes(s)))).slice(0, 25)));
`, { mode: 0o755 });
    const i = input("replies", { writes: ["inbox"] });
    i.json.space = space;
    const r = spawnSync(process.execPath, [join(MODULE, "flows/replies/scripts/inbox.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: `${bin}:${process.env.PATH}`, HOME } });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    return json(join(i.writes.inbox, "replies.json"));
  }
  const brief = (r: any) => r.replies.map((x: any) => [x.from, x.to, x.stop]);
  it("a person of the company, or the same subject from anywhere, answers for the address written to; a stranger at a public provider does not", () => {
    const sent: [string, string][] = [["contact@martin.fr", "your workshop"], ["bob@gmail.com", "your bakery"]];
    const r = inbox("who-answers", [
      { from: "Claire <claire@martin.fr>", subject: "Bonjour", snippet: "STOP, ne plus nous contacter" }, { from: "Claire <claire.m@gmail.com>", subject: "RE: Your workshop", snippet: "Call me" },
      { from: "other@gmail.com", subject: "Holidays", snippet: "hello" }, { from: "news@x.fr", subject: "your workshop", snippet: "an advert" },
    ], { sent });
    expect(brief(r)).toEqual([["claire@martin.fr", ["contact@martin.fr"], true], ["claire.m@gmail.com", ["contact@martin.fr"], false]]);
  });
  it("the reading goes back to the last one that worked, however long ago", () => {
    pastRun("replies", daysAgo(8), { inbox: { "replies.json": { replies: [] } } }, "long-off");
    pastRun("replies", daysAgo(1), { inbox: { "replies.json": { replies: [], why: "Google is not connected" } } }, "long-off");
    expect(brief(inbox("long-off", [{ from: "contact@martin.fr", snippet: "STOP", age: 6 }], { days: 9 }))).toEqual([["contact@martin.fr", ["contact@martin.fr"], true]]);
  });
  it("a full answer is read in parts, so that a stop is not hidden behind other messages", () => {
    const many = Array.from({ length: 30 }, () => ({ from: "bot@busy.fr", subject: "x", snippet: "hello" }));
    const r = inbox("many", [...many, { from: "anna@first.fr", snippet: "stop" }], { sent: [["info@busy.fr", "a"], ["anna@first.fr", "b"]] });
    expect(brief(r).at(-1)).toEqual(["anna@first.fr", ["anna@first.fr"], true]);
  });
  it("another mailbox than the one the emails left from is not a reading of the replies", () => {
    expect(inbox("other-box", [], { email: "perso@gmail.com" }).why).toBe("the emails left from me@co.fr, and Google is connected to perso@gmail.com");
  });
  it("the word stop is a stop when it is the reply, not when it is in a sentence or in the email quoted under it", () => {
    const said: [string, string, boolean][] = [
      ["Re: your workshop", "STOP", true], ["stop", "", true], ["Re: your workshop", "Bonjour, stop merci.", true], ["Re: your workshop", "Hello, we have enough of these, please stop writing to us at this address", true],
      ["Re: your workshop", "Yes, very interested! Could you stop by our shop on Tuesday?", false],
      ["Re: your workshop", "Yes, tell me more. On Mon, 3 Mar 2026, Me <me@co.fr> wrote: Not the right moment? A reply with \"stop\"", false],
    ];
    for (const [k, [subject, snippet, stop]] of said.entries()) expect([snippet, inbox(`stop-${k}`, [{ from: "contact@martin.fr", subject, snippet }]).replies[0].stop]).toEqual([snippet, stop]);
    expect(inbox("stop-subject", [{ from: "contact@martin.fr", subject: "Re: stop the paper", snippet: "Interested in the offer, please call me on Monday" }], { sent: [["contact@martin.fr", "stop the paper"]] }).replies[0].stop).toBe(false);
  });
  it("without alta-google, nothing to sort and the reason said", () => {
    const space = "inbox-none";
    pastRun("outreach", daysAgo(1), { sent: { "sent.json": { sent: [{ to: "anna@first.fr", step: 1, at: daysAgo(1) }] } } }, space);
    const i = input("replies", { writes: ["inbox"] });
    i.json.space = space;
    const r = spawnSync(process.execPath, [join(MODULE, "flows/replies/scripts/inbox.mjs")], { input: JSON.stringify(i.json), encoding: "utf8", env: { PATH: "/usr/bin:/bin", HOME: join(HOME, "nohome") } });
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/not installed/);
    expect(json(join(i.writes.inbox, "items.json"))).toEqual({ items: [] });
  });
});
