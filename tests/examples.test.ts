// DX0, the standards' test bench (PLAN-V4 §4.2): every example of examples/ is run against the validator of its
// standard, today, without any feature behind it. What a standard cannot say yet lives in examples/_wanted/ and is
// checked to still fail (or be silently accepted) for the reason written in examples/_wanted/cases.json; each case
// carries a gap id (G01, G02, ...) from the maintainers' list of format gaps. The guides of docs/guides/ only show code taken from these files.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkFragment, checkGame, evaluate, mergeFragments, record, turnIn, upgradeGame, allQuests, periodOf,
  type Branch, type Context, type Game, type QuestFragment,
} from "../core/quests/standard";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { checkCinematics } from "../core/cinematics/cinematics";
import { checkPack, universeFromPack, words, type UniversePack } from "../core/universe/pack";
import { checkUniverse } from "../core/universe/contract";
import { checkCatalog } from "../core/charts/catalog";
import { checkChart, type Chart } from "../core/charts/chart";
import { worldOf, WORLD_EXTENSION_ID } from "../core/world/extension";
import { readChartFolder } from "../packages/sdk/src/node";
import { checkMissionRequest, missionsByKey, type Mission } from "../core/missions/missions";
import { EXECUTOR_IDS } from "../core/runs/executors";
import { ENTITY_KINDS, type WorldState } from "../core/worldmodel/types";
import { check } from "../tools/cli/src/check";
import { chartAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const EX = join(ROOT, "examples");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const json = (p: string) => JSON.parse(read(p));
const ex = (p: string) => json(`examples/${p}`);
function files(dir: string, re = /./): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p, re) : re.test(f) ? [p] : []; });
}

// ---------------------------------------------------------------- the game the examples join

const base = upgradeGame(json("content/branches.json"));
const baseUids = new Set(allQuests(base).map(x => x.q.uid));
const focus = ex("quest-pack/focus.game.json") as Game;
const coreFragment = ex("quest-pack/core.fragment.json") as QuestFragment;
const missionFragment = ex("mission/quest.fragment.json") as QuestFragment;
const evening = chartAt(join(EX, "chart-data/evening-pack/chart.json")) as Chart;
const community = chartAt(join(EX, "chart-community/reading-log/chart.json")) as Chart;
const videoEditor = chartAt(join(EX, "chart-agent/teaser-editor/chart.json")) as Chart;
/** The quests a chart carries for the game (its World extension). */
const questsOf = (c: unknown) => (worldOf(c as Chart) as { quests?: unknown } | undefined)?.quests as any;
/** The real game, plus every example: a new branch, two fragments, the charts' quests. */
const merged: Game = mergeFragments(
  { ...base, branches: [...base.branches, ...focus.branches, questsOf(evening) as Branch] },
  [coreFragment, missionFragment, questsOf(community) as QuestFragment, questsOf(videoEditor) as QuestFragment],
);
const uids = new Set(allQuests(merged).map(x => x.q.uid));

// ---------------------------------------------------------------- unknown keys (GAPS G08)
// The validators ignore keys they do not know: a typo passes. This lint, written from the TypeScript interfaces of
// core/, keeps the examples free of them, and shows what a strict mode would report.

