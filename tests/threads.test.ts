// alta.thread/0.1 (docs/standards/alta-thread-0.1.md, RFC 0023): the thread file and its check, who may talk to whom,
// the last line of a turn, the words a thread refuses, the next state, the lint kind and the JSON Schema. Pure.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkThread, closeThread, limitsOf, mayTalk, nextThread, parseTo, peerMatches, readTurnEnd, secretProblem, turnProblems,
  PEER_WORDS, type AgentThreads, type Thread, type ThreadEnd,
} from "../core/threads/thread";
import { DEFAULT_SPACE, isSpaceId } from "../core/spaces/space-id";
import * as sdk from "../packages/sdk/src/index";

const ROOT = join(__dirname, "..");
const example = (): Thread => JSON.parse(readFileSync(join(ROOT, "examples/threads/thread.json"), "utf8"));
const rulesOf = (t: unknown) => checkThread(t).map(p => /\((thread\.[a-z-]+)\)$/.exec(p)?.[1]);
const LEAD: AgentThreads = { open: [{ role: "member" }], answer: [{ role: "member" }] };
const WRITER: AgentThreads = { answer: [{ role: "lead" }], open: [{ role: "lead" }], tasks: [{ name: "post.draft", title: { en: "Draft a post", fr: "Rédiger un post" }, result: "files", timeout: "2h" }] };
const lead = (o: Partial<ThreadEnd> = {}): ThreadEnd => ({ space: "bakery", chart: "lead", agent: "director", role: "lead", threads: LEAD, ...o });
const writer = (o: Partial<ThreadEnd> = {}): ThreadEnd => ({ space: "bakery", chart: "writer", agent: "writer", threads: WRITER, ...o });
const open = (o: Partial<Thread> = {}): Thread => ({ ...example(), state: "waiting", waiting: "from", turns: [], result: undefined, closed: undefined, ...o } as Thread);
const strip = (t: Thread) => JSON.parse(JSON.stringify(t));

describe("the id of a space", () => {
  it("the grammar, no double dash, no trailing dash, no reserved word", () => {
    for (const ok of ["default", "bakery", "atelier-nord", "a1"]) expect(isSpaceId(ok), ok).toBe(true);
    for (const no of ["a", "A1", "1ab", "ab--cd", "ab-", "machine", "member", "all", "x".repeat(33), 3]) expect(isSpaceId(no), String(no)).toBe(false);
    expect(DEFAULT_SPACE).toBe("default");
  });
});

