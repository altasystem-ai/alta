// `alta template --renderer game`: a chart's install plan as the game shows it (its quests, their steps and
// achievements), rendered by the game's own renderer (core/quests/from-chart.ts), so the words are the game's. The rest
// of `alta template` reads the plan alone (release.ts).

import type { Chart } from "../../../core/charts/chart";
import type { InstallPlan } from "../../../core/charts/plan";
import { chartWords, planToQuests } from "../../../core/quests/from-chart";

type Json = Record<string, any>;
const en = (x: unknown) => (x && typeof x === "object" ? String((x as Json).en ?? "") : String(x ?? ""));
const checkText = (c: Json | undefined) => (c ? `${c.type}${c.id ? ` ${c.id}` : c.key ? ` ${c.key}` : c.channel ? ` ${c.channel}` : ""}` : "");

/** The quests the game makes of the plan: install, and remove (`alta template` shows the undo), as a fragment; with the chart, its game words. */
export const gameJson = (plan: InstallPlan, chart?: Chart): Json => planToQuests(plan, { removing: true }, chartWords(chart)) as Json;

/** The same plan as the game renders it: quests and their steps. */
export function gameLines(plan: InstallPlan, chart?: Chart): string[] {
  const lines: string[] = [];
  for (const q of gameJson(plan, chart).quests as Json[]) {
    lines.push(`${q.uid}  ${en(q.title)}`);
    for (const s of q.steps as Json[]) lines.push(`  ${String(s.id).padEnd(24)} ${String(s.kind).padEnd(7)} ${en(s.title)}${s.run?.do ? `  [runs ${s.run.do}]` : ""}${s.check ? `  [achievement: ${checkText(s.check)}]` : ""}`);
    lines.push("");
  }
  return lines;
}
