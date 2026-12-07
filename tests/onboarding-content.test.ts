// ONBOARDING-V2 on the real content: the two doors of content/branches.json in each mode, the same level at the end
// of the prologue whichever door, the guides and scenes of every universe say nothing their mode must not say.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { beatsFor, type Onboarding } from "../core/onboarding/onboarding";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { evaluate, levelOf, upgradeGame, type Game } from "../core/quests/standard";
import { expandFrom } from "../core/quests/from";
import type { Chart } from "../core/charts/chart";
import { NUMBERS, PRESSURE, wordingHits, type Mode } from "./helpers/wording";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const game = upgradeGame(json("content/branches.json")) as Game;
/** The game as a server on that host serves it: core.wake and core.settle render alta-os (RFC 0003 §4). */
const served = (h: Host) => expandFrom(game, id => (id === "alta-os" ? { chart: json("engine/chart.json") as Chart, options: { host: h } } : undefined));
const MODES: Mode[] = ["local", "hosted-free", "hosted-paid"];
const host = (m: Mode) => REF_HOSTS[m] as Host;
const LOCAL_DOOR = ["core.get", "core.install", "core.launch"];
const ctx = (m: Mode, proven: Record<string, string> = {}) =>
  ({ game, os: host(m).os, host: host(m), checks: {}, provenQuests: proven, save: {} as any });
const view = (e: ReturnType<typeof evaluate>, uid: string) => e.views.find(v => v.quest.uid === uid)!;
const proofs = (m: Mode) => Object.fromEntries((m === "local" ? LOCAL_DOOR : ["core.arrive"]).map(u => [u, "test"]));

describe("the two doors of the real game", () => {
  it("local: the three local quests can be played, core.arrive cannot", () => {
    const e = evaluate(ctx("local"));
    for (const uid of LOCAL_DOOR) expect(view(e, uid).status, uid).not.toBe("unavailable");
    expect(view(e, "core.arrive")).toMatchObject({ status: "unavailable", unavailable: { reason: "host" } });
  });
  it.each(["hosted-free", "hosted-paid"] as Mode[])("%s: the reverse", m => {
    const e = evaluate(ctx(m));
    for (const uid of LOCAL_DOOR) expect(view(e, uid)).toMatchObject({ status: "unavailable", unavailable: { reason: "host" } });
    expect(view(e, "core.arrive").status).not.toBe("unavailable");
  });
  it.each(MODES)("%s: its door proven, core.wake opens", m => {
    // A hosted world proves its own door: the steps of core.arrive are `host { mode: "hosted" }` checks.
    expect(view(evaluate(ctx(m)), "core.wake").status).toBe(m === "local" ? "locked" : "open");
    expect(view(evaluate(ctx(m, proofs(m))), "core.wake").status).toBe("open");
  });
  it("the same level at the end of the prologue, whichever door (§4.3)", () => {
    const xp = MODES.map(m => evaluate(ctx(m, proofs(m))).xp);
    expect(Math.min(...xp), String(xp)).toBeGreaterThan(0);
    expect(new Set(xp.map(x => levelOf(x).level)).size, String(xp)).toBe(1);
    expect(levelOf(xp[0]).level).toBeGreaterThan(1);
  });
  it("the LLM choices: Claude and Codex first, Claude alone recommended, the local model with what it needs of the machine", () => {
    const g = served(host("local"));
    const mind = view(evaluate({ ...ctx("local"), game: g }), "core.wake").quest.steps.find(s => s.id === "need-mind")!;
    const ids = mind.choices!.map(c => c.id);
    expect(ids.slice(0, 2)).toEqual(["claude", "codex"]);
    expect(mind.choices!.filter(c => c.recommended).map(c => c.id)).toEqual(["claude"]);
    expect(mind.choices!.find(c => c.id === "local")!.resources).toEqual({ memory: "16Gi", disk: "10Gi" });
    // The game's own words for the providers (a replacement of the chart's words, never their ids or resources).
    expect(mind.choices!.find(c => c.id === "claude")!.label).toMatchObject({ en: "My Claude subscription" });
  });
});

// ---------------------------------------------------------------- what each mode reads

const guides: [string, Onboarding][] = [
  ["content/onboarding.json", json("content/onboarding.json")],
  ...readdirSync(join(ROOT, "universes")).filter(u => existsSync(join(ROOT, "universes", u, "onboarding.json")))
    .map(u => [`universes/${u}/onboarding.json`, json(`universes/${u}/onboarding.json`)] as [string, Onboarding]),
];
const strings = (x: any): string[] => typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(strings) : x && typeof x === "object" ? Object.values(x).flatMap(strings) : [];

describe("the guides say nothing their mode must not say", () => {
  for (const [file, o] of guides) for (const m of MODES) {
    it(`${file} · ${m}`, () => {
      const said = beatsFor(o, host(m)).flatMap(b => strings([b.say, b.done, b.steps, b.stops]));
      expect(said.length).toBeGreaterThan(0);
      expect(said.flatMap(t => wordingHits(t, m))).toEqual([]);
    });
  }
  it("no figure with a unit, no word of pressure, in any line", () => {
    for (const [file, o] of guides) for (const t of strings(o.beats)) {
      expect(NUMBERS.test(t), `${file}: ${t}`).toBe(false);
      for (const re of PRESSURE) expect(re.test(t), `${file}: ${re} in ${t}`).toBe(false);
    }
  });
});

describe("the scenes are true in every mode (§3.6)", () => {
  const files = ["content/cinematics.json", ...readdirSync(join(ROOT, "universes")).map(u => `universes/${u}/cinematics.json`).filter(p => existsSync(join(ROOT, p)))];
  // Only the scenes of the voice and the backup quests may speak of the machine: they cannot be played hosted.
  const MACHINE = /\bmachine\b|ordinateur|computer|\bMac\b/i;
  const ALLOWED = /voice|backup/;
  for (const f of files) it(f, () => {
    const c = json(f);
    for (const [id, s] of Object.entries<any>(c.scenes)) {
      if (ALLOWED.test(id)) continue;
      for (const t of strings([s.title, s.recap, s.shots])) expect(MACHINE.test(t), `${f} ${id}: ${t}`).toBe(false);
    }
  });
});

describe("the channel is a quest of its own", () => {
  const runs = served(host("local")).branches.flatMap(b => b.quests.flatMap(q => q.steps.map(s => ({ uid: `${b.id}.${q.id}`, s }))))
    .filter(({ s }) => (s as any).run?.do === "setup.alta-apply" && (s as any).run?.args?.part === "agents");
  it("the team comes without a channel: no Telegram field, no token", () => {
    const settle = runs.find(r => r.uid === "core.settle")!;
    expect((settle.s as any).run.args.channel ?? "none").toBe("none");   // the world's own channel unless one is connected
    expect(JSON.stringify(settle.s)).not.toMatch(/telegram/i);
  });
  it("Telegram is the messenger quest, after the team: the token once (a password field), the group never typed", () => {
    const q0 = game.branches.flatMap(b => b.quests).find(q => q.id === "telegram")!;
    expect((q0.steps[0] as any).inputs.find((i: any) => i.id === "token").kind).toBe("secret");
    const tg = runs.find(r => r.uid === "core.telegram")!;
    // The owner's short name is the release's (value-slug of core.settle): the engine already has it.
    expect((tg.s as any).run.args).toEqual({ part: "agents", channel: "telegram" });
    expect((tg.s as any).inputs ?? []).toEqual([]);
    const q = game.branches.flatMap(b => b.quests).find(q => q.id === "telegram")!;
    expect(JSON.stringify(q)).toContain("core.settle");
  });
});
