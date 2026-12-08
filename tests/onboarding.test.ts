// The host condition and the axis variants of the guide (ONBOARDING-V2 §4): beatsFor, resumeAt, guideProofs,
// onboardingFor and the validators; the host on steps and choices of the quest standard.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beatDone, beatShows, beatsFor, catchUpAt, checkOnboarding, guideProofs, inGuideWords, onboardingFor, resumeAt, stopsFor, type Onboarding } from "../core/onboarding/onboarding";
import { REF_HOSTS } from "../core/platform/platform";
import { shownHost } from "../client/app/host";
import { allQuests, checkGame, choicesFor, evaluate, upgradeGame, type Game } from "../core/quests/standard";

const local = REF_HOSTS.local, free = REF_HOSTS["hosted-free"], paid = REF_HOSTS["hosted-paid"];
const L = (en: string) => ({ en, fr: en });

/** A small game with the two doors of act 0 (optional), a shared quest and a local-only one. */
const game: Game = {
  schema: "alta.game/0.2", langs: ["en", "fr"],
  branches: [{
    id: "core", version: "1", title: L("Core"), skills: [],
    acts: [{ id: 0, title: L("Prologue"), optional: true }, { id: 1, title: L("Act I") }],
    quests: [
      { id: "get", uid: "core.get", act: 0, giver: "daemon", title: L("Get"), reward: { xp: 50 },
        steps: [{ id: "dl", kind: "manual", title: L("Download"), host: "local" }, { id: "curl", kind: "command", title: L("curl"), host: "local", optional: true, cmd: "curl x" }] },
      { id: "arrive", uid: "core.arrive", act: 0, giver: "daemon", title: L("Arrive"), reward: { xp: 50 },
        steps: [{ id: "on", kind: "manual", title: L("On"), host: "hosted" }] },
      { id: "wake", uid: "core.wake", act: 0, giver: "daemon", main: true, title: L("Wake"), requires: ["core.get", "core.arrive"], reward: { xp: 100 },
        steps: [
          { id: "film", kind: "manual", title: L("Film"), host: "local" },
          { id: "mind", kind: "choice", title: L("Mind"), saves: "answers.wake.mind", choices: [
            { id: "claude", label: L("Claude"), recommended: true, hint: L("Sign in") },
            { id: "local", label: L("Local"), off: { host: "hosted-free", why: L("Needs a bigger world") } },
            { id: "credit", label: L("Credit"), host: "hosted-free" },
          ] },
        ] },
      { id: "voice", uid: "core.voice", act: 1, giver: "daemon", title: L("Voice"), requires: ["core.wake"], reward: { xp: 10 },
        support: { platforms: [{ os: "macos" }], needs: ["audio"] }, steps: [{ id: "talk", kind: "manual", title: L("Talk") }] },
      { id: "mail", uid: "core.mail", act: 1, giver: "operator", title: L("Mail"), requires: ["core.wake"], reward: { xp: 10 },
        steps: [{ id: "m", kind: "manual", title: L("Mail") }] },
    ],
  }],
};
const uids = new Set(game.branches[0].quests.map(q => q.uid));

const guide: Onboarding = {
  schema: "alta.onboarding/0.2", narrator: "daemon",
  beats: [
    { id: "hello", kind: "say", say: L("Hello") },
    { id: "get", kind: "quest", quest: "core.get", auto: "app-open", say: L("Got it") },
    { id: "arrive", kind: "quest", quest: "core.arrive", auto: "hosted", say: L("Arrived") },
    { id: "trial", kind: "say", host: "hosted-free", say: L("A trial") },
    { id: "wake", kind: "quest", quest: "core.wake", say: L("Wake me"), steps: { film: { say: L("Film") } } },
    { id: "next", kind: "say", host: "local", track: "core.voice", say: L("Bye") },
    { id: "next-hosted", kind: "say", host: "hosted", track: "core.mail", say: L("Bye") },
  ],
};
const ids = (h: typeof local) => beatsFor(guide, h).map(b => b.id);

