// The journey of @altasystem/ui-core (packages/ui-core/src/flows/journey.ts): the steps a guide shows over the real
// quests (content/branches.json, rendered from the chart alta-os as a server serves them) and the example guide
// without the game (examples/journey/onboarding.json), their states from the quest standard's evaluation, the client
// that proves from GET /api/game, and the store.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  clientOver, accountsKept, createJourneyStore, heldAccount, journey, journeyChainSteps, journeyClient, proveFromGame, saveAnswers,
  type GameAnswer, type JourneyS, type SaveAnswer, type Transport,
} from "../packages/ui-core/src/index";
import { checkKey } from "../core/quests/standard";
import { SIGNIN_TOOLS } from "../core/runs/signin";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { servedGame, type FakeRelease } from "../packages/ui/harness/wake";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const GAME = json("content/branches.json");
const GUIDE = json("examples/journey/onboarding.json");
const local = REF_HOSTS.local;
const pass = (c: Record<string, unknown>) => ({ [checkKey(c as never)]: { status: "pass" as const, detail: "ok" } });
/** GET /api/game as a server answers it for a host: the quests with `from` rendered from alta-os and its release. */
const answer = (checks = {}, host: Host = local, release: FakeRelease = {}): GameAnswer => ({ game: servedGame(host, release), checks, proven: {}, host });
const ids = (v: ReturnType<typeof journey>, state: string) => v.steps.filter(s => s.state === state).map(s => s.step);
const OS = "alta-os";
// The part mind is proven by its marker and by the runtime thinking with the bound mind: one check of both (`all`).
const MIND = (mind: string) => pass({ type: "all", of: [{ type: "part", id: "mind", inputs: { model: mind } }, { type: "model", mind, primary: true }] });
const CONSENT = pass({ type: "chart", id: OS });
const WAKE_DONE = {
  ...CONSENT, ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }), ...pass({ type: "chart", id: OS, need: "mind" }),
  ...pass({ type: "signin", tool: "claude" }), ...pass({ type: "model", mind: "claude", primary: true }), ...pass({ type: "part", id: "mind" }), ...MIND("claude"),
  ...pass({ type: "chart", id: OS, value: "agent" }), ...pass({ type: "chart", id: OS, value: "name" }), ...pass({ type: "identity" }),
};
/** What the settling beat shows, in order. */
const SETTLE = ["need-embeddings", "value-memory", "part-memory", "value-display-name", "part-agents"];

