// Projects (RFC 0029 §2, alta-spaces-0.1 §6): the folders of the owner's, under git, that one space works on. A space
// lists them in the spaces file (`projects`), written by the server only. This module is the format, pure: the type,
// the id, the path rules that need no disk, the problems of a space's `projects` (rule `spaces.projects`), and the id of
// a project instance (`<space>/<chart>@<project>`). The server adds what needs the disk: the real path, no link, `.git`.

import { isSpaceId, RESERVED_SPACE_IDS, SPACE_ID } from "../spaces/space-id";

export interface Project {
  id: string;
  /** The owner's own name: one line, 1 to 60 characters, shown as written. */
  title: string;
  /** Absolute and real (no link), inside the owner's home, the top of a git work tree. Never leaves the owner's page. */
  path: string;
  createdAt: string;
}

/** The most projects one space has. */
export const MAX_PROJECTS = 32;
export const PROJECT_TITLE_MAX = 60;
/** A project id: the grammar of a space id, its reserved words (RFC 0029 §2). */
export const isProjectId = (id: unknown): id is string => isSpaceId(id);

/** The refusals of the routes of a space's projects (409 or 400, `reason`; RFC 0029 §2, §3). */
export const PROJECT_REFUSALS = ["ProjectExists", "ProjectsFull", "ProjectPathTaken", "ProjectPathRefused", "ProjectMissing"] as const;
export type ProjectRefusal = (typeof PROJECT_REFUSALS)[number];

/** Why an id cannot name a project, or undefined. */
export function projectIdProblem(id: unknown): string | undefined {
  if (typeof id !== "string" || !SPACE_ID.test(id)) return `a project id is ${SPACE_ID.source}: a lower-case letter, then 1 to 31 lower-case letters, digits or -`;
  if (id.includes("--")) return `${id}: no -- in a project id`;
  if (id.endsWith("-")) return `${id}: a project id does not end with -`;
  if ((RESERVED_SPACE_IDS as readonly string[]).includes(id)) return `${id} is reserved (${RESERVED_SPACE_IDS.join(", ")})`;
  return isProjectId(id) ? undefined : `${id}: not a project id`;
}

const isAbsolute = (p: string) => p.startsWith("/") || /^[A-Za-z]:[\\/]/.test(p);
const segments = (p: string) => p.replace(/\\/g, "/").split("/").filter(Boolean);
/** A path written as a normal absolute path: no `.` or `..` segment, no doubled or trailing separator. */
const isNormal = (p: string) => {
  const s = p.replace(/\\/g, "/");
  return !/\/\//.test(s) && (s === "/" || !s.endsWith("/")) && !s.split("/").some(x => x === "." || x === "..");
};
/** Whether `inner` is `outer` or inside it (by whole segments). */
export const pathWithin = (inner: string, outer: string) => {
  const a = segments(inner), b = segments(outer);
  return b.length <= a.length && b.every((x, i) => x === a[i]);
};
/** Two paths that are the same folder, or one inside the other. */
export const pathsOverlap = (a: string, b: string) => pathWithin(a, b) || pathWithin(b, a);

/**
 * Why a path cannot be a project's, before the disk is read (400 ProjectPathRefused), or undefined: not absolute or not
 * normal; with `home` known, the home itself, a folder outside it, or one inside a hidden folder of it (Alta's own
 * folders, a runtime's, an agent's workspace are all there).
 */
export function projectPathProblem(path: unknown, home?: string): string | undefined {
  if (typeof path !== "string" || !path || path.length > 1024 || /[\u0000-\u001f\u007f]/.test(path)) return "a project's path is an absolute path to a folder";
  if (!isAbsolute(path)) return `${path}: a project's path is absolute`;
  if (!isNormal(path)) return `${path}: a project's path has no . or .. and no trailing /`;
  if (home !== undefined) {
    if (pathWithin(home, path)) return path === home || segments(path).length === segments(home).length ? "the home folder itself is never a project" : `${path}: a folder around the home folder is never a project`;
    if (!pathWithin(path, home)) return `${path}: a project is inside the owner's home folder`;
    const first = segments(path)[segments(home).length];
    if (first?.startsWith(".")) return `${path}: a hidden folder of the home (~/${first}) is never a project: Alta's own folders, a runtime's and an agent's workspace are there`;
  }
  return undefined;
}