describe("beatsFor: the beats each host plays", () => {
  it("auto implies its host, host conditions filter, the order is the file's", () => {
    expect(ids(local)).toEqual(["hello", "get", "wake", "next"]);
    expect(ids(free)).toEqual(["hello", "arrive", "trial", "wake", "next-hosted"]);
    expect(ids(paid)).toEqual(["hello", "arrive", "wake", "next-hosted"]);
    // No host described: local (the 0.1 default).
    expect(beatsFor(guide, undefined).map(b => b.id)).toEqual(ids(local));
    // An unknown tier shows neither the trial's text nor the kept world's.
    expect(beatsFor(guide, { ...free, tier: undefined }).map(b => b.id)).toEqual(["hello", "arrive", "wake", "next-hosted"]);
  });
  it("tour stops follow their host", () => {
    const tour = { id: "t", kind: "tour" as const, stops: [{ walk: "a", say: L("a") }, { walk: "b", say: L("b"), host: "local" as const }] };
    expect(stopsFor(tour, local)).toHaveLength(2);
    expect(stopsFor(tour, paid)).toHaveLength(1);
  });
  it("resumes at the saved beat, else the next played one, else ends", () => {
    expect(resumeAt(guide, "wake", free)?.id).toBe("wake");
    expect(resumeAt(guide, "get", free)?.id).toBe("arrive");       // a local beat saved, then the world is hosted
    expect(resumeAt(guide, "trial", paid)?.id).toBe("wake");       // paid in the middle of the guide
    expect(resumeAt(guide, "next", paid)?.id).toBe("next-hosted");
    expect(resumeAt(guide, "next-hosted", local)).toBeNull();      // nothing after it plays locally: the guide ends
    expect(resumeAt(guide, undefined, local)?.id).toBe("hello");
    expect(resumeAt(guide, "nope", free)?.id).toBe("hello");
  });
  it("guideProofs counts only the beats this host plays", () => {
    expect(guideProofs(guide, "wake", false, local)).toEqual(["core.get"]);
    expect(guideProofs(guide, "wake", false, free)).toEqual(["core.arrive"]);
    expect(guideProofs(guide, "hello", false, free)).toEqual([]);
    expect(guideProofs(guide, "next", true, paid)).toEqual(["core.arrive"]);
    expect(guideProofs(guide, "next", true)).toEqual(["core.get"]);
  });
});

describe("onboardingFor: the variant chain (GAPS G01)", () => {
  const all = {
    "universes/space/onboarding.agent.json": { n: 1 }, "universes/space/onboarding.json": { n: 2 },
    "content/onboarding.agent.json": { n: 3 }, "content/onboarding.json": { n: 4 },
  };
  it("walks its four levels in order", () => {
    expect(onboardingFor(all, "space", "agent")?.path).toBe("universes/space/onboarding.agent.json");
    const { ["universes/space/onboarding.agent.json"]: _a, ...l2 } = all;
    expect(onboardingFor(l2, "space", "agent")?.path).toBe("universes/space/onboarding.json");
    const { ["universes/space/onboarding.json"]: _b, ...l3 } = l2;
    expect(onboardingFor(l3, "space", "agent")?.path).toBe("content/onboarding.agent.json");
    const { ["content/onboarding.agent.json"]: _c, ...l4 } = l3;
    expect(onboardingFor(l4, "space", "agent")?.path).toBe("content/onboarding.json");
    expect(onboardingFor({}, "space", "agent")).toBeNull();
  });
  it("no variant, an unknown one, or a host mode falls back to the base guide", () => {
    expect(onboardingFor(all, "space")?.path).toBe("universes/space/onboarding.json");
    expect(onboardingFor(all, "claw", "agent")?.path).toBe("content/onboarding.agent.json");
    expect(onboardingFor(all, "claw", "fleet")?.path).toBe("content/onboarding.json");
    const hostFile = { ...all, "universes/space/onboarding.hosted.json": { n: 9 } };
    for (const v of ["hosted", "local", "free", "paid"]) expect(onboardingFor(hostFile, "space", v)?.path).toBe("universes/space/onboarding.json");
  });
});