describe("journey(): the steps of a guide, in order, with their state", () => {
  it("nothing done: the chart's consent is current, the film is not there; the generated steps carry the guide's words", () => {
    const v = journey(GUIDE, answer(), {});
    expect(v.steps.map(s => `${s.beat}/${s.step}`)).toEqual([
      "wake/consent", "wake/value-agent", "wake/part-base", "wake/part-machine", "wake/need-mind", "wake/signin-need-claude", "wake/part-bind-need-mind",
      "wake/part-mind", "wake/value-name", "wake/part-main", ...SETTLE.map(x => `settle/${x}`),
      "voice/consent", "voice/part-model", "voice/part-connect",
    ]);
    expect(v.current?.step).toBe("consent");
    expect(v.current?.kind).toBe("consent");
    expect([v.done, v.total, v.complete]).toEqual([0, 18, false]);
    expect(v.steps.find(s => s.step === "need-mind")).toMatchObject({ kind: "value", title: { en: "Choose the model" }, change: true });
    expect(v.steps.find(s => s.step === "part-base")?.kind).toBe("part");
    expect(v.steps.find(s => s.step === "value-name")).toMatchObject({ kind: "value", title: { en: "Name your assistant", fr: "Nomme ton assistant" } });
    // The pro register: no game words, no "Daemon".
    expect(JSON.stringify(v.steps.map(s => [s.title, s.hint]))).not.toMatch(/Daemon/);
    expect(JSON.stringify(v.steps.map(s => s.title))).not.toMatch(/the game|le jeu/);
  });
  it("a need picked brings its provider's steps (the server renders them), checks that pass are done, the current step moves on", () => {
    const checks = { ...CONSENT, ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }), ...pass({ type: "chart", id: OS, value: "agent" }), ...pass({ type: "chart", id: OS, need: "mind" }) };
    const v = journey(GUIDE, answer(checks, local, { picked: { mind: "codex" } }), {});
    expect(ids(v, "done")).toEqual(["consent", "value-agent", "part-base", "part-machine", "need-mind"]);
    expect(v.current?.step).toBe("signin-need-codex");
    expect(v.current?.kind).toBe("signin");
    expect(v.steps.map(s => s.step)).not.toContain("signin-need-claude");
    // The answer is the release's (the provider the step goes with), never the save's.
    expect(v.steps.find(s => s.step === "need-mind")?.answer).toBe("codex");
  });
  it("a check that fails is said; every step proven: complete", () => {
    const all = {
      ...WAKE_DONE, ...pass({ type: "all", of: [{ type: "part", id: "memory", inputs: { embeddings: "ollama", rerank: "memory-order", database: "postgres-own" } }, { type: "memory", provider: "ollama" }] }), ...pass({ type: "chart", id: OS, need: "embeddings" }), ...pass({ type: "chart", id: OS, value: "memory" }), ...pass({ type: "chart", id: OS, value: "display-name" }), ...pass({ type: "all", of: [{ type: "part", id: "agents", inputs: { channel: "inbox" } }, { type: "automations", state: "allowed" }] }),
      ...pass({ type: "chart", id: "local-transcription" }), ...pass({ type: "chart", id: OS, version: ">=0.5.0" }), ...pass({ type: "module", id: "local-transcription" }),
      [checkKey({ type: "transcription", local: true })]: { status: "fail" as const, detail: "no" },
    };
    const release = { picked: { mind: "claude", embeddings: "ollama" }, values: { name: "Nova", "display-name": "Ada" } };
    const v = journey(GUIDE, answer(all, local, release), {});
    expect(v.current).toMatchObject({ beat: "voice", step: "part-connect", failing: true });
    const done = journey(GUIDE, answer({ ...all, ...pass({ type: "transcription", local: true }) }, local, release), {});
    expect([done.complete, done.current, done.done, done.total]).toEqual([true, undefined, 18, 18]);
    expect(done.steps.find(s => s.step === "value-name")).toMatchObject({ answer: "Nova", change: true });
  });
  it("a hosted machine: the same chart, without the Mac's own part; the local beat is skipped", () => {
    const v = journey(GUIDE, answer({}, REF_HOSTS["hosted-paid"]), {});
    expect(v.steps.map(s => s.step)).not.toContain("part-base");
    expect(v.steps.filter(s => s.beat === "voice").every(s => s.state === "skipped")).toBe(true);
    expect(v.steps.filter(s => s.beat === "settle").map(s => s.step)).toEqual(SETTLE);
    expect(v.current?.step).toBe("consent");
  });
  it("`only` respects the quests' locks: a step of a locked quest is locked, never current, and says what comes first", () => {
    // core.settle and core.hear require core.wake: locked while the guide's wake steps are not done.
    const v = journey(GUIDE, answer(), {});
    expect(ids(v, "locked")).toEqual([...SETTLE, "consent", "part-model", "part-connect"]);
    expect(v.steps.find(s => s.step === "part-memory")?.after).toEqual([{ en: "What the setup asks for", fr: expect.any(String) }]);
    // core.wake itself requires core.launch, a quest this guide does not play: it does not lock it.
    expect(v.steps.find(s => s.step === "consent")?.state).toBe("current");
    // A guide that puts the locked quest first: its steps stay locked, the current step is the first open one.
    const first = { ...GUIDE, beats: [GUIDE.beats.find((b: { id: string }) => b.id === "settle"), ...GUIDE.beats.filter((b: { id: string }) => b.id !== "settle")] };
    const f = journey(first, answer(), {});
    expect(f.steps.slice(0, 3).map(s => s.state)).toEqual(["locked", "locked", "locked"]);
    expect(f.current?.step).toBe("consent");
    expect(f.complete).toBe(false);
  });
  it("a lock opens once the guide is over with the quest it waits for, even if that quest is not done (the film left out)", () => {
    const v = journey(GUIDE, answer(WAKE_DONE, local, { picked: { mind: "claude" }, values: { name: "Nova" } }), {});
    expect(ids(v, "locked")).toEqual([]);
    expect(v.current?.step).toBe("need-embeddings");
    // The name not given yet: still locked, and it says which step comes first.
    const { [checkKey({ type: "chart", id: OS, value: "name" } as never)]: _, [checkKey({ type: "identity" })]: __, ...noName } = WAKE_DONE;
    const w = journey(GUIDE, answer(noName, local, { picked: { mind: "claude" } }), {});
    expect(w.steps.find(s => s.step === "part-memory")).toMatchObject({ state: "locked", after: [{ en: "Name your assistant" }] });
    expect(w.current?.step).toBe("value-name");
  });
  it("an action its owner turned off on this server is said (`off`), from `caps` of GET /api/game", () => {
    const off = journey(GUIDE, { ...answer(), caps: { setup: false, install: true } }, {});
    expect(off.steps.find(s => s.step === "part-base")).toMatchObject({ state: "todo", off: "setup" });
    expect(off.steps.find(s => s.step === "part-memory")).toMatchObject({ state: "locked", off: "setup" });
    // A choice runs nothing: never off.
    expect(off.steps.find(s => s.step === "need-mind")?.off).toBeUndefined();
    const on = journey(GUIDE, { ...answer(), caps: { setup: true, install: true } }, {});
    expect(on.steps.some(s => s.off)).toBe(false);
    // No `caps` in the answer: nothing is said.
    expect(journey(GUIDE, answer(), {}).steps.some(s => s.off)).toBe(false);
    // A step done is not off.
    const done = journey(GUIDE, { ...answer(pass({ type: "bin", name: "python3.13" })), caps: {} }, {});
    expect(done.steps.find(s => s.step === "part-base")).toMatchObject({ state: "done" });
    expect(done.steps.find(s => s.step === "part-base")?.off).toBeUndefined();
  });
  it("without `only`, a beat shows every step of its quest (the game's own guide)", () => {
    const v = journey({ schema: "alta.onboarding/0.2", beats: [{ id: "wake", kind: "quest", quest: "core.wake" }] }, answer(), {});
    expect(v.steps[0].step).toBe("film");
    expect(v.current?.step).toBe("film");
  });
  it("the guide's words for a step's choices and fields (0.3), in place of the served step's; ids, rules and saves kept", () => {
    const v = journey(GUIDE, answer(), {});
    const mind = v.steps.find(s => s.step === "need-mind")!.def.choices as { id: string; label: unknown; hint?: unknown; recommended?: boolean; resources?: unknown }[];
    expect(mind.map(c => c.id)).toEqual(["claude", "codex", "local"]);
    expect(mind[0]).toMatchObject({ label: { en: "A Claude subscription", fr: "Un abonnement Claude" }, hint: { en: "Sign in with the Claude account, in the browser" }, recommended: true });
    // Only the label is given for local: its hint and its needs stay the served step's.
    expect(mind[2]).toMatchObject({ label: { en: "A model on this machine" }, resources: expect.any(Object) });
    const owner = (v.steps.find(s => s.step === "value-display-name")!.def.inputs as { id: string; label: unknown; hint: unknown; pattern: string; saves: string }[])[0];
    expect(owner).toMatchObject({ id: "display-name", label: { fr: "Nom du propriétaire" }, hint: { en: "How the assistant says hello" }, saves: "values.display-name" });
    // The chain gets the same words.
    const chain = journeyChainSteps(journey(GUIDE, answer(), {}), "settle", "en");
    expect((chain.find(s => s.id === "value-display-name")!.inputs as { label: { en: string } }[])[0].label.en).toBe("Name of the owner");
    // The quests themselves are not changed.
    const quest = GAME.branches.flatMap((b: { quests: unknown[] }) => b.quests).find((q: { uid: string }) => q.uid === "core.wake");
    expect(quest.steps.find((s: { id: string }) => s.id === "need-mind").choices.find((c: { id: string }) => c.id === "claude").label.en).toBe("My Claude subscription");
  });
  it("a beat whose quest the server does not serve is reported", () => {
    expect(journey({ beats: [{ id: "x", kind: "quest", quest: "core.nope" }] }, answer(), {}).missing).toEqual(["x"]);
  });
  it("journeyChainSteps: one beat for <alta-step-chain>; a chart's step sends its answer to the release and may change", () => {
    const checks = { ...CONSENT, ...pass({ type: "chart", id: OS, need: "mind" }) };
    const v = journey(GUIDE, answer(checks, local, { picked: { mind: "claude" } }), {});
    const steps = journeyChainSteps(v, "wake", "fr");
    expect(steps.map(s => s.id)).toEqual(["consent", "value-agent", "part-base", "part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main"]);
    expect(steps.find(s => s.id === "consent")).toMatchObject({ kind: "consent", done: true, proof: "machine", release: { chart: OS, consent: true } });
    expect(steps.find(s => s.id === "need-mind")).toMatchObject({ kind: "value", done: true, value: "Un abonnement Claude", answer: "claude", proof: "machine", release: { chart: OS, need: "mind" }, change: true });
    expect(steps.find(s => s.id === "value-name")).toMatchObject({ kind: "value", release: { chart: OS, value: "name" }, title: { en: "Name your assistant" } });
    expect(steps.find(s => s.id === "part-main")).toMatchObject({ kind: "part", run: { do: "agent.render-main" } });
  });
});

