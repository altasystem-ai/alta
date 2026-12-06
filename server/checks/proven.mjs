// Whole quests proven by the machine (content/check-bridges.json "quests").

export function provenQuests(bridges, map, demo, mode = "local") {
  const out = {};
  // A hosted world proves its arrival quest: the player reads this game, so the world is on and they are in.
  if (mode === "hosted") out["core.arrive"] = "this world runs hosted, and you are in it";
  for (const [uid, rule] of Object.entries(bridges?.quests ?? {})) {
    if (rule === "alta-installed" && map && !demo && mode !== "hosted") out[uid] = "Alta runs on this machine (its system map is here)";
    if (rule === "core-agents-present" && map) {
      const present = (map.core_agents ?? []).filter(a => a.workspace?.present).length;
      if (present >= 4) out[uid] = "the four core agents have their workspace";
    }
  }
  return out;
}
