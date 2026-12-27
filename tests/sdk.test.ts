// The SDK (packages/sdk, lot K1): core/ re-exported as is, one validation entry point with readable problems,
// skeletons valid as written, JSON Schemas in agreement with the validators, deterministic packing. Pure: no disk,
// no network, no runtime dependency.
import { createHash } from "node:crypto";
import { MAIN_NAME_PATTERN } from "../core/runs/executors";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import * as protocol from "../packages/sdk/src/index";
import * as world from "../packages/sdk/src/world/index";
import { readTree } from "../packages/sdk/src/node";
import { checkGame as coreCheckGame } from "../core/quests/standard";
import { checkPack as coreCheckPack } from "../core/universe/pack";
import type { Game } from "../core/quests/standard";
// @ts-ignore: a plain .mjs script
import { neutralWords } from "../scripts/neutral-words.mjs";

/** Both entries: the protocol's, and World's (imported, it registers its kinds, rules and schemas). */
const sdk = { ...protocol, ...world };
const ROOT = join(__dirname, "..");
const FIX = join(ROOT, "tests", "fixtures", "cli");
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const expected: Record<string, { field: string; rule: string; shape: boolean }> = json(join(FIX, "expected.json")).invalid;
const game = json(join(ROOT, "content", "branches.json")) as Game;
const universeNames = readdirSync(join(ROOT, "universes")).filter(d => !d.startsWith("_")).flatMap(d => { const m = json(join(ROOT, "universes", d, "universe.json")); return [m.id, m.name]; });
const env: protocol.Env = { game, neutralTokens: new Set(neutralWords(ROOT)), otherNames: universeNames, denylist: [] };
/** The document a skeleton makes (a universe is a pack folder: its files assembled into one pack). */
function docsOf(genre: world.Genre, id = "sample-pack"): any[] {
  const files = sdk.scaffold(genre, { id });
  if (genre !== "universe") return files.filter(f => f.path.endsWith(".json")).map(f => JSON.parse(f.content));
  const byName = Object.fromEntries(files.map(f => [f.path, JSON.parse(f.content)]));
  return [sdk.assemblePack(n => byName[n])];
}
const docOf = (genre: world.Genre, id = "sample-pack") => docsOf(genre, id)[0];

describe("two entries: the protocol, and Alta World", () => {
  it("the main entry exports only the protocol", () => {
    for (const name of ["checkChart", "checkCatalog", "checkLicense", "chartScaffold", "CHART_SCAFFOLD_KINDS", "EXECUTOR_IDS", "CHECK_TYPES", "stepProblems", "validate", "PROTOCOL_RULES", "registerRules"])
      expect(protocol, name).toHaveProperty(name);
    for (const name of ["checkGame", "checkPack", "checkOnboarding", "checkCinematics", "scaffold", "GENRES", "QUEST_TYPES", "WORLD_RULES", "assemblePack", "signinStep"])
      expect(protocol, name).not.toHaveProperty(name);
  });
  it("@altasystem/sdk/world carries the game's formats and registers them", () => {
    for (const name of ["checkGame", "checkPack", "scaffold", "GENRES", "WORLD_RULES", "WORLD_SCHEMAS", "assemblePack"]) expect(world, name).toHaveProperty(name);
    expect(protocol.KINDS.map(k => k.kind)).toEqual(expect.arrayContaining(["chart", "game", "quests", "onboarding", "cinematics", "universe"]));
    expect(protocol.RULES.filter(r => r.space === "world").length).toBe(world.WORLD_RULES.length);
    expect(protocol.PROTOCOL_RULES.every(r => r.space === "protocol")).toBe(true);
    expect(Object.keys(protocol.SCHEMAS)).toEqual(expect.arrayContaining(["alta.chart", "alta.quests", "alta.universe"]));
  });
});

describe("the rules an error names", () => {
  it("each rule the World's explanations cite has its line in the errors page", () => {
    const cited = [...readFileSync(join(__dirname, "../packages/sdk/src/world/explain.ts"), "utf8").matchAll(/rule: ([^}]+)/g)].flatMap(m => [...m[1].matchAll(/"([a-z][a-z0-9-]*\.[a-z][a-z0-9-]*)"/g)].map(x => x[1]));
    const known = new Set(protocol.RULES.map(r => r.id));
    expect(cited.length).toBeGreaterThan(20);
    expect([...new Set(cited)].filter(id => !known.has(id))).toEqual([]);
  });
});

