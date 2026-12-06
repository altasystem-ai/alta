import { describe, expect, it } from "vitest";
import { allChecks, allQuests, checkFragment, checkGame, checkKey, evaluate, levelOf, mergeFragments, nextQuest, serverChecks, upgradeGame, type Game } from "../core/quests/standard";
import real from "../content/branches.json";

const chk = { type: "file", path: "~/x" };
const game: Game = {
  schema: "alta.game/0.1", langs: ["en"],
  branches: [{
    id: "b", version: "1", title: { en: "B" }, acts: [{ id: 1, title: { en: "A1" } }, { id: 2, title: { en: "A2" }, level: 2 }],
    skills: [{ id: "sk", title: { en: "Skill" } }],
    quests: [
      { id: "one", uid: "b.one", act: 1, giver: "daemon", main: true, title: { en: "One" }, reward: { xp: 200, skills: ["sk"] },
        steps: [{ id: "m", kind: "manual", title: { en: "m" } }, { id: "c", kind: "check", title: { en: "c" }, check: chk }] },
      { id: "two", uid: "b.two", act: 1, giver: "architect", title: { en: "Two" }, requires: ["b.one"], reward: { xp: 10 },
        steps: [{ id: "ch", kind: "choice", title: { en: "ch" }, choices: [{ id: "x", label: { en: "x" } }] }] },
      { id: "three", uid: "b.three", act: 2, giver: "operator", title: { en: "Three" }, reward: { xp: 10 },
        steps: [{ id: "m", kind: "manual", title: { en: "m" } }] },
      { id: "empty", uid: "b.empty", act: 1, giver: "daemon", title: { en: "Empty" }, reward: { xp: 10 }, steps: [] },
    ],
  }],
};
const ctx = (over: any = {}) => ({ game, os: "macos" as const, checks: {}, provenQuests: {}, save: {}, ...over });
const view = (e: ReturnType<typeof evaluate>, uid: string) => e.views.find(v => v.quest.uid === uid)!;

describe("Alta Quest Standard evaluation", () => {
  it("starts with the first quest open and the others locked", () => {
    const e = evaluate(ctx());
    expect(view(e, "b.one").status).toBe("open");
    expect(view(e, "b.two").status).toBe("locked");
    expect(view(e, "b.three").status).toBe("locked"); // act 2 needs level 2
    expect(view(e, "b.empty").status).toBe("locked");
    expect(e.level).toBe(1);
    expect(nextQuest(e.views)?.quest.uid).toBe("b.one");
  });
  it("a failing check is never overridden by a tick", () => {
    const e = evaluate(ctx({ checks: { [checkKey(chk)]: { status: "fail", detail: "no" } }, save: { ticked: { "b.one/m": true, "b.one/c": true } } }));
    const v = view(e, "b.one");
    expect(v.status).toBe("active");
    expect(v.steps.find(s => s.step.id === "c")!.status).toBe("failing");
  });
  it("an unverifiable check can be declared; finishing unlocks the next quest, gives skills, xp and a level", () => {
    const e = evaluate(ctx({ checks: { [checkKey(chk)]: { status: "unverifiable", detail: "?" } }, save: { ticked: { "b.one/m": true, "b.one/c": true } } }));
    expect(view(e, "b.one").steps.find(s => s.step.id === "c")!.status).toBe("declared");
    expect(view(e, "b.one").status).toBe("done");
    expect(view(e, "b.two").status).toBe("open");
    expect(e.skills.has("sk")).toBe(true);
    expect(e.xp).toBe(220);
    expect(e.level).toBe(2);
    expect(view(e, "b.three").status).toBe("open");
  });
  it("a passing check counts alone and a choice is done once answered", () => {
    const e = evaluate(ctx({ checks: { [checkKey(chk)]: { status: "pass", detail: "ok" } }, save: { ticked: { "b.one/m": true }, answers: { "b.two/ch": "x" } } }));
    expect(view(e, "b.two").status).toBe("done");
  });
  it("a quest proven by the machine is done as a whole", () => {
    const e = evaluate(ctx({ provenQuests: { "b.one": "Alta runs" } }));
    expect(view(e, "b.one").status).toBe("done");
    expect(view(e, "b.one").proven).toBe("Alta runs");
  });
  it("levels follow the table", () => {
    expect(levelOf(0)).toEqual({ level: 1, floor: 0, next: 180 });
    expect(levelOf(180).level).toBe(2);
    expect(levelOf(99999).next).toBeNull();
  });
  it("the real branches.json evaluates with an open main quest", () => {
    const e = evaluate({ game: real as Game, os: "macos", checks: {}, provenQuests: {}, save: {} });
    expect(e.views.length).toBeGreaterThan(10);
    expect(nextQuest(e.views)).toBeTruthy();
  });
});

