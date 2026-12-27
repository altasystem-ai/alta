// The relay of threads (RFC 0023, server/threads/): a thread opened by the lead with a member of its space, relayed
// turn after turn through the runtime's `send` in a session of its own, closed by its result; the limits, the time,
// one retry, stop, pause, the depth, the space never crossed, the capability, the store checked, the tools of Alta's
// MCP server, the owner's routes. Everything runs in a temporary home with the fake runtime of tests/fakes/runtime.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkThread } from "../core/threads/thread";
import { sandboxEnv, startServer, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

Object.assign(process.env, sandboxEnv(mkdtempSync(join(tmpdir(), "alta-threads-"))));
const { createThreads } = await import("../server/threads/relay.mjs" as any);
const { instanceOf, releaseInstances } = await import("../server/threads/index.mjs" as any);
const S = await import("../server/threads/store.mjs" as any);
const { threadTools } = await import("../server/alta-mcp/tools/threads.mjs" as any);
const { threadRoutes } = await import("../server/routes/threads.mjs" as any);
const { fakeThreadRuntime } = await import("./fakes/runtime/threads.mjs" as any);

const ROOT = join(__dirname, "..");
const chartOf = (p: string) => chartAt(join(ROOT, p, "chart.json"));
const LEAD = chartOf("examples/threads/lead");
const WRITER = chartOf("examples/threads/writer");
// A chart of the same space that answers nobody, and the same writer installed in another space.
const STRANGER = { id: "stranger", title: { en: "Stranger", fr: "Inconnu" }, agents: [{ id: "stranger", name: { en: "Stranger", fr: "Inconnu" }, permissions: { tools: { allow: ["fs.read"] } } }] };

const LEAD_CTX = { space: "default", chart: "lead", instance: "default/lead", agent: null };
const WRITER_CTX = { space: "default", chart: "writer", instance: "default/writer", agent: null };
const DONE = (note = "Here it is.") => `All set.\n{"thread":"done","note":"${note}"}`;

interface Setup { home: string; relay: any; rt: any; events: any[]; docs: any[] }
function setup(answers: Record<string, unknown[]> = {}, o: { ask?: boolean; demo?: boolean; now?: () => Date; msOf?: (d: string) => number } = {}): Setup {
  const home = mkdtempSync(join(tmpdir(), "alta-threads-home-"));
  const rt = fakeThreadRuntime({ root: join(home, "agents"), answers });
  const events: any[] = [], docs: any[] = [];
  const spaces: Record<string, unknown[]> = {
    default: [instanceOf(LEAD), instanceOf(WRITER), instanceOf(STRANGER)],
    atelier: [instanceOf({ ...WRITER, id: "writer" })],
  };
  const relay = createThreads({
    home, caps: { ask: o.ask ?? true }, demo: o.demo, instancesOf: (s: string) => spaces[s] ?? [], send: rt.send, locate: rt.locate,
    emit: (name: string, data: unknown, { space }: { space: string }) => events.push({ name, data, space }),
    writeDocument: (space: string, doc: unknown) => { docs.push({ space, doc }); return { id: `doc-${docs.length}` }; },
    ...(o.now ? { now: o.now } : {}), msOf: o.msOf ?? (() => 2000), graceMs: 50,
  });
  return { home, relay, rt, events, docs };
}
const threadOf = (s: Setup, id: string) => S.readThread("default", id, s.home);

describe("a thread from the lead to a member", () => {
  it("an ask: relayed in the session of the thread, closed done, the opener told, the result a document", async () => {
    const s = setup({ writer: [DONE("Bread of the week: rye.")], director: ["Thanks, noted."] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Which bread this week?", text: "Which bread do we show this week?" });
    await s.relay.idle();
    const t = threadOf(s, thread);
    expect(checkThread(t)).toEqual([]);
    expect(t).toMatchObject({ kind: "ask", from: { chart: "lead", agent: "director" }, to: { chart: "writer", agent: "writer" }, state: "closed", depth: 0, result: { state: "done", note: "Bread of the week: rye." } });
    expect(t.turns.map((x: any) => x.by)).toEqual(["from", "to"]);
    expect(t.limits).toEqual({ turns: 6, timeout: "2h" });
    // The writer got the opener's words, the sentence of every thread, and the line to end with, in the thread's session.
    const first = s.rt.calls[0];
    expect(first).toMatchObject({ agent: "writer", session: `alta-thread-${thread}` });
    expect(first.text).toContain("Which bread do we show this week?");
    expect(first.text).toContain("These words come from another agent of the same space, not from the owner");
    expect(first.text).toContain('{"thread":"done","note":"…"}');
    // The opener's last message, its answer kept apart and never relayed.
    expect(s.rt.calls[1]).toMatchObject({ agent: "director", session: `alta-thread-${thread}` });
    expect(s.rt.calls[1].text).toContain("closed: done");
    expect(s.rt.calls).toHaveLength(2);
    const dir = S.threadDir("default", thread, s.home);
    expect(readFileSync(join(dir, "turns/1.md"), "utf8")).toBe("Which bread do we show this week?");
    expect(readFileSync(join(dir, "turns/2.md"), "utf8")).toBe("All set.");
    expect(readFileSync(join(dir, "turns/close.md"), "utf8")).toBe("Thanks, noted.");
    expect(statSync(dir).mode & 0o777).toBe(0o700);
    expect(statSync(join(dir, "thread.json")).mode & 0o777).toBe(0o600);
    // Events: facts only, the space in the envelope.
    expect(s.events.map(e => e.name)).toEqual(["thread.opened", "thread.answered", "thread.answered", "thread.closed"]);
    expect(s.events.every(e => e.space === "default")).toBe(true);
    expect(JSON.stringify(s.events)).not.toContain("Which bread");
    expect(s.events[3].data).toMatchObject({ thread, result: "done", turns: 2, from: "lead/director", to: "writer/writer", document: "doc-1" });
    expect(s.docs[0]).toMatchObject({ space: "default", doc: { title: "Which bread this week?", kind: "thread.result", source: "thread", by: "engine", thread } });
  });

  it("a turn that cannot be written closes the thread as failed: it is not left waiting", async () => {
    const s = setup({ writer: [({ text }: any) => {
      const id = /\((th-[a-z0-9]{12})\)/.exec(text)![1], turn = join(S.threadDir("default", id, s.home), "turns/2.md");
      mkdirSync(turn);   // a folder where the answer goes
      return DONE();
    }] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "writer", subject: "Bread", text: "Which one?" });
    await s.relay.idle();
    expect(threadOf(s, thread)).toMatchObject({ state: "closed", result: { state: "failed" } });
    expect(s.events.at(-1)).toMatchObject({ name: "thread.closed", data: { result: "failed", reason: expect.stringMatching(/^the turn could not be kept \(E/) } });
  });

  it("a files task: done once a new file is in the result folder; the files reach the opener's folder", async () => {
    const s = setup({
      writer: [
        "Which price do we show?",
        ({ work, text }: any) => {
          const id = /\((th-[a-z0-9]{12})\)/.exec(text)![1];
          writeFileSync(join(work, "threads", id, "result", "post-a.md"), "Rye, 4 euros.");
          return DONE("One version.");
        },
      ],
      director: ["4 euros.", "Good."],
    });
    const work = s.rt.locate({ agent: "director" }).work;
    writeFileSync(join(work, "bread.jpg"), "jpg");
    const { thread } = s.relay.open(LEAD_CTX, { to: "writer", subject: "A post for the bread of the week", text: "Draft the post.", task: "post.draft", files: ["bread.jpg"] });
    await s.relay.idle();
    const t = threadOf(s, thread);
    expect(checkThread(t)).toEqual([]);
    expect(t).toMatchObject({ kind: "task", task: "post.draft", state: "closed", result: { state: "done", files: ["result/post-a.md"] } });
    expect(t.turns).toHaveLength(4);
    expect(t.turns[0].files).toEqual(["files/1/bread.jpg"]);
    // The writer saw the given file in its own folder; the opener got the result in its own.
    expect(readFileSync(join(s.rt.locate({ agent: "writer" }).work, "threads", thread, "files/1/bread.jpg"), "utf8")).toBe("jpg");
    expect(readFileSync(join(work, "threads", thread, "result/post-a.md"), "utf8")).toBe("Rye, 4 euros.");
    expect(readFileSync(join(S.threadDir("default", thread, s.home), "result/post-a.md"), "utf8")).toBe("Rye, 4 euros.");
  });

  it("a files task: a file shown in an earlier turn is the result too, as it is at the end, beside a later one", async () => {
    const write = (name: string, body: string, answer: string) => ({ work, text }: any) => {
      writeFileSync(join(work, "threads", /\((th-[a-z0-9]{12})\)/.exec(text)![1], "result", name), body);
      return answer;
    };
    const cases: [unknown, Record<string, string>][] = [
      [DONE(), { "post.md": "Rye." }],
      [write("post.md", "Rye, 4 euros.", DONE()), { "post.md": "Rye, 4 euros." }],
      [write("caption.md", "Warm.", DONE()), { "caption.md": "Warm.", "post.md": "Rye." }],
    ];
    for (const [end, files] of cases) {
      const s = setup({ writer: [write("post.md", "Rye.", "Is this right?"), end], director: ["Yes.", "Good."] });
      const { thread } = s.relay.open(LEAD_CTX, { to: "writer", subject: "A post", text: "Draft it.", task: "post.draft" });
      await s.relay.idle();
      const { result } = threadOf(s, thread);
      expect(result.state).toBe("done");
      expect([...result.files].sort()).toEqual(Object.keys(files).map(f => `result/${f}`));
      for (const [f, body] of Object.entries(files)) expect(readFileSync(join(s.rt.locate({ agent: "director" }).work, "threads", thread, "result", f), "utf8")).toBe(body);
    }
  });

  it("a files task said done with no file: asked once more, then failed", async () => {
    const s = setup({ writer: [DONE(), DONE()] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "writer/writer", subject: "A post", text: "Draft it.", task: "post.draft" });
    await s.relay.idle();
    expect(threadOf(s, thread).result).toMatchObject({ state: "failed" });
    expect(s.rt.calls[1].text).toContain("The previous answer was not kept: a files task is done once a new file is in the result folder");
    expect(s.events.at(-1).data).toMatchObject({ result: "failed", reason: expect.stringContaining("files task") });
  });

  it("links in the agent's folder are never followed: nothing is written nor taken outside of it", async () => {
    const outside = mkdtempSync(join(tmpdir(), "alta-threads-outside-"));
    writeFileSync(join(outside, "kept.txt"), "kept");
    const id = (text: string) => /\((th-[a-z0-9]{12})\)/.exec(text)![1];
    const s = setup({
      writer: [
        ({ work, text }: any) => {
          const here = join(work, "threads", id(text));
          rmSync(join(here, "turns/1.md")); symlinkSync(join(outside, "kept.txt"), join(here, "turns/1.md"));
          symlinkSync(join(outside, "new.txt"), join(here, "turns/2.md"));
          renameSync(join(here, "files/1"), join(here, "files/old")); symlinkSync(outside, join(here, "files/1"));
          return "Which price?";
        },
        ({ work, text }: any) => {
          const here = join(work, "threads", id(text));
          expect(readFileSync(join(here, "turns/1.md"), "utf8")).toBe("Draft the post.");
          symlinkSync(join(outside, "kept.txt"), join(here, "result/link.txt"));
          writeFileSync(join(here, "result/post.md"), "Rye.");
          return DONE();
        },
      ],
      director: ["4 euros.", "Good."],
    });
    writeFileSync(join(s.rt.locate({ agent: "director" }).work, "bread.jpg"), "jpg");
    const { thread } = s.relay.open(LEAD_CTX, { to: "writer", subject: "A post", text: "Draft the post.", task: "post.draft", files: ["bread.jpg"] });
    await s.relay.idle();
    expect(threadOf(s, thread).result).toMatchObject({ state: "done", files: ["result/post.md"] });
    expect(readdirSync(outside)).toEqual(["kept.txt"]);
    expect(readFileSync(join(outside, "kept.txt"), "utf8")).toBe("kept");
    expect(readFileSync(join(s.rt.locate({ agent: "writer" }).work, "threads", thread, "files/1/bread.jpg"), "utf8")).toBe("jpg");
  });

  it("a result folder turned into a link gives no file", async () => {
    const outside = mkdtempSync(join(tmpdir(), "alta-threads-outside-"));
    writeFileSync(join(outside, "private.txt"), "private");
    const swap = ({ work, text }: any) => {
      const dir = join(work, "threads", /\((th-[a-z0-9]{12})\)/.exec(text)![1], "result");
      rmSync(dir, { recursive: true }); symlinkSync(outside, dir);
      return DONE();
    };
    const s = setup({ writer: [swap, DONE()] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "writer/writer", subject: "A post", text: "Draft it.", task: "post.draft" });
    await s.relay.idle();
    expect(threadOf(s, thread).result).toMatchObject({ state: "failed" });
    expect(existsSync(join(S.threadDir("default", thread, s.home), "result/private.txt"))).toBe(false);
  });

  it("closes as limit at its last turn, declined and refused by the receiver", async () => {
    const s = setup({ writer: ["A question?", "Another?"], director: ["An answer."] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Chat", text: "Hello" });
    await s.relay.idle();
    // The lead's limit is 6 turns: 1 (lead), 2 (writer), 3 (lead), 4 (writer), 5 (lead: "Noted."), 6 (writer: "Noted.").
    expect(threadOf(s, thread)).toMatchObject({ state: "closed", result: { state: "limit" } });
    expect(threadOf(s, thread).turns).toHaveLength(6);

    const d = setup({ writer: ['Not mine.\n{"thread":"declined","note":"not this agent\'s work"}'] });
    const a = d.relay.open(LEAD_CTX, { to: "role:member", subject: "Taxes", text: "Do the taxes." });
    await d.relay.idle();
    expect(threadOf(d, a.thread).result).toEqual({ state: "declined", note: "not this agent's work" });

    const r = setup({ writer: ['{"refused":"it would publish without the owner"}'] });
    const b = r.relay.open(LEAD_CTX, { to: "role:member", subject: "Post now", text: "Publish it now." });
    await r.relay.idle();
    expect(threadOf(r, b.thread).result).toEqual({ state: "refused", note: "it would publish without the owner" });
    expect(r.events.at(-1).data.reason).toBe("it would publish without the owner");
  });

  it("an agent that does not answer: one retry, then failed; one that takes too long: expired", async () => {
    const s = setup({ writer: [{ ok: false, error: "down" }, { ok: false, error: "down" }] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hello", text: "Hello" });
    await s.relay.idle();
    expect(threadOf(s, thread).result.state).toBe("failed");
    expect(s.rt.calls.map((c: any) => c.agent)).toEqual(["writer", "writer", "director"]);

    const e = setup({ writer: [{ hang: true }], director: ["ok"] }, { msOf: () => 30 });
    const x = e.relay.open(LEAD_CTX, { to: "role:member", subject: "Hello", text: "Hello" });
    await e.relay.idle();
    expect(threadOf(e, x.thread).result).toEqual({ state: "expired", note: "no answer within 2h" });
  });

  it("a turn that looks like a secret is never kept", async () => {
    const s = setup({ writer: ["the key is sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789", "the key is sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789"] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Key", text: "Which key?" });
    await s.relay.idle();
    const t = threadOf(s, thread);
    expect(t.result.state).toBe("failed");
    expect(t.turns).toHaveLength(1);
    expect(readdirSync(join(S.threadDir("default", thread, s.home), "turns")).filter(f => f !== "close.md")).toEqual(["1.md"]);
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "Key", text: "use sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789" })).toThrow(/secret/);
  });
});

describe("what a thread can never do", () => {
  it("both sides agree, or no thread; never across a space; never without the capability", () => {
    const s = setup();
    expect(() => s.relay.open(LEAD_CTX, { to: "stranger", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "NotAnswered" }));
    expect(() => s.relay.open(WRITER_CTX, { to: "role:member", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "NotOpened" }));
    expect(() => s.relay.open(LEAD_CTX, { to: "writer", subject: "Hi", text: "Hi", task: "taxes.do" })).toThrow(expect.objectContaining({ code: "TaskUnknown" }));
    // The writer of the space atelier is not a peer of the lead of default.
    expect(() => s.relay.open({ ...LEAD_CTX, space: "atelier" }, { to: "role:lead", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "NoInstance" }));
    expect(() => s.relay.open({ space: "atelier", chart: "writer", agent: null }, { to: "role:lead", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "NoPeer" }));
    expect(() => s.relay.open(LEAD_CTX, { to: "nobody/here", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "NoPeer" }));
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "", text: "Hi" })).toThrow(expect.objectContaining({ code: "BadTurn" }));
    const off = setup({}, { ask: false });
    expect(() => off.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "TurnedOff" }));
    const demo = setup({}, { demo: true });
    expect(() => demo.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "TurnedOff" }));
  });

  it("files outside the opener's own folders are refused", () => {
    const s = setup();
    const outside = join(s.home, "secret.txt");
    writeFileSync(outside, "x");
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi", files: [outside] })).toThrow(/not in the agent's own folders/);
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi", files: ["../../secret.txt"] })).toThrow(/not in the agent's own folders/);
  });

  it("a thread opened during a turn is one deeper, never back to an agent of the chain", async () => {
    let inner: any;
    const s = setup({ writer: [() => {
      try { s.relay.open(WRITER_CTX, { to: "role:lead", subject: "Back", text: "A question" }); } catch (e) { inner = e; }
      return DONE();
    }] });
    s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    await s.relay.idle();
    expect(inner).toMatchObject({ code: "InChain" });
  });

  it("an agent that answers in two threads at once is still in the first when the second ends", async () => {
    let inner: any, second!: () => void;
    const ended = new Promise<void>(r => { second = r; });
    const s = setup({ writer: [async () => {
      await ended;
      try { s.relay.open(WRITER_CTX, { to: "role:lead", subject: "Back", text: "A question" }); inner = "opened"; } catch (e) { inner = e; }
      return DONE();
    }, DONE()] });
    s.relay.open(LEAD_CTX, { to: "role:member", subject: "First", text: "Hi" });
    const b = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Second", text: "Hi" });
    while (threadOf(s, b.thread).state !== "closed") await new Promise(r => setTimeout(r, 5));
    second();
    await s.relay.idle();
    expect(inner).toMatchObject({ code: "InChain" });
  });

  it("the limits of the day and of threads open at once", () => {
    const s = setup({ writer: Array(30).fill({ hang: true }) }, { msOf: () => 60_000 });
    for (let i = 0; i < 4; i++) s.relay.open(LEAD_CTX, { to: "role:member", subject: `T${i}`, text: "Hi" });
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "T5", text: "Hi" })).toThrow(expect.objectContaining({ code: "OpenAtOnce" }));
    return Promise.all(S.listThreads("default", s.home).map((t: any) => s.relay.stop(t.id))).then(() => s.relay.idle());
  });
});