const K = (s: string) => new Set(s.split(" "));
const KEYS = {
  onboarding: K("schema narrator beats cutscenes"),
  beat: K("id kind host say quest auto steps stops done track wait only"),
  onbStep: K("say sayDone input setup cutscene title hint choices inputs"),
  words: K("label hint"),
  input: K("saves placeholder ask"),
  stop: K("walk say tick host"),
  game: K("schema langs branches"),
  fragment: K("schema branch acts skills quests"),
  branch: K("id version price requires title summary why planned constellation acts skills quests item generated support"),
  act: K("id title sub level optional"),
  skill: K("id title desc agent after place"),
  quest: K("id uid act giver main title summary quote why ask requires level reward steps type reset repeat origin target expires support"),
  step: K("id kind title hint cta lead os arch host optional check choices saves cmd open ask when agent mission run inputs human provenBy resources"),
  mission: K("agent brief editable target"),
  cinematics: K("schema trailer quests types items scenes"),
  scene: K("title recap video page shots"),
  axis: K("id universe onboarding overlay trailer track hud focus"),
};
type Kind = keyof typeof KEYS | "chart";
function unknownKeys(o: any, kind: Kind, at: string, out: string[] = []): string[] {
  if (!o || typeof o !== "object") return out;
  // A chart's own keys are checked by checkChart (chart.unknown-key); here only the quests and the scene it carries for
  // the game (its World extension).
  if (kind !== "chart") for (const k of Object.keys(o)) if (!KEYS[kind as keyof typeof KEYS].has(k)) out.push(`${at}.${k}: unknown key (a ${kind} has: ${[...KEYS[kind as keyof typeof KEYS]].join(", ")})`);
  const each = (v: any, k: Kind, p: string) => Array.isArray(v) && v.forEach((x, i) => unknownKeys(x, k, `${p}[${i}]`, out));
  if (kind === "onboarding") each(o.beats, "beat", `${at}.beats`);
  if (kind === "beat") {
    for (const [sid, s] of Object.entries(o.steps ?? {})) {
      unknownKeys(s, "onbStep", `${at}.steps.${sid}`, out); unknownKeys((s as any).input, "input", `${at}.steps.${sid}.input`, out);
      for (const what of ["choices", "inputs"]) for (const [id, w] of Object.entries((s as any)[what] ?? {})) unknownKeys(w, "words", `${at}.steps.${sid}.${what}.${id}`, out);
    }
    each(o.stops, "stop", `${at}.stops`);
  }
  if (kind === "game") each(o.branches, "branch", `${at}.branches`);
  if (kind === "branch" || kind === "fragment") { each(o.acts, "act", `${at}.acts`); each(o.skills, "skill", `${at}.skills`); each(o.quests, "quest", `${at}.quests`); }
  if (kind === "quest") each(o.steps, "step", `${at}.steps`);
  if (kind === "step" && o.mission) unknownKeys(o.mission, "mission", `${at}.mission`, out);
  const w = kind === "chart" ? worldOf(o) as any : undefined;
  if (w?.quests) unknownKeys(w.quests, w.quests.schema ? "fragment" : "branch", `${at}.extensions.alta.world.quests`, out);
  if (w?.scene) unknownKeys(w.scene, "scene", `${at}.extensions.alta.world.scene`, out);
  if (kind === "cinematics") for (const [id, s] of Object.entries(o.scenes ?? {})) unknownKeys(s, "scene", `${at}.scenes.${id}`, out);
  return out;
}

// ---------------------------------------------------------------- quest pack

