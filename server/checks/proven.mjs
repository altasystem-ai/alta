// Whole quests proven by the machine (content/check-bridges.json "quests").

export function provenQuests(bridges, map, demo, mode = "local") {
  const out = {};
  // A hosted machine proves its arrival quest: the player reads this game, so the world is on and they are in.
  if (mode === "hosted") out["core.arrive"] = "this machine runs hosted, and you are in it";
  for (const [uid, rule] of Object.entries(bridges?.quests ?? {})) {
    if (rule === "alta-installed" && map && !demo && mode !== "hosted") out[uid] = "Alta runs on this machine (its system map is here)";
  }
  return out;
}
