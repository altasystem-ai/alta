// What leaves without a sound (alta-alerts-0.1, alta-runtime-0.1 §3.11): the plugin `alta-link` of the adapter openclaw on
// a fake of OpenClaw's plugin API, the verbs `alerts.set` and `alerts`, and its rules held to core's. The shape of the
// calls is the one a real OpenClaw 2026.12.17 gave.
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { matches, planAhead, type Alerts, type AlertMessage, type Rule } from "../core/alerts/modes";

const A = await import("../runtimes/openclaw/plugin/alerts.mjs" as any);
const O = await import("../runtimes/openclaw/lib/link.mjs" as any);
const L = await import("../runtimes/lib/link.mjs" as any);
const plugin = (await import("../runtimes/openclaw/plugin/index.mjs" as any)).default;

const state = mkdtempSync(join(tmpdir(), "alta-alerts-")), alta = join(state, "alta"), OWNER = "8734062810";
const file: Alerts = { schema: "alta.alerts/0.1", mode: "focus", modes: [{ id: "focus", title: "F", briefs: ["12:00"], interrupt: { words: "x", always: [{ contains: "bank" }, { from: "Ada" }], never: [{ source: "automation" }] } }] };
const give = (f = file, from = Date.now() - 1000) => L.writePlan(alta, { plan: { segments: planAhead(f, from, 1), owner: { telegram: OWNER } } });
const sent = () => L.quietSince(alta, {}).quiet;

function gateway(sendText?: (o: any) => any, sendPayload?: (o: any) => any) {
  const tools: any[] = [], hooks: any = {}, methods: any = {}, taps: any[] = [];
  plugin.register({
    registrationMode: "full", logger: { warn: () => {} },
    runtime: { config: { current: () => ({ agents: { list: [{ id: "lead", identity: { name: "Ada" } }] } }) }, state: { resolveStateDir: () => state }, events: { onAgentEvent: () => () => {} },
      channel: { outbound: { loadAdapter: async () => ({ sendText, sendPayload }) } } },
    registerGatewayMethod: (n: string, f: any) => { methods[n] = f; }, registerInteractiveHandler: (h: any) => { taps.push(h); }, registerTool: () => {},
    on: (n: string, f: any, o?: any) => { if (n === "before_tool_call") tools.push({ f, matcher: o.matcher }); else (hooks[n] ??= []).push(f); },
  });
  return {
    ask: (id: string) => new Promise<any>(ok => { void methods["alta-link.ask"]({ params: { id }, respond: (done: boolean, r: any, e: any) => ok(done ? r : e) }); }),
    tap: async (value: string, chatId = "-1001234567890") => {
      const [namespace, ...rest] = value.split(":"), said: any[] = [], h = taps.find(x => x.channel === "telegram" && x.namespace === namespace);
      await h.handler({ callback: { payload: rest.join(":"), chatId }, respond: { editMessage: async (m: any) => { said.push(m); }, clearButtons: async () => { said.push("cleared"); } } });
      return said;
    },
    automation: (e: object) => { for (const f of hooks.cron_changed) f(e); },
    tool: (params: object, ctx: object = {}) => tools.filter(t => t.matcher.includes("message")).map(t => t.f({ toolName: "message", params }, { agentId: "writer", trigger: "cron", ...ctx })).find(Boolean),
    send: async (content: string, o: any = {}) => { for (const f of hooks.message_sending) { const r = await f({ to: OWNER, content, metadata: {}, ...o.event }, { channelId: "telegram", sessionKey: "agent:writer:cron:j1:run:r1", ...o.ctx }); if (r) return r; } },
  };
}
const dm = (message: string, more = {}) => ({ action: "send", channel: "telegram", target: OWNER, message, ...more });

beforeEach(() => { rmSync(alta, { recursive: true, force: true }); mkdirSync(alta); writeFileSync(join(alta, "link.json"), "{}"); });

