// Checking a forged world with the SDK, against this repository: the game and its fragments (the guide names real
// quests), the neutral words (a world's own words are its own), the universes already there (names are not taken)
// and the refused names (tools/forge/denylist.json). The same check as `alta check` on the pack folder.

import { validate, type Problem } from "../../../packages/sdk/src/index";
import { withFragments, type Game, type UniversePack } from "../../../packages/sdk/src/world/index";
import { repoRoot } from "../../cli/src/repo";
import { neutralWords, repoGame, universeNames } from "../../cli/src/world/repo";
import denylist from "../denylist.json";
import type { Axis } from "./spec";

export interface ForgeEnv { game?: Game; neutralTokens: Set<string>; otherNames: string[]; denylist: string[] }

export const DENYLIST: readonly string[] = denylist.names;

/** The environment of this repository. `extraNames`: the names and ids of the packs already forged. */
export async function repoEnv(extraNames: string[] = []): Promise<ForgeEnv> {
  const root = repoRoot();
  if (!root) return { neutralTokens: new Set(), otherNames: extraNames, denylist: [...DENYLIST] };
  const { game, fragments } = repoGame(root);
  let g: Game | undefined;
  try { g = game ? withFragments(game, fragments) : undefined; } catch { g = game; }
  return { game: g, neutralTokens: (await neutralWords(root)) ?? new Set(), otherNames: [...universeNames(root), ...extraNames], denylist: [...DENYLIST] };
}

export interface ForgeCheck { ok: boolean; problems: Problem[]; warnings: Problem[]; variants: Partial<Record<Axis, Problem[]>> }

/** The pack and its variants, checked. A variant is a guide (alta.onboarding) played by this pack's scenes. */
export function checkForged(pack: UniversePack, variants: Partial<Record<Axis, unknown>>, env: ForgeEnv): ForgeCheck {
  const r = validate(pack, { game: env.game, neutralTokens: env.neutralTokens, otherNames: env.otherNames, denylist: env.denylist }, "universe");
  const sceneIds = new Set(Object.keys((pack as { cinematics?: { scenes?: object } }).cinematics?.scenes ?? {}));
  const out: ForgeCheck["variants"] = {};
  for (const [axis, v] of Object.entries(variants) as [Axis, unknown][]) {
    const vr = validate(v, { game: env.game, sceneIds }, "onboarding");
    out[axis] = vr.problems;
    // A variant is refused with its axis: its problems are the pack's too.
    for (const p of vr.problems) r.problems.push({ ...p, field: `variants.${axis}.${p.field}` } as Problem);
  }
  return { ok: r.problems.length === 0, problems: r.problems, warnings: r.warnings, variants: out };
}
