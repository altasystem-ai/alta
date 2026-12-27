// The automations of an installed chart that were turned off: they stay off, whatever is written of the chart after (an
// update, a rollback, another provider or hour; docs/standards/alta-chart-extensions-0.2.md §14). The release holds them,
// `paused`: the keys of the chart. An automation is created off, then turned on by its step, so its state alone does not
// tell one that was turned off from one whose step has not run yet.
//
//   turned(key, state)        the owner turned the automation `key` of the runtime `on` or `off`
//   notePaused(id, scope)     before a new revision: those found off since their step turned them on, by whatever means
//   isPaused(key)             is the automation `key` of the runtime one of them

import { installedChart, instances } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { boundRuntime, observe } from "../runtimes/index.mjs";

const SP = await core("spaces/spaces.ts");
const releases = () => import("../lib/releases.mjs");

/** The instance that declares the automation `key` of the runtime, and its key there; null when none or several do. */
function declared(key) {
  const hits = instances().flatMap(({ id, scope }) => {
    const c = installedChart(id, scope), au = (c?.raw.automations ?? []).find(a => typeof a?.key === "string" && SP.runtimeName(scope, a.key) === key);
    return au ? [{ id, scope, key: au.key, release: c.release }] : [];
  });
  return hits.length === 1 ? hits[0] : null;
}

export function isPaused(key) {
  const d = declared(key);
  return !!d && (d.release.paused ?? []).includes(d.key);
}

export async function turned(key, state) {
  const d = declared(key);
  if (!d) return;
  const others = (d.release.paused ?? []).filter(k => k !== d.key);
  (await releases()).setPaused(d.id, d.scope, state === "off" ? [...others, d.key] : others);
}

export async function notePaused(id, scope) {
  const c = installedChart(id, scope), autos = (c?.raw.automations ?? []).filter(a => typeof a?.key === "string");
  if (!autos.length || c.release.removing) return;
  const { automations } = await observe(boundRuntime(id, scope)).catch(() => ({ automations: "unknown" }));
  if (!Array.isArray(automations)) return;
  const had = c.release.paused ?? [], ran = key => (c.chart.parts ?? []).some(p => p.do === "automation.enable" && p.args?.key === key && c.release.conditions?.[`part-${p.id}`]?.state === "Ready");
  const paused = autos.map(a => a.key).filter(key => {
    const state = automations.find(a => a.key === SP.runtimeName(scope, key))?.state;
    return state === "off" ? had.includes(key) || ran(key) : state !== "on" && had.includes(key);
  });
  (await releases()).setPaused(id, scope, paused);
}
