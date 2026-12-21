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
  /** What its sessions share (RFC 0042): the owner's instructions, the files marked, the agents that work on it. */
  context?: ProjectContext;
}

/**
 * The context of a project (RFC 0042 §1): what every session started in the project is given with its first turn.
 * Written by the owner's page, through the server only. Never in the machine's document, an event or a log.
 */
export interface ProjectContext {
  /** The owner's own text: 1 to 8000 characters. */
  instructions?: string;
  /** Files of the project's folder the owner marked: relative paths, `/` between segments, 1 to 24. */
  files?: string[];
  /** Agents of the space that work on the project: `<chart>/<agent>`, 1 to 16. */
  agents?: string[];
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
export const PROJECT_KEYS = ["id", "title", "path", "createdAt", "context"] as const;

// ---------------------------------------------------------------- the context of a project (RFC 0042 §1)

export const CONTEXT_KEYS = ["instructions", "files", "agents"] as const;
export const CONTEXT_INSTRUCTIONS_MAX = 8000;
export const MAX_CONTEXT_FILES = 24;
export const CONTEXT_FILE_MAX = 200;
export const MAX_CONTEXT_AGENTS = 16;
/** An agent of the space, as a context names it: `<chart>/<agent>`. */
export const CONTEXT_AGENT = /^[a-z0-9][a-z0-9-]{0,63}\/[a-z][a-z0-9-]{0,63}$/;

/**
 * Why a path cannot be a context file, or undefined: relative to the project's folder, `/` between segments, no empty,
 * `.` or `..` segment, no segment that starts with a dot (the folder's hidden files: `.git`, `.env`), no control
 * character, 200 characters at most.
 */
export function contextFileProblem(path: unknown): string | undefined {
  if (typeof path !== "string" || !path || path.length > CONTEXT_FILE_MAX || /[\u0000-\u001f\u007f\\]/.test(path)) return `a context file is a path of the project's folder, 1 to ${CONTEXT_FILE_MAX} characters, / between segments`;
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path)) return `${path}: a context file is relative to the project's folder`;
  const segs = path.split("/");
  if (segs.some(x => x === "" || x === "." || x === "..")) return `${path}: no empty, . or .. segment`;
  if (segs.some(x => x.startsWith("."))) return `${path}: a hidden file or folder is never a context file`;
  return undefined;
}

/**
 * What a session started in the project is given with its first turn (RFC 0042 §3): the project's title, the owner's
 * instructions, and the context files by their path in the session's folder with their size (`sizes`: bytes by path; a
 * file not found there is said missing). The files' text is not in it: the agent reads them with its own tools.
 * Undefined for a context that holds neither instructions nor files.
 */
export function contextText(project: Pick<Project, "title" | "context">, sizes: Readonly<Record<string, number | undefined>> = {}): string | undefined {
  const c = project.context;
  const files = c?.files ?? [];
  if (!c?.instructions && !files.length) return undefined;
  const size = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  const lines = [`Project: ${project.title}`];
  if (c?.instructions) lines.push("", "Instructions of the project, written by its owner:", c.instructions.trim());
  if (files.length) lines.push("", "Context files of the project (paths in this session's folder; read them when the work needs them):",
    ...files.map(f => `- ${f} (${sizes[f] === undefined ? "not found" : size(sizes[f]!)})`));
  return lines.join("\n");
}

/** The problems of a project's context, each `{ field, msg }` under `at`. */
export function contextProblems(c: unknown, at = "context"): ProjectProblem[] {
  const out: ProjectProblem[] = [];
  const say = (field: string, msg: string) => out.push({ field, msg });
  if (!isObj(c)) return [{ field: at, msg: "a context { instructions?, files?, agents? }" }];
  for (const k of Object.keys(c)) if (!(CONTEXT_KEYS as readonly string[]).includes(k)) say(`${at}.${k}`, `unknown key; a context accepts ${CONTEXT_KEYS.join(", ")}`);
  if (!Object.keys(c).length) say(at, "a context holds instructions, files or agents, or is left out");
  if (c.instructions !== undefined && (typeof c.instructions !== "string" || !c.instructions.trim() || c.instructions.length > CONTEXT_INSTRUCTIONS_MAX || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(c.instructions)))
    say(`${at}.instructions`, `a text of 1 to ${CONTEXT_INSTRUCTIONS_MAX} characters, or left out`);
  const list = (key: "files" | "agents", max: number, bad: (x: unknown) => string | undefined) => {
    const v = c[key];
    if (v === undefined) return;
    if (!Array.isArray(v) || !v.length || v.length > max) { say(`${at}.${key}`, `1 to ${max} ${key}, or left out`); return; }
    const seen = new Set<unknown>();
    v.forEach((x, i) => {
      const why = bad(x);
      if (why) say(`${at}.${key}[${i}]`, why);
      else if (seen.has(x)) say(`${at}.${key}[${i}]`, `${String(x)} is listed twice`);
      seen.add(x);
    });
  };
  list("files", MAX_CONTEXT_FILES, contextFileProblem);
  list("agents", MAX_CONTEXT_AGENTS, x => (typeof x === "string" && CONTEXT_AGENT.test(x) ? undefined : "an agent of the space: <chart>/<agent>"));
  return out;
}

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
      if (!isObj(p)) { say(pat, "a project { id, title, path, createdAt, context? }"); return; }
      for (const k of Object.keys(p)) if (!(PROJECT_KEYS as readonly string[]).includes(k)) say(`${pat}.${k}`, `unknown key; a project accepts ${PROJECT_KEYS.join(", ")}`);
      const bad = projectIdProblem(p.id);
      if (bad) say(`${pat}.id`, bad);
      else if (ids.has(p.id as string)) say(`${pat}.id`, `${String(p.id)} is listed twice in its space`);
      else ids.add(p.id as string);
      if (!oneLine(p.title)) say(`${pat}.title`, `a title is one line, 1 to ${PROJECT_TITLE_MAX} characters`);
      if (!isDate(p.createdAt)) say(`${pat}.createdAt`, "an ISO date");
      if (p.context !== undefined) for (const c of contextProblems(p.context, `${pat}.context`)) say(c.field, c.msg);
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
