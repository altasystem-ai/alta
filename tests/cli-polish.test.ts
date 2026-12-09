// What `alta` says to an author: an unknown step kind is refused, per-OS tables of a step are checked even when no
// support is written, no internal name reaches a message, --json points at the published docs, and the command and
// the MCP server speak one version.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { main, COMMANDS } from "../tools/cli/src/world/cli";
import { AUTHOR_VERSION } from "../tools/mcp/author/src/tools";
import { SDK_VERSION, validate, guideUrl, DOCS_URL, ruleInfo } from "../packages/sdk/src/index";
import { RESERVED_GENRES } from "../packages/sdk/src/world/index";
import { checkGame, STEP_KINDS, type Game } from "../core/quests/standard";

const ROOT = join(__dirname, "..");
const FIX = join(ROOT, "tests", "fixtures", "cli");

async function alta(argv: string[]) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: ROOT });
  return { code, out, err };
}

const L = (en: string) => ({ en, fr: en });
const game = (step: Record<string, unknown>, support?: Game["branches"][0]["support"]): Game => ({
  schema: "alta.game/0.3", langs: ["en", "fr"],
  branches: [{
    id: "core", version: "1", title: L("Core"), skills: [], acts: [{ id: 0, title: L("Act") }], ...(support ? { support } : {}),
    quests: [{ id: "q", uid: "core.q", act: 0, giver: "daemon", title: L("Q"), reward: { xp: 20 }, steps: [{ id: "s", title: L("S"), ...step } as never] }],
  }],
});

describe("an unknown step kind", () => {
  it("is refused by alta lint with the rule step.kind, though the game itself only checks its format", async () => {
    const doc = JSON.parse(readFileSync(join(FIX, "invalid", "quests-step-kind-unknown.json"), "utf8"));
    expect(doc.quests[0].steps[0].kind).toBe("teleport");
    const r = validate(doc, {});
    expect(r.problems.map(p => [p.field, p.rule])).toContainEqual(["quests[0].steps[0].kind", "step.kind"]);
    expect(checkGame(game({ kind: "teleport" }))).toEqual([]);   // a client feature of the game may draw its own kind
    const l = await alta(["lint", join(FIX, "invalid", "quests-step-kind-unknown.json")]);
    expect(l.code).toBe(1);
    expect(l.out).toContain("[step.kind]");
    expect(l.out).toContain(STEP_KINDS.join(", "));
  });
  it("every kind of the standard passes", () => {
    for (const kind of STEP_KINDS) expect(validate(game({ kind: kind === "mission" ? "manual" : kind, human: "judge" }), {}).problems.filter(p => p.rule === "step.kind")).toEqual([]);
  });
});

describe("per-OS tables of a step", () => {
  const cmd = { macos: "brew install x", linux: "apt install x" };
  const run = { macos: { do: "setup.brew", args: {} } };
  it("without any support: the step's own tables must name the same systems", () => {
    expect(checkGame(game({ kind: "command", cmd, run }))).toContain("core.q/s.run: missing linux");
    expect(checkGame(game({ kind: "command", cmd }))).toEqual([]);
  });
  it("the branch's support applies when the quest has none", () => {
    expect(checkGame(game({ kind: "command", cmd }, { platforms: [{ os: "macos" }] }))).toContain("core.q/s.cmd: linux is not a declared system");
  });
  it("the problem is the rule step.per-os", () => {
    const r = validate(game({ kind: "command", cmd, run }), {});
    expect(r.problems.map(p => [p.field, p.rule])).toContainEqual(["branches[0].quests[0].steps[0].run", "step.per-os"]);
  });
});

describe("no internal name reaches an author", () => {
  const INTERNAL = /\blot [A-Z]\d|\bDX\d|\(pass \d\)|map: demo|Sending to agents|PLAN-V\d|\bgaps?\b/;
  it("alta help, each command's usage and summary, the genres made another way", async () => {
    const h = await alta(["help"]);
    expect(h.out).not.toMatch(INTERNAL);
    for (const c of COMMANDS) expect(`${c.usage} ${c.summary}`, c.usage).not.toMatch(INTERNAL);
    for (const how of Object.values(RESERVED_GENRES)) expect(how).not.toMatch(INTERNAL);
  });
  it("the server's start lines and its 404 bodies", () => {
    const src = (p: string) => readFileSync(join(ROOT, p), "utf8");
    expect(src("server/server.mjs")).not.toMatch(/Sending to agents|map: \$\{DEMO \? "demo"/);
    expect(src("server/routes/index.mjs")).not.toMatch(/lot: entry\.lot/);
    expect(src("server/runs/engine.mjs")).not.toMatch(/lot: info\.lot/);
  });
  it("the MCP server's strings", () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
    for (const f of walk(join(ROOT, "tools", "mcp", "author", "src"))) {
      const strings = readFileSync(f, "utf8").split("\n").filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
      expect(strings, f).not.toMatch(/\blot [A-Z]\d/);
    }
  });
});

describe("--json points at the published docs", () => {
  it("each problem's guide is the page of its standard on the docs site", async () => {
    const r = await alta(["lint", join(FIX, "invalid", "quests-step-kind-unknown.json"), "--json"]);
    const j = JSON.parse(r.out);
    for (const p of j.files[0].problems) {
      // A World format's page is in the World space; each rule's page is the errors page of its own space.
      expect(p.guide).toBe(`${DOCS_URL}/world/reference/specs/alta-game-0.3`);
      expect(p.docs).toMatch(new RegExp(`^${DOCS_URL}/${ruleInfo(p.rule)?.space === "world" ? "world/" : ""}reference/errors#`));
    }
    expect(guideUrl("docs/standards/README.md")).toBe(`${DOCS_URL}/reference/advanced/specs/`);
    expect(guideUrl("docs/standards/alta-chart-0.1.md")).toBe(`${DOCS_URL}/reference/advanced/specs/alta-chart-0.1`);
  });
});

describe("one version", () => {
  it("alta version, alta help --json, the MCP server and the two packages say the same number", async () => {
    const v = (await alta(["version"])).out.trim();
    expect(v).toBe(SDK_VERSION);
    expect(JSON.parse((await alta(["help", "--json"])).out).version).toBe(v);
    expect((await alta(["help"])).out.split("\n")[0]).toContain(`alta ${v}`);
    expect(AUTHOR_VERSION).toBe(v);
    for (const p of ["packages/sdk/package.json", "tools/cli/package.json"]) expect(JSON.parse(readFileSync(join(ROOT, p), "utf8")).version, p).toBe(v);
  });
});