describe("checkOnboarding: the host rules (§4.4)", () => {
  it("accepts the two doors", () => expect(checkOnboarding(guide, uids, undefined, { game })).toEqual([]));
  const withBeat = (b: object) => ({ ...guide, beats: [...guide.beats, b] });
  it("1. refuses an unknown host, and any host in a 0.1 file", () => {
    expect(checkOnboarding(withBeat({ id: "x", kind: "say", say: L("x"), host: "cloud" }), uids).join()).toMatch(/x: unknown host cloud/);
    expect(checkOnboarding({ ...guide, schema: "alta.onboarding/0.1", beats: [{ id: "x", kind: "say", host: "local" }] }, uids)).toContain("x: host needs 0.2");
    expect(checkOnboarding(withBeat({ id: "t", kind: "tour", quest: "core.wake", stops: [{ walk: "a", say: L("a"), host: "moon" }] }), uids).join()).toMatch(/t\.stops\.0: unknown host/);
  });
  it("2. refuses a host that contradicts auto", () => {
    const g = { ...guide, beats: guide.beats.map(b => b.id === "get" ? { ...b, host: "hosted" as const } : b) };
    expect(checkOnboarding(g, uids)).toContain("get: host hosted contradicts auto app-open");
    const h = { ...guide, beats: guide.beats.map(b => b.id === "arrive" ? { ...b, host: "local" as const } : b) };
    expect(checkOnboarding(h, uids)).toContain("arrive: host local contradicts auto hosted");
  });
  it("3. refuses a mode without beats", () => {
    const g = { ...guide, beats: [{ id: "only", kind: "say" as const, host: "local" as const, say: L("x") }] };
    expect(checkOnboarding(g, uids)).toEqual(["no beat is played hosted-free", "no beat is played hosted-paid"]);
  });
  it("4. refuses two beats of one quest played on the same host", () => {
    expect(checkOnboarding(withBeat({ id: "wake2", kind: "quest", quest: "core.wake", host: "hosted-paid" }), uids)).toContain("wake2: core.wake is already played by wake hosted-paid");
    // Two beats of one quest that never meet on a host are fine (a variant writes wake and wake-hosted).
    const split = { ...guide, beats: guide.beats.flatMap(b => b.id === "wake" ? [{ ...b, host: "local" as const }, { ...b, id: "wake-hosted", host: "hosted" as const }] : [b]) };
    expect(checkOnboarding(split, uids, undefined, { game })).toEqual([]);
  });
  it("5. refuses a variant named after a host mode", () => {
    for (const v of ["local", "hosted", "free", "paid"]) expect(checkOnboarding(guide, uids, undefined, { variant: v })[0]).toMatch(/a host mode is not a variant/);
    expect(checkOnboarding(guide, uids, undefined, { variant: "agent" })).toEqual([]);
  });
  it("6. with the game: playable quests, tracks, step keys and ticks", () => {
    const g = { ...guide, beats: guide.beats.map(b => b.id === "get" ? { ...b, auto: undefined } : b) };
    expect(checkOnboarding(g, uids, undefined, { game })).toEqual(["get: core.get cannot be played hosted-free", "get: core.get cannot be played hosted-paid"]);
    const t = { ...guide, beats: guide.beats.map(b => b.id === "next-hosted" ? { ...b, track: "core.voice" } : b) };
    expect(checkOnboarding(t, uids, undefined, { game })).toContain("next-hosted: tracks core.voice, which cannot be played hosted-free");
    const s = { ...guide, beats: guide.beats.map(b => b.id === "wake" ? { ...b, steps: { nope: { say: L("x") } } } : b) };
    expect(checkOnboarding(s, uids, undefined, { game })).toContain("wake.nope: not a step of core.wake");
    const tk = withBeat({ id: "tour", kind: "tour", quest: "core.mail", host: "local", stops: [{ walk: "a", say: L("a"), tick: "zz" }] });
    expect(checkOnboarding(tk, uids, undefined, { game })).toContain("tour: tick zz is not a step of core.mail");
  });
});