describe("the SDK carries core/ as it is", () => {
  it("re-exports the validators and the closed lists of core/", () => {
    expect(sdk.checkGame).toBe(coreCheckGame);
    expect(sdk.checkPack).toBe(coreCheckPack);
    for (const name of ["checkOnboarding", "checkCinematics", "checkChart", "checkCatalog", "checkLicense", "checkMissionRequest", "checkSupport", "checkInstallOutput", "evaluate", "upgradeGame", "mergeFragments", "EXECUTOR_IDS", "ENTITY_KINDS", "QUEST_TYPES"])
      expect(sdk, name).toHaveProperty(name);
  });
  it("detects each kind by its schema", () => {
    const cases: [unknown, protocol.Kind | undefined][] = [
      [{ schema: "alta.game/0.1" }, "game"], [{ schema: "alta.game/0.2" }, "game"], [{ schema: "alta.quests/0.2" }, "quests"],
      [{ schema: "alta.onboarding/0.1" }, "onboarding"], [{ schema: "alta.cinematics/0.1" }, "cinematics"], [{ schema: "alta.universe/0.1" }, "universe"],
      [{ schema: "alta.chart/0.2" }, "chart"], [{ schema: "alta.chart/0.1" }, "chart"], [{ schema: "alta.catalog/0.2" }, "catalog"], [{ schema: "alta.license/0.2" }, "license"],
      [{ schema: "alta.catalog/0.1" }, undefined],
      [{ schema: "alta.weather/9" }, undefined], [{}, undefined], [null, undefined],
    ];
    for (const [doc, kind] of cases) expect(sdk.detect(doc)).toBe(kind);
  });
  it("the repository's own content passes", () => {
    expect(sdk.validate(game).problems).toEqual([]);
    const ob = ["content/onboarding.json", "universes/claw/onboarding.json", "universes/space/onboarding.json"];
    for (const f of ob) expect(sdk.validate(json(join(ROOT, f)), env).problems, f).toEqual([]);
  });
});

describe("what a quest file gets wrong without breaking: warnings", () => {
  const step = { id: "done", kind: "manual", human: "judge", title: { en: "Done", fr: "Fait" } };
  const quest = { id: "one", uid: "core.t.one", act: 1, giver: "daemon", title: { en: "One", fr: "Un" }, requires: ["core.wake", "core.mind", "core.t.two"], reward: { xp: 10, skills: ["core.t"] }, steps: [step] };
  const pack = (q: object) => ({ schema: "alta.quests/0.3", branch: "core", skills: [{ id: "core.t", title: { en: "T", fr: "T" } }], quests: [{ ...quest, ...q }, { ...quest, id: "two", uid: "core.t.two", requires: null }] });
  const said = (r: any) => r.warnings.filter((w: any) => w.rule.startsWith("quest.")).map((w: any) => [w.rule, w.field]);
  it("a pack that names what exists has none, and neither has the repository's own game", () => {
    const r = sdk.validate(pack({}), env);
    expect([r.problems, said(r)]).toEqual([[], []]);
    expect(said(sdk.validate(game, { ...env, gameAround: game }))).toEqual([]);
  });
  it("a requires, a giver, an act, a skill and a field that do not exist are each located", () => {
    const r = sdk.validate(pack({ requires: ["core.wak"], giver: "wizard", act: 99, titel: {}, reward: { xp: 10, skills: ["core.nope"] }, steps: [{ ...step, hnt: "x", host: "local" }] }), env);
    expect(r.ok).toBe(true);
    expect(said(r).sort()).toEqual([
      ["quest.requires", "quests[0].requires"], ["quest.unknown-field", "quests[0].steps[0].hnt"], ["quest.unknown-field", "quests[0].titel"],
      ["quest.unknown-name", "quests[0].act"], ["quest.unknown-name", "quests[0].giver"], ["quest.unknown-name", "quests[0].reward.skills"],
    ]);
  });
  it("a branch checked alone may require a quest of the game it joins", () =>
    expect(said(sdk.validate({ schema: "alta.game/0.3", langs: ["en"], branches: [{ id: "x", version: "1", title: null, acts: [], skills: [], quests: [{ ...quest, uid: "x.one", reward: { xp: 10 } }] }] }))).toEqual([]));
  it("the quests of a chart are read the same way", () => {
    const chart = json(join(ROOT, "examples/chart-data/evening-pack/chart.json"));
    chart.extensions["alta.world"].quests.quests[0].requires = ["nope"];
    expect(said(sdk.validate(chart, env))).toContainEqual(["quest.requires", `extensions["alta.world"].quests.quests[0].requires`]);
  });
});

describe("skeletons (scaffold)", () => {
  for (const genre of sdk.GENRES) it(`${genre}: valid as written, by the validators and by its schema`, () => {
    const docs = docsOf(genre);
    expect(docs.length).toBeGreaterThan(0);
    for (const doc of docs) {
      const r = sdk.validate(doc, env);
      expect(r.problems, genre).toEqual([]);
      expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc), `${genre} schema`).toEqual([]);
    }
  });
  it("aliases, reserved genres and bad ids", () => {
    expect(sdk.resolveGenre("agent-chart")).toBeUndefined();
    expect(sdk.resolveGenre("chart")).toBeUndefined();
    expect(sdk.resolveGenre("article")).toBeUndefined();
    expect(sdk.resolveGenre("quest")).toBe("quest-pack");
    expect(sdk.resolveGenre("module")).toBeUndefined();
    expect(Object.keys(sdk.RESERVED_GENRES).sort()).toEqual(["agent", "chart", "module"]);
    expect(() => sdk.scaffold("quest-pack", { id: "Bad Id" })).toThrow(/id must match/);
    expect(() => sdk.scaffold("quest-pack", { id: "ok-id", branch: "../x" })).toThrow(/branch/);
  });
  it("the universe skeleton's own words are not neutral words", () => {
    for (const w of docOf("universe").manifest.distinctive) expect(env.neutralTokens!.has(w), w).toBe(false);
  });
});