/** A fake server: GET /api/game and /api/save, POST /api/save/changes, the runs routes. */
function fakeServer(game: GameAnswer, save: SaveAnswer = {}) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const state = { game, save };
  const transport: Transport = async (path, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method, path, body });
    if (path.startsWith("/api/game")) return { status: 200, json: state.game };
    if (path === "/api/save" && init.method === "GET") return { status: 200, json: state.save };
    if (path === "/api/save/changes") { state.save = { ...state.save, answers: { ...state.save.answers, ...body.answers }, ...(body.seen ? { seen: { ...state.save.seen, ...body.seen } } : {}) }; return { status: 200, json: { ok: true } }; }
    if (path === "/api/runs/plan") return { status: 200, json: { planId: "p1", executor: "agent.render-main", card: {}, saves: { "wake.name": "Ada" } } };
    if (path === "/api/runs/run") return { status: 200, json: { id: "r1", executor: "voice.hear", state: "ok", result: { ok: true } } };
    if (path.startsWith("/api/runs/")) return { status: 200, json: { id: "r1", executor: "voice.hear", state: "ok", result: { ok: true } } };
    if (path === "/api/charts/consent") return { status: 200, json: { ok: true, chart: body.id, revision: 1, written: true } };
    if (path === "/api/charts/answer") return { status: 200, json: { ok: true, chart: body.id, revision: 1, ...body } };
    return { status: 404, json: { error: "not found" } };
  };
  return { client: clientOver(transport), calls, state };
}