describe("an agent's own send", () => {
  it("leaves without a sound, and is written down for its owner alone", () => {
    give();
    expect(gateway().tool(dm("Three pictures are ready"))).toEqual({ params: { ...dm("Three pictures are ready"), silent: true } });
    expect(sent()).toMatchObject([{ agent: "writer", source: "automation", channel: "telegram", text: "Three pictures are ready", from: ["writer"] }]);
    expect(statSync(join(alta, "quiet.jsonl")).mode & 0o777).toBe(0o600);
  });
  it("carries the automation's name first, so that a rule on one automation leaves the agent's others alone", () => {
    const one: Alerts = { ...file, modes: [{ ...file.modes[0]!, interrupt: { words: "x", always: [{ source: "automation", from: "Payment watch" }] } }] }, g = gateway();
    give(one);
    g.automation({ action: "started", jobId: "j1", job: { name: "Payment watch" } });
    g.automation({ action: "started", jobId: "j2", job: { name: "Orders" } });
    expect(g.tool(dm("Paid"), { sessionKey: "agent:writer:cron:j1:run:r1" })).toBeUndefined();
    expect(g.tool(dm("Ordered"), { sessionKey: "agent:writer:cron:j2:run:r1" })).toMatchObject({ params: { silent: true } });
    expect(sent()).toMatchObject([{ from: ["Orders", "writer"] }]);
  });
  it("alerts by an exact rule, on its words or its sender's name", () => {
    give();
    expect(gateway().tool(dm("The BANK wrote"))).toBeUndefined();
    expect(gateway().tool(dm("Hello"), { agentId: "lead" })).toBeUndefined();
    expect(sent()).toEqual([]);
  });
  it("alerts when it answers the owner, and is left alone when it is said to someone else", () => {
    give();
    expect(gateway().tool(dm("Here"), { trigger: "user", requester: { senderIsOwner: true } })).toBeUndefined();
    expect(gateway().tool(dm("Here"), { trigger: "user", requester: { senderIsOwner: false } })).toMatchObject({ params: { silent: true } });
    expect(gateway().tool(dm("Hi", { target: "999" }))).toBeUndefined();
    expect(gateway().tool(dm("Hi", { target: "-100123" }))).toMatchObject({ params: { silent: true } });
    expect(gateway().tool({ action: "react", channel: "telegram", target: OWNER })).toBeUndefined();
  });
  it("alerts without a plan, and once the plan is over: a stopped engine leaves no silence", () => {
    expect(gateway().tool(dm("x"))).toBeUndefined();
    give(file, Date.now() - 2 * 86_400_000);
    expect(gateway().tool(dm("x"))).toBeUndefined();
  });
});

describe("what an automation announces", () => {
  it("is sent without a sound, then OpenClaw's own is stopped", async () => {
    give();
    const out: any[] = [];
    expect(await gateway(async o => { out.push(o); }).send("The report")).toMatchObject({ cancel: true });
    expect(out).toMatchObject([{ to: OWNER, text: "The report", silent: true }]);
    expect(sent()).toHaveLength(1);
  });
  it("is never lost: OpenClaw sends it when the silent one failed", async () => {
    give();
    expect(await gateway(async () => { throw new Error("down"); }).send("The report")).toBeUndefined();
    expect(sent()).toEqual([]);
  });
  it("a reply in a conversation and the tool's own send are left alone", async () => {
    give();
    const g = gateway(async () => { throw new Error("must not be called"); });
    expect(await g.send("Yes", { ctx: { sessionKey: "agent:writer:main" } })).toBeUndefined();
    g.tool(dm("Once "));
    expect(await g.send("Once")).toBeUndefined();
    expect(sent()).toHaveLength(1);
  });
});