describe("a universe pack as a folder (GAPS G16)", () => {
  it("the skeleton is the layout of universes/<id>/ plus art.json; assemble and split are inverse", () => {
    const files = sdk.scaffold("universe", { id: "sample-pack" }).map(f => f.path).sort();
    expect(files).toEqual(["art.json", "cinematics.json", "copy/en.json", "copy/fr.json", "onboarding.json", "palette.json", "universe.json", "vocabulary.json"]);
    const pk = docOf("universe");
    const parts = sdk.splitPack(pk);
    expect(sdk.assemblePack(n => parts[n])).toEqual(pk);
  });
  it("examples/universe (DX0) assembles into a valid pack", () => {
    const dir = join(ROOT, "examples", "universe");
    if (!existsSync(dir)) return;
    const pk = sdk.assemblePack(n => (existsSync(join(dir, n)) ? json(join(dir, n)) : undefined));
    expect(sdk.validate(pk, env).problems).toEqual([]);
  });
  it("says which file a field of the pack is in", () => {
    expect(sdk.packFileOf("art.avatar.size")).toEqual({ file: "art.json", field: "avatar.size" });
    expect(sdk.packFileOf("manifest.distinctive")).toEqual({ file: "universe.json", field: "distinctive" });
    expect(sdk.packFileOf("copy.en.tagline")).toEqual({ file: "copy/en.json", field: "tagline" });
    expect(sdk.packFileOf("onboarding.beats[1].quest")).toEqual({ file: "onboarding.json", field: "beats[1].quest" });
    expect(sdk.packFileOf("schema")).toEqual({ field: "schema" });
  });
});

describe("readable problems (explain)", () => {
  for (const [file, want] of Object.entries(expected)) it(`${file}: names ${want.field || "the file"} and the rule ${want.rule}`, () => {
    let doc: unknown;
    try { doc = json(join(FIX, "invalid", file)); } catch { expect(want.rule).toBe("file.json"); return; }
    const r = sdk.validate(doc, env);
    expect(r.ok).toBe(false);
    expect(r.problems.map(p => [p.field, p.rule])).toContainEqual([want.field, want.rule]);
    for (const p of r.problems) {
      expect(p.rule, p.message).not.toBe("core");
      expect(p.guide).toMatch(/^docs\/standards\/[\w.-]+\.md$/);
      expect(existsSync(join(ROOT, p.guide)), p.guide).toBe(true);
      expect(sdk.formatProblem(p, file)).toContain(`[${p.rule}]`);
    }
  });
  it("locates nested problems of a pack and of a chart", () => {
    const pk = docOf("universe");
    pk.onboarding.beats[1].quest = "core.nope";
    pk.cinematics.scenes.trailer.shots[1].dur = 99;
    const fields = sdk.validate(pk, env).problems.map(p => p.field);
    expect(fields).toContain("onboarding.beats[1].quest");
    expect(fields).toContain("cinematics.scenes.trailer.shots[1].dur");
    const ch = json(join(ROOT, "examples", "chart-data", "evening-pack", "chart.json"));
    ch.extensions["alta.world"].quests.quests[0].steps[0].kind = "Nope!";
    expect(sdk.validate(ch, env).problems.map(p => p.field)).toContain('extensions["alta.world"].quests.quests[0].steps[0].kind');
    // A universe pack a chart carries for the game, and its spawn: located inside the extension.
    const uv = json(join(ROOT, "examples", "chart-data", "evening-pack", "chart.json"));
    uv.extensions["alta.world"].universe = { ...docOf("universe"), cinematics: { ...docOf("universe").cinematics } };
    uv.extensions["alta.world"].universe.cinematics.scenes.trailer.shots[1].dur = 99;
    uv.extensions["alta.world"].spawn.entity.kind = "core";
    const got = sdk.validate(uv, env).problems;
    expect(got.map(p => p.field)).toContain('extensions["alta.world"].universe.cinematics.scenes.trailer.shots[1].dur');
    expect(got.find(p => p.rule === "world.spawn")?.field).toBe('extensions["alta.world"].spawn.entity.kind');
  });
  it("a quest without uid is located by its place", () => {
    const f = { schema: "alta.quests/0.2", branch: "core", quests: [{ id: "a", uid: "core.a", act: 1, giver: "daemon", title: { en: "A" }, reward: { xp: 0 }, steps: [] }, { id: "b", act: 1, giver: "daemon", title: { en: "B" }, reward: { xp: 0 }, steps: [] }] };
    expect(sdk.validate(f, env).problems.map(p => p.field)).toContain("quests[1].uid");
  });
  it("every message of the core's own refusal tests is located (no rule \"core\")", () => {
    // A sample of messages the validators produce, one per family; each must get a rule and a field.
    const msgs: [string, string, unknown][] = [
      ["game", "core.x: a daily quest needs at least one step proven by the machine", { branches: [{ id: "core", quests: [{ uid: "core.x" }] }] }],
      ["game", "core: daily quests give at most 60 xp a day (80)", { branches: [{ id: "core", quests: [] }] }],
      ["game", "core.x/s.cmd: missing linux", { branches: [{ id: "core", quests: [{ uid: "core.x", steps: [{ id: "s" }] }] }] }],
      ["game", "core.x: support.hosted cannot be ok without linux", { branches: [{ id: "core", quests: [{ uid: "core.x" }] }] }],
      ["onboarding", "get.a: unknown scene wake", { beats: [{ id: "get" }] }],
      ["cinematics", "types.weekly: unknown quest type", {}],
      ["universe", "vocabulary.kinds.automation missing", {}],
      ["universe", "art.kinds.peer: glyph missing", {}],
      ["catalog", "chart pro-pack: a paid chart has an amount and a currency", { charts: [{ id: "pro-pack" }] }],
      ["license", "holder must be an opaque id", {}],
    ];
    for (const [kind, m, doc] of msgs) {
      const [p] = sdk.explain(kind, [m], doc);
      expect(p.rule, m).not.toBe("core");
      expect(p.field, m).not.toBe("");
    }
  });
});

