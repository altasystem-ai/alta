// Where a space's files live (alta-spaces-0.1 §2), and the spaces of this machine. Read-only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";

export const DEFAULT_SPACE = "default";
export const spacesFile = (home = HOME) => join(home, ".config/alta/spaces.json");
/** What the agents and the owner wrote for a space: knowledge/, threads/. */
export const spaceHome = (space, home = HOME) => join(home, ".local/share/alta/spaces", space);
/** What the server keeps about a space: release records, counters, flags. */
export const spaceState = (space, home = HOME) => join(home, ".local/state/alta/spaces", space);

/** The spaces of the machine, [{ id, title }]: the spaces file, or the single implicit space when there is none. */
export function listSpaces(home = HOME) {
  try {
    const doc = JSON.parse(readFileSync(spacesFile(home), "utf8"));
    if (Array.isArray(doc?.spaces) && doc.spaces.length) return doc.spaces.map(s => ({ id: s.id, title: s.title }));
  } catch { /* no file, or unreadable: the implicit space */ }
  return [{ id: DEFAULT_SPACE, title: "" }];
}