describe("a message for a person", () => {
  const ask = (more = {}) => ({ id: "m1-1", channel: "telegram", to: "-1001234567890", text: "Payments are down", answers: [{ id: "taken", label: "I'll take it", after: "✓ Taken" }, { id: "refused", label: "Not me", after: "Passed further" }], until: new Date(Date.now() + 60_000).toISOString(), late: "Too late", ...more });
  it("leaves with its answers as buttons; the first tap is written down, and the buttons go", async () => {
    const out: any[] = [], g = gateway(undefined, async o => { out.push(o); });
    expect(L.writeAsk(alta, ask())).toEqual({});
    expect(statSync(join(alta, "asks/m1-1.json")).mode & 0o777).toBe(0o600);
    expect(await g.ask("m1-1")).toEqual({});
    const [take, no] = out[0].payload.presentation.blocks[0].buttons;
    expect(out[0]).toMatchObject({ to: "-1001234567890", text: "Payments are down" });
    expect(Buffer.byteLength(`alta:${"a".repeat(16)}-2:refused`)).toBeLessThanOrEqual(62);   // Telegram's limit on a button
    expect(await g.tap(take.action.value, "-100999999")).toEqual(["cleared"]);   // from another chat
    expect(await g.tap(take.action.value)).toEqual([{ text: "Payments are down\n\n✓ Taken" }]);
    expect(await g.tap(no.action.value)).toEqual(["cleared"]);
    expect(L.quietSince(alta, {})).toMatchObject({ quiet: [], answers: [{ id: "m1-1", answer: "taken" }] });
  });
  it("too late, nothing is written down and the message says so", async () => {
    L.writeAsk(alta, ask({ until: new Date(Date.now() - 1000).toISOString() }));
    expect(await gateway().tap("alta:m1-1:taken")).toEqual([{ text: "Payments are down\n\nToo late" }]);
    expect(L.quietSince(alta, {}).answers).toEqual([]);
  });
  it("refuses a person's own chat and an odd id; an unknown message is not sent", async () => {
    for (const more of [{ to: OWNER }, { id: "../x" }, { answers: [] }, { until: "x" }]) expect(L.writeAsk(alta, ask(more))).toMatchObject({ code: "BadInput" });
    expect(await gateway().ask("../link")).toMatchObject({ code: "UNAVAILABLE" });
  });
  it("only the groups where someone else than the owner may answer are places", () => {
    const g = (groups: any, more = {}) => O.placesOf({ groups, allowFrom: [OWNER], ...more }, OWNER, { "-10012345": "Shop" });
    expect(g({ "-10012345": { allowFrom: [OWNER, "555"] }, "-10067890": { allowFrom: [`telegram:${OWNER}`] }, "-10011111": {}, "*": {} })).toEqual([{ channel: "telegram", to: "-10012345", title: "Shop" }]);
    expect(g({ "-10012345": { groupPolicy: "open" } })).toHaveLength(1);
    expect(g({ "-10012345": { groupPolicy: "disabled", allowFrom: ["*"] } })).toEqual([]);
    expect(g({ "-10012345": { allowFrom: ["*"] } }, { capabilities: { inlineButtons: "off" } })).toEqual([]);
    expect(O.placesOf(undefined, OWNER)).toEqual([]);
  });
});

it("the plugin reads a rule as core does", () => {
  const rules: Rule[] = [{ source: "agent" }, { from: "ada" }, { contains: "réparé" }, { source: "guard", contains: "x" }, { from: "B", contains: "REPARE" }];
  const messages: AlertMessage[] = [{ source: "agent", from: ["a1", "Ada"], text: "Canal REPARE" }, { source: "guard", text: "x" }, { source: "guard" }, { source: "agent", from: ["b"], text: "réparé" }];
  for (const r of rules) for (const m of messages) expect(A.matches(r, m), JSON.stringify([r, m])).toBe(matches(r, m));
});
it("the verbs refuse what is not a plan and page what was sent", () => {
  expect(L.writePlan(alta, { plan: { segments: [{ from: "x" }], owner: {} } })).toMatchObject({ code: "BadInput" });
  give();
  const g = gateway();
  g.tool(dm("one")); g.tool(dm("two"));
  const first = sent()[0].seq;
  expect(L.quietSince(alta, { after: first }).quiet.map((x: any) => x.text)).toEqual(["two"]);
});