// ---------------------------------------------------------------- alta.game/0.3

const L3 = (en: string) => ({ en, fr: en });
/** A one-quest game around the given steps (0.3 unless said). */
const g3 = (steps: any[], schema = "alta.game/0.3"): Game => ({
  schema, langs: ["en", "fr"],
  branches: [{ id: "t", version: "1", title: L3("T"), acts: [{ id: 1, title: L3("A") }], skills: [],
    quests: [{ id: "q", uid: "t.q", act: 1, giver: "daemon", title: L3("Q"), reward: { xp: 10 }, steps }] }],
});
// The example of the plan: connect an account, the address asked in the card, proven by an account check.
const google = { id: "connect-your-google", kind: "action", title: { en: "Connect your Google account", fr: "Branche ton compte Google" },
  inputs: [{ id: "email", kind: "email", label: { en: "Your Google address", fr: "Ton adresse Google" } }],
  run: { do: "connector.connect", args: { id: "google", email: { input: "email" } } },
  check: { type: "account", service: "google" } };
const telegram = { id: "bot", kind: "action", human: "external", title: L3("Paste your bot's token"),
  inputs: [{ id: "token", kind: "secret", label: L3("Token") }],
  run: { do: "channel.connect", args: { channel: "telegram", token: { input: "token" } } },
  check: { type: "channel", id: "telegram" } };
const problems = (steps: any[], schema?: string) => checkGame(g3(steps, schema));

