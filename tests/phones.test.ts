// Phones (RFC 0036): a step's `phone` and its validator, the guards of one act, the lease a step lends its agent, the
// tools phone.see and phone.act of Alta's own server, the adapter's verbs on the fake openclaw (its argv included),
// the machine's document, and two runs of the local engine that drive the fake phone of tests/fakes: one from the home
// screen to "Post" with the caption the owner agreed, one stopped by a guard. Everything in a temporary home.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-phones-"));
Object.assign(process.env, sandboxEnv(HOME), { FAKE_OPENCLAW_PHONE: "1", ALTA_FLOWS_HOME: join(HOME, "flows") });
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_EVENTS_HOME", "ALTA_FLOW_AGENTS"]) delete process.env[k];

const { checkFlow } = await import("../core/flows/flow");
const PH = await import("../core/phones/phone");
const { checkSystem, emptyDocument } = await import("../core/system/document");
const lease = await import("../server/phones/lease.mjs" as any);
const { phoneTools } = await import("../server/alta-mcp/tools/phone.mjs" as any);
const { loadTools } = await import("../server/alta-mcp/loader.mjs" as any);
const OC = await import("../runtimes/openclaw/lib/phones.mjs" as any);
const rt = await import("../server/runtimes/index.mjs" as any);
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const { buildDocument, observePhones } = await import("../server/system/document.mjs" as any);

const APP = "com.example.video";
const rules = (f: unknown) => checkFlow(f).map(p => /\(([a-z.-]+)\)$/.exec(p)?.[1]);
const flowOf = (steps: any[], inputs: any = {}) => ({ schema: "alta.flow/0.1", id: "post-video", version: "0.1.0", title: { en: "Post", fr: "Publier" }, chart: "social", inputs, steps });
const write = { id: "write", title: { en: "Caption" }, by: "agent", agent: "social", brief: "briefs/write.md", writes: ["caption"], timeout: "5m" };
const review = { id: "approve", title: { en: "Approve" }, by: "human", ask: "review", after: ["write"], reads: ["caption"], verdict: { back: "write" } };
const post = (phone: any, extra: any = {}) => ({ id: "post", title: { en: "Post" }, by: "agent", agent: "social", brief: "briefs/post.md", after: ["approve"], reads: ["caption"], tools: ["phone.see", "phone.act"], phone, timeout: "10m", ...extra });
const PHONE_INPUT = { phone: { kind: "text", label: { en: "Phone" } } };

describe("a step's phone (alta-flow §4.1, flow.phone)", () => {
  it("accepts a phone named by an input, with apps, acts and covers a person reviewed", () => {
    expect(checkFlow(flowOf([write, review, post({ node: { from: "phone" }, apps: [APP], acts: 40, covers: "caption" })], PHONE_INPUT))).toEqual([]);
    expect(checkFlow(flowOf([write, review, post({ node: "fake-phone-1", apps: [APP] })]))).toEqual([]);
  });
  it("refuses what it cannot hold", () => {
    const bad = (phone: any, extra: any = {}, inputs: any = PHONE_INPUT, steps = [write, review]) => rules(flowOf([...steps, post(phone, extra)], inputs));
    expect(bad({ node: "fake-phone-1", apps: [] })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: ["notapackage"] })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: [APP, APP] })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: [APP], acts: 201 })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: [APP], acts: 0 })).toContain("flow.phone");
    expect(bad({ node: { from: "nope" }, apps: [APP] })).toContain("flow.phone");
    expect(bad({ node: "a/b", apps: [APP] })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: [APP], extra: 1 })).toContain("flow.unknown-key");
    // covers: read by the step, and agreed by a person (a review after its writer, before this step)
    expect(bad({ node: "fake-phone-1", apps: [APP], covers: "other" })).toContain("flow.phone");
    expect(bad({ node: "fake-phone-1", apps: [APP], covers: "caption" }, { after: ["write"] }, PHONE_INPUT, [write])).toContain("flow.phone");
    // the tools go with the field, both ways
    expect(bad({ node: "fake-phone-1", apps: [APP] }, { tools: ["phone.see"] })).toContain("flow.phone");
    expect(rules(flowOf([write, review, { ...post(undefined), phone: undefined }]))).toContain("flow.phone");
    expect(rules(flowOf([{ ...write, tools: ["phone.act"] }]))).toContain("flow.phone");
    expect(rules(flowOf([{ id: "h", title: { en: "H" }, by: "human", ask: "text", writes: ["t"], phone: { node: "x1", apps: [APP] } }]))).toContain("flow.phone");
  });
  it("a file input given at start is what the owner agreed", () => {
    const inputs = { ...PHONE_INPUT, texts: { kind: "file", label: { en: "Texts" } } };
    expect(checkFlow(flowOf([post({ node: { from: "phone" }, apps: [APP], covers: "texts" }, { after: undefined, reads: ["texts"] })], inputs))).toEqual([]);
  });
});