describe("examples/quest-pack (alta.game/0.2, alta.quests/0.2)", () => {
  it("focus.game.json: a new branch with every quest type passes checkGame", () => {
    expect(checkGame(focus)).toEqual([]);
    expect(unknownKeys(focus, "game", "focus")).toEqual([]);
    const types = new Set(focus.branches[0].quests.map(q => q.type ?? "campaign"));
    expect([...types].sort()).toEqual(["campaign", "daily", "instant", "personal", "repair", "repeatable", "system"]);
  });
  it("core.fragment.json: quests added to the core branch pass checkFragment", () => {
    expect(checkFragment(coreFragment, base)).toEqual([]);
    expect(unknownKeys(coreFragment, "fragment", "fragment")).toEqual([]);
  });
  it("the real game with every example merged is still valid", () => expect(checkGame(merged)).toEqual([]));

  const now = Date.parse("2026-12-05T19:00:00Z");
  const world: WorldState = {
    schema: "alta.world/1", generatedAt: null, owner: null, demo: true,
    entities: [{ id: "automation:focus-quiet-hours", kind: "automation", name: "focus-quiet-hours", state: "error", prov: "example", src: null }],
    balance: { value: null, pairs: [] }, counts: { measured: 0, declared: 0, mock: 0, total: 1 },
  };
  const ctx = (save: Context["save"], extra: Partial<Context> = {}): Context => ({
    game: { ...base, branches: [...base.branches, ...focus.branches] }, os: "macos", checks: {}, provenQuests: {}, save, now, tzOffsetMin: 60, world, ...extra,
  });
  const view = (c: Context, uid: string) => evaluate(c).views.find(v => v.quest.uid === uid)!;
  it("plays: locked behind core.wake, then a choice and a machine check finish quiet-hours", () => {
    expect(view(ctx({}), "focus.quiet-hours").status).toBe("locked");
    const proven = Object.fromEntries(["core.get", "core.install", "core.launch", "core.wake"].map(u => [u, "test"]));
    const checks = { [JSON.stringify({ enabled: true, key: "focus-quiet-hours", type: "automation" })]: { status: "pass" as const, detail: "on" } };
    const v = view(ctx({ answers: { "answers.focus.when": "morning" } }, { provenQuests: proven, checks }), "focus.quiet-hours");
    expect(v.status).toBe("done");
  });
  it("plays: the daily resets at 18:00 local, the repair quest opens on the automation in error", () => {
    expect(periodOf({ every: "day", at: "18:00" }, now, 60)).toMatchObject({ key: "2026-12-05" });
    const c = ctx({});
    expect(view(c, "focus.quiet-hours-down").steps.find(s => s.step.id === "healthy")?.status).toBe("failing");
    const ev = evaluate(c);
    expect(record(c, ev).save.incidents?.["automation:focus-quiet-hours"]).toBeTruthy();
  });
  it("plays: the repeatable is turned in once its mission came back", () => {
    const proven = Object.fromEntries(["core.get", "core.install", "core.launch", "core.wake", "focus.quiet-hours", "focus.first-block"].map(u => [u, "test"]));
    const c = ctx({}, { provenQuests: proven, missions: { "focus.inbox-sweep@r0/sweep": "ok" } });
    const v = view(c, "focus.inbox-sweep");
    expect(v.ready).toBe(true);
    expect(turnIn(c, v).log?.["focus.inbox-sweep"]).toMatchObject({ n: 1, xp: 15 });
  });
});

// ---------------------------------------------------------------- universe pack

const words4 = (dir: string) => files(join(ROOT, dir), /\.(ts|json|html|css)$/).flatMap(f => words(readFileSync(f, "utf8")));
const neutralTokens = new Set(["core", "content", "client"].flatMap(words4));
const packEnv = { questUids: baseUids, neutralTokens, otherNames: ["space", "claw", "ember", "Alta Galaxy", "Alta World", "Emberwild"], denylist: ["azeroth", "blizzard", "hyrule"] };
/** examples/universe is laid out like universes/<id>/ plus art.json; a pack is these files in one object (GAPS G16). */
function assemblePack(dir: string): UniversePack {
  const f = (n: string) => json(`${dir}/${n}`);
  const opt = (n: string) => existsSync(join(ROOT, dir, n)) ? f(n) : undefined;
  return {
    schema: "alta.universe/0.1", manifest: f("universe.json"), vocabulary: f("vocabulary.json"), palette: f("palette.json"),
    copy: { en: f("copy/en.json"), fr: opt("copy/fr.json") }, art: f("art.json"), onboarding: f("onboarding.json"), cinematics: opt("cinematics.json"),
  };
}

describe("examples/universe (alta.universe/0.1, alta.art/0.1)", () => {
  const pack = assemblePack("examples/universe");
  it("the assembled pack passes checkPack", () => expect(checkPack(pack, packEnv)).toEqual([]));
  it("its guide and scenes have no unknown keys", () => {
    expect(unknownKeys(pack.onboarding, "onboarding", "onboarding")).toEqual([]);
    expect(unknownKeys(pack.cinematics, "cinematics", "cinematics")).toEqual([]);
  });
  it("it becomes a universe that holds the contract", () => {
    const u = universeFromPack(pack, () => ({ background() {}, link() {}, entity() {}, avatar() {} }));
    expect(checkUniverse(u)).toEqual([]);
  });
  it("its own words are not neutral words (purity)", () => {
    for (const w of pack.manifest.distinctive) for (const t of words(w)) expect(neutralTokens.has(t), w).toBe(false);
  });
});

// ---------------------------------------------------------------- cinematics and missions

describe("examples/cinematics (alta.cinematics/0.1)", () => {
  const c = ex("cinematics/cinematics.json");
  it("passes checkCinematics against the merged game", () => expect(checkCinematics(c, uids, ENTITY_KINDS)).toEqual([]));
  it("has no unknown keys", () => expect(unknownKeys(c, "cinematics", "cinematics")).toEqual([]));
  it("refers to quests only the examples add: against the bare game it is refused", () =>
    expect(checkCinematics(c, baseUids, ENTITY_KINDS)).toContain("quests.core.tidy-downloads: unknown quest"));
});