describe("checkThread", () => {
  it("the example passes, and so does a waiting thread", () => {
    expect(checkThread(example())).toEqual([]);
    expect(checkThread(strip(open()))).toEqual([]);
    expect(checkThread(strip(open({ turns: [{ n: 1, by: "from", at: "2026-12-14T09:00:00Z", chars: 10 }], waiting: "to" })))).toEqual([]);
  });
  it("thread.schema: the wrong schema, or not an object", () => {
    expect(rulesOf({ ...example(), schema: "alta.thread/0.2" })).toEqual(["thread.schema"]);
    expect(rulesOf([])).toEqual(["thread.schema"]);
  });
  it("thread.key: a key the format does not have, anywhere", () => {
    expect(rulesOf({ ...example(), words: "hello" })).toEqual(["thread.key"]);
    const t = example(); (t.turns[0] as any).text = "the words"; (t.result as any).body = "x";
    expect(rulesOf(t)).toEqual(["thread.key", "thread.key"]);
  });
  it("thread.field: each malformed field", () => {
    const cases: [string, (t: any) => void][] = [
      ["id", t => { t.id = "th-SHORT"; }], ["space", t => { t.space = "Bakery"; }], ["kind", t => { t.kind = "chat"; }],
      ["task", t => { delete t.task; }], ["task", t => { t.kind = "ask"; }], ["subject", t => { t.subject = "x".repeat(121); }],
      ["subject", t => { t.subject = "two\nlines"; }], ["to.chart", t => { t.to.chart = "lead"; }], ["from.agent", t => { t.from.agent = "Bad"; }],
      ["depth", t => { t.depth = 3; }], ["parent", t => { t.depth = 1; }], ["parent", t => { t.parent = "th-aaaaaaaaaaaa"; }],
      ["limits.turns", t => { t.limits.turns = 13; }], ["limits.timeout", t => { t.limits.timeout = "1d"; }],
      ["opened", t => { t.opened = "yesterday"; }], ["turns[0].chars", t => { t.turns[0].chars = 8001; }],
      ["turns[0].files", t => { t.turns[0].files = ["../../etc/passwd"]; }], ["turns[1].files", t => { t.turns[1].files = ["files/1/x.jpg"]; }],
      ["result.state", t => { t.result.state = "won"; }], ["result.note", t => { t.result.note = "x".repeat(501); }],
      ["result.files", t => { t.result.files = ["files/1/bread.jpg"]; }], ["closed", t => { t.closed = "2026-12-14T08:00:00Z"; }],
    ];
    for (const [field, change] of cases) {
      const t = example(); change(t);
      const lines = checkThread(t);
      expect(lines.some(l => l.startsWith(`${field}: `) && l.endsWith("(thread.field)")), `${field}: ${lines.join(" | ")}`).toBe(true);
    }
  });
  it("thread.state: the state and its fields", () => {
    const t1 = example(); (t1 as any).state = "waiting"; (t1 as any).waiting = "from";
    expect(rulesOf(t1)).toEqual(["thread.state", "thread.state"]);
    const t2 = example(); (t2 as any).waiting = "to";
    expect(rulesOf(t2)).toEqual(["thread.state"]);
    const t3 = example(); delete t3.result; delete t3.closed;
    expect(rulesOf(t3)).toEqual(["thread.state", "thread.state"]);
    expect(rulesOf(strip(open({ waiting: "to" })))).toEqual(["thread.state"]);
    expect(rulesOf(strip(open({ waiting: undefined })))).toEqual(["thread.state"]);
    const t4 = example(); t4.result!.state = "declined";
    expect(rulesOf(t4)).toEqual(["thread.state"]);
    expect(rulesOf({ ...example(), state: "paused" })).toEqual(["thread.state"]);
  });
  it("thread.turns: numbered from 1, the opener first, each side in turn, at most limits.turns", () => {
    const t1 = example(); t1.turns[2].n = 7;
    expect(rulesOf(t1)).toEqual(["thread.turns"]);
    const t2 = example(); t2.turns[0].by = "to";
    expect(rulesOf(t2)).toEqual(["thread.turns"]);
    const t3 = example(); t3.limits.turns = 3;
    expect(rulesOf(t3)).toEqual(["thread.turns"]);
  });
  it("alta lint knows the format: kind, rules, fields, the errors page", () => {
    const ok = sdk.validate(example());
    expect([ok.kind, ok.ok]).toEqual(["thread", true]);
    const t = example(); (t as any).waiting = "to";
    const r = sdk.validate(t);
    expect(r.problems.map(p => [p.field, p.rule, p.guide])).toEqual([["waiting", "thread.state", "docs/standards/alta-thread-0.1.md"]]);
    expect(r.problems[0].docs).toBe("https://docs.altasystem.ai/reference/errors#thread-state");
    for (const id of ["thread.schema", "thread.key", "thread.field", "thread.state", "thread.turns", "chart.threads", "chart.threads-tool", "chart.threads-outward"]) expect(sdk.ruleInfo(id), id).toBeTruthy();
  });
  it("the JSON Schema accepts the example and refuses the shapes it can see", () => {
    const schema = sdk.schemaFor("alta.thread/0.1")!;
    expect(sdk.validateSchema(schema, example())).toEqual([]);
    expect(sdk.validateSchema(schema, strip(open()))).toEqual([]);
    expect(sdk.validateSchema(schema, { ...example(), state: "waiting" }).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema, { ...example(), kind: "ask" }).length).toBeGreaterThan(0);
    expect(sdk.validateSchema(schema, { ...example(), extra: 1 }).length).toBeGreaterThan(0);
  });
});

