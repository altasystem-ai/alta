// Validators of the P0b contracts: each with the cases it accepts and the cases it refuses.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { checkCinematics, outroOf, playMode, type Cinematics } from "../core/cinematics/cinematics";
import { checkPack, universeFromPack, words, type ArtDirection, type Glyph, type UniversePack } from "../core/universe/pack";
import { checkUniverse } from "../core/universe/contract";
import { checkCatalog, checkLicense, checkSource } from "../core/charts/catalog";
import { checkMissionRequest, estimate, missionsByKey, type Mission } from "../core/missions/missions";
import { allQuests, type Game } from "../core/quests/standard";
import { EXECUTOR_IDS } from "../core/runs/executors";
import { ENTITY_KINDS } from "../core/worldmodel/types";
import real from "../content/branches.json";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const uids = new Set(allQuests(real as Game).map(x => x.q.uid));

describe("alta.onboarding/0.2", () => {
  const files = ["content/onboarding.json", ...readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_")).map(u => `universes/${u}/onboarding.json`)]
    .filter(f => { try { return statSync(join(ROOT, f)).isFile(); } catch { return false; } });
  for (const f of files) it(`${f} (0.1) still passes`, () => expect(checkOnboarding(json(f), uids)).toEqual([]));
  const v2 = { schema: "alta.onboarding/0.2", narrator: "daemon", beats: [
    { id: "hi", kind: "say", say: { en: "hi" } },
    { id: "get", kind: "quest", quest: "core.get", auto: "hosted", wait: "started", steps: { a: { setup: "llm.claude", cutscene: "wake" } } },
  ] };
  it("accepts setup cards, scenes, wait and the hosted proof", () => expect(checkOnboarding(v2, uids, new Set(["wake"]))).toEqual([]));
  it("refuses 0.2 fields in a 0.1 file, unknown scenes and bad values", () => {
    expect(checkOnboarding({ ...v2, schema: "alta.onboarding/0.1" }, uids).join()).toMatch(/needs 0.2/);
    expect(checkOnboarding(v2, uids, new Set())).toContain("get.a: unknown scene wake");
    const bad = { ...v2, beats: [{ ...v2.beats[1], wait: "soon", steps: { a: { setup: "Bad Id!" } } }] };
    expect(checkOnboarding(bad, uids).join("\n")).toMatch(/wait must be/);
    expect(checkOnboarding(bad, uids).join("\n")).toMatch(/setup id malformed/);
    expect(checkOnboarding({ ...v2, schema: "alta.onboarding/9" }, uids)[0]).toMatch(/schema/);
  });
});

describe("alta.cinematics/0.1", () => {
  const good: Cinematics = {
    schema: "alta.cinematics/0.1", trailer: "trailer",
    quests: { "core.wake": { intro: "wake-in", outro: "wake-out" } }, types: { repair: "alert" }, items: { "quest-pack": "spawn" },
    scenes: {
      trailer: { title: { en: "A world" }, recap: [{ en: "It wakes." }], shots: [
        { kind: "fx", dur: 1, name: "letterbox" }, { kind: "card", dur: 3, title: { en: "Once" } }, { kind: "pan", dur: 4, to: "centre", zoom: 1.2 },
        { kind: "line", dur: 4, who: "guardian", text: { en: "I watch." } }, { kind: "reveal", dur: 2, entity: "module:x" }] },
      "wake-in": { title: { en: "In" }, recap: [{ en: "r" }], video: "/media/x/wake.mp4" },
      "wake-out": { title: { en: "Out" }, recap: [{ en: "r" }], page: "/film/x/index.html" },
      alert: { title: { en: "Alert" }, recap: [{ en: "r" }] },
      spawn: { title: { en: "Spawn" }, recap: [{ en: "r" }] },
    },
  };
  it("accepts a full file", () => expect(checkCinematics(good, uids, ENTITY_KINDS)).toEqual([]));
  it("refuses broken references and shots", () => {
    const bad = { ...good, trailer: "nope", quests: { "x.y": { outro: "alert" } }, types: { weekly: "alert" } as any, scenes: {
      ...good.scenes, alert: { title: { en: "A" }, recap: [] }, x: { title: { en: "X" }, recap: [{ en: "r" }], video: "http://evil", shots: [
        { kind: "zoom", dur: 1 }, { kind: "line", dur: 50, text: { en: "t" }, who: "boss" }, { kind: "fx", dur: 1, name: "boom" }] } } };
    const p = checkCinematics(bad, uids, ENTITY_KINDS).join("\n");
    for (const re of [/trailer: unknown scene nope/, /quests.x.y: unknown quest/, /types.weekly/, /scene alert: recap needed/, /video must be/, /unknown kind zoom/, /dur must be/, /known agent/, /unknown effect boom/])
      expect(p).toMatch(re);
  });
  it("finds the scene ending a quest, and how a scene plays", () => {
    expect(outroOf("core.wake", "campaign", good)?.title).toEqual({ en: "Out" });
    expect(outroOf("x.fix", "repair", good)?.title).toEqual({ en: "Alert" });
    expect(outroOf("core.mail", "campaign", undefined, { "core.mail": { title: { en: "L" }, recap: [] } })?.title).toEqual({ en: "L" });
    expect(outroOf("core.mail", "campaign", good)).toBeUndefined();
    expect(["trailer", "wake-in", "wake-out", "alert"].map(id => playMode(good.scenes[id]))).toEqual(["shots", "video", "page", "recap"]);
  });
});

// The index of neutral words (every word of core/, content/, client/): a universe's own words must not be in it.
function files(dir: string): string[] {
  return readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|json|html|css)$/.test(f) ? [p] : []; });
}
const neutralTokens = new Set(["core", "content", "client"].flatMap(l => files(join(ROOT, l))).flatMap(f => words(readFileSync(f, "utf8"))));