describe("examples/mission", () => {
  it("the quest with a mission step passes checkFragment", () => {
    expect(checkFragment(missionFragment, base)).toEqual([]);
    expect(unknownKeys(missionFragment, "fragment", "fragment")).toEqual([]);
  });
  it("each request passes checkMissionRequest", () => {
    for (const r of ex("mission/requests.json")) expect(checkMissionRequest(r)).toEqual([]);
  });
  it("the agent that came back proves the step: the latest mission wins", () => {
    const missions = missionsByKey(ex("mission/missions.json") as Mission[]);
    expect(missions).toEqual({ "core.first-errand/errand": "ok" });
    const proven = Object.fromEntries(["core.get", "core.install", "core.launch", "core.wake", "core.mail"].map(u => [u, "test"]));
    const c: Context = { game: mergeFragments(base, [missionFragment]), os: "macos", checks: {}, provenQuests: proven, save: {}, missions };
    expect(evaluate(c).views.find(v => v.quest.uid === "core.first-errand")?.status).toBe("done");
  });
});

// ---------------------------------------------------------------- charts the store shows

describe("alta lint examples", () => {
  it("says no error: each example passes the check its author would run", async () => {
    const r = await check([EX], { cwd: ROOT });
    expect(r.files.length).toBeGreaterThan(50);
    expect(r.files.flatMap(f => f.problems.map(p => `${f.path}: ${JSON.stringify(p)}`))).toEqual([]);
  }, 60_000);
});

describe("examples/chart-* the store shows (alta.chart/0.2, alta.catalog/0.2)", () => {
  for (const [name, dir, chart] of [["chart-data/evening-pack (Alta, data only)", "chart-data/evening-pack", evening], ["chart-community/reading-log (from git)", "chart-community/reading-log", community], ["chart-agent/teaser-editor (Alta agent)", "chart-agent/teaser-editor", videoEditor]] as const)
    it(`${name}: its quests and scene have no unknown keys`, () => {
      expect(unknownKeys(chart, "chart", chart.id)).toEqual([]);
      expect(Object.keys(readChartFolder(join(EX, dir)))).toContain("chart.json");
    });
  it("the community chart is one, and never claims to be verified", () => {
    expect(community.origin).toBe("community");
    expect(community).not.toHaveProperty("verified");
  });
  it("the catalog lists the three charts, by folder, and passes checkCatalog", () => {
    const cat = ex("catalog.json");
    expect(checkCatalog(cat)).toEqual([]);
    expect(cat.charts.map((e: any) => e.id).sort()).toEqual([community.id, evening.id, videoEditor.id].sort());
    for (const e of cat.charts) expect(existsSync(join(EX, e.path, "chart.json")), e.path).toBe(true);
  });
  it("teaser-editor passes checkChart against the game", () =>
    expect(checkChart(videoEditor, { apps: { [WORLD_EXTENSION_ID]: { questUids: baseUids, game: base } }, files: readChartFolder(join(EX, "chart-agent/teaser-editor")), folder: "teaser-editor" })).toEqual([]));
});

// ---------------------------------------------------------------- the six axes (PLAN-V4 §2.3)