describe("onboarding 0.3: a guide's words for a step's choices and fields are located", () => {
  it("each message gets its rule and its field", () => {
    const doc = { schema: "alta.onboarding/0.3", beats: [{ id: "w", kind: "quest", quest: "core.wake" }] };
    const cases: [string, string, string][] = [
      ["w.mind: choices.nope is not a choice of core.wake/mind", "beat.step-choice", "beats[0].steps.mind.choices.nope"],
      ["w.mind: choices.claude must give a label or a hint", "beat.step-choice", "beats[0].steps.mind.choices.claude"],
      ["w.mind: choices.claude label and hint must be texts", "beat.step-choice", "beats[0].steps.mind.choices.claude"],
      ["w.mind: choices must map ids to words", "beat.step-choice", "beats[0].steps.mind.choices"],
      ["w.agents: inputs.name is not an input of core.settle/agents", "beat.step-input", "beats[0].steps.agents.inputs.name"],
      ["w.agents: inputs needs 0.3", "onboarding.v3-field", "beats[0].steps.agents.inputs"],
      ["w.consent: the consent keeps its hint (what the chart asks for); give its title only", "beat.consent-hint", "beats[0].steps.consent.hint"],
    ];
    for (const [m, rule, field] of cases) expect(sdk.explain("onboarding", [m], doc)[0], m).toMatchObject({ rule, field });
    for (const id of ["beat.step-choice", "beat.step-input", "beat.consent-hint"]) expect(sdk.RULES.find(r => r.id === id)?.fix, id).toBeTruthy();
  });
});

describe("JSON Schemas (docs/standards/schemas)", () => {
  it("the files are generated from the SDK and up to date", () => {
    const dir = join(ROOT, "docs", "standards", "schemas");
    expect(readdirSync(dir).sort()).toEqual(Object.keys(sdk.SCHEMAS).map(n => `${n}.schema.json`).sort());
    for (const [name, s] of Object.entries(sdk.SCHEMAS)) expect(readFileSync(join(dir, `${name}.schema.json`), "utf8"), name).toBe(JSON.stringify(s, null, 2) + "\n");
  });
  it("agree with the validators: valid content passes both", () => {
    const valid = [
      game, json(join(ROOT, "content/onboarding.json")), json(join(ROOT, "universes/claw/onboarding.json")), json(join(ROOT, "universes/space/onboarding.json")),
      ...sdk.GENRES.flatMap(g => docsOf(g)),
    ];
    for (const doc of valid) {
      expect(sdk.validate(doc, env).problems).toEqual([]);
      expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc), doc.schema).toEqual([]);
    }
  });
  for (const [file, want] of Object.entries(expected)) if (want.shape && !/not-json|unknown-schema/.test(file)) it(`agree with the validators: ${file} is refused by both`, () => {
    const doc = json(join(FIX, "invalid", file));
    expect(sdk.validate(doc, env).ok).toBe(false);
    expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc).length).toBeGreaterThan(0);
  });
  it("say which problems only the validators find (they need the game, the neutral words or the texts)", () => {
    for (const [file, want] of Object.entries(expected)) if (!want.shape) {
      const doc = json(join(FIX, "invalid", file));
      expect(sdk.validate(doc, env).ok, file).toBe(false);
      expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc), file).toEqual([]);
    }
  });
  it("the small validator follows the keywords it implements", () => {
    const s = { type: "object", required: ["a"], properties: { a: { type: "integer", minimum: 1 }, b: { anyOf: [{ const: "x" }, { type: "number" }] } }, additionalProperties: false, $defs: {} };
    expect(sdk.validateSchema(s, { a: 2, b: "x" })).toEqual([]);
    expect(sdk.validateSchema(s, { a: 0 })).toEqual(["a: at least 1"]);
    expect(sdk.validateSchema(s, { a: 1.5 })[0]).toMatch(/must be integer/);
    expect(sdk.validateSchema(s, { b: "y" }).join()).toMatch(/a: required/);
    expect(sdk.validateSchema(s, { a: 1, c: 1 })).toEqual(["c: not allowed"]);
  });
});

