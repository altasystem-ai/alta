// The sign-in flow of the UI library (packages/ui-core/src/flows/signin.ts): one row per kind played end to end with
// the fake client, then expiry, a wrong code, a switch of kind, a missing tool, a hosted machine, and the link rule.
import { describe, expect, it } from "vitest";
import {
  SIGNIN_FLOWS, SIGNIN_STATES, createSigninStore, hostCan, kindsOf, minutesLeft, shownLink, signinDerive, signinMachine, spell,
  type RunS, type SigninFlow, type SigninS,
} from "../packages/ui-core/src/index";
import { bindSecret } from "../packages/ui-core/src/secret";
import { createFakeClient, signinCard } from "../packages/ui-core/src/testing/fake-client";
import { REF_HOSTS } from "../core/platform/platform";
import { SIGNIN_FLOWS as CORE_FLOWS, SIGNIN_TOOLS, signinArgsProblems, signinWay } from "../core/runs/signin";
import { manualClock } from "./helpers/ui-clock";

const CODE = "abc123-code-from-the-provider-XYZ";

/** Plays a sign-in until it rests: agrees when ready, pastes a code when one is asked. */
async function play(scenario: string, tool: string, flow: SigninFlow, o: { codes?: string[]; host?: typeof REF_HOSTS.local; ms?: number; key?: boolean } = {}) {
  const clock = manualClock();
  const client = createFakeClient(scenario, { page: "http://127.0.0.1/", executor: "signin.cli" });
  const flowS = createSigninStore({ client, tool, flow, host: o.host ?? REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: () => clock.now });
  const seen: string[] = [flowS.signin.get().state];
  flowS.signin.subscribe(s => { const k = s.state + (s.wait ? `:${s.wait}` : ""); if (seen.at(-1) !== k) seen.push(k); });
  const codes = [...(o.codes ?? [])];
  let field: object | null = null;
  for (let i = 0; i < 400; i++) {
    await clock.advance(1000);
    const s = flowS.signin.get();
    if (s.state === "ready") {
      if (o.key) { const f = {}; bindSecret(f, () => CODE); flowS.run.send({ type: "agree", secretsFrom: { key: f } }); }
      else flowS.run.send({ type: "agree" });
    }
    if (s.state === "waiting" && s.wait === "code" && !s.sending && codes.length && field === null) {
      const c = codes.shift()!; field = {}; bindSecret(field, () => c);
      flowS.signin.send({ type: "code", field });
    }
    if (!s.sending) field = null;
    if (["done", "failed", "expired", "cancelled", "blocked", "unavailable"].includes(flowS.signin.get().state)) break;
    if ((o.ms ?? 120_000) < i * 1000) break;
  }
  const end = flowS.signin.get();
  flowS.stop();
  return { seen, s: end, client };
}

describe("sign-in flow: the closed lists", () => {
  it("its kinds are the core's, its states the manifest's", () => {
    expect([...SIGNIN_FLOWS]).toEqual([...CORE_FLOWS]);
    expect(SIGNIN_STATES).toContain("expired");
    expect(signinMachine.states).toBe(SIGNIN_STATES);
  });
  it("the tool's own window needs a local machine with a screen", () => {
    expect(hostCan("tool-browser", REF_HOSTS.local)).toBe(true);
    expect(hostCan("tool-browser", REF_HOSTS["hosted-free"])).toBe(false);
    expect(hostCan("link-code", REF_HOSTS["hosted-free"])).toBe(true);
    expect(kindsOf("codex", REF_HOSTS.local)).toEqual(["device-code", "secret", "tool-browser"]);
    expect(kindsOf("codex", REF_HOSTS["hosted-free"])).toEqual(["device-code", "secret"]);
    expect(kindsOf("claude", REF_HOSTS.local, ["tool-browser", "link-code"])).toEqual(["tool-browser", "link-code"]);
  });
  it("a device code is spelled one character at a time", () => expect(spell("K7QM-4XPD")).toBe("K 7 Q M - 4 X P D"));
});