const AXES = ["play", "agent", "fleet", "open", "store", "cockpit"] as const;
const universesOnDisk = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_"));
/** Stand-in for checkAxes (core/axes does not exist yet, GAPS G02): the shape of PLAN-V4 §3. */
function proposedAxisProblems(a: any, dir: string): string[] {
  const p: string[] = [];
  if (!["default", ...AXES].includes(a.id)) p.push(`unknown axis ${a.id}`);
  if (!universesOnDisk.includes(a.universe)) p.push(`unknown universe ${a.universe}`);
  if (!existsSync(join(EX, dir, `onboarding.${a.onboarding}.json`))) p.push(`no variant onboarding.${a.onboarding}.json`);
  if (typeof a.trailer !== "string" || !a.trailer) p.push("trailer needed");
  if (!uids.has(a.track) && a.track !== "item.first" && a.track !== "repair.first") p.push(`unknown track ${a.track}`);
  if (a.hud && a.hud.timer !== "to-first-reply") p.push("hud.timer unknown");
  if (a.focus !== undefined && a.focus !== "item") p.push("focus unknown");
  return [...p, ...unknownKeys(a, "axis", "axis")];
}
const TECH = ["setup", "config", "configuration", "install", "installer", "terminal", "powershell", "command", "api", "token", "server", "script", "cli", "json", "model", "llm", "daemon"];
const texts = (v: unknown): string[] => typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(texts) : v && typeof v === "object" ? Object.values(v).flatMap(texts) : [];
/** What the player reads in a guide: the lines, never the ids. */
const lines = (o: any): string[] => o.beats.flatMap((b: any) => [b.say, b.done,
  ...Object.values(b.steps ?? {}).flatMap((s: any) => [s.say, s.sayDone, s.input?.placeholder]), ...(b.stops ?? []).map((s: any) => s.say)].flatMap(texts));

describe("examples/axes: one onboarding variant per marketing axis", () => {
  for (const axis of AXES) {
    const dir = `axes/${axis}`;
    it(`${axis}: axis.json has the shape of PLAN-V4 §3 (stand-in validator)`, () => expect(proposedAxisProblems(ex(`${dir}/axis.json`), dir)).toEqual([]));
    it(`${axis}: onboarding.${axis}.json passes checkOnboarding and has no unknown keys`, () => {
      const o = ex(`${dir}/onboarding.${axis}.json`);
      expect(checkOnboarding(o, uids)).toEqual([]);
      expect(unknownKeys(o, "onboarding", axis)).toEqual([]);
    });
  }
  it("store: its variant needs the chart's quests: against the bare game it is refused (GAPS G24)", () =>
    expect(checkOnboarding(ex("axes/store/onboarding.store.json"), baseUids)).toContain("first-cut: unknown quest core.teaser-editor.first-cut"));
  it("play: the variant's own lines hold no technical word", () => {
    const own = lines(ex("axes/play/onboarding.play.json")).join(" \n ");
    expect(own.length).toBeGreaterThan(500);
    expect(TECH.filter(w => words(own).includes(w))).toEqual([]);
  });
  it("play: the quests it plays still show technical words, the guide cannot reword them (GAPS G06)", () => {
    const played = ex("axes/play/onboarding.play.json").beats.map((b: any) => b.quest).filter(Boolean) as string[];
    const shown = allQuests(base).filter(x => played.includes(x.q.uid)).flatMap(x => [x.q.title, ...x.q.steps.map(s => s.title)]).map(t => t?.en ?? "").join(" \n ");
    expect(TECH.filter(w => words(shown).includes(w)).sort()).toEqual(["daemon", "installer", "powershell", "setup", "terminal"]);
  });
  it("signal: universes/ember has no onboarding.json; the play axis falls back to the neutral guide (GAPS G34)", () =>
    expect(existsSync(join(ROOT, "universes/ember/onboarding.json"))).toBe(false));
});

// ---------------------------------------------------------------- what cannot be said yet

type Case = {
  file?: string; derive?: { from: string; drop?: string; manifestFrom?: string; set?: { path: string[]; value: unknown } };
  validator: string; expect: "refused" | "accepted-should-refuse" | "ignored" | "no-validator"; match?: string[]; exact?: boolean;
  paths?: (string | number)[][]; names?: string[]; absentFrom?: string; schema?: string; module?: string; gap: string;
};
const cases = ex("_wanted/cases.json").cases as Case[];
function load(c: Case): any {
  if (c.file) return ex(`_wanted/${c.file}`);
  const p: any = structuredClone(assemblePack(`examples/${c.derive!.from}`));
  if (c.derive!.drop) delete p[c.derive!.drop];
  if (c.derive!.manifestFrom) p.manifest = json(c.derive!.manifestFrom);
  if (c.derive!.set) { const path = c.derive!.set.path; let o = p; for (const k of path.slice(0, -1)) o = o[k]; o[path[path.length - 1]] = c.derive!.set.value; }
  return p;
}
function validate(c: Case, o: any): string[] {
  const env = { executors: new Set(EXECUTOR_IDS), questUids: baseUids, game: base };
  switch (c.validator) {
    case "onboarding": return checkOnboarding(o, uids);
    case "fragment": return checkFragment(o, base);
    case "game": return checkGame(o);
    case "catalog": return checkCatalog(o);
    case "mission-request": return checkMissionRequest(o);
    case "pack": return checkPack(o, packEnv);
    default: throw new Error(`no validator ${c.validator}`);
  }
}