describe("proving from GET /api/game?fresh=1", () => {
  it("pass, fail, unverifiable, as the quest standard evaluates the step", async () => {
    const s = fakeServer(answer(pass({ type: "bin", name: "python3.13" })));
    expect(await proveFromGame(s.client, { quest: "core.wake", step: "part-base" })).toBe("pass");
    expect(s.calls[0].path).toBe("/api/game?fresh=1&quest=core.wake");
    expect(await proveFromGame(s.client, { quest: "core.wake", step: "part-machine" })).toBe("fail");
    expect(await proveFromGame(s.client, { executor: "setup.base" })).toBe("unverifiable");
  });
  it("journeyClient: a plan's `saves` is kept in the save once agreed; a run's own `seen` key is marked", async () => {
    const s = fakeServer(answer(), { answers: { "answers.wake.mind": "claude" }, lang: "fr" } as SaveAnswer);
    const c = journeyClient(s.client);
    expect(journeyClient(c)).toBe(c);
    const p = await c.plan({ quest: "core.wake", step: "name", values: { name: "Ada" } });
    await c.agree(p.planId, { executor: p.executor });
    expect(s.state.save).toMatchObject({ lang: "fr", answers: { "answers.wake.mind": "claude", "answers.wake.name": "Ada" } });
    // core.voice/say-hello-to is proven by its own run (seen "heard:…").
    const q = await c.plan({ quest: "core.voice", step: "say-hello-to" });
    await c.agree(q.planId, { executor: "voice.hear" });
    expect(await c.prove!({ quest: "core.voice", step: "say-hello-to" })).toBe("pass");
    expect(s.state.save.seen).toEqual({ "heard:core.voice.say-hello-to": true });
  });
  it("saveAnswers keeps only answers.… keys and the rest of the save", async () => {
    const s = fakeServer(answer(), { tracked: ["core.wake"] } as SaveAnswer);
    await saveAnswers(s.client, { "answers.wake.mind": "local", "core.wake/x": "no" });
    expect(s.state.save).toEqual({ tracked: ["core.wake"], answers: { "answers.wake.mind": "local" } });
  });
});

