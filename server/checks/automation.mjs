// automation { key, enabled?, ranWithinHours? }: an automation of the bound runtime exists (and is on or off, when
// asked; and ran within the last hours, when asked). Read from the verb `observe` through the dispatcher
// (docs/standards/alta-runtime-0.1.md §3.2, server/runtimes/index.mjs): its `automations`, their `state` and
// `lastRun.at`. No runtime is named here.
//
// `key` is the runtime's key of the automation (`observe`'s `key`: its declaration key, else its id), or a word of it
// (case ignored). Of several matches, those whose owner label names the step's chart (`env.chart`) come first.
// What the runtime cannot tell is "unverifiable", never pass nor fail (the proof's health is then `unknown`): its
// automations "unknown", or a state "unknown" when `enabled` is asked. An automation not in the list it gives is not
// there: fail.

import { boundRuntime, observe } from "../runtimes/index.mjs";

const TTL = 5000;
const seen = new Map(); // runtime id → { at, answer: Promise<Observe> }
/** One `observe` per runtime for a few seconds: the checks of one guard round share it. Tests forget between states. */
export const forget = () => seen.clear();
function observed(id) {
  const hit = seen.get(id);
  if (hit && Date.now() - hit.at < TTL) return hit.answer;
  const answer = observe(id).catch(() => ({ agents: "unknown", automations: "unknown", skills: "unknown" }));
  seen.set(id, { at: Date.now(), answer });
  return answer;
}

export default async function automation(k, env, via) {
  const key = String(k.key ?? "");
  const id = boundRuntime(env?.chart);
  const { automations } = await observed(id);
  if (!Array.isArray(automations)) return { status: "unverifiable", detail: `the runtime cannot tell its automations${via}` };
  const want = key.toLowerCase();
  const exact = automations.filter(a => a.key === key);
  let hits = exact.length ? exact : want ? automations.filter(a => a.key.toLowerCase().includes(want)) : [];
  const mine = env?.chart ? hits.filter(a => a.owner?.chart === env.chart) : [];
  if (mine.length) hits = mine;
  if (!hits.length) return { status: "fail", detail: `no automation matching "${key}"${via}` };

  const asked = k.enabled === undefined ? null : k.enabled ? "on" : "off";
  const good = asked ? hits.filter(a => a.state === asked) : hits;
  if (!good.length) {
    if (hits.some(a => a.state === "unknown")) return { status: "unverifiable", detail: `the runtime cannot tell whether automation "${hits[0].key}" is ${asked}${via}` };
    return { status: "fail", detail: `automation "${hits[0].key}" is ${hits[0].state}${via}` };
  }
  if (k.ranWithinHours === undefined) return { status: "pass", detail: `automation "${good[0].key}"${via}` };

  const runs = good.map(a => ({ a, at: Date.parse(a.lastRun?.at ?? "") })).filter(r => Number.isFinite(r.at)).sort((x, y) => y.at - x.at);
  if (!runs.length) return { status: "fail", detail: `automation "${good[0].key}" has not run yet${via}` };
  const { a, at } = runs[0];
  const hours = (Date.now() - at) / 3600000;
  if (hours > Number(k.ranWithinHours)) return { status: "fail", detail: `automation "${a.key}" last ran ${Math.round(hours)} h ago${via}` };
  return { status: "pass", detail: `automation "${a.key}"${via}` };
}
