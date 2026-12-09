// The layers of the repository, and the one rule between them: a file knows only its own layer and the ones below it.
//
//   1. protocol (Agent Charts): steps and checks, the chart, choices, proofs, executors, needs, the index, attestation,
//      the runtime interface.
//   2. engine (Alta OS): install, prove, repair, the machine's document, the CLI, the server.
//   3. apps (Alta World, Alta Company): quests, universes, cinematics, onboarding, the world model, the game client.
//
// This test reads every import of the files of the folders below (static `import`/`export … from`, `import("…")`, and
// the server's `core("<path under core/>")`) and fails when a file of a lower layer imports a file of a higher one.
// The imports that break the rule today are listed in DEBT, each with why it is still there: the list may only
// shrink. A listed import that no longer exists fails too, so the entry is removed with the import.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, "..");

type Layer = "protocol" | "engine" | "apps";
const RANK: Record<Layer, number> = { protocol: 1, engine: 2, apps: 3 };

/**
 * Folders, by layer. A file belongs to the longest folder that holds it; a file in none of them is not checked. Not
 * placed: the SDK and the UI kits (packages/), which carry the standards of every layer to authors and pages, the
 * engine's shell scripts (engine/, no import to read), the desktop shell (shell/) and the build and docs scripts.
 */
const LAYERS: Record<Layer, string[]> = {
  protocol: ["core/steps", "core/charts", "core/platform", "core/runs", "core/runtimes"],
  engine: ["core/system", "core/install", "core/telemetry", "server", "tools/cli"],
  apps: [
    "core/quests", "core/cinematics", "core/universe", "core/onboarding", "core/missions", "core/worldmodel", "core/layout",
    "client", "content", "universes",
  ],
};

/**
 * Imports of a lower layer from a higher one that are still there ("<importing file> -> <imported file>"). Each is
 * removed when the code moves; never add one.
 */
const DEBT: Record<string, string> = {
  // A world check names an entity kind of the world model (`ENTITY_KINDS`): checkProblems validates `world { kind }`.
  "core/steps/checks.ts -> core/worldmodel/types.ts": "the world check's kinds live in the world model",
  // A chart is validated by rendering it as the game's quests (`chartToQuests`, then `checkGame`/`checkFragment`), and
  // it carries its own scenes (`Cutscene`, `checkScene`) and the world model's agent roles and entity kinds.
  "core/charts/chart.ts -> core/quests/standard.ts": "checkFragment, checkGame, QuestFragment, Branch, Game",
  "core/charts/chart.ts -> core/cinematics/cinematics.ts": "Cutscene, checkScene",
  "core/charts/chart.ts -> core/worldmodel/types.ts": "AgentRole, EntityKind, AGENT_ROLES, ENTITY_KINDS",
  // A chart rendered as the game's quests (`chartToQuests`, `renderFrom`): quest types and the ids of generated steps.
  "core/charts/quests.ts -> core/quests/standard.ts": "QuestDef, QuestFragment, QuestFrom, isGeneratedStepId",
  // The server serves the game: it renders the quests that name a chart (`fromQuests`, `expandFrom`).
  "server/game.mjs -> core/quests/from.ts": "fromQuests, expandFrom",
  // `alta release` prints a chart's plan as the game's quests, with the words of the game's copy.
  "tools/cli/src/release.ts -> core/quests/standard.ts": "QuestFragment",
  "tools/cli/src/release.ts -> content/copy/en/system.json": "the words of the machine's document",
  "tools/cli/src/release.ts -> content/copy/en/conditions.json": "the words of a condition's reason",
};

const CODE = /\.(ts|mts|mjs|js|tsx)$/;
const SKIP = new Set(["node_modules", "dist", ".vite", "coverage"]);

function walk(dir: string): string[] {
  const abs = join(ROOT, dir);
  if (!statSync(abs, { throwIfNoEntry: false })?.isDirectory()) return [];
  return readdirSync(abs, { withFileTypes: true }).flatMap(e => {
    if (SKIP.has(e.name)) return [];
    const rel = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(rel) : CODE.test(e.name) ? [rel] : [];
  });
}