describe("the guards of one act (core/phones/phone.ts actRefusal)", () => {
  const NOW = "2026-12-15T10:00:00.000Z";
  const base = (patch: any = {}): any => ({
    format: PH.LEASE_FORMAT, scope: "machine", chart: "social", agent: "social", node: "fake-phone-1", apps: [APP], acts: 3, left: 3,
    covers: { texts: ["Hello"] }, run: "r", step: "post", dir: "/x", journal: "/x/j", startedAt: NOW, expires: "2026-12-15T11:00:00.000Z",
    snapshot: { id: "s1", package: APP, at: NOW, refs: ["caption", "pin", "post"], secret: ["pin"] }, ...patch,
  });
  const code = (l: any, a: any, id = "s1") => PH.actRefusal(l, id, a, NOW)?.code ?? "ok";
  it("lets an act of the step's app through", () => {
    expect(code(base(), { type: "activate", ref: "post" })).toBe("ok");
    expect(code(base(), { type: "set_text", ref: "caption", text: "Hello" })).toBe("ok");
  });
  it("refuses with a code the agent can read", () => {
    expect(code(null, { type: "wait", ms: 10 })).toBe("NoLease");
    expect(code(base({ expires: NOW }), { type: "wait", ms: 10 })).toBe("NoLease");
    expect(code(base({ stopped: { code: "UnexpectedScreen", reason: "x", at: NOW } }), { type: "wait", ms: 10 })).toBe("Stopped");
    expect(code(base({ snapshot: undefined }), { type: "wait", ms: 10 })).toBe("NotSeen");
    expect(code(base(), { type: "wait", ms: 10 }, "s0")).toBe("StaleSnapshot");
    expect(code(base({ snapshot: { ...base().snapshot, used: true } }), { type: "wait", ms: 10 })).toBe("StaleSnapshot");
    expect(code(base({ left: 0 }), { type: "wait", ms: 10 })).toBe("NoActsLeft");
    expect(code(base(), { type: "launch", app: APP })).toBe("BadAction");
    expect(code(base(), { type: "set_text", ref: "caption", text: "Hello!" })).toBe("NotCovered");
    expect(code(base({ covers: undefined }), { type: "set_text", ref: "caption", text: "Hello" })).toBe("NotCovered");
    expect(code(base(), { type: "set_text", ref: "pin", text: "Hello" })).toBe("SecretField");
    expect(code(base(), { type: "activate", ref: "ghost" })).toBe("UnknownTarget");
  });
  it("on the home screen only what opens an app; anywhere else the step stops", () => {
    const home = (pkg: string, more: any = {}) => base({ snapshot: { ...base().snapshot, package: pkg, refs: ["icon"], secret: [] }, ...more });
    expect(code(home("com.android.launcher3"), { type: "activate", ref: "icon" })).toBe("ok");
    expect(code(home("com.android.launcher3"), { type: "global_action", name: "home" })).toBe("ok");
    expect(code(home("com.android.launcher3"), { type: "global_action", name: "notifications" })).toBe("AppNotAllowed");
    expect(code(home("com.android.launcher3"), { type: "set_text", ref: "icon", text: "Hello" })).toBe("AppNotAllowed");
    expect(code(home("com.miui.home"), { type: "activate", ref: "icon" })).toBe("UnexpectedScreen");
    expect(code(home("com.miui.home", { launcher: "com.miui.home" }), { type: "activate", ref: "icon" })).toBe("ok");
    const r = PH.actRefusal(home("com.example.messages"), "s1", { type: "global_action", name: "back" }, NOW);
    expect(r).toMatchObject({ code: "UnexpectedScreen", stop: true });
  });
  it("a secret's field is found by its flags, its role or its words; its text never reaches the agent", () => {
    expect(PH.secretNode({ flags: { password: true } })).toBe(true);
    expect(PH.secretNode({ role: "password_field" })).toBe(true);
    expect(PH.secretNode({ viewId: "account_password" })).toBe(true);
    expect(PH.secretNode({ contentDescription: "Code de vérification" })).toBe(true);
    expect(PH.secretNode({ viewId: "caption_input" })).toBe(false);
    expect(PH.secretNode({ viewId: "spinner" })).toBe(false);
    expect(PH.secretNode({ contentDescription: "compass" })).toBe(false);
    const s = PH.screenForAgent({ snapshotId: "s", package: APP, nodes: [{ ref: "p", viewId: "pin_code", text: "1234" }, { ref: "c", text: "hi" }] });
    expect(s.nodes).toEqual([{ ref: "p", viewId: "pin_code" }, { ref: "c", text: "hi" }]);
  });
  it("the journal keeps a typed text by its index, never the text", () => {
    expect(PH.actLine(base(), { type: "set_text", ref: "caption", text: "Hello" })).toEqual({ type: "set_text", ref: "caption", covers: 0 });
  });
  it("covers.json", () => {
    expect(PH.coversOf({ texts: ["a"] })).toEqual({ texts: ["a"] });
    for (const bad of [null, {}, { texts: [] }, { texts: [""] }, { texts: ["x".repeat(2201)] }, { texts: ["a"], more: 1 }]) expect(PH.coversOf(bad)).toHaveProperty("problem");
  });
});