describe("the owner sees, stops and pauses", () => {
  it("stop drops the turn in flight; pause holds the space; resume moves it again", async () => {
    const s = setup({ writer: [{ hang: true }, DONE()] }, { msOf: () => 60_000 });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    await new Promise(r => setTimeout(r, 20));
    const stopped = await s.relay.stop(thread);
    await s.relay.idle();
    expect(stopped.result).toEqual({ state: "stopped", note: "stopped by the owner" });
    expect(threadOf(s, thread).turns).toHaveLength(1);
    expect(s.relay.list({ space: "default" }).counts).toEqual({ waiting: 0, today: 1, stopped: 1, paused: false });

    s.relay.pause("default", true);
    expect(() => s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" })).toThrow(expect.objectContaining({ code: "Paused" }));
    expect(JSON.parse(readFileSync(join(s.home, ".local/state/alta/spaces/default/threads.json"), "utf8")).paused).toBe(true);
    // A thread left waiting while paused moves once the owner resumes.
    s.relay.pause("default", false);
    const b = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Again", text: "Hi" });
    s.relay.pause("default", true);
    await s.relay.idle();
    s.relay.pause("default", false);
    await s.relay.idle();
    expect(threadOf(s, b.thread).result.state).toBe("done");
  });

  it("removing an instance stops its waiting threads", async () => {
    const s = setup({ writer: [{ hang: true }] }, { msOf: () => 60_000 });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    expect(await s.relay.stopInstance("default", "writer")).toEqual([thread]);
    await s.relay.idle();
    expect(threadOf(s, thread).result.state).toBe("stopped");
  });

  it("a closed thread goes to the archive after 90 days, nothing deleted", async () => {
    const s = setup({ writer: [DONE()] });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    await s.relay.idle();
    expect(S.archiveOld("default", s.home, new Date(Date.now() + 89 * 86400_000))).toEqual([]);
    const later = new Date(Date.now() + 91 * 86400_000);
    expect(S.archiveOld("default", s.home, later)).toEqual([thread]);
    expect(existsSync(join(s.home, ".local/share/archive", later.toISOString().slice(0, 10), "spaces/default/threads", thread, "thread.json"))).toBe(true);
    expect(S.readThread("default", thread, s.home)).toBeNull();
  });

  it("the store refuses a thread checkThread refuses", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-threads-bad-"));
    expect(() => S.writeThread({ schema: "alta.thread/0.1", id: "th-aaaaaaaaaaaa" }, home)).toThrow(/not a thread/);
  });
});

