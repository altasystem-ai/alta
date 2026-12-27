// Alta World's part in `alta lint` (../check.ts): a universe written as a folder is recognised by its files, and the
// game's documents are checked against this repository's game (or `--game <file>`), its fragments, the quests a
// checked chart carries in its `alta.world` extension, the neutral words and the universes already there.

import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { explain, type Env, type Problem } from "../../../../packages/sdk/src/index";
import { assemblePack, packFileOf, PACK_FOLDER_FILES, withFragments, worldOf, type Game, type QuestFragment } from "../../../../packages/sdk/src/world/index";
import { readJson, real } from "../repo";
import { registerLintScope, type LintDoc, type LintRun, type LintScope } from "../check";
import { neutralWords, repoGame, universeNames } from "./repo";

interface FolderMeta { renderer: boolean; pack: boolean }

/**
 * A universe written as a folder (universe.json without a schema, next to vocabulary.json and palette.json):
 * with art.json and no render.ts it is a universe pack (alta.universe/0.1, assembled from its files);
 * otherwise a hand-written universe of universes/<id>/, drawn by its own render.ts.
 */
export function universeFolder(path: string): { kind: "universe" | "universe-folder"; doc: any; members: string[]; renderer: boolean } | undefined {
  const dir = dirname(path);
  if (basename(path) !== "universe.json" || !existsSync(join(dir, "vocabulary.json")) || !existsSync(join(dir, "palette.json"))) return undefined;
  const renderer = existsSync(join(dir, "render.ts"));
  const read = (name: string) => (existsSync(join(dir, name)) ? readJson(join(dir, name)) : undefined);
  if (!renderer && existsSync(join(dir, "art.json"))) {
    const members = Object.keys(PACK_FOLDER_FILES).filter(f => f !== "universe.json" && existsSync(join(dir, f))).map(f => real(join(dir, f)));
    return { kind: "universe", doc: assemblePack(read), members, renderer };
  }
  const copyDir = join(dir, "copy");
  const copy: Record<string, unknown> = {};
  const members = [join(dir, "vocabulary.json"), join(dir, "palette.json")];
  if (existsSync(copyDir)) for (const f of readdirSync(copyDir).filter((x: string) => x.endsWith(".json"))) {
    copy[f.slice(0, -5)] = readJson(join(copyDir, f));
    members.push(join(copyDir, f));
  }
  return { kind: "universe-folder", doc: { manifest: read("universe.json"), vocabulary: read("vocabulary.json"), palette: read("palette.json"), copy }, members: members.map(real), renderer };
}

/** The game the documents of a run are checked against, and what each document of the game gets in its env. */
async function prepare(run: LintRun): Promise<(d: LintDoc, env: Env) => void> {
  const { docs, root, cwd, options, catalogCharts } = run;
  const checkedReal = new Set(docs.map(d => real(d.path)));
  const setGames = docs.filter(d => d.kind === "game");
  const setFragments = docs.filter(d => d.kind === "quests").map(d => d.doc as QuestFragment);
  let base: Game | undefined;
  let repoFragments: QuestFragment[] = [];
  if (options.game) base = readJson(resolve(cwd, options.game)) as Game;
  else if (root) ({ game: base, fragments: repoFragments } = repoGame(root, checkedReal));
  // The branches of the games being checked that the base does not have: a new branch is known to its guide and scenes.
  const extra = setGames.flatMap(d => (Array.isArray(d.doc?.branches) ? d.doc.branches : []));
  const alone = !base;
  if (!base && setGames.length === 1) base = setGames[0].doc as Game;
  else if (base && Array.isArray(base.branches)) {
    const ids = new Set(base.branches.map(b => b.id));
    base = { ...base, branches: [...base.branches, ...extra.filter((b: any) => typeof b?.id === "string" && !ids.has(b.id))] };
  }
  const safe = (f: () => Game | undefined) => { try { return f(); } catch { return undefined; } };
  const game = safe(() => (base ? withFragments(base, repoFragments) : undefined));
  // The quests a chart carries for the game (its World extension) join the game its guides and scenes are checked against.
  const chartQuests = docs.filter(d => d.kind === "chart").map(d => (worldOf(d.doc) as any)?.quests).filter((q: any) => /^alta\.quests\/0\.[23]$/.test(q?.schema ?? ""));
  const gameAll = safe(() => (game ? withFragments(game, [...setFragments, ...chartQuests]) : undefined));
  const needsPurity = docs.some(d => d.kind === "universe" || (d.kind === "chart" && (worldOf(d.doc) as any)?.universe));
  const neutralTokens = needsPurity && root ? await neutralWords(root) : undefined;
  const otherNames = root ? universeNames(root) : [];
  const checkedCharts = docs.filter(d => d.kind === "chart" && d.doc && typeof d.doc === "object" && typeof d.doc.id === "string").map(d => d.doc as { id: string });
  const packNames = (self: any) => docs.filter(d => d.kind === "universe" && d.doc !== self).flatMap(d => [d.doc?.manifest?.id, d.doc?.manifest?.name]).filter(Boolean);

  return (d, env) => {
    if (d.kind === "quests" || d.kind === "chart" || (d.kind === "game" && !alone)) env.gameAround = gameAll ?? game;
    if (d.kind === "quests" || d.kind === "chart") env.game = game;
    else if (d.kind !== "game" && d.kind && WORLD_KINDS.has(d.kind)) env.game = gameAll;
    // A quest's `from` names a chart of the build's catalog or one checked with it (the chart wins over the catalog's);
    // a guide's selectors (RFC 0003 §6) are checked against the chart its quest renders.
    if ((d.kind === "quests" || d.kind === "game" || d.kind === "onboarding") && (checkedCharts.length || catalogCharts.length)) env.charts = [...checkedCharts, ...catalogCharts.filter(c => !checkedCharts.some(x => x.id === c.id))] as Env["charts"];
    if (d.kind === "onboarding") {
      const scenes = docs.filter(x => x.kind === "cinematics" && dirname(x.path) === dirname(d.path)).flatMap(x => Object.keys(x.doc?.scenes ?? {}));
      if (scenes.length) env.sceneIds = new Set(scenes);
    }
    if (d.kind === "universe" || d.kind === "chart") { env.neutralTokens = neutralTokens; env.otherNames = [...otherNames, ...packNames(d.doc)]; env.denylist = []; }
  };
}
const WORLD_KINDS = new Set(["game", "quests", "onboarding", "cinematics", "universe", "universe-folder"]);

/** A hand-written universe folder needs its renderer; a pack folder says which file each problem is in. */
function after(d: LintDoc, problems: Problem[], warnings: Problem[]): void {
  const meta = d.meta as FolderMeta | undefined;
  if (d.kind === "universe-folder" && !meta?.renderer) problems.push(...explain("universe-folder", ["render.ts missing: a universe folder draws with its own renderer"], d.doc));
  if (meta?.pack) for (const p of [...problems, ...warnings]) Object.assign(p, packFileOf(p.field));
}

export const WORLD_LINT: LintScope = {
  folder: path => {
    const u = universeFolder(path);
    return u && { kind: u.kind, doc: u.doc, members: u.members, meta: { renderer: u.renderer, pack: u.kind === "universe" } satisfies FolderMeta };
  },
  prepare,
  after,
};

/** Adds Alta World's part to `alta lint`. */
export function registerWorldLint(): void { registerLintScope(WORLD_LINT); }