describe("the adapter openclaw (alta-runtime §3.3)", () => {
  it("lists the Android nodes, with or without their screen control, never the Mac", async () => {
    expect(OC.phonesOf({ nodes: [{ nodeId: "m", platform: "macOS 27", deviceFamily: "Mac", connected: true }, { nodeId: "p", displayName: "Pixel", platform: "Android 15 (SDK 35)", modelIdentifier: "Pixel 9", connected: false, commands: ["mobile.ui.observe"], lastSeenAtMs: 0 }] }))
      .toEqual([{ id: "p", name: "Pixel", model: "Pixel 9", connected: false, accessibility: false }]);
    expect(await rt.call("openclaw", "phones", {}, "check")).toEqual({ phones: [{ id: "fake-phone-1", name: "Fake Pixel", model: "Pixel 9", connected: true, accessibility: true, lastSeen: "2026-12-15T09:00:00.000Z" }] });
  });
  it("invokes the node's commands by a constant argv, the JSON one argument", async () => {
    expect(OC.invokeArgs("fake-phone-1", "mobile.ui.act", { snapshotId: "s", action: { type: "wait", ms: 5 } }))
      .toEqual(["nodes", "invoke", "--node", "fake-phone-1", "--command", "mobile.ui.act", "--params", '{"snapshotId":"s","action":{"type":"wait","ms":5}}', "--invoke-timeout", "15000"]);
    expect(OC.payloadOf('{"ok":true,"payload":null,"payloadJSON":"{\\"code\\":\\"ok\\"}"}')).toEqual({ code: "ok" });
    expect(OC.payloadOf('{"ok":false}')).toBeNull();
    const before = calls(HOME).length;
    const screen = await rt.call("openclaw", "phone.see", { node: "fake-phone-1" }, "check");
    expect(screen.package).toBe("com.android.launcher3");
    const last = calls(HOME).slice(before).at(-1)!;
    expect(last.argv).toEqual(["nodes", "invoke", "--node", "fake-phone-1", "--command", "mobile.ui.observe", "--params", "{}", "--invoke-timeout", "15000"]);
    expect(await rt.call("openclaw", "phone.act", { node: "fake-phone-1", snapshotId: "old", action: { type: "wait", ms: 5 } })).toEqual({ code: "target_stale", message: "observe again" });
    expect(await rt.call("openclaw", "phone.see", { node: "nobody" }, "check")).toMatchObject({ code: "PhoneUnreachable" });
    expect(await rt.call("openclaw", "phone.see", { node: "a;b" }, "check")).toMatchObject({ code: "BadInput" });
  });
  it("Hermes reaches no phone: it says phones none and has no such verb", () => {
    expect(rt.adapter("hermes")?.manifest.capabilities.phones).toBe("none");
    expect(rt.answers("hermes", "phones", "check")).toBe(false);
  });
});

describe("the machine's document (alta-system-1 §3d)", () => {
  it("lists the phones the runtime answers, checked by checkSystem", async () => {
    const answer = await observePhones();
    const doc = buildDocument({ target: "m-test01", at: "2026-12-15T10:00:00Z", releases: [], phones: answer });
    expect(doc.phones).toEqual([{ id: "fake-phone-1", name: "Fake Pixel", model: "Pixel 9", connected: true, accessibility: true, lastSeen: "2026-12-15T09:00:00.000Z" }]);
    expect(checkSystem(doc)).toEqual([]);
    expect(buildDocument({ target: "m-test01", at: "2026-12-15T10:00:00Z", releases: [], phones: { phones: "unknown" } }).phones).toBeUndefined();
    const empty = emptyDocument("m-test01", "2026-12-15T10:00:00Z");
    expect(checkSystem({ ...empty, phones: [{ id: "a", name: "A", connected: true, accessibility: "yes" }] }).join()).toMatch(/system\.phone/);
    expect(checkSystem({ ...empty, phones: [{ id: "a", name: "A", connected: true, accessibility: true, ip: "10.0.0.2" }] }).join()).toMatch(/system\.key/);
  });
});

// ---------------------------------------------------------------- the lease and the tools