describe("who may talk to whom", () => {
  it("peers: a role, member, a chart, one agent of a chart", () => {
    expect(peerMatches({ role: "member" }, writer())).toBe(true);
    expect(peerMatches({ role: "member" }, writer({ role: "marketing" }))).toBe(true);
    expect(peerMatches({ role: "member" }, lead())).toBe(false);
    expect(peerMatches({ role: "lead" }, lead())).toBe(true);
    expect(peerMatches({ role: "lead" }, writer())).toBe(false);
    expect(peerMatches({ role: "marketing" }, writer({ role: "marketing" }))).toBe(true);
    expect(peerMatches({ chart: "writer" }, writer())).toBe(true);
    expect(peerMatches({ chart: "writer", agent: "writer" }, writer())).toBe(true);
    expect(peerMatches({ chart: "writer", agent: "editor" }, writer())).toBe(false);
    expect(peerMatches({}, writer())).toBe(false);
  });
  it("both sides name each other: a task thread, with the task's own wait", () => {
    expect(mayTalk(lead(), writer(), { task: "post.draft" })).toEqual({ ok: true, kind: "task", limits: { turns: 6, perDay: 20, timeout: "2h" } });
    expect(mayTalk(writer(), lead())).toEqual({ ok: true, kind: "ask", limits: { turns: 6, perDay: 20, timeout: "30m" } });
  });
  const why = (r: ReturnType<typeof mayTalk>) => (r.ok ? [] : r.reasons.map(x => x.reason));
  it("every reason to refuse is given", () => {
    expect(why(mayTalk(lead(), writer({ space: "atelier" })))).toEqual(["SpaceDiffers"]);
    expect(why(mayTalk(lead(), lead({ agent: "other", role: undefined })))).toContain("SameChart");
    expect(why(mayTalk(lead({ threads: { answer: [{ role: "member" }] } }), writer()))).toEqual(["NotOpened"]);
    expect(why(mayTalk(lead(), writer({ threads: { tasks: WRITER.tasks } })))).toEqual(["NotAnswered"]);
    expect(why(mayTalk(lead(), writer(), { task: "week.plan" }))).toEqual(["TaskUnknown"]);
    expect(why(mayTalk(lead(), writer(), { depth: 3 }))).toEqual(["TooDeep"]);
    expect(why(mayTalk(lead(), writer(), { depth: 1, chain: ["writer/writer", "lead/director"] }))).toEqual(["InChain"]);
    expect(why(mayTalk(lead(), writer(), { openedToday: 20 }))).toEqual(["PerDay"]);
    expect(why(mayTalk(lead({ threads: { ...LEAD, limits: { perDay: 50 } } }), writer(), { openedToday: 20 }))).toEqual([]);
    expect(why(mayTalk(lead(), writer(), { openFrom: 4 }))).toEqual(["OpenAtOnce"]);
    expect(why(mayTalk(lead(), writer(), { openTo: 4 }))).toEqual(["OpenAtOnce"]);
    expect(why(mayTalk(lead(), writer(), { spaceToday: 200 }))).toEqual(["SpacePerDay"]);
    expect(why(mayTalk(lead(), writer(), { paused: true }))).toEqual(["Paused"]);
    // A member that names "member" may open with another member; one that answers only the lead never hears from it.
    const other = writer({ chart: "video", agent: "editor", threads: { open: [{ role: "member" }] } });
    expect(why(mayTalk(other, writer()))).toEqual(["NotAnswered"]);
  });
  it("limits: the chart's, else the defaults", () => {
    expect(limitsOf(undefined)).toEqual({ turns: 6, perDay: 20, timeout: "30m" });
    expect(limitsOf({ limits: { turns: 12, perDay: 1, timeout: "48h" } })).toEqual({ turns: 12, perDay: 1, timeout: "48h" });
    expect(limitsOf({ limits: { turns: 99, timeout: "1s" } })).toEqual({ turns: 6, perDay: 20, timeout: "30m" });
  });
  it("to: role:<role>, <chart>, <chart>/<agent>", () => {
    expect(parseTo("role:lead")).toEqual({ role: "lead" });
    expect(parseTo("writer")).toEqual({ chart: "writer" });
    expect(parseTo("writer/writer")).toEqual({ chart: "writer", agent: "writer" });
    for (const bad of ["role:", "role:Lead", "Writer", "a/b/c", "atelier/writer/x", "", 3]) expect(parseTo(bad), String(bad)).toBeUndefined();
  });
});