function layerOf(file: string): Layer | undefined {
  let best: { layer: Layer; len: number } | undefined;
  for (const [layer, dirs] of Object.entries(LAYERS) as [Layer, string[]][])
    for (const d of dirs) if ((file === d || file.startsWith(`${d}/`)) && d.length > (best?.len ?? -1)) best = { layer, len: d.length };
  return best?.layer;
}

/** The specifiers a file imports: static, dynamic, `import("…")` types, and the server's `core("…")` (a path under core/). */
function importsOf(text: string): { spec: string; core: boolean }[] {
  const out: { spec: string; core: boolean }[] = [];
  // Comment lines (`//`, and the lines of a block comment) are left out; a "/*" inside a string is not a comment.
  const code = text.replace(/^\s*(\/\/|\/\*|\*).*$/gm, "");
  for (const m of code.matchAll(/(?:^|[\s;}])(?:import|export)\s[^;]*?\sfrom\s*["']([^"']+)["']/g)) out.push({ spec: m[1], core: false });
  for (const m of code.matchAll(/(?:^|[\s;}])import\s*["']([^"']+)["']/g)) out.push({ spec: m[1], core: false });
  for (const m of code.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) out.push({ spec: m[1], core: false });
  for (const m of code.matchAll(/\bcore\(\s*["']([^"']+)["']\s*\)/g)) out.push({ spec: m[1], core: true });
  return out;
}

/** The repository path an import names, extension added the bundler's way; undefined for a package or a URL. */
function target(from: string, spec: string, core: boolean): string | undefined {
  if (core) return `core/${spec}`;
  if (!spec.startsWith(".")) return undefined;
  const base = relative(ROOT, resolve(ROOT, dirname(from), spec)).split("\\").join("/");
  for (const c of [base, `${base}.ts`, `${base}.mjs`, `${base}.js`, `${base}/index.ts`, `${base}/index.mjs`])
    if (statSync(join(ROOT, c), { throwIfNoEntry: false })?.isFile()) return c;
  return base;
}

function violations(): Map<string, string> {
  const found = new Map<string, string>();
  const files = [...new Set(Object.values(LAYERS).flat().flatMap(walk))];
  for (const file of files) {
    const own = layerOf(file);
    if (!own) continue;
    for (const { spec, core } of importsOf(readFileSync(join(ROOT, file), "utf8"))) {
      const to = target(file, spec, core);
      const theirs = to && layerOf(to);
      if (theirs && RANK[theirs] > RANK[own]) found.set(`${file} -> ${to}`, `${own} imports ${theirs}`);
    }
  }
  return found;
}

describe("layers: protocol < engine < apps", () => {
  const found = violations();

  it("every folder named exists, and in one layer only", () => {
    const all = Object.values(LAYERS).flat();
    expect(all.filter(d => !statSync(join(ROOT, d), { throwIfNoEntry: false })?.isDirectory())).toEqual([]);
    expect(all.filter((d, i) => all.indexOf(d) !== i)).toEqual([]);
  });

  it("reads the imports it is meant to read", () => {
    // The scanner itself: a static import, a re-export, a type import, a dynamic one, the server's core(...).
    const specs = importsOf(`import a from "./a";\nexport { b } from "../b";\nimport type { C } from "./c";\nconst d = await import("./d");\nconst e = await core("steps/checks.ts");\n// import x from "./commented";`)
      .map(x => x.spec);
    expect(specs.sort()).toEqual(["../b", "./a", "./c", "./d", "steps/checks.ts"]);
  });

  it("no file imports a higher layer, except the listed debt", () => {
    const fresh = [...found].filter(([k]) => !(k in DEBT)).map(([k, why]) => `${k} (${why})`);
    expect(fresh, "a lower layer imports a higher one: move the code down, or the import up").toEqual([]);
  });

  it("the debt only shrinks: every listed import still exists", () => {
    const gone = Object.keys(DEBT).filter(k => !found.has(k));
    expect(gone, "this import is gone: remove its entry from DEBT").toEqual([]);
  });

  it("the protocol and the engine import the steps from core/steps, never through core/quests", () => {
    const through = [...found.keys()].filter(k => /-> core\/quests\/standard\.ts$/.test(k) && !(k in DEBT));
    expect(through).toEqual([]);
  });
});