describe("a step already in place: proven before the person did anything here", () => {
  const first = { ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }) };
  const key = (s: { beat: string; step: string }) => `${s.beat}/${s.step}`;
  it("journey() marks it `already` only when asked: every step done by its proof (`all`), or the keys given", () => {
    const release: FakeRelease = { picked: { mind: "claude" } };
    const chosen = { ...first, ...CONSENT, ...pass({ type: "chart", id: OS, need: "mind" }) };
    expect(journey(GUIDE, answer(chosen, local, release), {}).steps.some(s => s.already)).toBe(false);
    const v = journey(GUIDE, answer(chosen, local, release), {}, { already: "all" });
    // The proofs that passed on the machine; the consent and the choice are the person's own answers, never "already in place".
    expect(v.steps.filter(s => s.already).map(key)).toEqual(["wake/part-base", "wake/part-machine"]);
    expect(v.steps.find(s => s.step === "need-mind")).toMatchObject({ state: "done" });
    expect(v.steps.find(s => s.step === "need-mind")?.already).toBeUndefined();
    const only = journey(GUIDE, answer(chosen, local, release), {}, { already: new Set(["wake/part-machine"]) });
    expect(only.steps.filter(s => s.already).map(key)).toEqual(["wake/part-machine"]);
    // A key given for a step that is not done is not "already".
    expect(journey(GUIDE, answer(), {}, { already: new Set(["wake/part-machine"]) }).steps.some(s => s.already)).toBe(false);
  });
});

