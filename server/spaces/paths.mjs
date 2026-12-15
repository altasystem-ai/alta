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

// Projects (RFC 0029 §2): a project instance is kept apart, under its space. Inside the server, the scope of a project
// instance is the word `<space>@<project>` (never in a document: the machine's document says `space` and `project`).
const PROJECT_SCOPE = /^([a-z][a-z0-9-]{1,31})@([a-z][a-z0-9-]{1,31})$/;
/** What the server keeps about a project of a space: its instances' release records. */
export const projectState = (space, project, home = HOME) => join(spaceState(space, home), "projects", project);
/** The server's scope word of a project instance. */
export const projectScope = (space, project) => `${space}@${project}`;
/** Whether a scope word is a project instance's. */
export const isProjectScope = scope => typeof scope === "string" && PROJECT_SCOPE.test(scope) && !scope.includes("--");
/** The space and project of a scope word (`{ space }` alone for any other scope). */
export function scopeParts(scope) {
  const m = typeof scope === "string" ? PROJECT_SCOPE.exec(scope) : null;
  return m ? { space: m[1], project: m[2] } : { space: scope };
}
/** The space of a scope word: a project instance's space, else the word itself. */
export const spaceOfScope = scope => scopeParts(scope).space;
/** The scope word of a release record: `<space>@<project>` for a project instance, else its `space`. */
export const scopeOfRecord = r => (r && typeof r.project === "string" && typeof r.space === "string" ? projectScope(r.space, r.project) : r?.space);
/** The fields a record or an answer says of a scope word: `{ space, project? }`. */
export const scopeFields = scope => { const { space, project } = scopeParts(scope); return project ? { space, project } : { space }; };