describe("examples/_wanted: each case still fails for the reason it gives", () => {
  it("every file of _wanted/ is a case, and every case names its gap", () => {
    const listed = new Set(cases.map(c => c.file).filter(Boolean));
    const onDisk = files(join(EX, "_wanted"), /\.json$/).map(f => f.slice(join(EX, "_wanted").length + 1)).filter(f => f !== "cases.json");
    expect(onDisk.filter(f => !listed.has(f))).toEqual([]);
    for (const c of cases) expect(c.gap, JSON.stringify(c)).toMatch(/^G\d{2}$/);
  });
  for (const c of cases) it(`${c.gap} ${c.file ?? JSON.stringify(c.derive)}: ${c.expect}`, () => {
    const o = load(c);
    if (c.expect === "no-validator") {
      expect(existsSync(join(ROOT, c.module!)), c.module).toBe(false);
      expect(files(join(ROOT, "core"), /\.ts$/).some(f => readFileSync(f, "utf8").includes(c.schema!)), c.schema).toBe(false);
      expect(o.schema).toBe(c.schema);
      return;
    }
    const p = validate(c, o);
    if (c.expect === "refused") {
      for (const m of c.match ?? []) expect(p).toContain(m);
      if (c.exact) expect(p).toEqual(c.match);
    } else expect(p).toEqual([]);
    if (c.expect === "ignored") {
      for (const path of c.paths ?? []) expect(path.reduce((x: any, k) => x?.[k], o), path.join(".")).toBeDefined();
      for (const n of c.names ?? []) expect(read(c.absentFrom!)).not.toMatch(new RegExp(`\\b${n}\\b`));
    }
  });
});

// ---------------------------------------------------------------- any example, found by its file name
// An author adds files under examples/ (outside _wanted/) and runs `npx vitest run tests/examples.test.ts`: each file
// is checked by the validator its name calls for (docs/guides/README.md, "Valider").

const found = files(EX).map(f => f.slice(ROOT.length + 1)).filter(f => !f.startsWith("examples/_wanted/") && f.endsWith(".json"));
const packDirs = found.filter(f => f.endsWith("/art.json")).map(f => f.slice(0, -"/art.json".length));
const inPack = (f: string) => packDirs.some(d => f.startsWith(d + "/"));
const games = found.filter(f => f.endsWith(".game.json")), frags = found.filter(f => f.endsWith(".fragment.json")), items = found.filter(f => /(^|\/)chart\.json$/.test(f));
const all: Game = mergeFragments(
  { ...base, branches: [...base.branches, ...games.flatMap(f => (json(f) as Game).branches), ...items.map(f => questsOf(json(f))).filter((b: any) => b && !b.schema)] },
  // A 0.3 fragment joins only a game that reads 0.3 (checked on its own above); the game's content moves to 0.3 later.
  [...frags.map(f => json(f)).filter((f: any) => f.schema !== "alta.quests/0.3" || base.schema === "alta.game/0.3"), ...items.map(f => questsOf(json(f))).filter((b: any) => b?.schema)],
);
const allUids = new Set(allQuests(all).map(x => x.q.uid));