/** One problem of a space's projects: `field` is the path in the file, `rule` always `spaces.projects`. */
export interface ProjectProblem { field: string; msg: string }

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const isDate = (x: unknown) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
const oneLine = (x: unknown): x is string => typeof x === "string" && !!x.trim() && [...x].length <= PROJECT_TITLE_MAX && !/[\u0000-\u001f\u007f]/.test(x);
export const PROJECT_KEYS = ["id", "title", "path", "createdAt"] as const;

/**
 * The problems of the `projects` of every space of a spaces file (rule `spaces.projects`): each list 1 to 32 projects,
 * each project its keys, its id (grammar, reserved, twice in a space), its title, its date, its path (absolute, normal,
 * inside `home` when given, not hidden) and no path of the machine twice or one inside another, in any space.
 */
export function projectsProblems(spaces: readonly unknown[], { home }: { home?: string } = {}): ProjectProblem[] {
  const out: ProjectProblem[] = [];
  const say = (field: string, msg: string) => out.push({ field, msg });
  const paths: { path: string; at: string }[] = [];
  spaces.forEach((s, i) => {
    if (!isObj(s) || s.projects === undefined) return;
    const at = `spaces[${i}].projects`;
    if (!Array.isArray(s.projects) || !s.projects.length || s.projects.length > MAX_PROJECTS) { say(at, `1 to ${MAX_PROJECTS} projects, or left out`); return; }
    const ids = new Set<string>();
    s.projects.forEach((p, j) => {
      const pat = `${at}[${j}]`;
      if (!isObj(p)) { say(pat, "a project { id, title, path, createdAt }"); return; }
      for (const k of Object.keys(p)) if (!(PROJECT_KEYS as readonly string[]).includes(k)) say(`${pat}.${k}`, `unknown key; a project accepts ${PROJECT_KEYS.join(", ")}`);
      const bad = projectIdProblem(p.id);
      if (bad) say(`${pat}.id`, bad);
      else if (ids.has(p.id as string)) say(`${pat}.id`, `${String(p.id)} is listed twice in its space`);
      else ids.add(p.id as string);
      if (!oneLine(p.title)) say(`${pat}.title`, `a title is one line, 1 to ${PROJECT_TITLE_MAX} characters`);
      if (!isDate(p.createdAt)) say(`${pat}.createdAt`, "an ISO date");
      const pp = projectPathProblem(p.path, home);
      if (pp) { say(`${pat}.path`, pp); return; }
      const taken = paths.find(x => pathsOverlap(x.path, p.path as string));
      if (taken) say(`${pat}.path`, taken.path === p.path ? `${String(p.path)} is the path of ${taken.at}: a path belongs to one project` : `${String(p.path)} is inside or around the path of ${taken.at}`);
      paths.push({ path: p.path as string, at: pat });
    });
  });
  return out;
}

// ---------------------------------------------------------------- project instances

/** A project instance's id (RFC 0029 §3): `<space>/<chart>@<project>`. `@` is in no id's grammar. */
export const projectInstanceId = (space: string, chart: string, project: string) => `${space}/${chart}@${project}`;
/** The space, chart and project of a project instance's id, or null. */
export function parseProjectInstanceId(id: unknown): { space: string; chart: string; project: string } | null {
  if (typeof id !== "string") return null;
  const m = /^([a-z][a-z0-9-]{1,31})\/([a-z][a-z0-9-]{1,40})@([a-z][a-z0-9-]{1,31})$/.exec(id);
  return m && isSpaceId(m[1]) && isProjectId(m[3]) ? { space: m[1], chart: m[2], project: m[3] } : null;
}
/** The project a chart segment of an object id names (`<chart>@<project>`), else the chart alone. */
export function chartSegment(seg: unknown): { chart: string; project?: string } | null {
  if (typeof seg !== "string") return null;
  const m = /^([a-z][a-z0-9-]{1,40})(?:@([a-z][a-z0-9-]{1,31}))?$/.exec(seg);
  if (!m) return null;
  if (m[2] !== undefined && !isProjectId(m[2])) return null;
  return { chart: m[1], ...(m[2] !== undefined ? { project: m[2] } : {}) };
}