describe("sign-in flow: turned off by the owner", () => {
  it("is blocked (`off`), never \"this version cannot\"", async () => {
    const r = await play("turned-off", "claude", "link-code");
    expect([r.s.state, r.s.block]).toEqual(["blocked", "off"]);
  });
});

describe("sign-in flow: each kind ends on a proof", () => {
  it("link-code: link, code pasted (sent once, as a field), checking, proof", async () => {
    const r = await play("signin-link", "claude", "link-code", { codes: [CODE] });
    expect(r.s.state).toBe("done");
    expect(r.seen).toEqual(["planning", "ready", "starting", "waiting:link", "waiting:code", "checking", "proving", "done"]);
    // The code is in one request only: the input, to the owner's server. Nowhere in the state.
    const withCode = r.client.requests.filter(q => JSON.stringify(q).includes(CODE));
    expect(withCode.map(q => q.path)).toEqual(["/api/runs/input"]);
    expect(JSON.stringify(r.s)).not.toContain(CODE);
  });
  it("device-code: the code to type is shown, nothing is sent", async () => {
    const r = await play("signin-device", "codex", "device-code");
    expect(r.s.state).toBe("done");
    expect(r.seen).toContain("waiting:device");
    expect(r.client.requests.some(q => q.path === "/api/runs/input")).toBe(false);
  });
  it("email-link: waits for the e-mail, then the proof", async () => {
    const r = await play("signin-email", "practice", "email-link");
    expect(r.seen).toContain("waiting:email");
    expect(r.s.state).toBe("done");
  });
  it("secret: the key goes with the agreement, then checking", async () => {
    const r = await play("signin-secret", "codex", "secret", { key: true });
    expect(r.s.state).toBe("done");
    expect(r.seen).toContain("checking");
    expect(r.client.requests.filter(q => JSON.stringify(q).includes(CODE)).map(q => q.path)).toEqual(["/api/runs/run"]);
  });
  it("tool-browser: waits on the tool's own window", async () => {
    const r = await play("signin-tool", "claude", "tool-browser");
    expect(r.seen).toContain("waiting:tool");
    expect(r.s.state).toBe("done");
  });
});

