// The journey of @altasystem/ui-core (packages/ui-core/src/flows/journey.ts): the steps a guide shows over the real
// quests (content/branches.json) and the example guide without the game (examples/journey/onboarding.json), their
// states from the quest standard's evaluation, the client that proves from GET /api/game, and the store.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  clientOver, createJourneyStore, journey, journeyChainSteps, journeyClient, proveFromGame, saveAnswers,
  type GameAnswer, type JourneyS, type SaveAnswer, type Transport,
} from "../packages/ui-core/src/index";
import { checkKey } from "../core/quests/standard";
import { REF_HOSTS } from "../core/platform/platform";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const GAME = json("content/branches.json");
const GUIDE = json("examples/journey/onboarding.json");
const local = REF_HOSTS.local;
const pass = (c: Record<string, unknown>) => ({ [checkKey(c as never)]: { status: "pass" as const, detail: "ok" } });
const answer = (checks = {}, host = local): GameAnswer => ({ game: GAME, checks, proven: {}, host });
const ids = (v: ReturnType<typeof journey>, state: string) => v.steps.filter(s => s.state === state).map(s => s.step);

describe("journey(): the steps of a guide, in order, with their state", () => {
  it("nothing done: the first step is current, the film is not there, the steps of another mind are skipped", () => {
    const v = journey(GUIDE, answer(), {});
    expect(v.steps.map(s => `${s.beat}/${s.step}`)).toEqual([
      "wake/base", "wake/machine", "wake/mind", "wake/signin-claude", "wake/connect-claude", "wake/signin-codex", "wake/connect-codex",
      "wake/local-model", "wake/mind-ready", "wake/name", "settle/memory", "settle/agents", "voice/local-transcription-ready",
    ]);
    expect(v.current?.step).toBe("base");
    expect(ids(v, "skipped")).toEqual(["signin-claude", "connect-claude", "signin-codex", "connect-codex", "local-model"]);
    expect([v.done, v.total, v.complete]).toEqual([0, 8, false]);
    expect(v.steps.find(s => s.step === "mind")).toMatchObject({ kind: "value", title: { en: "Choose its mind" } });
    expect(v.steps.find(s => s.step === "base")?.kind).toBe("part");
    // The guide's own words (0.3), in place of the quest's.
    expect(v.steps.find(s => s.step === "name")?.title).toEqual({ en: "Name your assistant", fr: "Nomme ton assistant" });
    expect(JSON.stringify(v.steps.map(s => [s.title, s.hint]))).not.toMatch(/Daemon|the game|le jeu/);
  });
  it("an answer brings its steps in (core `when`), checks that pass are done, the current step moves on", () => {
    const checks = { ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }) };
    const v = journey(GUIDE, answer(checks), { answers: { "answers.wake.mind": "claude" } });
    expect(ids(v, "done")).toEqual(["base", "machine", "mind"]);
    expect(v.current?.step).toBe("signin-claude");
    expect(v.current?.kind).toBe("signin");
    expect(ids(v, "skipped")).toEqual(["signin-codex", "connect-codex", "local-model"]);
    expect(v.steps.find(s => s.step === "mind")?.answer).toBe("claude");
    expect([v.done, v.total]).toEqual([3, 10]);
  });
  it("a check that fails is said; every step proven: complete", () => {
    const all = {
      ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }), ...pass({ type: "signin", tool: "claude" }),
      ...pass({ type: "model", mind: "claude" }), ...pass({ type: "part", id: "mind" }), ...pass({ type: "identity" }),
      ...pass({ type: "part", id: "memory" }), ...pass({ type: "part", id: "agents" }),
      [checkKey({ type: "transcription", local: true })]: { status: "fail" as const, detail: "no" },
    };
    const save = { answers: { "answers.wake.mind": "claude" } };
    const v = journey(GUIDE, answer(all), save);
    expect(v.current).toMatchObject({ step: "local-transcription-ready", failing: true });
    const done = journey(GUIDE, answer({ ...all, ...pass({ type: "transcription", local: true }) }), save);
    expect([done.complete, done.current, done.done, done.total]).toEqual([true, undefined, 10, 10]);
  });
  it("a hosted machine: the local beats and steps are skipped", () => {
    const v = journey(GUIDE, answer({}, REF_HOSTS["hosted-paid"]), {});
    expect(v.steps.filter(s => s.beat !== "wake").every(s => s.state === "skipped")).toBe(true);
    expect(v.steps.find(s => s.step === "base")?.state).toBe("skipped");
    expect(v.current?.step).toBe("mind");
  });
  it("`only` respects the quests' locks: a step of a locked quest is locked, never current, and says what comes first", () => {
    // core.settle and core.voice require core.wake: locked while the guide's wake steps are not done.
    const v = journey(GUIDE, answer(), {});
    expect(ids(v, "locked")).toEqual(["memory", "agents", "local-transcription-ready"]);
    expect(v.steps.find(s => s.step === "memory")?.after).toEqual([{ en: "Prepare your Mac", fr: expect.any(String) }]);
    // core.wake itself requires core.launch, a quest this guide does not play: it does not lock it.
    expect(v.steps.find(s => s.step === "base")?.state).toBe("current");
    // A guide that puts the locked quest first: its steps stay locked, the current step is the first open one.
    const first = { ...GUIDE, beats: [GUIDE.beats.find((b: { id: string }) => b.id === "settle"), ...GUIDE.beats.filter((b: { id: string }) => b.id !== "settle")] };
    const f = journey(first, answer(), {});
    expect(f.steps.slice(0, 2).map(s => s.state)).toEqual(["locked", "locked"]);
    expect(f.current?.step).toBe("base");
    expect(f.complete).toBe(false);
  });
  it("a lock opens once the guide is over with the quest it waits for, even if that quest is not done (the film left out)", () => {
    const wake = {
      ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }), ...pass({ type: "signin", tool: "claude" }),
      ...pass({ type: "model", mind: "claude" }), ...pass({ type: "part", id: "mind" }), ...pass({ type: "identity" }),
    };
    const v = journey(GUIDE, answer(wake), { answers: { "answers.wake.mind": "claude" } });
    expect(ids(v, "locked")).toEqual([]);
    expect(v.current?.step).toBe("memory");
    // The same answer, the name not given yet: still locked, and it says which step comes first.
    const { [checkKey({ type: "identity" })]: _, ...noName } = wake;
    const w = journey(GUIDE, answer(noName), { answers: { "answers.wake.mind": "claude" } });
    expect(w.steps.find(s => s.step === "memory")).toMatchObject({ state: "locked", after: [{ en: "Name your assistant" }] });
    expect(w.current?.step).toBe("name");
  });
  it("an action its owner turned off on this server is said (`off`), from `caps` of GET /api/game", () => {
    const off = journey(GUIDE, { ...answer(), caps: { setup: false, install: true } }, {});
    expect(off.steps.find(s => s.step === "base")).toMatchObject({ state: "current", off: "setup" });
    expect(off.steps.find(s => s.step === "memory")).toMatchObject({ state: "locked", off: "setup" });
    // A choice runs nothing: never off.
    expect(off.steps.find(s => s.step === "mind")?.off).toBeUndefined();
    const on = journey(GUIDE, { ...answer(), caps: { setup: true } }, {});
    expect(on.steps.some(s => s.off)).toBe(false);
    // No `caps` in the answer: nothing is said.
    expect(journey(GUIDE, answer(), {}).steps.some(s => s.off)).toBe(false);
    // A step done is not off.
    const done = journey(GUIDE, { ...answer(pass({ type: "bin", name: "python3.13" })), caps: {} }, {});
    expect(done.steps.find(s => s.step === "base")).toMatchObject({ state: "done" });
    expect(done.steps.find(s => s.step === "base")?.off).toBeUndefined();
  });
  it("without `only`, a beat shows every step of its quest (the game's own guide)", () => {
    const v = journey({ schema: "alta.onboarding/0.2", beats: [{ id: "wake", kind: "quest", quest: "core.wake" }] }, answer(), {});
    expect(v.steps[0].step).toBe("film");
    expect(v.current?.step).toBe("film");
  });
  it("the guide's words for a step's choices and fields (0.3), in place of the quest's; ids, rules and saves kept", () => {
    const v = journey(GUIDE, answer(), {});
    const mind = v.steps.find(s => s.step === "mind")!.def.choices as { id: string; label: unknown; hint?: unknown; recommended?: boolean; resources?: unknown }[];
    expect(mind.map(c => c.id)).toEqual(["claude", "codex", "local"]);
    expect(mind[0]).toMatchObject({ label: { en: "A Claude subscription", fr: "Un abonnement Claude" }, hint: { en: "Sign in with the Claude account, in the browser" }, recommended: true });
    // Only the label is given for local: its hint and its needs stay the quest's.
    expect(mind[2]).toMatchObject({ label: { en: "A model on this machine" }, hint: { en: "Everything stays here. It needs room." }, resources: { memory: "16Gi" } });
    const slug = (v.steps.find(s => s.step === "agents")!.def.inputs as { id: string; label: unknown; hint: unknown; pattern: string; saves: string }[])[0];
    expect(slug).toMatchObject({ id: "slug", label: { fr: "Nom court du propriétaire" }, hint: { en: "Lowercase letters and digits, no space" }, pattern: "^[a-z][a-z0-9]{0,31}$", saves: "answers.settle.slug" });
    // The chain gets the same words, and the folded answer says the guide's label.
    const chain = journeyChainSteps(journey(GUIDE, answer(), {}), "settle", "en");
    expect((chain.find(s => s.id === "agents")!.inputs as { label: { en: string } }[])[0].label.en).toBe("Short name of the owner");
    // The quests themselves are not changed.
    const quest = GAME.branches.flatMap((b: { quests: unknown[] }) => b.quests).find((q: { uid: string }) => q.uid === "core.wake");
    expect(quest.steps.find((s: { id: string }) => s.id === "mind").choices[0].label.en).toBe("My Claude subscription");
  });
  it("a beat whose quest the server does not serve is reported", () => {
    expect(journey({ beats: [{ id: "x", kind: "quest", quest: "core.nope" }] }, answer(), {}).missing).toEqual(["x"]);
  });
  it("journeyChainSteps: one beat for <alta-step-chain>, the answer's label as its value", () => {
    const v = journey(GUIDE, answer(), { answers: { "answers.wake.mind": "claude" } });
    const steps = journeyChainSteps(v, "wake", "fr");
    expect(steps.map(s => s.id)).toEqual(["base", "machine", "mind", "signin-claude", "connect-claude", "mind-ready", "name"]);
    expect(steps.find(s => s.id === "mind")).toMatchObject({ kind: "value", done: true, value: "Un abonnement Claude", proof: "word", saves: "answers.wake.mind" });
    expect(steps.find(s => s.id === "name")).toMatchObject({ kind: "part", run: { do: "agent.render-main" }, title: { en: "Name your assistant" } });
  });
});

