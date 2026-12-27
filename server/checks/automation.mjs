// automation { key, enabled?, ranWithinHours? }: an automation of the bound runtime exists (and is on or off, when
// asked; and ran within the last hours, when asked). Read from the verb `observe` through the dispatcher
// (docs/standards/alta-runtime-0.1.md §3.2, server/runtimes/index.mjs): its `automations`, their `state` and
// `lastRun.at`. No runtime is named here.
//
// `key` is the runtime's key of the automation (`observe`'s `key`: its declaration key, else its id), or a word of it
// (case ignored). Of several matches, those whose owner label names the step's chart (`env.chart`) come first.
// What the runtime cannot tell is "unverifiable", never pass nor fail (the proof's health is then `unknown`): its
// automations "unknown", or a state "unknown" when `enabled` is asked. An automation not in the list it gives is not
// there: fail. Read afresh each time (once in a round of the guard, checks/run.mjs): a proof right after an apply must see
// what the apply did.

import { isPaused } from "../automations/paused.mjs";
import { boundRuntime, observe } from "../runtimes/index.mjs";

export default async function automation(k, env, via) {
  const key = String(k.key ?? "");
  const id = boundRuntime(env?.chart);
  const { automations } = await observe(id).catch(() => ({ automations: "unknown" }));
  if (!Array.isArray(automations)) return { status: "unverifiable", detail: `the runtime cannot tell its automations${via}` };
  const want = key.toLowerCase();
  const exact = automations.filter(a => a.key === key);
  let hits = exact.length ? exact : want ? automations.filter(a => a.key.toLowerCase().includes(want)) : [];
  const mine = env?.chart ? hits.filter(a => a.owner?.chart === env.chart) : [];
  if (mine.length) hits = mine;
  if (!hits.length) return { status: "fail", detail: `no automation matching "${key}"${via}` };

  // Turned off by its owner (automations/paused.mjs): it is as it should be, and is not late.
  if ((k.enabled === true || k.ranWithinHours !== undefined) && hits.every(a => a.state === "off") && isPaused(hits[0].key)) return { status: "pass", detail: `automation "${hits[0].key}" was turned off by its owner${via}` };

  const asked = k.enabled === undefined ? null : k.enabled ? "on" : "off";
  const good = asked ? hits.filter(a => a.state === asked) : hits;
  if (!good.length) {
    if (hits.some(a => a.state === "unknown")) return { status: "unverifiable", detail: `the runtime cannot tell whether automation "${hits[0].key}" is ${asked}${via}` };
    return { status: "fail", detail: `automation "${hits[0].key}" is ${hits[0].state}${via}` };
  }
  if (k.ranWithinHours === undefined) return { status: "pass", detail: `automation "${good[0].key}"${via}` };

  const runs = good.map(a => ({ a, at: Date.parse(a.lastRun?.at ?? "") })).filter(r => Number.isFinite(r.at)).sort((x, y) => y.at - x.at);
  if (!runs.length) {
    // Not run yet, and its first run is ahead within the window: it is not late (a chart just installed). A first run
    // that is past, or none planned, is a fail.
    const first = good.map(a => Date.parse(a.next ?? "")).filter(t => Number.isFinite(t) && t > Date.now()).sort((x, y) => x - y)[0];
    if (first !== undefined && (first - Date.now()) / 3600000 <= Number(k.ranWithinHours))
      return { status: "pass", detail: `automation "${good[0].key}" has not run yet; its first run is at ${new Date(first).toISOString()}${via}` };
    return { status: "fail", detail: `automation "${good[0].key}" has not run yet${via}` };
  }
  const { a, at } = runs[0];
  const hours = (Date.now() - at) / 3600000;
  if (hours > Number(k.ranWithinHours)) return { status: "fail", detail: `automation "${a.key}" last ran ${Math.round(hours)} h ago${via}` };
  return { status: "pass", detail: `automation "${a.key}"${via}` };
}
