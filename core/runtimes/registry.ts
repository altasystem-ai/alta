// The registry of runtimes (alta-runtime §2, §6): the manifests of the adapters this build carries, in the order a
// runtime is preferred when nothing else decides. They are listed in registry.gen.ts, which `npm run runtimes:gen`
// writes from runtimes/*/runtime.json: an adapter is added by its folder, never by editing core. The tool vocabulary
// the chart validator reads (the floor, the network tools, the agent-to-agent tools) is the Alta tools' (tools.ts),
// never a manifest's. Pure.

import type { RuntimeManifest } from "./runtime";
import { MANIFESTS } from "./registry.gen";

/** The adapters of this build. */
export const RUNTIMES: readonly RuntimeManifest[] = MANIFESTS as readonly RuntimeManifest[];
export const RUNTIME_IDS: readonly string[] = RUNTIMES.map(r => r.id);
export const runtimeById = (id: unknown, registry: readonly RuntimeManifest[] = RUNTIMES): RuntimeManifest | undefined => registry.find(r => r.id === id);

const union = (pick: (m: RuntimeManifest) => readonly string[] | undefined, registry: readonly RuntimeManifest[]) => [...new Set(registry.flatMap(m => pick(m) ?? []))];
/** The settings a step may change on a runtime (`runtime.config-set`); without an id, those of every runtime. */
export const runtimeSettings = (id?: string, registry: readonly RuntimeManifest[] = RUNTIMES): string[] =>
  id === undefined ? union(m => m.settings, registry).sort() : [...(runtimeById(id, registry)?.settings ?? [])];
/** The hosts the runtimes' installers reach (`runtime.install`, `runtime.update`, the engine's install). */
export const runtimeInstallHosts = (registry: readonly RuntimeManifest[] = RUNTIMES): string[] => union(m => m.installHosts, registry);
/** The folders where the runtimes keep the programs they install (`bin`, `~/` as written). */
export const runtimeBins = (registry: readonly RuntimeManifest[] = RUNTIMES): string[] => union(m => m.bin, registry);