describe("every file of examples/, by its name", () => {
  it("finds the examples", () => expect(found.length).toBeGreaterThan(20));
  for (const f of games) it(`${f}: checkGame`, () => { expect(checkGame(json(f))).toEqual([]); expect(unknownKeys(json(f), "game", f)).toEqual([]); });
  for (const f of frags) it(`${f}: checkFragment`, () => { expect(checkFragment(json(f), base)).toEqual([]); expect(unknownKeys(json(f), "fragment", f)).toEqual([]); });
  for (const f of items) it(`${f}: its quests and scene have no unknown keys`, () => expect(unknownKeys(json(f), "chart", f)).toEqual([]));
  for (const d of packDirs) it(`${d}/: assembled, checkPack`, () => expect(checkPack(assemblePack(d), packEnv)).toEqual([]));
  for (const f of found.filter(f => /(^|\/)onboarding[^/]*\.json$/.test(f) && !inPack(f)))
    it(`${f}: checkOnboarding`, () => { expect(checkOnboarding(json(f), allUids)).toEqual([]); expect(unknownKeys(json(f), "onboarding", f)).toEqual([]); });
  for (const f of found.filter(f => f.endsWith("/cinematics.json") && !inPack(f)))
    it(`${f}: checkCinematics`, () => { expect(checkCinematics(json(f), allUids, ENTITY_KINDS)).toEqual([]); expect(unknownKeys(json(f), "cinematics", f)).toEqual([]); });
  for (const f of found.filter(f => f.endsWith("/catalog.json"))) it(`${f}: checkCatalog`, () => expect(checkCatalog(json(f))).toEqual([]));
  for (const f of found.filter(f => f.endsWith("/requests.json"))) it(`${f}: checkMissionRequest`, () => { for (const r of json(f)) expect(checkMissionRequest(r)).toEqual([]); });
  // The game is still 0.2: a 0.3 fragment is checked by its own version (checkFragment above), not by the game's.
  const v3 = new Set(frags.filter(f => json(f).schema === "alta.quests/0.3").flatMap(f => json(f).quests.map((q: { uid: string }) => q.uid)));
  it("all the examples together still make a valid game", () => expect(checkGame(all).filter(m => !(/needs alta\.game\/0\.3$/.test(m) && v3.has(m.split("/")[0])))).toEqual([]));
});

// ---------------------------------------------------------------- the guides show only what the examples hold

const guides = files(join(ROOT, "docs/guides"), /\.md$/);
const pointer = (o: any, ptr: string) => ptr.split("/").filter(Boolean).map(s => s.replace(/~1/g, "/").replace(/~0/g, "~")).reduce((x, k) => x?.[k], o);

describe("docs/guides", () => {
  it("the six guides of pass 1 and the index exist", () => {
    for (const g of ["README.md", "quetes.md", "univers.md", "onboarding-axe.md", "cinematique-mission.md", "article-store.md", "publier-depuis-git.md"])
      expect(existsSync(join(ROOT, "docs/guides", g)), g).toBe(true);
  });
  for (const g of guides) it(`${g.slice(ROOT.length + 1)}: each json block is taken from a file of examples/`, () => {
    const md = readFileSync(g, "utf8");
    const blocks = [...md.matchAll(/```json\n([\s\S]*?)```/g)];
    const tagged = [...md.matchAll(/<!-- example: (examples\/[^#\s]+)(#\S*)? -->\n```json\n([\s\S]*?)```/g)];
    expect(tagged.length, "every json block is preceded by <!-- example: path#pointer -->").toBe(blocks.length);
    for (const [, path, ptr, body] of tagged) {
      const want = pointer(json(path), (ptr ?? "#").slice(1));
      expect(want, `${path}${ptr ?? ""}`).toBeDefined();
      expect(JSON.parse(body), `${path}${ptr ?? ""}`).toEqual(want);
    }
    for (const [, path] of md.matchAll(/`(examples\/[A-Za-z0-9_./-]+)`/g)) expect(existsSync(join(ROOT, path)), path).toBe(true);
  });
});

describe("purity of the bench's own files", () => {
  // The generic word of one setting is not said outside universes/ (tests/purity.test.ts); the bench follows it too.
  const banned = ["plan" + "et", "plan" + "ets", "plan" + "ète", "plan" + "ètes", "plan" + "ete", "plan" + "etes"];
  it("docs/guides, examples and GAPS.md never use it", () => {
    const hits: string[] = [];
    for (const f of [...files(join(ROOT, "docs/guides")), ...files(EX), join(ROOT, "docs/standards/GAPS.md")].filter(f => existsSync(f))) {
      const ws = words(readFileSync(f, "utf8"));
      for (const b of banned) if (ws.includes(b)) hits.push(`${f.slice(ROOT.length + 1)}: ${b}`);
    }
    expect(hits).toEqual([]);
  });
});