describe("alta.game/0.3: the validator", () => {
  it("accepts the plan's example, a secret bound to a secret argument, and a manual step with its reason and a helper", () => {
    expect(problems([google])).toEqual([]);
    expect(problems([telegram])).toEqual([]);
    expect(problems([
      { id: "talk", kind: "manual", human: "approve", title: L3("Open Talk"), run: { do: "app.open", args: { app: "openclaw" } }, provenBy: "mic" },
      { id: "mic", kind: "manual", human: "approve", title: L3("Allow the microphone"), run: { do: "mac.open-pane", args: { pane: "microphone" } }, check: { type: "permission", name: "microphone" } },
      { id: "pick", kind: "choice", title: L3("Pick"), saves: "t.ch", choices: [{ id: "update", label: L3("u") }] },
      { id: "read", kind: "action", title: L3("Read"), run: { do: "openclaw.read", args: { what: { answer: "answers.t.ch" } } }, check: { type: "seen", key: "read:t.q" } },
      { id: "on", kind: "check", title: L3("Hosted"), check: { type: "host", mode: "hosted" } },
      { id: "brew", kind: "check", title: L3("brew"), check: { type: "bin", name: "brew" } },
      { id: "bk", kind: "check", title: L3("backup"), check: { type: "backup", maxAgeHours: 26, restoreTested: true } },
      { id: "gm", kind: "check", title: L3("gmail"), check: { type: "account", service: "google", scope: "gmail" } },
      { id: "pair", kind: "action", human: "device", title: L3("Pair"), inputs: [{ id: "code", kind: "text", max: 16, label: L3("Code") }],
        run: { do: "channel.pair-approve", args: { channel: "telegram", code: { input: "code" } } }, check: { type: "channel", id: "telegram", state: "paired" } },
    ])).toEqual([]);
  });
  const refused: [string, any[], RegExp][] = [
    ["a secret input with saves", [{ ...telegram, inputs: [{ id: "token", kind: "secret", label: L3("T"), saves: "answers.t.token" }] }], /a secret has no saves/],
    ["a secret input with a default or a prefill", [{ ...telegram, inputs: [{ id: "token", kind: "secret", label: L3("T"), default: "x", from: "answers.a" }] }], /a secret has no default, from/],
    ["a manual step without its reason", [{ id: "m", kind: "manual", title: L3("m") }], /a manual step says why only the player can do it/],
    ["an unknown reason", [{ id: "m", kind: "manual", human: "lazy", title: L3("m") }], /human must be one of/],
    ["provenBy in a loop", [{ id: "a", kind: "manual", human: "judge", title: L3("a"), provenBy: "b" }, { id: "b", kind: "manual", human: "judge", title: L3("b"), provenBy: "a" }], /makes a loop/],
    ["provenBy towards a step without proof", [{ id: "a", kind: "manual", human: "judge", title: L3("a"), provenBy: "b" }, { id: "b", kind: "manual", human: "judge", title: L3("b") }], /has no proof of its own/],
    ["provenBy towards an unknown step", [{ id: "a", kind: "manual", human: "judge", title: L3("a"), provenBy: "zz" }], /zz is not a step of this quest/],
    ["provenBy on a step with its own check", [{ ...google, provenBy: "x" }, { id: "x", kind: "check", title: L3("x"), check: { type: "bin", name: "x" } }], /without a check of its own/],
    ["a manual step running an executor that writes (a plan card)", [{ id: "m", kind: "manual", human: "external", title: L3("m"), run: { do: "channel.pair-approve", args: { channel: "telegram", code: "AB" } } }], /only runs a helper that changes nothing/],
    ["a secret input into a plain argument", [{ ...google, inputs: [{ id: "email", kind: "secret", label: L3("e") }] }], /a secret input only feeds an argument the executor declares secret/],
    ["a secret input into an executor without declared arguments", [{ id: "s", kind: "action", title: L3("s"), inputs: [{ id: "k", kind: "secret", label: L3("k") }], run: { do: "agent.message", args: { text: { input: "k" } } }, check: { type: "bin", name: "x" } }], /declares secret/],
    ["a text input into a secret argument", [{ ...telegram, inputs: [{ id: "token", kind: "text", label: L3("T") }] }], /a secret argument only takes a secret input/],
    ["an answer into a secret argument", [{ ...telegram, inputs: [], run: { do: "channel.connect", args: { channel: "telegram", token: { answer: "answers.t.tok" } } } }], /a secret argument only takes a secret input/],
    ["a literal into a secret argument", [{ ...telegram, inputs: [], run: { do: "channel.connect", args: { channel: "telegram", token: "123:ABC" } } }], /token is a secret/],
    ["a literal that looks like a key", [{ id: "s", kind: "action", title: L3("s"), run: { do: "agent.message", args: { text: "api_key=sk-abc" } }, check: { type: "bin", name: "x" } }], /looks like a secret/],
    ["an unknown input reference", [{ ...google, inputs: [] }], /unknown input email/],
    ["an input used by nothing", [{ ...google, inputs: [...google.inputs, { id: "spare", kind: "text", label: L3("s") }] }], /input spare is not used/],
    ["an input of the wrong kind", [{ ...google, inputs: [{ id: "email", kind: "number", label: L3("e") }] }], /does not fit this argument/],
    ["a choice outside a closed list", [{ id: "o", kind: "action", title: L3("o"), inputs: [{ id: "a", kind: "choice", label: L3("a"), choices: [{ id: "finder", label: L3("f") }] }], run: { do: "app.open", args: { app: { input: "a" } } }, check: { type: "bin", name: "x" } }], /does not fit this argument \(one of openclaw, alta\)/],
    ["an unknown input kind", [{ ...google, inputs: [{ id: "email", kind: "colour", label: L3("e") }] }], /unknown kind colour/],
    ["inputs on a step that runs nothing", [{ id: "x", kind: "check", title: L3("x"), check: { type: "bin", name: "x" }, inputs: [{ id: "a", kind: "text", label: L3("a"), saves: "answers.a" }] }], /inputs need a run/],
    ["a malformed answer reference", [{ id: "r", kind: "action", title: L3("r"), run: { do: "openclaw.read", args: { what: { answer: "brief" } } }, check: { type: "bin", name: "x" } }], /answers.<key>/],
    ["a permission the app does not have", [{ id: "p", kind: "check", title: L3("p"), check: { type: "permission", name: "telepathy" } }], /permission check/],
    ["an account scope the service does not have", [{ id: "p", kind: "check", title: L3("p"), check: { type: "account", service: "google", scope: "drive" } }], /account check/],
    ["a host check without mode", [{ id: "p", kind: "check", title: L3("p"), check: { type: "host" } }], /host check/],
  ];
  for (const [name, steps, re] of refused) it(`refuses ${name}`, () => expect(problems(steps).join("\n")).toMatch(re));
  it("refuses the 0.3 fields in a file that declares 0.2 or 0.1", () => {
    for (const schema of ["alta.game/0.2", "alta.game/0.1"]) {
      const p = problems([google, { id: "m", kind: "manual", human: "judge", title: L3("m"), provenBy: "connect-your-google" }], schema).join("\n");
      expect(p).toMatch(/connect-your-google: inputs needs alta.game\/0.3/);
      expect(p).toMatch(/a reference in run.args needs alta.game\/0.3/);
      expect(p).toMatch(/m: human needs alta.game\/0.3/);
      expect(p).toMatch(/m: provenBy needs alta.game\/0.3/);
    }
    // A 0.2 manual step needs no reason.
    expect(problems([{ id: "m", kind: "manual", title: L3("m") }], "alta.game/0.2")).toEqual([]);
  });
  it("checks a fragment by its own version, whatever the game's", () => {
    const frag = (schema: string, steps: any[]) => ({ schema, branch: "t", quests: [{ id: "f", uid: "t.f", act: 1, giver: "daemon", title: L3("F"), reward: { xp: 1 }, steps }] }) as any;
    expect(checkFragment(frag("alta.quests/0.3", [google]), g3([], "alta.game/0.2"))).toEqual([]);
    expect(checkFragment(frag("alta.quests/0.2", [google]), g3([], "alta.game/0.3")).join()).toMatch(/inputs needs alta.game\/0.3/);
    expect(checkFragment(frag("alta.quests/0.3", [{ id: "m", kind: "manual", title: L3("m") }]), g3([], "alta.game/0.2")).join()).toMatch(/says why/);
    expect(mergeFragments(g3([]), [frag("alta.quests/0.3", [google])]).branches[0].quests.map(q => q.uid)).toEqual(["t.q", "t.f"]);
  });
});