describe("the journey store", () => {
  const settled = (store: { get(): JourneyS; subscribe(f: (s: JourneyS) => void): () => void }, want: (s: JourneyS) => boolean) =>
    new Promise<JourneyS>(resolve => { if (want(store.get())) resolve(store.get()); const off = store.subscribe(s => { if (want(s)) { off(); resolve(s); } }); });

  it("loads, then keeps an answer and reads again", async () => {
    const s = fakeServer(answer());
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE });
    expect(store.get().state).toBe("loading");
    const ready = await settled(store, x => x.state === "ready");
    expect(ready.view?.current?.step).toBe("consent");
    store.send({ type: "answer", key: "answers.wake.mood", value: "calm" });
    await settled(store, () => s.calls.filter(c => c.path.startsWith("/api/game")).length >= 2);
    expect(s.state.save.answers).toEqual({ "answers.wake.mood": "calm" });
    store.stop();
  });
  it("a game served while the server checks behind (`checking`) is shown at once, then read again", async () => {
    const s = fakeServer({ ...answer(), checking: true });
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE });
    await settled(store, x => x.state === "ready");
    const reads = () => s.calls.filter(c => c.path.startsWith("/api/game")).length;
    expect(reads()).toBe(1);
    // The server read its checks again: the next answer has no `checking`, and the store stops reading again.
    delete (s.state.game as GameAnswer).checking;
    await settled(store, () => reads() >= 2);
    await new Promise(r => setTimeout(r, 1700));
    expect(reads()).toBe(2);
    store.stop();
  });
  it("the steps proven at its first read are `already`; one proven later (a run of the person) is not", async () => {
    const s = fakeServer(answer(pass({ type: "bin", name: "python3.13" })));
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE });
    const ready = await settled(store, x => x.state === "ready");
    expect(ready.view?.steps.find(x => x.step === "part-base")).toMatchObject({ state: "done", already: true });
    expect(ready.already).toEqual(["wake/part-base"]);
    // The person runs the next step: the server's check passes, the journey reads again.
    (s.state.game as GameAnswer).checks = { ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }) };
    store.send({ type: "refresh", fresh: true });
    const after = await settled(store, x => x.view?.steps.find(y => y.step === "part-machine")?.state === "done");
    expect(after.view?.steps.find(x => x.step === "part-machine")?.already).toBeUndefined();
    expect(after.view?.steps.find(x => x.step === "part-base")?.already).toBe(true);
    // Undone since, then proven again by the person: no longer "already".
    (s.state.game as GameAnswer).checks = {};
    store.send({ type: "refresh", fresh: true });
    const undone = await settled(store, x => x.view?.steps.find(y => y.step === "part-base")?.state !== "done");
    expect(undone.already).toEqual([]);
    store.stop();
  });
  it("a need the guide does not show gets the chart's recommended answer once its quest is open, sent once", async () => {
    // examples/journey/onboarding.json shows need:embeddings, value:memory, part:memory, value:display-name and part:agents
    // of core.settle, not need:rerank (the memory's own order), need:channel nor need:database (Alta's own Postgres).
    const closed = journey(GUIDE, answer(), {});
    expect(closed.binds).toEqual([]);   // core.settle is locked until core.wake is over: no release to answer yet
    const open = journey(GUIDE, answer(WAKE_DONE), {});
    expect(open.steps.map(x => x.step)).not.toContain("need-channel");
    expect(open.binds).toEqual([{ chart: OS, need: "rerank", provider: "memory-order" }, { chart: OS, need: "database", provider: "postgres-own" }, { chart: OS, need: "channel", provider: "inbox" }]);
    const s = fakeServer(answer(WAKE_DONE));
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE });
    await settled(store, () => s.calls.filter(c => c.path.startsWith("/api/game")).length >= 2);
    const sent = s.calls.filter(c => c.path === "/api/charts/answer");
    expect(sent).toEqual([
      { method: "POST", path: "/api/charts/answer", body: { id: OS, need: "rerank", provider: "memory-order" } },
      { method: "POST", path: "/api/charts/answer", body: { id: OS, need: "database", provider: "postgres-own" } },
      { method: "POST", path: "/api/charts/answer", body: { id: OS, need: "channel", provider: "inbox" } },
    ]);
    store.send({ type: "refresh" });
    await settled(store, () => s.calls.filter(c => c.path.startsWith("/api/game")).length >= 3);
    expect(s.calls.filter(c => c.path === "/api/charts/answer")).toHaveLength(3);
    store.stop();
  });
  it("a chart the interface ships: no consent step, its release written right before the first step started", async () => {
    const shipped = [OS, "local-transcription"];
    const v = journey(GUIDE, answer(), {}, { shipped });
    expect(v.steps.map(x => x.step)).not.toContain("consent");
    expect([v.current?.step, v.total, v.agree]).toEqual(["value-agent", 16, []]);
    expect(v.steps.find(x => x.step === "part-memory")?.after).toEqual([expect.objectContaining({ en: expect.not.stringContaining("asks for") })]);
    // Another chart's consent stays: only those named in code are left out.
    expect(journey(GUIDE, answer(), {}, { shipped: ["other"] }).current?.step).toBe("consent");
    // Nothing is written by opening the page, nor by reading a plan; the first answer writes the release, once, first.
    const s = fakeServer(answer());
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE, shipped });
    await settled(store, x => x.state === "ready");
    const posts = () => s.calls.filter(c => c.method === "POST" && c.path.startsWith("/api/charts/")).map(c => c.path);
    expect(posts()).toEqual([]);
    const c = journeyClient(s.client, { shipped });
    await c.chartAnswer({ id: OS, need: "mind", provider: "claude" });
    await c.chartAnswer({ id: OS, value: "name", answer: "Nova" });
    expect(posts()).toEqual(["/api/charts/consent", "/api/charts/answer", "/api/charts/answer"]);
    store.stop();
  });
  it("a shipped chart whose steps are all in place: its release is written with nothing to click, before the hidden needs", async () => {
    const shipped = [OS];
    const { [checkKey({ type: "chart", id: OS } as never)]: _, ...noRelease } = WAKE_DONE;
    const v = journey(GUIDE, answer(noRelease), {}, { shipped });
    expect([v.agree, v.binds]).toEqual([[OS], []]);
    const s = fakeServer(answer(noRelease));
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE, shipped });
    await settled(store, () => s.calls.filter(c => c.path.startsWith("/api/game")).length >= 2);
    expect(s.calls.filter(c => c.path === "/api/charts/consent").map(c => c.body)).toEqual([{ id: OS }]);
    expect(journey(GUIDE, answer(WAKE_DONE), {}, { shipped }).agree).toEqual([]);
    store.stop();
  });
  it("an error is a state, and refresh tries again", async () => {
    const client = clientOver(async () => ({ status: 500, json: { error: "server error" } }));
    const store = createJourneyStore({ client, onboarding: GUIDE });
    const s = await settled(store, x => x.state === "error");
    expect(s.error).toBe("server error");
    store.stop();
  });
});