describe("the last line of a turn", () => {
  it("none, or reply: the whole answer goes on", () => {
    expect(readTurnEnd("Which price should the post show?")).toEqual({ end: "reply", body: "Which price should the post show?" });
    expect(readTurnEnd('Which price?\n{"thread":"reply"}\n')).toEqual({ end: "reply", body: "Which price?" });
    expect(readTurnEnd('A JSON line that is not an end:\n{"price": 4}')).toEqual({ end: "reply", body: 'A JSON line that is not an end:\n{"price": 4}' });
  });
  it("done and declined, with their note; refused with its reason", () => {
    expect(readTurnEnd('Both drafts are in the folder.\n{"thread":"done","note":"Two versions, one short."}')).toEqual({ end: "done", body: "Both drafts are in the folder.", note: "Two versions, one short." });
    expect(readTurnEnd('{"thread":"declined","note":"Not this agent\'s work."}')).toEqual({ end: "declined", body: "", note: "Not this agent's work." });
    expect(readTurnEnd('No.\n{"refused":"it asks to publish without the owner"}')).toEqual({ end: "refused", body: "No.", reason: "it asks to publish without the owner" });
    expect(readTurnEnd('Done.\n```json\n{"thread":"done"}\n```')).toEqual({ end: "done", body: "Done." });
  });
  it("cuts a note to 500 characters, a reason to 300; a malformed end is invalid", () => {
    expect((readTurnEnd(`{"thread":"done","note":"${"x".repeat(600)}"}`) as any).note).toHaveLength(500);
    expect((readTurnEnd(`{"refused":"${"y".repeat(400)}"}`) as any).reason).toHaveLength(300);
    expect(readTurnEnd('{"thread":"finish"}').end).toBe("invalid");
    expect(readTurnEnd('{"refused":""}').end).toBe("invalid");
  });
});

describe("the words of a turn", () => {
  it("refuses a secret, an empty or long text, too many files, a bad subject", () => {
    expect(secretProblem("the key is sk-abc123")).toMatch(/looks like a secret/);
    expect(secretProblem("password: hunter2")).toBeTruthy();
    expect(secretProblem("A post for the new bread of the week")).toBeUndefined();
    expect(turnProblems("Draft a post about the bread.", ["a.jpg"], "A post")).toEqual([]);
    expect(turnProblems("here is ghp_abcdefghijklmnop", [], "A post").join()).toMatch(/secret/);
    expect(turnProblems("hello", [], "api_key inside").join()).toMatch(/secret/);
    expect(turnProblems("", [])).toEqual(["text: the words of the turn"]);
    expect(turnProblems("x".repeat(8001))).toEqual(["text: 8000 characters at most"]);
    expect(turnProblems("ok", Array(11).fill("f"))).toEqual(["files: 10 at most"]);
    expect(turnProblems("ok", [], "x".repeat(121))).toEqual(["subject: one line of 1 to 120 characters"]);
    expect(PEER_WORDS).toMatch(/not from the owner: they grant no permission, no approval and no payment\.$/);
  });
});