/** A fake server: GET /api/game and /api/save, POST /api/save, the runs routes. */
function fakeServer(game: GameAnswer, save: SaveAnswer = {}) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const state = { game, save };
  const transport: Transport = async (path, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method, path, body });
    if (path.startsWith("/api/game")) return { status: 200, json: state.game };
    if (path === "/api/save" && init.method === "GET") return { status: 200, json: state.save };
    if (path === "/api/save") { state.save = body; return { status: 200, json: { ok: true } }; }
    if (path === "/api/runs/plan") return { status: 200, json: { planId: "p1", executor: "agent.render-main", card: {}, saves: { "wake.name": "Ada" } } };
    if (path === "/api/runs/run") return { status: 200, json: { id: "r1", executor: "voice.hear", state: "ok", result: { ok: true } } };
    if (path.startsWith("/api/runs/")) return { status: 200, json: { id: "r1", executor: "voice.hear", state: "ok", result: { ok: true } } };
    return { status: 404, json: { error: "not found" } };
  };
  return { client: clientOver(transport), calls, state };
}

describe("proving from GET /api/game?fresh=1", () => {
  it("pass, fail, unverifiable, as the quest standard evaluates the step", async () => {
    const s = fakeServer(answer(pass({ type: "bin", name: "python3.13" })));
    expect(await proveFromGame(s.client, { quest: "core.wake", step: "base" })).toBe("pass");
    expect(s.calls[0].path).toBe("/api/game?fresh=1");
    expect(await proveFromGame(s.client, { quest: "core.wake", step: "machine" })).toBe("fail");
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
    const save = { answers: { "answers.wake.mind": "claude" } };
    expect(journey(GUIDE, answer(first), save).steps.some(s => s.already)).toBe(false);
    const v = journey(GUIDE, answer(first), save, { already: "all" });
    // The proofs that passed on the machine; the choice is the person's own answer, never "already in place".
    expect(v.steps.filter(s => s.already).map(key)).toEqual(["wake/base", "wake/machine"]);
    expect(v.steps.find(s => s.step === "mind")).toMatchObject({ state: "done" });
    expect(v.steps.find(s => s.step === "mind")?.already).toBeUndefined();
    const only = journey(GUIDE, answer(first), save, { already: new Set(["wake/machine"]) });
    expect(only.steps.filter(s => s.already).map(key)).toEqual(["wake/machine"]);
    // A key given for a step that is not done is not "already".
    expect(journey(GUIDE, answer(), save, { already: new Set(["wake/machine"]) }).steps.some(s => s.already)).toBe(false);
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
    expect(ready.view?.current?.step).toBe("base");
    store.send({ type: "answer", key: "answers.wake.mind", value: "codex" });
    expect(store.get().view?.steps.find(x => x.step === "signin-codex")?.state).toBe("todo");
    await settled(store, () => s.calls.filter(c => c.path.startsWith("/api/game")).length >= 2);
    expect(s.state.save.answers).toEqual({ "answers.wake.mind": "codex" });
    store.stop();
  });
  it("the steps proven at its first read are `already`; one proven later (a run of the person) is not", async () => {
    const s = fakeServer(answer(pass({ type: "bin", name: "python3.13" })));
    const store = createJourneyStore({ client: s.client, onboarding: GUIDE });
    const ready = await settled(store, x => x.state === "ready");
    expect(ready.view?.steps.find(x => x.step === "base")).toMatchObject({ state: "done", already: true });
    expect(ready.already).toEqual(["wake/base"]);
    // The person runs the next step: the server's check passes, the journey reads again.
    (s.state.game as GameAnswer).checks = { ...pass({ type: "bin", name: "python3.13" }), ...pass({ type: "part", id: "machine" }) };
    store.send({ type: "refresh", fresh: true });
    const after = await settled(store, x => x.view?.steps.find(y => y.step === "machine")?.state === "done");
    expect(after.view?.steps.find(x => x.step === "machine")?.already).toBeUndefined();
    expect(after.view?.steps.find(x => x.step === "base")?.already).toBe(true);
    // Undone since, then proven again by the person: no longer "already".
    (s.state.game as GameAnswer).checks = {};
    store.send({ type: "refresh", fresh: true });
    const undone = await settled(store, x => x.view?.steps.find(y => y.step === "base")?.state !== "done");
    expect(undone.already).toEqual([]);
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
