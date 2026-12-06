// Forged worlds in the client: a pack from the server becomes a universe drawn by the parametric renderer, and joins
// the switcher. The pack was checked by the server (SDK); the client checks the contract again before using it.

import { checkUniverse, type Universe } from "../../../core/universe/contract";
import { universeFromPack, type UniversePack } from "../../../core/universe/pack";
import { parametricRenderer } from "../../../universes/_kit/parametric";

export interface PackSummary { id: string; name: string; tagline: string; state: "draft" | "active" | "archived"; by: string; at: string; ok: boolean; problems: string[]; axes: string[] }
export interface PackFull extends PackSummary { pack: UniversePack; variants: Record<string, unknown> }

/** The axis this game was opened for (?axis=…, or the host's), to pick a variant of the guide. */
export function currentAxis(host?: { axis?: unknown }): string | undefined {
  const q = new URLSearchParams(location.search).get("axis");
  const a = q ?? (typeof host?.axis === "string" ? host.axis : undefined);
  return a && /^[a-z][a-z0-9-]{1,31}$/.test(a) ? a : undefined;
}

/** The universe of a pack, with the guide of the axis when the pack has one. Null when the contract does not hold. */
export function universeOf(p: PackFull, axis?: string): Universe | null {
  const u = universeFromPack(p.pack, parametricRenderer);
  const variant = axis ? p.variants?.[axis] : undefined;
  if (variant) u.onboarding = variant;
  return checkUniverse(u).length ? null : u;
}