describe("alta.game/0.3: reading 0.2 and evaluating", () => {
  it("upgradeGame reads 0.1, 0.2 and 0.3 and keeps the version that says which rules apply", () => {
    expect(upgradeGame(real).schema).toBe((real as Game).schema);
    expect(upgradeGame(g3([])).schema).toBe("alta.game/0.3");
    expect(upgradeGame({ ...g3([]), schema: "alta.game/0.1" }).schema).toBe("alta.game/0.2");
  });
  it("content/branches.json (0.2) evaluates the same declared 0.3, once each manual step says why", () => {
    const as03 = structuredClone(real) as Game;
    as03.schema = "alta.game/0.3";
    for (const b of as03.branches) for (const q of b.quests) for (const s of q.steps) if (s.kind === "manual") s.human = "before";
    expect(checkGame(as03)).toEqual([]);
    const sum = (g: Game, checks: any, save: any) => evaluate({ game: upgradeGame(g), os: "macos", checks, provenQuests: {}, save })
      .views.map(v => [v.quest.uid, v.status, v.done, v.xp, v.steps.map(s => s.status).join()]);
    const pass = Object.fromEntries(allChecks(as03).map(c => [checkKey(c), { status: "pass", detail: "" }]));
    const ticked = Object.fromEntries(allQuests(as03).flatMap(({ q }) => q.steps.map(s => [`${q.uid}/${s.id}`, true])));
    for (const [checks, save] of [[{}, {}], [pass, {}], [pass, { ticked }], [{}, { ticked }]])
      expect(sum(as03, checks, save)).toEqual(sum(real as Game, checks, save));
  });
  it("provenBy: done when the named step is proven, not when it is only ticked", () => {
    const g = g3([
      { id: "talk", kind: "manual", human: "approve", title: L3("t"), provenBy: "mic" },
      { id: "mic", kind: "manual", human: "approve", title: L3("m"), check: { type: "permission", name: "microphone" } },
    ]);
    const k = checkKey({ type: "permission", name: "microphone" });
    const st = (checks: any, save: any = {}) => evaluate({ game: g, os: "macos", checks, provenQuests: {}, save }).views[0].steps.map(s => s.status);
    expect(st({})).toEqual(["open", "open"]);
    expect(st({ [k]: { status: "unverifiable", detail: "" } }, { ticked: { "t.q/mic": true } })).toEqual(["open", "declared"]);
    expect(st({ [k]: { status: "pass", detail: "" } })).toEqual(["done", "done"]);
  });
  it("host: the core answers it when it knows the host, else the server does", () => {
    const g = g3([{ id: "on", kind: "check", title: L3("on"), check: { type: "host", mode: "hosted" } }]);
    const one = (host?: any) => evaluate({ game: g, os: "linux", checks: {}, provenQuests: {}, save: {}, host }).views[0].steps[0].status;
    expect(one({ os: "linux", arch: "x64", mode: "hosted", has: [] })).toBe("done");
    expect(one({ os: "linux", arch: "x64", mode: "local", has: [] })).toBe("failing");
    expect(one()).toBe("open");
    expect(serverChecks(g).map(c => c.type)).toEqual(["host"]);
  });
});