const RUN_DIR = join(HOME, "a-run");
const who = { scope: "machine", chart: "social", agent: "social" };
const ctx = (now = new Date()) => ({ home: HOME, space: null, chart: "social", instance: "machine/social", agent: "social", now });
function runningRun(id = "r1", key = "post") {
  mkdirSync(RUN_DIR, { recursive: true });
  writeFileSync(join(RUN_DIR, "run.json"), JSON.stringify({ id, state: "running", steps: { [key]: { state: "running" } } }));
}
function lent(patch: any = {}) {
  const now = Date.now();
  const l = { format: PH.LEASE_FORMAT, ...who, node: "fake-phone-1", apps: [APP], acts: 40, left: 40, covers: { texts: ["Hello from the test"] }, run: "r1", step: "post", dir: RUN_DIR, journal: join(RUN_DIR, "logs/post.r1.phone.jsonl"), startedAt: new Date(now).toISOString(), expires: new Date(now + 600_000).toISOString(), ...patch };
  expect(lease.lend(l)).toMatchObject({ ok: true });
  return l;
}
const tools = Object.fromEntries(phoneTools().map((t: any) => [t.name, t]));
const see = () => tools.phone_see.handler(ctx());
const act = (snapshotId: string, action: any) => tools.phone_act.handler(ctx(), { snapshotId, action });
const refused = async (p: Promise<unknown>) => { try { await p; return "ok"; } catch (e: any) { return e.code; } };
const resetPhone = () => writeFileSync(join(HOME, ".fake-openclaw-phone.json"), JSON.stringify({ screen: "launcher", back: [], n: 0, caption: "", posted: null, acts: 0 }));

describe("the lease and the tools phone_see, phone_act (RFC 0036 §4, §5)", () => {
  beforeEach(() => { resetPhone(); runningRun(); });
  it("are tools of Alta's own server", async () => {
    const names = (await loadTools()).map((t: any) => t.name);
    expect(names).toEqual(expect.arrayContaining(["phone_see", "phone_act"]));
  });
  it("refuse without a lease, and once the run no longer says the step runs", async () => {
    expect(await refused(see())).toBe("NoLease");
    const l = lent();
    expect(lease.readLease(who)).toMatchObject({ node: "fake-phone-1" });
    writeFileSync(join(RUN_DIR, "run.json"), JSON.stringify({ id: "r1", state: "done", steps: { post: { state: "done" } } }));
    expect(lease.readLease(who)).toBeNull();
    expect(await refused(see())).toBe("NoLease");
    runningRun();
    expect(lease.takeBack(l)).toMatchObject({ run: "r1" });
    expect(lease.readLease(who)).toBeNull();
  });
  it("one agent, one phone: a second lease of the same agent or phone is refused", () => {
    const l = lent();
    expect(lease.lend({ ...l, run: "r2", step: "post" })).toHaveProperty("error");
    expect(lease.lend({ ...l, agent: "other", run: "r2" })).toHaveProperty("error");
    lease.takeBack(l);
  });
  it("hold the guards: a stale look, the budget, a text not agreed, the secret field", async () => {
    const l = lent({ acts: 6, left: 6 });
    const s1 = await see();
    expect(s1.package).toBe("com.android.launcher3");
    expect(s1.actsLeft).toBe(6);
    expect(await act(s1.snapshotId, { type: "activate", ref: "icon-video" })).toEqual({ code: "ok", actsLeft: 5 });
    expect(await refused(act(s1.snapshotId, { type: "activate", ref: "new" }))).toBe("StaleSnapshot");
    let s = await see();
    expect(s.package).toBe(APP);
    await act(s.snapshotId, { type: "activate", ref: "new" });
    s = await see(); await act(s.snapshotId, { type: "activate", ref: "clip-1" });
    s = await see();
    expect(s.windowTitle).toBe("New post");
    expect(s.nodes.find((n: any) => n.ref === "pin")).not.toHaveProperty("text");
    expect(await refused(act(s.snapshotId, { type: "set_text", ref: "caption", text: "Something else" }))).toBe("NotCovered");
    expect(await refused(act(s.snapshotId, { type: "set_text", ref: "pin", text: "Hello from the test" }))).toBe("SecretField");
    expect(await act(s.snapshotId, { type: "set_text", ref: "caption", text: "Hello from the test" })).toMatchObject({ code: "ok" });
    s = await see(); await act(s.snapshotId, { type: "wait", ms: 5 });
    s = await see(); await act(s.snapshotId, { type: "wait", ms: 5 });
    s = await see();
    expect(await refused(act(s.snapshotId, { type: "activate", ref: "post" }))).toBe("NoActsLeft");
    const lines = readFileSync(l.journal, "utf8").trim().split("\n").map(x => JSON.parse(x));
    expect(lines.some(x => x.refused === "NotCovered")).toBe(true);
    expect(lines.find(x => x.act?.type === "set_text")).toMatchObject({ act: { type: "set_text", ref: "caption", covers: 0 }, code: "ok" });
    expect(readFileSync(l.journal, "utf8")).not.toContain("Hello from the test");
    lease.takeBack(l);
  });
  it("an act outside the step's apps stops the step: nothing goes through after", async () => {
    const l = lent();
    let s = await see();
    await act(s.snapshotId, { type: "activate", ref: "icon-messages" });
    s = await see();
    expect(s.package).toBe("com.example.messages");
    expect(await refused(act(s.snapshotId, { type: "activate", ref: "send" }))).toBe("UnexpectedScreen");
    s = await see();
    expect(await refused(act(s.snapshotId, { type: "global_action", name: "back" }))).toBe("Stopped");
    expect(lease.takeBack(l).stopped).toMatchObject({ code: "UnexpectedScreen" });
  });
  it("calls made together go one after the other: a look never gives back an act, nor lifts a stop", async () => {
    const l = lent({ acts: 6, left: 6 });
    const s1 = await see();
    const [, done, s2] = await Promise.all([see(), refused(act(s1.snapshotId, { type: "wait", ms: 5 })), see()]);
    expect(done).toBe("StaleSnapshot");   // the look before it took its turn first
    expect(await act(s2.snapshotId, { type: "wait", ms: 5 })).toMatchObject({ actsLeft: 5 });
    expect((await see()).actsLeft).toBe(5);
    lease.takeBack(l);
  });
  it("a look during which another program acted keeps that program's count and its stop, and is already used", async () => {
    const screen = { snapshotId: "s-1", package: APP, nodes: [] };
    let meanwhile = () => {};
    const [look, doing] = phoneTools(async (verb: string) => { if (verb === "phone.see") { meanwhile(); return screen; } return { code: "ok" }; });
    const l = lent({ acts: 6, left: 6 });
    meanwhile = () => lease.keep({ ...lease.readLease(who), left: 5 });
    expect((await look.handler(ctx())).actsLeft).toBe(5);
    expect(await refused(doing.handler(ctx(), { snapshotId: "s-1", action: { type: "wait", ms: 5 } }))).toBe("StaleSnapshot");
    meanwhile = () => lease.keep({ ...lease.readLease(who), stopped: { code: "UnexpectedScreen", reason: "elsewhere", at: l.startedAt } });
    await look.handler(ctx());
    expect(await refused(doing.handler(ctx(), { snapshotId: "s-1", action: { type: "wait", ms: 5 } }))).toBe("Stopped");
    lease.takeBack(l);
  });
});