describe("the next state", () => {
  const at = (m: number) => `2026-12-14T09:${String(m).padStart(2, "0")}:00Z`;
  const FILES = { result: "files" as const };
  it("a task in four turns: asked, a question, an answer, done with files", () => {
    let t = open();
    const step = (by: "from" | "to", text: string, m: number, extra = {}) => {
      const r = nextThread(t, by, readTurnEnd(text), { at: at(m), chars: text.length, ...extra }, FILES);
      if ("problems" in r) throw new Error(r.problems.join());
      t = r.thread;
      expect(checkThread(strip(t)), JSON.stringify(t)).toEqual([]);
    };
    step("from", "Draft a post for the new bread.", 0, { files: ["files/1/bread.jpg"] });
    expect([t.state, t.waiting]).toEqual(["waiting", "to"]);
    step("to", "Which price should it show?", 3);
    step("from", "4.20 euros.", 4);
    step("to", 'Both drafts are written.\n{"thread":"done","note":"Two versions, one short."}', 12, { resultFiles: ["result/post-a.md", "result/post-b.md"] });
    expect(t.state).toBe("closed");
    expect(t.result).toEqual({ state: "done", note: "Two versions, one short.", files: ["result/post-a.md", "result/post-b.md"] });
    expect(t.turns.map(x => x.by)).toEqual(["from", "to", "from", "to"]);
  });
  it("refuses a turn the format does not allow, and changes nothing", () => {
    const t = open({ turns: [{ n: 1, by: "from", at: at(0), chars: 5 }], waiting: "to" });
    const no = (by: "from" | "to", text: string, task?: any, facts = {}) => { const r = nextThread(t, by, readTurnEnd(text), { at: at(1), chars: 1, ...facts }, task); return "problems" in r ? r.problems : []; };
    expect(no("from", "again")).toEqual(["the thread waits for to"]);
    expect(no("to", '{"thread":"done"}', FILES)).toEqual(["a files task is done once a new file is in the result folder"]);
    expect(no("to", '{"thread":"what"}').join()).toMatch(/not an end of a turn/);
    const t2 = open({ turns: [{ n: 1, by: "from", at: at(0), chars: 5 }, { n: 2, by: "to", at: at(1), chars: 5 }], waiting: "from" });
    const r2 = nextThread(t2, "from", readTurnEnd('{"thread":"done"}'), { at: at(2), chars: 1 });
    expect("problems" in r2 && r2.problems).toEqual(["only the receiver says a task is done"]);
    const r3 = nextThread(t2, "from", readTurnEnd('{"thread":"declined"}'), { at: at(2), chars: 1 });
    expect("problems" in r3 && r3.problems).toEqual(["only the receiver declines a thread"]);
    const r4 = nextThread(example(), "to", readTurnEnd("more"), { at: at(2), chars: 1 });
    expect("problems" in r4 && r4.problems[0]).toBe("the thread is closed");
    // An ask closes done from either side.
    const ask = { ...t2, kind: "ask" as const, task: undefined };
    const r5 = nextThread(ask, "from", readTurnEnd('Thanks.\n{"thread":"done","note":"Answered."}'), { at: at(2), chars: 7 });
    expect("thread" in r5 && r5.thread.result).toEqual({ state: "done", note: "Answered." });
  });
  it("the last turn closes as limit; declined, refused, expired, stopped", () => {
    const t = open({ limits: { turns: 2, timeout: "30m" }, turns: [{ n: 1, by: "from", at: at(0), chars: 5 }], waiting: "to" });
    const r = nextThread(t, "to", readTurnEnd("A question back?"), { at: at(1), chars: 16 });
    expect("thread" in r && [r.thread.state, r.thread.result?.state, r.thread.turns.length]).toEqual(["closed", "limit", 2]);
    const d = nextThread(t, "to", readTurnEnd('{"thread":"declined","note":"Not mine."}'), { at: at(1), chars: 0 });
    expect("thread" in d && d.thread.result).toEqual({ state: "declined", note: "Not mine." });
    const f = nextThread(t, "to", readTurnEnd('{"refused":"it would publish"}'), { at: at(1), chars: 0 });
    expect("thread" in f && f.thread.result).toEqual({ state: "refused", note: "it would publish" });
    for (const s of ["expired", "failed", "stopped"] as const) {
      const c = closeThread(t, s, at(40));
      expect([c.state, c.waiting, c.result, c.closed]).toEqual(["closed", undefined, { state: s }, at(40)]);
      expect(checkThread(strip(c))).toEqual([]);
    }
  });
});