describe("packing (alta.tree/1 and a deterministic tar)", () => {
  const enc = new TextEncoder();
  const files: sdk.PackFile[] = [
    { path: "quests.json", bytes: enc.encode('{"schema":"alta.quests/0.2"}\n') },
    { path: "art/notes.txt", bytes: enc.encode("é\n") },
    { path: ".git/HEAD", bytes: enc.encode("ref: x") },
    { path: "node_modules/x/index.js", bytes: enc.encode("x") },
  ];
  it("sha256 matches node:crypto", () => {
    for (const n of [0, 1, 55, 56, 63, 64, 65, 1000, 70000]) {
      const b = new Uint8Array(n).map((_, i) => (i * 31 + n) & 255);
      expect(sdk.sha256(b)).toBe(createHash("sha256").update(b).digest("hex"));
    }
  });
  it("the same files give the same archive and digests, in any order, on any machine", () => {
    const a = sdk.pack(files), b = sdk.pack([...files].reverse());
    expect(Buffer.from(a.archive).equals(Buffer.from(b.archive))).toBe(true);
    expect(a.sha256).toBe(b.sha256);
    // Fixed values: they depend only on the bytes, never on dates, owners or the machine.
    expect(a.tree).toBe(sdk.sha256(`${sdk.sha256(files[1].bytes)} 3 art/notes.txt\n${sdk.sha256(files[0].bytes)} ${files[0].bytes.length} quests.json\n`));
    expect(a.files.map(f => f.path)).toEqual(["art/notes.txt", "quests.json"]);
    expect(a.archive.length % 512).toBe(0);
  });
  it("reads back what it packed; refuses unsafe paths", () => {
    const back = sdk.unpack(sdk.pack(files).archive);
    expect(back.map(f => [f.path, new TextDecoder().decode(f.bytes)])).toEqual([["art/notes.txt", "é\n"], ["quests.json", '{"schema":"alta.quests/0.2"}\n']]);
    for (const path of ["../x", "/abs", "a//b", "a/./b", "x".repeat(101)]) expect(() => sdk.pack([{ path, bytes: new Uint8Array() }]), path).toThrow();
    expect(() => sdk.pack([])).toThrow(/nothing/);
  });
  it("a folder packs as its files (node entry)", () => {
    const tree = readTree(join(FIX, "invalid"));
    expect(tree.map(f => f.path)).toContain("quests-step-kind.json");
    expect(sdk.pack(tree).tree).toBe(sdk.treeDigest(tree));
  });
});