// ---------------------------------------------------------------- end to end: a flow's agent step drives the fake phone

const CAPTION = "Morning light over the bay #shorts";
function flowFolder() {
  const dir = mkdtempSync(join(tmpdir(), "alta-phone-flow-"));
  mkdirSync(join(dir, "briefs"), { recursive: true });
  writeFileSync(join(dir, "briefs/write.md"), "Write the caption in covers.json.\n");
  writeFileSync(join(dir, "briefs/post.md"), "Post the clip with the agreed caption, then say what the profile shows.\n");
  writeFileSync(join(dir, "flow.json"), JSON.stringify({
    ...flowOf([write, review, post({ node: { from: "phone" }, apps: [APP], acts: 20, covers: "caption" }, { writes: ["report"] })], PHONE_INPUT),
    outputs: ["report"],
  }));
  return dir;
}

/** The agent: writes the caption, then drives the phone through Alta's tools as an agent would, look by look. */
function agentOf(plan: (look: () => Promise<any>, act: (s: any, a: any) => Promise<any>) => Promise<string>) {
  return async (id: string, _text: string, c: any) => {
    if (c.input.step === "write") {
      writeFileSync(join(c.input.writes.caption, "covers.json"), JSON.stringify({ texts: [CAPTION] }));
      return { ok: true, reply: '{"note":"written"}' };
    }
    expect(lease.readLease(who)).toMatchObject({ node: "fake-phone-1", run: c.input.run, step: "post", left: 20, covers: { texts: [CAPTION] } });
    const tctx = { home: HOME, space: null, chart: "social", instance: "machine/social", agent: id, now: new Date() };
    const said = await plan(() => tools.phone_see.handler(tctx), (s, a) => tools.phone_act.handler(tctx, { snapshotId: s.snapshotId, action: a }).catch((e: any) => ({ refused: e.code })));
    writeFileSync(join(c.input.writes.report, "report.md"), said);
    return { ok: true, reply: `{"note":${JSON.stringify(said)}}` };
  };
}