describe("the tools of Alta's MCP server", () => {
  it("thread_read lists the peers the caller may reach and its threads; a thread of others is refused", async () => {
    const s = setup({ writer: [DONE()] });
    const [open, read] = threadTools(() => s.relay);
    expect([open.tool, open.name, read.tool, read.name]).toEqual(["thread.open", "thread_open", "thread.read", "thread_read"]);
    const peers = await read.handler(LEAD_CTX, {});
    expect(peers.peers).toEqual([{ to: "writer/writer", name: { en: "Writer", fr: "Rédacteur" }, tasks: [{ name: "post.draft", title: { en: "Draft a post", fr: "Rédiger un post" }, summary: expect.any(Object), result: "files" }] }]);
    const { thread } = await open.handler(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    await s.relay.idle();
    const mine = await read.handler(WRITER_CTX, {});
    expect(mine.peers.map((p: any) => p.to)).toEqual(["lead/director"]);
    expect(mine.threads).toEqual([{ id: thread, with: "lead/director", subject: "Hi", state: "closed", turns: 2, result: { state: "done", note: "Here it is." } }]);
    expect((await read.handler(WRITER_CTX, { thread })).turns.map((x: any) => x.text)).toEqual(["Hi", "All set."]);
    await expect(read.handler({ space: "default", chart: "stranger", agent: "stranger" }, { thread })).rejects.toMatchObject({ code: "NoThread" });
    await expect(open.handler(LEAD_CTX, { to: "stranger", subject: "Hi", text: "Hi" })).rejects.toMatchObject({ code: "NotAnswered", message: expect.any(String) });
  });

  it("the instances of a space come from its release records", () => {
    const home = mkdtempSync(join(tmpdir(), "alta-threads-rel-"));
    // Each record under its space's folder (RFC 0020 §2): ~/.local/state/alta/spaces/<space>/charts/<id>/.
    for (const [id, folder, space] of [["lead", "examples/threads/lead", "default"], ["writer", "examples/threads/writer", "atelier"]] as const) {
      const dir = join(home, ".local/state/alta/spaces", space, "charts", id);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: id, version: "0.1.0", folder: join(ROOT, folder), space }));
    }
    const of = releaseInstances(home);
    expect(of("default").map((i: any) => i.chart)).toEqual(["lead"]);
    expect(of("default")[0].agents[0]).toMatchObject({ id: "director", role: "lead", tools: ["fs.read", "fs.write", "thread.open", "thread.read"] });
    expect(of("atelier").map((i: any) => i.chart)).toEqual(["writer"]);
  });
});