describe("an account found connected is confirmed, for every chart (JourneyOptions `confirm`)", () => {
  const QUEST = { onboarding: { schema: "alta.onboarding/0.3", beats: [{ id: "brief", kind: "quest", quest: "core.brief.install" }] } };
  const steps = [
    { id: "signin-remarkable", kind: "action", title: { en: "reMarkable" }, run: { do: "signin.cli", args: { tool: "rmapi" } }, check: { type: "signin", tool: "rmapi" } },
    { id: "part-install", kind: "action", title: { en: "Install" }, run: { do: "workflow.install", args: { id: "brief" } }, check: { type: "module", id: "brief" } },
  ];
  const served = (checks: Record<string, unknown>): GameAnswer => ({ game: { schema: "alta.game/0.3", langs: ["en"], branches: [{ id: "core", version: "1", title: { en: "C" }, acts: [{ id: 0, title: { en: "A" } }], skills: [], quests: [{ id: "brief.install", uid: "core.brief.install", act: 0, title: { en: "Q" }, reward: { xp: 1 }, steps }] }] }, checks, proven: {}, host: local }) as never;
  const PAIRED = pass({ type: "signin", tool: "rmapi" }), READY = pass({ type: "module", id: "brief" });
  const store = (checks: Record<string, unknown>, confirm = true) => createJourneyStore({
    client: { game: async () => served(checks), save: async () => ({ answers: {} }), changeSave: async () => ({ ok: true }) } as never, onboarding: QUEST.onboarding, confirm,
  });
  const loaded = async (s: ReturnType<typeof store>) => { s.subscribe(() => {}); for (let i = 0; i < 50 && !s.get().view; i++) await new Promise(r => setTimeout(r, 5)); return s; };
  const of = (s: ReturnType<typeof store>) => s.get().view!.steps.map(x => [x.step, x.state, !!x.held]);

  it("stays to do until it is kept, then its proof is enough", async () => {
    const s = await loaded(store(PAIRED));
    expect(of(s)[0]).toEqual(["signin-remarkable", "current", true]);
    expect(s.get().view!.current).toMatchObject({ step: "signin-remarkable", held: { proof: { type: "signin", tool: "rmapi" } } });
    expect(journeyChainSteps(s.get().view!, "brief", "en")[0].held).toBeTruthy();
    s.send({ type: "confirm", step: "brief/signin-remarkable" });
    expect(of(s)[0]).toEqual(["signin-remarkable", "done", false]);
    s.stop();
  });
  it("a setting changed in a chart already added: the account it already uses is not asked about again", async () => {
    const client = { game: async () => served(PAIRED), save: async () => ({ answers: {} }), changeSave: async () => ({ ok: true }) } as never;
    expect(await accountsKept({ game: async () => served({}), save: async () => ({}) } as never, QUEST.onboarding, [])).toEqual([]);
    const kept = await accountsKept(client, QUEST.onboarding, []);
    expect(kept).toEqual(["brief/signin-remarkable"]);
    const s = await loaded(createJourneyStore({ client, onboarding: QUEST.onboarding, confirm: true, kept }));
    expect(of(s)).toEqual([["signin-remarkable", "done", false], ["part-install", "current", false]]);
    s.stop();
  });
  it("asks nothing in an install already finished, nor when the account is not there", async () => {
    const over = await loaded(store({ ...PAIRED, ...READY }));
    expect(of(over).map(x => x[1])).toEqual(["done", "done"]);
    const none = await loaded(store({}));
    expect(of(none)[0]).toEqual(["signin-remarkable", "current", false]);
    over.stop(); none.stop();
  });
  it("every sign-in of the table but the machine's own Postgres names an account; the phone paired with a channel does not", () => {
    for (const t of SIGNIN_TOOLS) expect(!!heldAccount({ run: { do: "signin.cli" }, check: { type: "signin", tool: t.id } } as never), t.id).toBe(t.id !== "postgres");
    expect(heldAccount({ run: { do: "connector.connect" }, check: { type: "account", service: "google" } } as never)).toMatchObject({ what: "Google" });
    expect(heldAccount({ run: { do: "channel.connect" }, check: { type: "channel", id: "telegram" } } as never)?.proof).toEqual({ type: "channel", id: "telegram" });
    expect(heldAccount({ run: { do: "channel.pair" }, check: { type: "channel", id: "telegram", state: "paired" } } as never)).toBeUndefined();
    expect(heldAccount({ run: { do: "browser.signin" }, check: { type: "browser", site: "x.com" } } as never)).toMatchObject({ what: "x.com" });
  });
});