describe("a flow's agent step drives the fake phone (end to end)", () => {
  beforeEach(resetPhone);
  it("from the home screen to Post, typing the caption the owner agreed; the lease is gone after", async () => {
    const folder = flowFolder();
    const engine = createLocalEngine({ agents: agentOf(async (look, act) => {
      const tap = async (ref: string) => { const s = await look(); return act(s, { type: "activate", ref }); };
      await tap("icon-video"); await tap("new"); await tap("clip-1");
      const s = await look();
      await act(s, { type: "set_text", ref: "caption", text: CAPTION });
      await tap("post");
      const end = await look();
      return end.nodes.find((n: any) => n.ref === "posted").text;
    }) });
    const run = engine.start({ folder, inputs: { phone: "fake-phone-1" }, id: "20261215-phone1" });
    await engine.idle(run.id);
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.state).toBe("done");
    expect(now.steps.post.note).toBe(`Posted: ${CAPTION}`);
    expect(JSON.parse(readFileSync(join(HOME, ".fake-openclaw-phone.json"), "utf8")).posted).toBe(CAPTION);
    expect(lease.readLease(who)).toBeNull();
    expect(existsSync(lease.leaseFile(who))).toBe(false);
    const journal = readFileSync(join(engine.dirOf(run.id), "logs/post.r1.phone.jsonl"), "utf8");
    expect(journal.trim().split("\n").filter(l => JSON.parse(l).act).length).toBe(5);
    expect(journal).not.toContain(CAPTION);
  });
  it("stopped by a guard: a screen outside the step's apps fails the step, the owner is told, the lease is gone", async () => {
    const folder = flowFolder();
    const engine = createLocalEngine({ agents: agentOf(async (look, act) => {
      let s = await look();
      await act(s, { type: "activate", ref: "icon-messages" });
      s = await look();
      const r = await act(s, { type: "activate", ref: "send" });
      return `tried: ${r.refused}`;
    }) });
    const run = engine.start({ folder, inputs: { phone: "fake-phone-1" }, id: "20261215-phone2" });
    await engine.idle(run.id);
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.state).toBe("failed");
    expect(now.steps.post.error.en).toMatch(/the phone stopped: the phone shows com\.example\.messages/);
    expect(JSON.parse(readFileSync(join(HOME, ".fake-openclaw-phone.json"), "utf8")).posted).toBeNull();
    expect(lease.readLease(who)).toBeNull();
  });
  it("a covers that cannot be read fails the step before the agent is asked", async () => {
    const folder = flowFolder();
    let asked = 0;
    const engine = createLocalEngine({ agents: async (_id: string, _t: string, c: any) => {
      if (c.input.step === "write") { writeFileSync(join(c.input.writes.caption, "draft.md"), "no covers"); return { ok: true, reply: "{}" }; }
      asked++;
      return { ok: true, reply: "{}" };
    } });
    const run = engine.start({ folder, inputs: { phone: "fake-phone-1" }, id: "20261215-phone3" });
    await engine.idle(run.id);
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    expect(engine.get(run.id).steps.post.error.en).toMatch(/cannot be read/);
    expect(asked).toBe(0);
  });
});

// ---------------------------------------------------------------- files put on a phone (RFC 0036 §7)

const adb = await import("../server/phones/adb.mjs" as any);
const linkEx = (await import("../server/exec/phone-link.mjs" as any)).default;
const pushEx = (await import("../server/exec/phone-push.mjs" as any)).default;
const adbCalls = () => calls(HOME).filter(c => c.bin === "adb").map(c => c.argv);

describe("a step's phone.files and phone.node.item (flow.phone)", () => {
  const VIDEO = { video: { kind: "file", label: { en: "Video" }, accept: ["mp4"] } };
  it("files: a file input, or a name a person's review or pick agreed; node.item: a key of a list a script wrote", () => {
    expect(rules(flowOf([write, review, post({ node: { from: "phone" }, apps: [APP], covers: "caption", files: "video" }, { reads: ["caption", "video"] })], { ...PHONE_INPUT, ...VIDEO }))).toEqual([]);
    expect(rules(flowOf([write, review, post({ node: { from: "phone" }, apps: [APP], files: "caption" })], PHONE_INPUT))).toEqual([]);
    const unreviewed = { ...write, id: "cut", writes: ["clips"] };
    expect(rules(flowOf([write, unreviewed, review, post({ node: { from: "phone" }, apps: [APP], files: "clips" }, { after: ["approve", "cut"], reads: ["caption", "clips"] })], PHONE_INPUT))).toContain("flow.phone");
    const list = { id: "accounts", title: { en: "Accounts" }, by: "script", run: "scripts/accounts.mjs", writes: ["accounts"], timeout: "1m" };
    const per = (writer: any, extra: any = {}) => flowOf([writer, { ...post({ node: { item: "phone" }, apps: [APP] }, { after: [writer.id], reads: ["accounts"], each: "accounts", ...extra }) }]);
    expect(rules(per(list))).toEqual([]);
    expect(rules(per({ ...write, id: "accounts", writes: ["accounts"] }))).toContain("flow.phone");
    expect(rules(per(list, { phone: { node: { item: "id" }, apps: [APP] } }))).toContain("flow.phone");
    expect(rules(flowOf([write, review, post({ node: { item: "phone" }, apps: [APP] })]))).toContain("flow.phone");
    const pick = { id: "approve", title: { en: "Pick" }, by: "human", ask: "pick", items: "caption", after: ["write"], writes: ["kept"] };
    expect(rules(flowOf([write, pick, post({ node: "fake-phone-1", apps: [APP], covers: "caption" })]))).toEqual([]);
  });
  it("a file's name on the phone: the run's id first, only safe characters, a video or a picture", () => {
    expect(PH.phoneFileName("20261215-ab", "My clip (final).mp4")).toBe("20261215-ab-My_clip_final_.mp4");
    expect(PH.phoneFileName("r", "notes.txt")).toBeNull();
    // A long name keeps the run's id: two runs never write the same file.
    const long = PH.phoneFileName("20261215-ab", `${"x".repeat(180)}.mp4`)!;
    expect(long).toMatch(/^20261215-ab-x+\.mp4$/);
    expect(long).toHaveLength(120);
    expect(PH.linksOf({ format: PH.ADB_LINKS_FORMAT, phones: { "fake-phone-1": { serial: "fake-serial-1" } } })).toMatchObject({ phones: { "fake-phone-1": { serial: "fake-serial-1" } } });
    expect(PH.linksOf({ format: PH.ADB_LINKS_FORMAT, phones: { "fake-phone-1": { serial: "-s; rm" } } })).toHaveProperty("problem");
  });
});

