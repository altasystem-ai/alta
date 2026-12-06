// System quests generated from the server's probes (lot Q2): a probe that fails (the Gateway does not answer, the
// system map is missing or old, …) opens one system quest, proven by the same probe (check `probe`, answered by
// the server, never declarable). Same life cycle as a repair: the probe passes again → done, 20 xp once per
// incident, shown done for 24 h; a failure again within 24 h is the same incident.

import type { Branch, QuestDef, Save } from "../standard";
import { XP } from "../standard";
import { generatedBranch, recentlySolved, slug, stillOpen, type Say } from "./common";

export const SYSTEM_BRANCH = "_system";

/** One probe as the server measured it: ok, failing, or not measurable here (null: no quest). */
export interface Probe { id: string; ok: boolean | null; giver?: string }

export const probeRef = (id: string) => `probe:${slug(id)}`;
export const systemUid = (id: string) => `${SYSTEM_BRANCH}.${slug(id)}`;

/** Texts of a probe: its own keys (gen.system.<id>.title…) when the copy has them, the generic ones otherwise. */
const text = (say: Say, id: string, part: string, vars: Record<string, string>) => {
  const own = say(`gen.system.${id}.${part}`, vars);
  return own?.en && own.en !== `gen.system.${id}.${part}` ? own : say(`gen.system.${part}`, vars);
};

export function systemQuest(p: Probe, say: Say, since?: string): QuestDef {
  const id = slug(p.id), vars = { id };
  return {
    id, uid: systemUid(id), act: 1, giver: p.giver ?? "guardian", type: "system",
    title: text(say, id, "title", vars), summary: text(say, id, "summary", vars), why: say("gen.system.why"),
    reward: { xp: XP.system },
    origin: { kind: "probe", ref: probeRef(id), ...(since ? { since } : {}) },
    steps: [{ id: "passes", kind: "check", title: text(say, id, "step", vars), hint: text(say, id, "hint", vars), check: { type: "probe", id } }],
  };
}

/** The system branch: a quest for each failing probe, and for each probe whose incident is open or just solved. */
export function systemBranch(probes: Probe[], save: Save, now: number, say: Say): Branch | null {
  const quests: QuestDef[] = [];
  const seen = new Set<string>();
  for (const p of probes) {
    if (!p || typeof p.id !== "string" || seen.has(slug(p.id))) continue;
    seen.add(slug(p.id));
    const ref = probeRef(p.id);
    if (!(p.ok === false || stillOpen(save, ref) || recentlySolved(save, ref, now))) continue;
    quests.push(systemQuest(p, say, save.incidents?.[ref]?.since));
  }
  return generatedBranch(SYSTEM_BRANCH, say("gen.system.branch"), say("gen.system.act"), quests);
}