describe("the index of neutral words, written at build", () => {
  it("scripts/neutral-words.mjs gives the same words, with the same tokenizer", async () => {
    // @ts-ignore: a plain .mjs script
    const s = await import("../scripts/neutral-words.mjs");
    expect(new Set(s.neutralWords())).toEqual(neutralTokens);
    expect(s.words("Éclat d'été, v2 core.ask")).toEqual(words("Éclat d'été, v2 core.ask"));
  });
});

describe("alta.universe/0.1 packs", () => {
  const g = (shape: Glyph["shape"], fill = "accent"): Glyph => ({ shape, size: 30, fill: fill as any, glow: 0.4 });
  const art: ArtDirection = {
    schema: "alta.art/0.1", ground: { style: "gradient", colors: ["bg", "#102030"], particles: { shape: "dot", count: 300, drift: [1, -2], twinkle: true } },
    core: { ...g("orb"), layers: [g("ring", "ink")] }, avatar: g("drop"),
    agents: { architect: g("leaf"), operator: g("flame"), reviewer: g("crystal"), guardian: g("shell") },
    kinds: Object.fromEntries(ENTITY_KINDS.filter(k => k !== "core" && k !== "agent").map(k => [k, g("poly")])) as any,
    links: { flow: { style: "line", width: 1, color: "line" }, cycle: { style: "dash", width: 1, color: "muted" }, control: { style: "wave", width: 2, color: "#ffcc00" } },
  };
  const base = (u: string) => ({ manifest: json(`universes/${u}/universe.json`), vocabulary: json(`universes/${u}/vocabulary.json`), palette: json(`universes/${u}/palette.json`) });
  const claw = base("claw");
  const pack: UniversePack = {
    schema: "alta.universe/0.1",
    manifest: { ...claw.manifest, id: "zorbelia", name: "Zorbelia", order: 9, fonts: { display: "rounded", body: "grotesk" }, distinctive: ["zorbel", "quinthar", "vandril", "mirrock"] },
    vocabulary: claw.vocabulary, palette: claw.palette, copy: { en: json("universes/claw/copy/en.json"), fr: json("universes/claw/copy/fr.json") },
    art, onboarding: json("content/onboarding.json"),
    cinematics: { schema: "alta.cinematics/0.1", trailer: "t", scenes: { t: { title: { en: "T" }, recap: [{ en: "r" }] } } },
  };
  const env = { questUids: uids, neutralTokens, otherNames: ["space", "claw", "ember", "Alta World"], denylist: ["azeroth", "blizzard"] };
  it("the neutral index holds the neutral words and none of the worlds' own", () => {
    expect(neutralTokens.has("entity")).toBe(true);
    expect(neutralTokens.has("zorbel")).toBe(false);
  });
  it("a reference pack is valid and becomes a universe", () => {
    expect(checkPack(pack, env)).toEqual([]);
    const u = universeFromPack(pack, () => ({ background() {}, link() {}, entity() {}, avatar() {} }));
    expect(checkUniverse(u)).toEqual([]);
    expect(u.manifest.fonts.body).toMatch(/sans-serif/);
  });
  const broken: [string, (p: any) => void, RegExp][] = [
    ["an address", p => { p.copy.en = { ...p.copy.en, x: "see https://evil.example" }; }, /no address/],
    ["markup", p => { p.vocabulary = { ...p.vocabulary, world: { label: "<b>x</b>" } }; }, /markup/],
    ["a neutral word as its own", p => { p.manifest.distinctive = ["zorbel", "quinthar", "vandril", "entity"]; }, /neutral word/],
    ["too few own words", p => { p.manifest.distinctive = ["zorbel"]; }, /at least 4/],
    ["a missing concept", p => { p.vocabulary = { ...p.vocabulary, kinds: { ...p.vocabulary.kinds, automation: undefined } }; }, /vocabulary.kinds.automation/],
    ["a missing glyph", p => { p.art = { ...p.art, kinds: { ...p.art.kinds, peer: undefined } }; }, /art.kinds.peer/],
    ["a glyph out of bounds", p => { p.art = { ...p.art, avatar: { shape: "orb", size: 500, fill: "nope" } }; }, /size 8 to 120/],
    ["too large", p => { p.copy.en = { ...p.copy.en, big: "x".repeat(300 * 1024) }; }, /larger than/],
    ["a taken name", p => { p.manifest.id = "claw"; }, /already used/],
    ["a refused name", p => { p.copy.en = { ...p.copy.en, lore: "Born in Azeroth" }; }, /refused name: azeroth/],
    ["a downloaded font", p => { p.manifest.fonts = { display: "Comic Sans", body: "grotesk" }; }, /fonts/],
    ["a broken guide", p => { p.onboarding = { ...p.onboarding, beats: [{ id: "x", kind: "quest", quest: "nope" }] }; }, /onboarding: x: unknown quest/],
  ];
  for (const [name, change, re] of broken) it(`refuses ${name}`, () => {
    const p = structuredClone(pack); change(p);
    expect(checkPack(p, env).join("\n")).toMatch(re);
  });
});