describe("the files of one step (server/phones/adb.mjs phoneFiles)", () => {
  it("never two files under one name: the second is numbered, whatever the script, the folder or the capitals", () => {
    const dir = mkdtempSync(join(tmpdir(), "alta-phone-files-"));
    const names = (...list: string[]) => adb.phoneFiles(list.map(n => {
      const f = join(dir, n);
      mkdirSync(join(f, ".."), { recursive: true });
      writeFileSync(f, n);
      return f;
    }), "r1").files.map((f: any) => f.name);
    expect(names("東京.mp4", "大阪.mp4", "京都.mp4")).toEqual(["r1-_.mp4", "r1-_-2.mp4", "r1-_-3.mp4"]);
    expect(names("a/clip.mp4", "b/clip.mp4")).toEqual(["r1-clip.mp4", "r1-clip-2.mp4"]);
    expect(names("c/Clip.mp4", "d/clip.MP4")).toEqual(["r1-Clip.mp4", "r1-clip-2.MP4"]);
    expect(names("e/clip-2.mp4", "e/clip.mp4", "f/clip.mp4")).toEqual(["r1-clip-2.mp4", "r1-clip.mp4", "r1-clip-3.mp4"]);
  });
});

describe("the executors phone.link and phone.push (capability phone-files)", () => {
  beforeEach(resetPhone);
  it("link: only a serial adb sees as a device; kept mode 600, never in the document; undone", async () => {
    expect(linkEx.validate({ phone: "fake-phone-1", serial: "fake-serial-1; rm -rf /" })).not.toEqual([]);
    const blocked = linkEx.plan({ phone: "fake-phone-1", serial: "other-1" }, await linkEx.probe({ phone: "fake-phone-1", serial: "other-1" }));
    expect(blocked.blocked.en).toMatch(/adb does not see other-1/);
    const a = { phone: "fake-phone-1", serial: "192.168.1.20:37211" };
    const card = linkEx.plan(a, await linkEx.probe(a));
    expect(card.blocked).toBeUndefined();
    expect(card.title.fr).toMatch(/téléphone/);
    let kept: any = null;
    expect(await linkEx.run(a, { keep: (s: any) => { kept = s; } })).toEqual({ ok: true });
    expect(adb.serialOf("fake-phone-1")).toBe("192.168.1.20:37211");
    expect((await import("node:fs")).statSync(adb.linksFile()).mode & 0o777).toBe(0o600);
    const doc = buildDocument({ target: "default", at: new Date().toISOString(), releases: [], phones: { phones: [{ id: "fake-phone-1", name: "Fake Pixel", connected: true, accessibility: true }] }, phoneLinks: Object.keys(adb.readLinks()) });
    expect(doc.phones).toEqual([{ id: "fake-phone-1", name: "Fake Pixel", connected: true, accessibility: true, files: true }]);
    expect(JSON.stringify(doc)).not.toContain("192.168.1.20");
    await linkEx.undo(a, { state: kept });
    expect(adb.serialOf("fake-phone-1")).toBeNull();
  });
  it("push: a video of the home to a linked phone, by a constant argv, then the media scan; undone by rm", async () => {
    writeFileSync(adb.linksFile(), JSON.stringify({ format: PH.ADB_LINKS_FORMAT, phones: { "fake-phone-1": { serial: "fake-serial-1", at: "" } } }));
    const file = join(HOME, "Movies", "clip.mp4");
    mkdirSync(join(HOME, "Movies"), { recursive: true });
    writeFileSync(file, "fake video");
    expect(pushEx.validate({ phone: "fake-phone-1", file: "relative.mp4" })).not.toEqual([]);
    expect((await pushEx.probe({ phone: "other", file })).why).toMatch(/not linked/);
    const hidden = join(HOME, ".secret", "clip.mp4");
    mkdirSync(join(HOME, ".secret"), { recursive: true });
    writeFileSync(hidden, "x");
    expect((await pushEx.probe({ phone: "fake-phone-1", file: hidden })).why).toMatch(/hidden folder/);
    let kept: any = null;
    const r = await pushEx.run({ phone: "fake-phone-1", file }, { keep: (s: any) => { kept = s; } });
    expect(r.ok).toBe(true);
    const pushed = adbCalls().filter(a => a[2] === "push").at(-1)!;
    expect(pushed).toEqual(["-s", "fake-serial-1", "push", file, `/sdcard/Movies/Alta/${r.name}`]);
    expect(adbCalls().filter(a => a[3] === "am").at(-1)).toEqual(["-s", "fake-serial-1", "shell", "am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", `file:///sdcard/Movies/Alta/${r.name}`]);
    expect(JSON.parse(readFileSync(join(HOME, ".fake-openclaw-phone.json"), "utf8")).gallery).toEqual([r.name]);
    await pushEx.undo({}, { state: kept });
    expect(JSON.parse(readFileSync(join(HOME, ".fake-openclaw-phone.json"), "utf8")).gallery).toEqual([]);
  });
  it("push through the runs engine: a file of the home, written ~/, is planned, put on the phone and undone", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    writeFileSync(adb.linksFile(), JSON.stringify({ format: PH.ADB_LINKS_FORMAT, phones: { "fake-phone-1": { serial: "fake-serial-1", at: "" } } }));
    mkdirSync(join(HOME, "Movies"), { recursive: true });
    writeFileSync(join(HOME, "Movies", "clip.mp4"), "fake video");
    const gallery = () => JSON.parse(readFileSync(join(HOME, ".fake-openclaw-phone.json"), "utf8")).gallery;
    const e = createEngine({ caps: { "phone-files": true }, host: { os: "macos", arch: "arm64", mode: "local", has: ["gui"] } });
    const p = await e.plan("phone.push", { phone: "fake-phone-1", file: "~/Movies/clip.mp4" });
    expect(p.card.blocked).toBeUndefined();
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", undo: { available: true } });
    expect(gallery()).toEqual([r.result.name]);
    expect(await e.undo(r.id, { wait: true })).toMatchObject({ state: "ok" });
    expect(gallery()).toEqual([]);
    for (const file of ["~/../clip.mp4", "~/notes.txt", "relative.mp4"]) await expect(e.plan("phone.push", { phone: "fake-phone-1", file })).rejects.toMatchObject({ status: 400 });
  });
});