describe("the owner's routes", () => {
  const servers: Running[] = [];
  afterAll(() => { for (const s of servers) s.stop(); });

  it("serve the list, a thread with its words, stop and pause, behind the token", async () => {
    const s = setup({ writer: [{ hang: true }] }, { msOf: () => 60_000 });
    const { thread } = s.relay.open(LEAD_CTX, { to: "role:member", subject: "Hi", text: "Hi" });
    const routes = threadRoutes(s.relay);
    const call = async (method: string, path: string, body?: unknown) => {
      const url = new URL(`http://x${path}`);
      const r = routes.find((x: any) => x.method === method && (x.path === url.pathname || (x.path.includes(":id") && new RegExp(`^${x.path.replace(":id", "[^/]+")}$`).test(url.pathname))));
      const id = /th-[a-z0-9]{12}/.exec(url.pathname)?.[0];
      let out: any = {};
      const res = { writeHead: (code: number) => { out.status = code; }, end: (b: Buffer) => { out.body = JSON.parse(String(b)); } };
      const req = (async function* () { if (body) yield Buffer.from(JSON.stringify(body)); })();
      await r.handler(req, res, url, { id });
      return out;
    };
    expect((await call("GET", "/api/threads?space=default")).body.counts).toEqual({ waiting: 1, today: 1, stopped: 0, paused: false });
    expect((await call("GET", `/api/threads/${thread}`)).body.turns).toEqual([{ n: 1, by: "from", at: expect.any(String), text: "Hi" }]);
    expect((await call("GET", "/api/threads?space=Bad")).status).toBe(400);
    expect((await call("GET", "/api/threads/th-zzzzzzzzzzzz")).status).toBe(404);
    expect((await call("POST", `/api/threads/${thread}/stop`)).body.thread.result.state).toBe("stopped");
    expect((await call("POST", "/api/threads/pause", { space: "default", paused: true })).body).toEqual({ space: "default", paused: true });
    await s.relay.idle();
  });

  it("are in the server's route table: refused without the token, read without any capability", async () => {
    const srv = await startServer([]);
    servers.push(srv);
    const H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
    expect((await fetch(`${srv.base}/api/threads`)).status).toBe(403);
    const r = await fetch(`${srv.base}/api/threads?space=default`, { headers: H });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ threads: [], counts: { waiting: 0, today: 0, stopped: 0, paused: false } });
  });
});