describe("Quest standard: host on steps and choices (§4.5)", () => {
  const ctx = (host: typeof local, save = {}) => ({ game, os: host.os, host, checks: {}, provenQuests: {}, save });
  const v = (e: ReturnType<typeof evaluate>, uid: string) => e.views.find(x => x.quest.uid === uid)!;
  it("a step hidden by host has no row; a quest without steps here is unavailable for the reason host", () => {
    const l = evaluate(ctx(local)), h = evaluate(ctx(free));
    expect(v(l, "core.wake").steps.map(s => s.step.id)).toEqual(["film", "mind"]);
    expect(v(h, "core.wake").steps.map(s => s.step.id)).toEqual(["mind"]);
    expect(v(l, "core.arrive")).toMatchObject({ status: "unavailable", unavailable: { reason: "host" } });
    expect(v(h, "core.get")).toMatchObject({ status: "unavailable", unavailable: { reason: "host" } });
    expect(v(h, "core.voice").status).toBe("unavailable");
  });
  it("the optional act lets the other door's quest not block core.wake", () => {
    expect(v(evaluate(ctx(local)), "core.wake").status).toBe("locked");
    expect(v(evaluate(ctx(local, { ticked: { "core.get/dl": true } })), "core.wake").status).toBe("open");
    expect(v(evaluate(ctx(free, { ticked: { "core.arrive/on": true } })), "core.wake").status).toBe("open");
  });
  it("choicesFor: shown here, off with its reason", () => {
    const mind = game.branches[0].quests[2].steps[1];
    expect(choicesFor(mind, local).map(c => [c.choice.id, !!c.off])).toEqual([["claude", false], ["local", false]]);
    expect(choicesFor(mind, free).map(c => [c.choice.id, !!c.off])).toEqual([["claude", false], ["local", true], ["credit", false]]);
    expect(choicesFor(mind, paid).map(c => c.choice.id)).toEqual(["claude", "local"]);
  });
  it("checkGame accepts it, and refuses each bad host", () => {
    expect(checkGame(game)).toEqual([]);
    const tweak = (fn: (g: Game) => void) => { const g = structuredClone(game); fn(g); return checkGame(g); };
    expect(tweak(g => { (g.branches[0].quests[0].steps[0] as any).host = "moon"; })).toContain("core.get/dl: unknown host moon");
    expect(tweak(g => { (g.branches[0].quests[2].steps[1].choices![2] as any).host = "moon"; })).toContain("core.wake/mind: choice credit: unknown host moon");
    expect(tweak(g => { g.branches[0].quests[2].steps[1].choices![1].off = { host: "hosted-free", why: { en: "x" } }; })).toContain("core.wake/mind: choice local: off.why needs en and fr");
    expect(tweak(g => { (g.branches[0].quests[2].steps[1].choices![1].off as any).host = "moon"; })).toContain("core.wake/mind: choice local: off.host unknown");
    expect(tweak(g => { g.branches[0].quests[2].steps[1].choices![1].recommended = true; })).toContain("core.wake/mind: choice local: recommended but off hosted-free");
    // One "Recommended" per choice, on every host where the step shows.
    expect(tweak(g => { g.branches[0].quests[2].steps[1].choices![2].recommended = true; })).toEqual(["core.wake/mind: choice credit: recommended twice on hosted-free (claude, credit)"]);
    expect(tweak(g => { g.branches[0].quests[2].steps[1].choices = [{ id: "a", label: L("a"), off: { host: "hosted", why: L("no") } }]; }))
      .toEqual(["core.wake/mind: no choice can be picked hosted-free", "core.wake/mind: no choice can be picked hosted-paid"]);
    expect(tweak(g => { g.schema = "alta.game/0.1"; })).toContain("core.get/dl: host needs alta.game/0.2");
  });
});

describe("client: ?host= and ?axis= replace the host on the demo state only (§4.6)", () => {
  const server = { ...REF_HOSTS.local };
  it("on the demo state, or without a server", () => {
    expect(shownHost("?host=hosted", true, server)).toMatchObject({ mode: "hosted", tier: "free", os: "linux" });
    expect(shownHost("?host=hosted-paid&axis=play", true, undefined)).toMatchObject({ mode: "hosted", tier: "paid", axis: "play" });
    expect(shownHost("?axis=agent", true, server)).toMatchObject({ mode: "local", axis: "agent" });
    expect(shownHost("?host=moon&axis=Bad!", true, server)).toBe(server);
  });
  it("ignored on a real world", () => {
    expect(shownHost("?host=hosted&axis=play", false, server)).toBe(server);
    expect(shownHost("?host=hosted", false, undefined)).toBeUndefined();
  });
});