describe("the package", () => {
  const src = join(ROOT, "packages", "sdk", "src");
  it("the pure entry has no disk, network or runtime dependency", () => {
    const files = [...readdirSync(src), ...readdirSync(join(src, "world")).map(f => `world/${f}`)];
    for (const f of files.filter(f => f.endsWith(".ts") && f !== "node.ts" && !f.endsWith(".d.ts"))) {
      const text = readFileSync(join(src, f), "utf8");
      expect(text, f).not.toMatch(/from "node:|require\(|fetch\(|XMLHttpRequest|WebSocket|from "(?!\.)/);
    }
    const pkg = json(join(ROOT, "packages", "sdk", "package.json"));
    expect(pkg.dependencies ?? {}).toEqual({});
    expect(pkg.name).toBe("@altasystem/sdk");
    expect(pkg.private).toBeUndefined(); // published by release.yml
  });
  it("type-checks, builds into one module per entry, and runs from the build", async () => {
    for (const p of ["packages/sdk/tsconfig.json", "tools/cli/tsconfig.json"]) {
      const r = spawnSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"), "--noEmit", "-p", join(ROOT, p)], { encoding: "utf8" });
      expect(r.stdout + r.stderr, p).toBe("");
    }
    // @ts-ignore: a plain .mjs script
    const { buildSdk } = await import("../packages/sdk/build.mjs");
    await buildSdk({ types: true });
    const dist = join(ROOT, "packages", "sdk", "dist");
    const built = await import(pathToFileURL(join(dist, "index.js")).href);
    expect(built.validate(json(join(ROOT, "examples", "chart-agent", "morning-brief", "chart.json"))).ok).toBe(true);
    // The World entry shares the protocol's module: importing it registers the game's kinds with the same `validate`.
    await import(pathToFileURL(join(dist, "world.js")).href);
    expect(built.validate(docOf("quest-pack"), { game }).ok).toBe(true);
    for (const e of ["index", "world/index"]) expect(existsSync(join(dist, "types", "packages", "sdk", "src", `${e}.d.ts`)), e).toBe(true);
    for (const e of ["index.js", "world.js"]) expect(readFileSync(join(dist, e), "utf8"), e).not.toMatch(/^import .* from "(?!\.)/m);
    // An author's TypeScript project finds the types, whichever way it resolves modules.
    const work = mkdtempSync(join(tmpdir(), "alta-sdk-types-"));
    mkdirSync(join(work, "node_modules", "@altasystem"), { recursive: true });
    symlinkSync(join(ROOT, "packages", "sdk"), join(work, "node_modules", "@altasystem", "sdk"));
    writeFileSync(join(work, "author.mts"), `import { checkChart } from "@altasystem/sdk";\nimport { checkGame } from "@altasystem/sdk/world";\nimport { readChart } from "@altasystem/sdk/node";\nexport const said: string[] = [...checkChart(readChart(".")), ...checkGame({} as never)];\n`);
    for (const [module, moduleResolution] of [["nodenext", "nodenext"], ["esnext", "bundler"]]) {
      const r = spawnSync(process.execPath, [join(ROOT, "node_modules/typescript/bin/tsc"), "--noEmit", "--strict", "--preserveSymlinks", "--target", "es2023", "--module", module, "--moduleResolution", moduleResolution, "author.mts"], { cwd: work, encoding: "utf8" });
      expect(r.stdout + r.stderr, moduleResolution).toBe("");
    }
  }, 120000);
});

describe("alta.quests/0.3 in the SDK: inputs, secrets, human, provenBy", () => {
  const L = (en: string) => ({ en, fr: en });
  const pack = (steps: any[], schema = "alta.quests/0.3") => ({ schema, branch: "core",
    quests: [{ id: "do-it", uid: "core.do-it.one", act: 1, giver: "daemon", title: L("Do it"), reward: { xp: 20 }, steps }] });
  const doIt = { id: "name", kind: "action", title: L("Name"), inputs: [{ id: "name", kind: "text", max: 40, label: L("Its name"), saves: "answers.do-it.name" }],
    run: { do: "agent.render-main", args: { name: { input: "name" } } }, check: { type: "identity" } };
  const bot = { id: "bot", kind: "action", human: "external", title: L("Bot"), inputs: [{ id: "token", kind: "secret", label: L("Token") }],
    run: { do: "channel.connect", args: { channel: "telegram", token: { input: "token" } } }, check: { type: "channel", id: "telegram" } };
  it("a valid 0.3 pack passes the validators and its schema; the skeleton is 0.3 with a step that asks and acts", () => {
    const doc = pack([doIt, bot, { id: "hello", kind: "manual", human: "speak", title: L("Say hello") }]);
    expect(sdk.validate(doc, env).problems).toEqual([]);
    expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc)).toEqual([]);
    const skel = docOf("quest-pack");
    expect(skel.schema).toBe("alta.quests/0.3");
    expect(skel.quests.flatMap((q: any) => q.steps).some((s: any) => s.inputs?.length && s.run?.args && Object.values(s.run.args).some((a: any) => a?.input))).toBe(true);
  });
  const cases: [string, any, string, string, boolean][] = [
    ["manual without human", pack([{ id: "m", kind: "manual", title: L("m") }]), "quests[0].steps[0].human", "step.manual-reason", false],
    ["unknown reason", pack([{ id: "m", kind: "manual", human: "nah", title: L("m") }]), "quests[0].steps[0].human", "step.human", true],
    ["secret saved", pack([{ ...bot, inputs: [{ id: "token", kind: "secret", label: L("T"), saves: "answers.x" }] }]), "quests[0].steps[0].inputs[0]", "step.input-secret", true],
    ["secret into a plain argument", pack([{ ...doIt, inputs: [{ id: "name", kind: "secret", label: L("n") }] }]), "quests[0].steps[0].run.args.name", "step.input-secret", false],
    ["input of another kind", pack([{ ...doIt, inputs: [{ id: "name", kind: "number", label: L("n"), saves: "answers.a" }] }]), "quests[0].steps[0].run.args.name", "step.input-kind", false],
    ["unknown kind", pack([{ ...doIt, inputs: [{ id: "name", kind: "colour", label: L("n") }] }]), "quests[0].steps[0].inputs[0]", "step.input-kind", true],
    ["not without why", pack([{ ...doIt, inputs: [{ ...doIt.inputs[0], not: { values: ["alta"] } }] }]), "quests[0].steps[0].inputs[0].not.why", "step.input-not", true],
    ["not on a number", pack([{ ...doIt, inputs: [{ id: "name", kind: "number", label: L("n"), not: { values: ["1"], why: L("no") } }] }]), "quests[0].steps[0].inputs[0].not", "step.input-not", true],
    ["repeated input id", pack([{ ...doIt, inputs: [doIt.inputs[0], doIt.inputs[0]] }]), "quests[0].steps[0].inputs[0]", "step.inputs", false],
    ["unknown reference", pack([{ ...doIt, inputs: [] }]), "quests[0].steps[0].run.args.name", "step.input-ref", false],
    ["provenBy loop", pack([{ id: "a", kind: "manual", human: "judge", title: L("a"), provenBy: "b" }, { id: "b", kind: "manual", human: "judge", title: L("b"), provenBy: "a" }]), "quests[0].steps[0].provenBy", "step.proven-by", false],
    ["manual running a writer", pack([{ id: "m", kind: "manual", human: "external", title: L("m"), run: { do: "channel.pair-approve", args: { channel: "telegram", code: "AB" } } }]), "quests[0].steps[0].run.do", "step.run-card", false],
    ["0.3 field in a 0.2 pack", pack([doIt], "alta.quests/0.2"), "quests[0].steps[0].inputs", "game.v3-field", false],
    ["lead in a 0.2 pack", pack([{ id: "c", kind: "check", title: L("c"), check: { type: "identity" }, lead: L("One sentence.") }], "alta.quests/0.2"), "quests[0].steps[0].lead", "game.v3-field", false],
    ["cta too long", pack([{ ...doIt, cta: L("Install every single tool this machine will ever need") }]), "quests[0].steps[0].cta", "step.words", false],
    ["empty lead", pack([{ ...doIt, lead: { en: "", fr: "x" } }]), "quests[0].steps[0].lead", "step.words", false],
    ["cta without a run", pack([{ id: "c", kind: "check", title: L("c"), check: { type: "identity" }, cta: L("Go") }]), "quests[0].steps[0].cta", "step.words", false],
    ["permission check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "permission", name: "x" } }]), "quests[0].steps[0].check", "check.permission", true],
    ["channel check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "channel", id: "telegram", state: "on" } }]), "quests[0].steps[0].check", "check.channel", true],
    ["account check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "account", service: "nope" } }]), "quests[0].steps[0].check", "check.account", true],
    ["backup check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "backup", maxAgeHours: -1 } }]), "quests[0].steps[0].check", "check.backup", true],
    ["bin check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "bin", name: "Not A Name" } }]), "quests[0].steps[0].check", "check.bin", true],
    ["host check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "host", mode: "cloud" } }]), "quests[0].steps[0].check", "check.host", true],
    ["transcription check", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "transcription", local: false } }]), "quests[0].steps[0].check", "check.transcription", true],
    ["unknown check type", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "permision", name: "microphone" } }]), "quests[0].steps[0].check.type", "check.type", true],
    ["chart check with value and need", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "chart", id: "alta-os", value: "name", need: "mind" } }]), "quests[0].steps[0].check", "check.chart", true],
    ["chart check with value and version", pack([{ id: "p", kind: "check", title: L("p"), check: { type: "chart", id: "alta-os", value: "name", version: ">=0.1.0" } }]), "quests[0].steps[0].check", "check.chart", true],
    ["a chart value saved by a quest", pack([{ id: "c", kind: "choice", title: L("c"), saves: "values.name", choices: [{ id: "a", label: L("a") }] }]), "quests[0].steps[0].saves", "step.saves", false],
  ];
  for (const [name, doc, field, rule, shape] of cases) it(`refuses ${name}: ${field} [${rule}]${shape ? ", and so does the schema" : ""}`, () => {
    const r = sdk.validate(doc, env);
    expect(r.problems.map(p => [p.field, p.rule])).toContainEqual([field, rule]);
    for (const p of r.problems) expect(p.rule, p.message).not.toBe("core");
    const info = sdk.ruleInfo(rule)!;
    expect(info.fix.length).toBeGreaterThan(10);
    expect(sdk.ruleUrl(rule)).toMatch(new RegExp(`/reference/errors#${rule.replace(/\./g, "-")}$`));
    if (shape) expect(sdk.validateSchema(sdk.schemaFor(doc.schema)!, doc).length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------- "Do it" for authors (alta.game/0.3)

describe("alta.game/0.3 for authors: what a step can run, ask and prove", () => {
  it("every executor is described, with its arguments; every check type of the standard too, and nothing more", async () => {
    expect(Object.keys(sdk.EXECUTOR_GUIDE).sort()).toEqual([...sdk.EXECUTOR_IDS].sort());
    for (const e of sdk.executorTable()) expect(e.does.length, e.id).toBeGreaterThan(20);
    expect(sdk.executorParams("agent.render-main")).toEqual([{ name: "name", kind: "text", required: true, max: 40, pattern: MAIN_NAME_PATTERN }]);
    expect(sdk.executorParams("channel.connect")).toEqual([{ name: "channel", kind: "choice", required: true, values: ["telegram", "whatsapp", "slack", "discord"] }, { name: "token", kind: "secret", required: false }, { name: "app_token", kind: "secret", required: false },
      { name: "owner", kind: "text", required: false, max: 24, pattern: "^[UW][A-Z0-9]{5,20}$" },
      { name: "space", kind: "text", required: false, pattern: "^[a-z][a-z0-9-]{1,31}$" }, { name: "talk", kind: "text", required: false, pattern: "^[a-z][a-z0-9-]{0,31}$" }]);
    expect(sdk.executorParams("shell.run")).toBeUndefined();
    // The check types: the protocol's list, less `script` (a bridge, never written by an author), then the game's
    // (registered by its entry); the server's table holds protocol types only.
    expect(sdk.CHECK_TYPES.filter(c => c.space === "protocol").map(c => c.type).sort()).toEqual(sdk.CHECK_TYPE_IDS.filter(t => t !== "script").sort());
    expect(sdk.CHECK_TYPES.filter(c => c.space === "world").map(c => c.type).sort()).toEqual([...world.WORLD_CHECK_TYPE_IDS].sort());
    // @ts-ignore: a plain .mjs module of the server
    const { TABLE } = await import("../server/checks/index.mjs");
    const known = new Set<string>(sdk.CHECK_TYPE_IDS);
    for (const t of Object.keys(TABLE)) expect(known.has(t), t).toBe(true);
    for (const c of sdk.CHECK_TYPES.filter(c => c.declarable)) expect(sdk.stepProblems({ id: "p", kind: "check", title: { en: "p" }, check: c.example }), c.type).toEqual([]);
    expect(Object.keys(sdk.HUMAN_INFO)).toEqual([...sdk.HUMAN_REASONS]);
  });

  it("builders write valid steps; stepProblems checks steps without a file", () => {
    const name = sdk.actionStep({ id: "name", title: { en: "Name it", fr: "Nomme-le" }, run: "agent.render-main",
      inputs: [{ id: "name", kind: "text", max: 40, label: { en: "Its name", fr: "Son nom" } }], args: { name: sdk.fromInput("name") }, check: { type: "identity" } });
    const allow = sdk.humanStep({ id: "allow", title: { en: "Allow the microphone" }, human: "approve", helper: { do: "mac.open-pane", args: { pane: "microphone" } }, check: { type: "permission", name: "microphone" } });
    const hello = sdk.humanStep({ id: "hello", title: { en: "Say hello" }, human: "speak", provenBy: "allow" });
    expect(sdk.stepProblems([name, allow, hello])).toEqual([]);
    expect(sdk.fromAnswer("brief.time")).toEqual({ answer: "answers.brief.time" });
    expect(() => sdk.humanStep({ id: "x", title: { en: "x" }, human: "judge", check: { type: "identity" }, provenBy: "y" })).toThrow();
    // A typo in a reference: the rule, the validator's words, and the inputs the step has.
    const [p] = sdk.stepProblems({ ...name, run: { do: "agent.render-main", args: { name: { input: "nme" } } } });
    expect(p).toMatchObject({ rule: "step.input-ref", field: "steps[0].run.args.name",
      context: { where: "step name", detail: "run.args.name: unknown input nme", hint: "this step's inputs: name (text)" } });
  });

  it("each problem of a 0.3 step says which case it is and what to write", () => {
    const step = (s: object) => sdk.stepProblems({ id: "s", kind: "action", title: { en: "s" }, ...s } as protocol.Step);
    const one = (s: object) => { const [p] = step(s); return { rule: p.rule, ...p.context }; };
    expect(one({ run: { do: "shel.run" }, check: { type: "identity" } })).toMatchObject({ rule: "step.run-executor", hint: expect.stringContaining("/reference/standards/executors") });
    expect(one({ run: { do: "pkg.instal", args: { pkg: "ffmpeg" } }, check: { type: "bin", name: "ffmpeg" } })).toMatchObject({ hint: expect.stringMatching(/^did you mean pkg\.install\?/) });
    expect(one({ run: { do: "pkg.install", args: { pkg: "ffmpeg", version: "1" } }, check: { type: "bin", name: "ffmpeg" } }))
      .toMatchObject({ rule: "step.run-args", detail: "run.args of pkg.install: unknown argument version", hint: expect.stringMatching(/^pkg\.install takes pkg \(claude \| codex/) });
    expect(one({ run: { do: "pkg.install", args: { pkg: "ffmpeg" } }, check: { type: "permision", name: "microphone" } }))
      .toMatchObject({ rule: "check.type", detail: "unknown check type permision", hint: expect.stringMatching(/^did you mean permission\?/) });
    expect(one({ run: { do: "pkg.install", args: { pkg: "ffmpeg" } }, check: { type: "permission", name: "mic" } }))
      .toMatchObject({ rule: "check.permission", hint: 'e.g. "check": {"type": "permission", "name": "microphone"}' });
    expect(one({ inputs: [{ id: "k", kind: "secret", label: { en: "Key" } }], run: { do: "agent.render-main", args: { name: { input: "k" } } }, check: { type: "identity" } }))
      .toMatchObject({ rule: "step.input-secret", hint: expect.stringMatching(/^agent\.render-main takes no secret; executors that do: .*setup\.other-signin/) });
    expect(one({ run: { do: "agent.render-main", args: { name: "sk-ant-api03-xxxxxxxx" } }, check: { type: "identity" } }))
      .toMatchObject({ rule: "step.input-secret", hint: expect.stringMatching(/^never write a key or a token in a file/) });
  });
});