describe("alta.catalog/0.2, a chart's source and its right of use", () => {
  const SHA = "a".repeat(64), COMMIT = "b".repeat(40);
  it("checks a git source alone", () => {
    expect(checkSource({ git: "https://github.com/a/b.git", commit: COMMIT, sha256: SHA })).toEqual([]);
    expect(checkSource(undefined)).toEqual(["source missing"]);
    expect(checkSource({ git: "http://git.example.org/x", commit: COMMIT, sha256: SHA }).join("\n")).toMatch(/https/);
    expect(checkSource({ git: "https://user:pw@git.example.org/x", commit: COMMIT, sha256: SHA }).join("\n")).toMatch(/credentials/);
    expect(checkSource({ git: "https://git.example.org/x", ref: "main", sha256: SHA }).join("\n")).toMatch(/full commit/);
    expect(checkSource({ git: "https://git.example.org/x", commit: COMMIT, sha256: "x" }).join("\n")).toMatch(/sha256/);
  });
  const catalog = { schema: "alta.catalog/0.2", generatedAt: "2026-12-05T10:00:00Z", charts: [
    { id: "sunrise", version: "1.0.0", kind: "module", price: "free", sha256: SHA, path: "charts/sunrise", default: true, origin: "alta" },
    { id: "pro-pack", version: "1.0.0", kind: "quest-pack", price: "paid", amount: 4.99, currency: "EUR", sha256: SHA, path: "charts/pro-pack" }] };
  it("accepts a catalog and refuses a broken one", () => {
    expect(checkCatalog(catalog)).toEqual([]);
    expect(checkCatalog(catalog, { remote: true })).toEqual(["a remote catalog must be signed"]);
    const bad = structuredClone(catalog) as any;
    bad.charts.push({ ...bad.charts[0] }, { id: "c", version: "1", kind: "module", price: "paid", sha256: "x", path: "../x.json", origin: "community", default: true });
    const p = checkCatalog(bad).join("\n");
    for (const re of [/listed twice/, /semver/, /sha256/, /relative path of the chart folder/, /amount and a currency/, /never installed by default/, /pinned source/]) expect(p).toMatch(re);
    expect(checkCatalog({ ...catalog, schema: "alta.catalog/0.1" })).toEqual(["schema must be alta.catalog/0.2"]);
  });
  it("checks the form of a right of use", () => {
    const l = { schema: "alta.license/0.2", chart: "pro-pack", version: "1.0.0", holder: "h_0123456789", issuedAt: "2026-12-05T10:00:00Z", signature: "s".repeat(86) };
    expect(checkLicense(l, { id: "pro-pack", version: "1.2.0" })).toEqual([]);
    expect(checkLicense(l, { id: "other", version: "1.0.0" })).toContain("the right is for another chart");
    expect(checkLicense(l, { id: "pro-pack", version: "2.0.0" })).toContain("the right is for another major version");
    expect(checkLicense({ ...l, holder: "me@mail.com", signature: "" }).length).toBe(2);
  });
});

describe("missions", () => {
  it("validates a request", () => {
    expect(checkMissionRequest({ agent: "operator", text: "check the mail", quest: "core.mail", step: "send", target: "module:google" })).toEqual([]);
    expect(checkMissionRequest({ agent: "boss", text: "" })).toEqual(["unknown agent", "text needed"]);
    expect(checkMissionRequest({ agent: "daemon", text: "x".repeat(5000), target: "../etc" })).toEqual(["text longer than 4000", "target must be an entity id"]);
  });
  it("estimates from past durations and maps missions to step keys", () => {
    const m = (id: string, ms: number, state: Mission["state"] = "ok", key?: string, at = "2026-12-05T10:00:0" + id): Mission => ({ id, agent: "operator", state, durationMs: ms, sentAt: at, key });
    expect(estimate([m("1", 3000), m("2", 9000), m("3", 5000), m("4", 1, "failed")], "operator")).toBe(5000);
    expect(estimate([], "guardian")).toBeNull();
    expect(missionsByKey([m("1", 1, "failed", "q/s"), m("2", 1, "ok", "q/s"), m("3", 1, "out", "r/s")])).toEqual({ "q/s": "ok", "r/s": "out" });
  });
});
