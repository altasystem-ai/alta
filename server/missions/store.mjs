// The missions file of the game (decision P15): one JSON file in the game's folder, written atomically, readable by
// the owner only (0600, folder 0700). An agent's answer can hold private data: only the 50 latest answers are kept;
// older missions keep their record (who, when, how long, the proof for their step) without the answer nor the text.
// Nothing is ever erased by the game: a mission that came back can be archived (hidden from the board).

import { existsSync, readFileSync } from "node:fs";
import { chmod, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

export const KEEP_REPLIES = 50;
export const KEEP_RECORDS = 500;

/** The list, oldest first: records beyond KEEP_RECORDS left out, answers beyond the KEEP_REPLIES latest dropped. */
export function trim(list) {
  const kept = [...list].sort((a, b) => a.sentAt.localeCompare(b.sentAt)).slice(-KEEP_RECORDS);
  let replies = 0;
  for (let i = kept.length - 1; i >= 0; i--) {
    const m = kept[i];
    if (m.reply === undefined) continue;
    if (++replies > KEEP_REPLIES) { const { reply, text, ...rest } = m; kept[i] = { ...rest, dropped: true }; }
  }
  return kept;
}

export function createStore(file) {
  let list = [];
  if (existsSync(file)) {
    try { const j = JSON.parse(readFileSync(file, "utf8")); if (Array.isArray(j?.missions)) list = j.missions.filter(m => m && typeof m.id === "string" && typeof m.sentAt === "string"); } catch { /* not JSON: no missions */ }
  }
  let writing = Promise.resolve();
  function flush() {
    const body = JSON.stringify({ schema: "alta.missions/0.1", missions: list });
    writing = writing.then(async () => {
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      const tmp = join(dirname(file), `.missions.${process.pid}.tmp`);
      await writeFile(tmp, body, { mode: 0o600 });
      await chmod(tmp, 0o600);
      await rename(tmp, file);
    }).catch(() => {});
    return writing;
  }
  return {
    all: () => list,
    get: id => list.find(m => m.id === id) ?? null,
    put(m) {
      const i = list.findIndex(x => x.id === m.id);
      if (i >= 0) list[i] = m; else list.push(m);
      list = trim(list);
      return flush();
    },
    flush,
  };
}
