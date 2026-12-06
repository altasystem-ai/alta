// Locality crossed with the runtime (alta-runtime §5.4): the chart's own level with the providers bound to its needs,
// then the runtime's `local`: a runtime that needs an online service of its own makes every chart at least `cloud`. Pure.

import { LOCALITIES, localityOf, type Locality } from "../charts/external";
import { needKey } from "../charts/values";
import type { RuntimeManifest } from "./runtime";

/**
 * The locality of a chart on a runtime. `bindings`: need id → provider id; `values`: the owner's values, when known.
 */
export function localityWith(chart: unknown, manifest: Pick<RuntimeManifest, "local">, bindings: Record<string, string | undefined> = {}, values: Record<string, unknown> = {}): Locality {
  const chosen: Record<string, unknown> = { ...values };
  for (const [id, p] of Object.entries(bindings)) if (p !== undefined) chosen[needKey(id)] = p;
  const own = localityOf(chart as never, chosen);
  if (manifest.local) return own;
  return LOCALITIES[Math.max(LOCALITIES.indexOf(own), LOCALITIES.indexOf("cloud"))];
}