describe("alta.onboarding/0.3: `only`, the steps of a quest a guide shows", () => {
  const real = upgradeGame(JSON.parse(readFileSync(join(__dirname, "..", "content/branches.json"), "utf8")));
  const realUids = new Set(allQuests(real).map(x => x.q.uid));
  const file = (beat: Record<string, unknown>, schema = "alta.onboarding/0.3") => ({ schema, beats: [{ id: "w", kind: "quest", quest: "core.wake", ...beat }] });
  const charts = [JSON.parse(readFileSync(join(__dirname, "..", "engine/chart.json"), "utf8"))];
  const check = (o: unknown) => checkOnboarding(o, realUids, undefined, { game: real, charts });

  it("the example journey passes against the real game", () => {
    expect(check(JSON.parse(readFileSync(join(__dirname, "..", "examples/journey/onboarding.json"), "utf8")))).toEqual([]);
  });
  it("is refused before 0.3, on a beat that is not a quest, empty or repeated", () => {
    expect(check(file({ only: ["need-mind"] }, "alta.onboarding/0.2"))).toContain("w: only needs 0.3");
    expect(checkOnboarding({ schema: "alta.onboarding/0.3", beats: [{ id: "s", kind: "say", only: ["x"] }] }, realUids)).toContain("s: only is for a quest beat");
    expect(check(file({ only: [] }))).toContain("w: only must list step ids or selectors");
    expect(check(file({ only: ["need-mind", "need-mind"] }))).toContain("w: only names a step twice");
  });
  it("refuses an unknown step id and a step out of the quest's order", () => {
    expect(check(file({ only: ["need-mind", "nope"] }))).toContain("w: only names nope, not a step of core.wake");
    expect(check(file({ only: ["value-name", "need-mind"] }))).toContain("w: only must follow the order of core.wake");
  });
  it("refuses a line for a step the beat does not show", () => {
    expect(check(file({ only: ["need-mind"], steps: { film: { say: L("x") } } }))).toContain("w.film: not in only");
  });
  it("beatShows and beatDone: the beat waits only for the steps it shows", () => {
    expect(beatShows({}, "film")).toBe(true);
    expect(beatShows({ only: ["mind"] }, "film")).toBe(false);
    const steps = [{ id: "film", done: false }, { id: "mind", done: true }, { id: "extra", done: false, optional: true }];
    expect(beatDone({ only: ["mind", "extra"] }, false, steps)).toBe(true);
    expect(beatDone({}, false, steps)).toBe(false);
    expect(beatDone({ only: ["film"] }, false, steps)).toBe(false);
    expect(beatDone({ only: ["film"] }, true, steps)).toBe(true);
  });
  it("a file of 0.2 reads the same under 0.3", () => {
    const neutral = JSON.parse(readFileSync(join(__dirname, "..", "content/onboarding.json"), "utf8"));
    expect(check({ ...neutral, schema: "alta.onboarding/0.3" })).toEqual(check(neutral));
  });
});

describe("alta.onboarding/0.3: a guide's own words for a step (`steps.<id>.title`, `hint`)", () => {
  const real = upgradeGame(JSON.parse(readFileSync(join(__dirname, "..", "content/branches.json"), "utf8")));
  const realUids = new Set(allQuests(real).map(x => x.q.uid));
  const file = (st: Record<string, unknown>, schema = "alta.onboarding/0.3") => ({ schema, beats: [{ id: "w", kind: "quest", quest: "core.wake", steps: { "value-name": st } }] });
  it("needs 0.3, and a title is a text", () => {
    expect(checkOnboarding(file({ title: L("Name it") }), realUids, undefined, { game: real })).toEqual([]);
    expect(checkOnboarding(file({ title: L("Name it") }, "alta.onboarding/0.2"), realUids)).toContain("w.value-name: title, hint and lead need 0.3");
    expect(checkOnboarding(file({ title: { en: " " } }), realUids)).toContain("w.value-name: title must be a text");
    expect(checkOnboarding(file({ lead: { en: " " } }), realUids)).toContain("w.value-name: lead must be a text");
  });
});

describe("the guide follows the quest panel (catchUpAt)", () => {
  const B = (id: string, kind: "say" | "quest" | "tour", quest?: string) => ({ id, kind, say: "x", ...(quest ? { quest } : {}) }) as never;
  const list = [B("hello", "say"), B("get", "quest", "q.get"), B("lead", "say"), B("wake", "quest", "q.wake"), B("team", "tour", "q.team"), B("end", "say")];
  it("stays when nothing later is done", () => {
    expect(catchUpAt(list, 0, () => false)).toBe(0);
  });
  it("goes to the lines before the first quest not done, once a later quest was done in the panel", () => {
    expect(catchUpAt(list, 0, q => q === "q.get")).toBe(2);
  });
  it("never leaves a quest beat that is not done", () => {
    expect(catchUpAt(list, 1, q => q === "q.wake")).toBe(1);
  });
  it("goes to the last beat when every quest is done", () => {
    expect(catchUpAt(list, 0, () => true)).toBe(5);
  });
});

