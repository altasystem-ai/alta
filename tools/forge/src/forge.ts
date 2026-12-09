// The forge: a description in, a checked universe pack out (with a guide variant per axis asked for). The spec comes
// from the Claude API (`source: "claude"`, behind --allow-forge and the player's agreement) or from the offline fake;
// the pack is assembled by the SDK and checked by the SDK. A pack that does not pass is returned with its problems and
// never written as playable.

import { sha256 } from "../../../packages/sdk/src/index";
import { splitPack, type UniversePack } from "../../../packages/sdk/src/world/index";
import { words } from "../../../packages/sdk/src/world/index";
import { assemble } from "./assemble";
import { checkForged, type ForgeCheck, type ForgeEnv } from "./check";
import { askClaude, MODEL } from "./claude";
import { fakeSpec } from "./fake";
import { AXES, normalizeSpec, type Axis, type WorldSpec } from "./spec";

export const MIN_DESCRIPTION = 8;
export const MAX_DESCRIPTION = 2000;

export interface ForgeOptions {
  env: ForgeEnv;
  source: "fake" | "claude";
  axes?: readonly string[];
  apiKey?: string;
  fetchFn?: typeof fetch;
  now?: Date;
  order?: number;
}
export interface Forged { id: string; pack: UniversePack; variants: Partial<Record<Axis, unknown>>; check: ForgeCheck; spec: WorldSpec; by: string; promptSha256: string }

export class ForgeInputError extends Error { status = 400; }

/** The description as sent: trimmed, 8 to 2 000 characters, no control characters. */
export function cleanDescription(d: unknown): string {
  if (typeof d !== "string") throw new ForgeInputError("description must be text");
  const s = d.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if (s.length < MIN_DESCRIPTION) throw new ForgeInputError(`description: at least ${MIN_DESCRIPTION} characters`);
  if (s.length > MAX_DESCRIPTION) throw new ForgeInputError(`description: at most ${MAX_DESCRIPTION} characters`);
  return s;
}

export const cleanAxes = (a: unknown): Axis[] => (Array.isArray(a) ? [...new Set(a.filter((x): x is Axis => (AXES as readonly string[]).includes(x)))] : []);

export async function forge(description: string, o: ForgeOptions): Promise<Forged> {
  const desc = cleanDescription(description);
  const axes = cleanAxes(o.axes ?? []);
  const others = new Set(o.env.otherNames.map(n => n.toLowerCase()));
  const deny = new Set(o.env.denylist.map(n => n.toLowerCase()));
  const taken = (w: string) => words(w).some(t => o.env.neutralTokens.has(t)) || others.has(w.toLowerCase()) || deny.has(w.toLowerCase());
  const promptSha256 = sha256(desc);
  const base = fakeSpec(desc, axes, taken);
  const raw = o.source === "claude" ? await askClaude(desc, { apiKey: o.apiKey ?? "", axes, fetchFn: o.fetchFn }) : base;
  const by = o.source === "claude" ? MODEL : "offline";
  const at = (o.now ?? new Date()).toISOString();
  const tries: WorldSpec[] = [normalizeSpec(raw, base, axes)];
  // Repairs, in order: the world's own words taken from the offline spec (a name already used, a neutral word, a
  // refused name), then a fresh offline world.
  tries.push({ ...tries[0], name: base.name, distinctive: base.distinctive, world: { ...tries[0].world, label: base.name } });
  tries.push(fakeSpec(`${desc}\n#2`, axes, taken));
  let last: Forged | undefined;
  for (const spec of tries) {
    const { pack, variants } = assemble(spec, { by, at, promptSha256, order: o.order });
    const check = checkForged(pack, variants, o.env);
    last = { id: pack.manifest.id, pack, variants, check, spec, by, promptSha256 };
    if (check.ok) return last;
  }
  return last!;
}

/** The files of a forged pack as a folder (the layout `alta check` reads), with one guide file per axis. */
export function packFiles(pack: UniversePack, variants: Partial<Record<Axis, unknown>>): Record<string, unknown> {
  const out = splitPack(pack);
  for (const [axis, v] of Object.entries(variants)) out[`onboarding.${axis}.json`] = v;
  return out;
}