describe("a flow's step puts the agreed video on the phone before the agent posts it (phone.files)", () => {
  beforeEach(resetPhone);
  function videoFlow() {
    const dir = flowFolder();
    const f = JSON.parse(readFileSync(join(dir, "flow.json"), "utf8"));
    f.inputs.video = { kind: "file", label: { en: "Video" }, accept: ["mp4"] };
    const p = f.steps.find((s: any) => s.id === "post");
    p.reads = ["caption", "video"];
    p.phone.files = "video";
    writeFileSync(join(dir, "flow.json"), JSON.stringify(f));
    expect(checkFlow(f)).toEqual([]);
    const video = join(HOME, "Movies", "day-one.mp4");
    mkdirSync(join(HOME, "Movies"), { recursive: true });
    writeFileSync(video, "fake video");
    return { dir, video };
  }
  const poster = agentOf(async (look, act) => {
    const tap = async (ref: string) => { const s = await look(); return act(s, { type: "activate", ref }); };
    await tap("icon-video"); await tap("new");
    const g = await look();
    const mine = g.nodes.find((n: any) => /day-one\.mp4$/.test(n.contentDescription ?? ""));
    await act(g, { type: "activate", ref: mine.ref });
    const s = await look();
    await act(s, { type: "set_text", ref: "caption", text: CAPTION });
    await tap("post");
    const end = await look();
    return `${end.nodes.find((n: any) => n.ref === "video").text}`;
  });
  it("a phone not linked fails the step before the agent is asked", async () => {
    writeFileSync(adb.linksFile(), JSON.stringify({ format: PH.ADB_LINKS_FORMAT, phones: {} }));
    const { dir, video } = videoFlow();
    const engine = createLocalEngine({ agents: poster });
    const run = engine.start({ folder: dir, inputs: { phone: "fake-phone-1", video }, id: "20261215-files1" });
    await engine.idle(run.id);
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    expect(engine.get(run.id).steps.post.error.en).toMatch(/is not linked to this machine/);
  });
  it("linked: the video goes in the gallery, the agent picks it and posts it with the agreed caption", async () => {
    writeFileSync(adb.linksFile(), JSON.stringify({ format: PH.ADB_LINKS_FORMAT, phones: { "fake-phone-1": { serial: "fake-serial-1", at: "" } } }));
    const { dir, video } = videoFlow();
    const engine = createLocalEngine({ agents: poster });
    const run = engine.start({ folder: dir, inputs: { phone: "fake-phone-1", video }, id: "20261215-files2" });
    await engine.idle(run.id);
    await engine.answer(run.id, "approve", { decision: "yes" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.state, now.error).toBe("done");
    expect(now.steps.post.note).toBe("20261215-files2-day-one.mp4");
    const journal = readFileSync(join(engine.dirOf(run.id), "logs/post.r1.phone.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l));
    expect(journal[0]).toMatchObject({ files: ["20261215-files2-day-one.mp4"], code: "ok" });
    expect(JSON.stringify(journal)).not.toContain("fake-serial-1");
  });
});