describe("sign-in flow: what goes wrong", () => {
  it("a wrong code stays waiting, says it, and the next one is taken", async () => {
    const clock = manualClock();
    const client = createFakeClient("signin-link-wrong", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "claude", flow: "link-code", host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: () => clock.now });
    await clock.advance(1000);
    f.run.send({ type: "agree" });
    await clock.advance(3000);
    expect([f.signin.get().state, f.signin.get().wait]).toEqual(["waiting", "code"]);
    const a = {}; bindSecret(a, () => "wrong");
    f.signin.send({ type: "code", field: a });
    expect(f.signin.get().sending).toBe(true);
    await clock.settle();
    expect([f.signin.get().state, f.signin.get().problem, f.signin.get().sending]).toEqual(["waiting", "refused", false]);
    const b = {}; bindSecret(b, () => CODE);
    f.signin.send({ type: "code", field: b });
    await clock.settle();
    expect(f.signin.get().problem).toBeUndefined();
    await clock.advance(8000);
    expect(f.signin.get().state).toBe("done");
    f.stop();
  });
  it("the link expires after the tool's minutes: the run is stopped, and one press starts it over", async () => {
    const clock = manualClock();
    const client = createFakeClient("signin-expire", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "claude", flow: "link-code", host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: () => clock.now });
    await clock.advance(1000);
    f.run.send({ type: "agree" });
    await clock.advance(2000);
    expect(f.signin.get().state).toBe("waiting");
    expect(minutesLeft(f.signin.get())).toBe(15);
    await clock.advance(5 * 60_000);
    expect(minutesLeft(f.signin.get())).toBe(10);
    await clock.advance(11 * 60_000);
    expect(f.signin.get().state).toBe("expired");
    expect(client.requests.some(q => q.path === "/api/runs/cancel")).toBe(true);
    // One press: the same sign-in starts over by itself, with a new link.
    f.signin.send({ type: "again" });
    await clock.advance(2000);
    expect(f.signin.get().state).toBe("waiting");
    f.stop();
  });
  it("asked for again while the expired run is still stopping, it starts over once it has stopped", async () => {
    const run = (state: string) => ({ state, run: { id: "r1" } }) as any;
    const s0 = signinMachine.initial({ tool: "claude", flow: "link-code", run: run("running"), host: REF_HOSTS.local });
    const s1 = signinMachine.reduce(signinMachine.reduce(s0, { type: "tick", now: 0 }).s, { type: "tick", now: 60 * 60_000 }).s;
    const stopping = signinMachine.reduce(s1, { type: "run", s: run("stopping") }).s;
    expect(stopping.state).toBe("expired");
    const asked = signinMachine.reduce(stopping, { type: "again" });
    expect(asked.fx ?? []).toEqual([]);
    expect(asked.s.state).toBe("expired");
    const ended = signinMachine.reduce(asked.s, { type: "run", s: run("cancelled") });
    expect(ended.fx).toEqual([{ type: "run", e: { type: "retry" } }]);
    expect(ended.s.again).toBeUndefined();
    // Signed in meanwhile: nothing to start over.
    const done = signinMachine.reduce(asked.s, { type: "run", s: run("done") });
    expect(done.s.state).toBe("done");
    expect(done.fx ?? []).toEqual([]);
  });
  it("switching kind plans again with the new flow; while waiting, the run is stopped first", async () => {
    const clock = manualClock();
    const client = createFakeClient("signin-link", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "claude", flow: "link-code", host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, now: () => clock.now });
    await clock.advance(1000);
    f.run.send({ type: "agree" });
    await clock.advance(2000);
    expect(f.signin.get().state).toBe("waiting");
    f.signin.send({ type: "switch", flow: "tool-browser" });
    await clock.advance(2000);
    const s = f.signin.get();
    expect([s.flow, s.state]).toEqual(["tool-browser", "ready"]);
    const plans = client.requests.filter(q => q.path === "/api/runs/plan");
    expect(plans.at(-1)!.body).toMatchObject({ executor: "signin.cli", args: { tool: "claude", flow: "tool-browser" } });
    f.stop();
  });
  it("the tool's own window on a hosted machine is blocked, and nothing is planned", async () => {
    const clock = manualClock();
    const client = createFakeClient("signin-tool", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "claude", flow: "tool-browser", host: REF_HOSTS["hosted-free"], auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
    await clock.advance(1000);
    expect([f.signin.get().state, f.signin.get().block]).toEqual(["blocked", "screen"]);
    expect(client.requests).toEqual([]);
    // Another kind is offered, and plans.
    expect(f.signin.get().kinds).toEqual(["tool-browser", "link-code"]);
    f.signin.send({ type: "switch", flow: "link-code" });
    await clock.advance(1000);
    expect(f.signin.get().state).toBe("ready");
    f.stop();
  });
  it("every kind it switches to is planned with arguments the server takes: hosts only for a kind that shows a link", async () => {
    // Seen on a Mac: from "a code to type" to "a key" the page kept the link's hosts, the server answered 400.
    for (const tool of SIGNIN_TOOLS) {
      const kinds = kindsOf(tool.id, REF_HOSTS.local);
      if (kinds.length < 2) continue;
      const start = kinds[0];
      const given = signinWay(tool.id, start)?.hosts;
      const clock = manualClock();
      const client = createFakeClient("missing", { page: "http://127.0.0.1/", executor: "signin.cli" });
      const f = createSigninStore({ client, tool: tool.id, flow: start, hosts: given, host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
      await clock.advance(1000);
      for (const flow of [...kinds.slice(1), start]) {
        f.signin.send({ type: "switch", flow });
        await clock.advance(1000);
      }
      const plans = client.requests.filter(q => q.path === "/api/runs/plan").map(q => (q.body as { args: Record<string, unknown> }).args);
      expect(plans.length, tool.id).toBe(kinds.length + 1);
      for (const a of plans) expect(signinArgsProblems(a), `${tool.id} ${String(a.flow)}`).toEqual([]);
      f.stop();
    }
  });
  it("a tool not installed: each of its kinds is picked and planned again, never a dead tab", async () => {
    const clock = manualClock();
    const client = createFakeClient("missing", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "codex", flow: "device-code", host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
    await clock.advance(1000);
    expect([f.signin.get().state, f.signin.get().block]).toEqual(["blocked", "missing"]);
    for (const flow of ["secret", "tool-browser", "device-code"] as const) {
      const before = client.requests.filter(q => q.path === "/api/runs/plan").length;
      f.signin.send({ type: "switch", flow });
      await clock.advance(1000);
      expect(f.signin.get().flow).toBe(flow);
      const plans = client.requests.filter(q => q.path === "/api/runs/plan");
      expect(plans.length, flow).toBe(before + 1);
      expect(plans.at(-1)!.body).toMatchObject({ executor: "signin.cli", args: { tool: "codex", flow } });
    }
    f.stop();
  });
  it("a tool not installed is blocked with its install card; installed, the sign-in is ready", async () => {
    const clock = manualClock();
    const client = createFakeClient("missing", { page: "http://127.0.0.1/", executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "codex", flow: "device-code", host: REF_HOSTS.local, auto: true, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout });
    await clock.advance(1000);
    expect([f.signin.get().state, f.signin.get().block]).toEqual(["blocked", "missing"]);
    f.run.send({ type: "install-first" });
    await clock.advance(1000);
    f.run.send({ type: "agree" });
    await clock.advance(5000);
    expect(f.signin.get().state).toBe("ready");
    f.stop();
  });
  it("another sign-in first: blocked, nothing planned", async () => {
    const client = createFakeClient("signin-link", { executor: "signin.cli" });
    const f = createSigninStore({ client, tool: "claude", host: REF_HOSTS.local, auto: true, first: true });
    await Promise.resolve();
    expect([f.signin.get().state, f.signin.get().block]).toEqual(["blocked", "first"]);
    expect(client.requests).toEqual([]);
    f.stop();
  });
});

describe("sign-in flow: the link rule", () => {
  const at = (url: string, flow: SigninFlow = "link-code", tool = "claude"): SigninS => {
    const run: RunS = {
      state: "running", target: { executor: "signin.cli" }, active: "main", proof: "unread", proofTries: 0, proofMode: "machine",
      plan: { planId: "p", executor: "signin.cli", card: signinCard(tool, flow) },
      run: { id: "r", executor: "signin.cli", state: "running", live: { flow, phase: "link", url } },
    };
    return signinMachine.reduce(signinMachine.initial({ tool, flow, run }), { type: "run", s: run }).s;
  };
  it("shows a link of the tool's hosts and paths only", () => {
    expect(shownLink(at("https://claude.ai/oauth/authorize?x=1"))).toEqual({ url: "https://claude.ai/oauth/authorize?x=1", host: "claude.ai" });
    for (const bad of [
      "https://evil.example/oauth/authorize", "http://claude.ai/oauth/authorize", "https://claude.ai:8443/oauth/authorize",
      "https://user@claude.ai/oauth/authorize", "https://claude.ai/elsewhere", "javascript:alert(1)", "https://claude.ai.evil.example/oauth/authorize",
    ]) expect(shownLink(at(bad)), bad).toBeUndefined();
    expect(shownLink(at("https://auth.openai.com/codex/device", "device-code", "codex"))?.host).toBe("auth.openai.com");
  });
});

describe("sign-in: the tool's own window", () => {
  const base = (run: Partial<RunS>) => ({ flow: "tool-browser", screen: true, run: { state: "proving", proof: "checking", proofTries: 0, ...run } }) as unknown as SigninS;
  const win = (open: boolean) => ({ id: "r1", executor: "signin.cli", state: "ok", result: { ok: true, window: "w", windowOpen: open } }) as RunS["run"];
  it("waits on the window while its program runs, then says it stopped once the proof is late", () => {
    expect(signinDerive(base({ run: win(true), wait: "window" }))).toMatchObject({ state: "waiting", wait: "tool" });
    expect(signinDerive(base({ run: win(false) })).state).toBe("proving");
    expect(signinDerive(base({ run: win(false), proof: "late" })).state).toBe("failed");
  });
});