describe("alta.onboarding/0.3: a guide's own words for a step's choices and fields (`choices`, `inputs`)", () => {
  const real = upgradeGame(JSON.parse(readFileSync(join(__dirname, "..", "content/branches.json"), "utf8")));
  const realUids = new Set(allQuests(real).map(x => x.q.uid));
  const file = (quest: string, sid: string, st: Record<string, unknown>, schema = "alta.onboarding/0.3") =>
    ({ schema, beats: [{ id: "hi", kind: "say", say: L("Hello") }, { id: "w", kind: "quest", quest, host: "local", steps: { [sid]: st } }] });
  const charts = [JSON.parse(readFileSync(join(__dirname, "..", "engine/chart.json"), "utf8"))];
  const check = (o: unknown) => checkOnboarding(o, realUids, undefined, { game: real, charts });
  it("accepts a choice's and a field's words that name the step's own ids", () => {
    expect(check(file("core.wake", "need-mind", { choices: { claude: { label: L("A Claude subscription") }, local: { hint: L("Here") } } }))).toEqual([]);
    expect(check(file("core.settle", "value-slug", { inputs: { slug: { label: L("Short name"), hint: L("No space") } } }))).toEqual([]);
  });
  it("needs 0.3", () => {
    expect(checkOnboarding(file("core.wake", "need-mind", { choices: { claude: { label: L("x") } } }, "alta.onboarding/0.2"), realUids)).toContain("w.need-mind: choices needs 0.3");
    expect(checkOnboarding(file("core.settle", "value-slug", { inputs: { slug: { label: L("x") } } }, "alta.onboarding/0.2"), realUids)).toContain("w.value-slug: inputs needs 0.3");
  });
  it("refuses an id the quest's step does not have", () => {
    expect(check(file("core.wake", "need-mind", { choices: { nope: { label: L("x") } } }))).toContain("w.need-mind: choices.nope is not a choice of core.wake/need-mind");
    expect(check(file("core.settle", "value-slug", { inputs: { name: { label: L("x") } } }))).toContain("w.value-slug: inputs.name is not an input of core.settle/value-slug");
    // A step with no choices at all.
    expect(check(file("core.settle", "value-slug", { choices: { claude: { label: L("x") } } }))).toContain("w.value-slug: choices.claude is not a choice of core.settle/value-slug");
  });
  it("refuses words that are not texts, empty, or other keys", () => {
    const shape = (st: Record<string, unknown>) => checkOnboarding(file("core.wake", "need-mind", st), realUids);
    expect(shape({ choices: ["claude"] })).toContain("w.need-mind: choices must map ids to words");
    expect(shape({ choices: { claude: {} } })).toContain("w.need-mind: choices.claude must give a label or a hint");
    expect(shape({ choices: { claude: { label: L("x"), recommended: true } } })).toContain("w.need-mind: choices.claude must give a label or a hint");
    expect(shape({ choices: { claude: { label: { en: " " } } } })).toContain("w.need-mind: choices.claude label and hint must be texts");
    expect(shape({ inputs: { slug: { hint: "plain string" } } })).toContain("w.need-mind: inputs.slug label and hint must be texts");
  });
  it("inGuideWords: the words in place of the quest's, ids and rules kept, nothing else changed", () => {
    const step = { id: "s", choices: [{ id: "a", label: L("A"), hint: L("a"), recommended: true }, { id: "b", label: L("B") }], inputs: [{ id: "x", kind: "text", label: L("X"), pattern: "^[a-z]+$" }] };
    const out = inGuideWords(step, { choices: { a: { label: L("Alpha") } }, inputs: { x: { hint: L("letters") } } });
    expect(out.choices).toEqual([{ id: "a", label: L("Alpha"), hint: L("a"), recommended: true }, { id: "b", label: L("B") }]);
    expect(out.inputs).toEqual([{ id: "x", kind: "text", label: L("X"), hint: L("letters"), pattern: "^[a-z]+$" }]);
    expect(step.choices[0].label).toEqual(L("A"));
    expect(inGuideWords(step, {})).toBe(step);
    // The sentence that opens the step's card, in place of the quest's.
    expect(inGuideWords({ ...step, lead: L("Back up your install.") }, { lead: L("The current install is backed up.") }).lead).toEqual(L("The current install is backed up."));
    expect(inGuideWords(step, undefined)).toBe(step);
  });
});
