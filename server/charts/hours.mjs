// The hours of a personalised chart, changed in its conversation (docs/standards/alta-chart-extensions-0.2.md §9a). When an
// automation runs is an answer of the chart (a question of kind `time` its schedule reads), so that the chart's page, its
// automation and each later update say the same hour. The agent asks for another one in its draft; it is written here,
// in the runtime's automation and in a new revision of the release. An automation that is off stays off.
//
//   hoursOf({ id, scope, c }, language?)   [{ id, label, now }]: the hours of an installed chart the conversation may change
//   setHours(id, scope, hours)             writes them; throws, with nothing changed, what stands in the way

import { notePaused } from "../automations/paused.mjs";
import { installedChart } from "../lib/charts.mjs";
import { core } from "../lib/core.mjs";
import { agentTexts } from "../lib/agent-texts.mjs";
import { answers, boundRuntime, call } from "../runtimes/index.mjs";
import { automationsWith } from "../runtimes/render-input.mjs";

const PZ = await core("charts/personalize.ts");
const V = await core("charts/values.ts");
const VERBS = ["automation.list", "automation.write"];

/** An hour an agent's own files say (`{{answers.<id>}}`) is not one of them: these files are written by an upgrade. */
export function hoursOf({ id, scope, c }, language) {
  const rt = boundRuntime(id, scope);
  if (!rt || !VERBS.every(v => answers(rt, v))) return [];
  const said = new Set((c.chart.agents ?? []).flatMap(a => agentTexts(c.folder, a, {}).left)), now = V.withDefaults(c.raw.values, c.release.values ?? {});
  return PZ.hourIds(c.raw).filter(id => !said.has(`answers.${id}`)).map(v => {
    const l = c.raw.values[v].label;
    return { id: v, label: (typeof l === "string" ? l : (language === "French" ? l?.fr : l?.en) ?? l?.en) ?? v, now: String(now[v] ?? "not set") };
  });
}

export async function setHours(id, scope, hours) {
  const { hoursChange } = await import("../lib/releases.mjs");
  await notePaused(id, scope);
  const { autos, next, write } = hoursChange(id, scope, hours);
  const rt = boundRuntime(id, scope);
  const ask = async (verb, input) => {
    const r = await call(rt, verb, input, "apply");
    if (typeof r?.error === "string") throw new Error(r.error);
    return r;
  };
  // Only those that are there: one the answers leave out, or taken away since, is not made here.
  const there = new Set((await ask("automation.list", {})).automations.map(a => a.key));
  const of = release => automationsWith(id, scope, release).filter(a => autos.has(a.of.key) && there.has(a.key));
  const put = list => list.reduce((p, { of: _, ...a }) => p.then(() => ask("automation.write", { ...a, deliver: false })), Promise.resolve());
  const was = of(installedChart(id, scope).release);
  try { await put(of(next)); write(); } catch (e) { await put(was).catch(() => {}); throw e; }
  const { freshen } = await import("../game.mjs"), { refreshRelease, refreshSoon } = await import("../system/refresh.mjs");
  freshen(true);
  refreshSoon();
  void refreshRelease(id, scope);
}
