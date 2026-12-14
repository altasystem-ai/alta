// The skills made on this machine (docs/standards/alta-skill-0.1.md, RFC 0025): a skill a flow delivered, kept by
// revision, and the agents it was given to. Pure rules: what a skill folder must be before it is kept, and the
// document that lists its revisions (`skill.json`, alta.skill/0.1). The disk is server/skills/store.mjs.

export const SKILL_SCHEMA = "alta.skill/0.1";
export const SKILL_FILE = "SKILL.md";
/** A learned skill's name: the `name` of its SKILL.md, and its folder in the store. */
export const SKILL_SLUG = /^[a-z][a-z0-9-]{0,39}$/;
export const MAX_SKILL_FILES = 200;
export const MAX_SKILL_BYTES = 2 * 1024 * 1024;
export const MAX_SKILL_DESCRIPTION = 1024;
/** The files a skill may hold: text an agent reads, never a program or an archive. */
export const SKILL_EXTENSIONS = [".md", ".txt", ".json", ".yaml", ".yml", ".csv"] as const;
const AGENT = /^[a-z][a-z0-9-]{0,31}$/;

/** One file of a skill folder, as the disk shows it: its path under the folder, its size, and what it is. */
export interface SkillEntry { path: string; bytes: number; kind: "file" | "dir" | "link" | "other" }

export interface SkillRevision {
  n: number;
  at: string;
  /** The flow and the run that made it. */
  flow?: string;
  run?: string;
}
export interface SkillGiven { agent: string; revision: number; at: string }
export interface SkillDoc {
  schema: typeof SKILL_SCHEMA;
  slug: string;
  description: string;
  /** The revision an agent gets when none is named. */
  current: number;
  /** The owner chose `current`: a new revision does not take its place. */
  pinned?: boolean;
  revisions: SkillRevision[];
  given?: SkillGiven[];
}

/** The front matter of a SKILL.md: its `name` and `description`, read as plain `key: value` lines; null when there is none. */
export function skillFront(text: string): { name?: string; description?: string } | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(String(text ?? ""));
  if (!m) return null;
  const field = (k: string) => {
    const v = new RegExp(`^${k}:[ \\t]*(.+)$`, "m").exec(m[1])?.[1]?.trim();
    return v === undefined ? undefined : v.replace(/^(["'])(.*)\1$/, "$2");
  };
  return { name: field("name"), description: field("description") };
}

/**
 * Why a folder cannot be kept as a skill (empty: it can). `entries`: every file and folder under it; `skillMd`: the
 * text of its SKILL.md (undefined when there is none).
 */
export function skillFolderProblems(entries: SkillEntry[], skillMd: string | undefined): string[] {
  const p: string[] = [];
  if (skillMd === undefined) return [`no ${SKILL_FILE} in the folder`];
  const front = skillFront(skillMd);
  if (!front) p.push(`${SKILL_FILE} starts with a front matter (--- name, description ---)`);
  else {
    if (!front.name || !SKILL_SLUG.test(front.name)) p.push(`${SKILL_FILE}: name is 1 to 40 lowercase letters, digits and dashes, starting with a letter`);
    if (!front.description) p.push(`${SKILL_FILE}: description says when the skill is used`);
    else if (front.description.length > MAX_SKILL_DESCRIPTION) p.push(`${SKILL_FILE}: description is ${MAX_SKILL_DESCRIPTION} characters at most`);
  }
  const files = entries.filter(e => e.kind === "file");
  if (files.length > MAX_SKILL_FILES) p.push(`${files.length} files: ${MAX_SKILL_FILES} at most`);
  const bytes = files.reduce((n, e) => n + e.bytes, 0);
  if (bytes > MAX_SKILL_BYTES) p.push(`${bytes} bytes: ${MAX_SKILL_BYTES} at most`);
  for (const e of entries) {
    if (e.kind === "link" || e.kind === "other") p.push(`${e.path}: a skill holds files and folders only, no link`);
    else if (e.path.split("/").some(s => s.startsWith("."))) p.push(`${e.path}: no hidden file`);
    else if (e.kind === "file" && !(SKILL_EXTENSIONS as readonly string[]).some(x => e.path.toLowerCase().endsWith(x)))
      p.push(`${e.path}: a skill holds text only (${SKILL_EXTENSIONS.join(", ")})`);
    if (p.length >= 8) break;
  }
  return p;
}

/**
 * The document once a new revision is kept. A revision the same run already added is not added twice (`added: false`,
 * with its number). The new revision becomes `current` unless the owner pinned one.
 */
export function withRevision(doc: SkillDoc | null, slug: string, description: string, made: { at: string; flow?: string; run?: string }): { doc: SkillDoc; n: number; added: boolean } {
  const base: SkillDoc = doc ?? { schema: SKILL_SCHEMA, slug, description, current: 0, revisions: [] };
  const same = made.run ? base.revisions.find(r => r.run === made.run && r.flow === made.flow) : undefined;
  if (same) return { doc: base, n: same.n, added: false };
  const n = base.revisions.reduce((m, r) => Math.max(m, r.n), 0) + 1;
  const rev: SkillRevision = { n, at: made.at, ...(made.flow ? { flow: made.flow } : {}), ...(made.run ? { run: made.run } : {}) };
  return { doc: { ...base, description, current: base.pinned ? base.current : n, revisions: [...base.revisions, rev] }, n, added: true };
}

/** The document once `agent` has revision `revision`: one line per agent, the latest. */
export function withGiven(doc: SkillDoc, agent: string, revision: number, at: string): SkillDoc {
  return { ...doc, given: [...(doc.given ?? []).filter(g => g.agent !== agent), { agent, revision, at }].sort((a, b) => a.agent.localeCompare(b.agent)) };
}

/** The document without `agent` (the skill was taken back). */
export function withoutGiven(doc: SkillDoc, agent: string): SkillDoc {
  const given = (doc.given ?? []).filter(g => g.agent !== agent);
  const { given: _, ...rest } = doc;
  return given.length ? { ...rest, given } : rest;
}

/** The document with `revision` as the one agents get, kept there (`pinned`) until the owner chooses again; null when it has no such revision. */
export function withCurrent(doc: SkillDoc, revision: number): SkillDoc | null {
  if (!doc.revisions.some(r => r.n === revision)) return null;
  const latest = doc.revisions.reduce((m, r) => Math.max(m, r.n), 0);
  const { pinned: _, ...rest } = doc;
  return revision === latest ? { ...rest, current: revision } : { ...rest, current: revision, pinned: true };
}

/** Why a `skill.json` is not one (empty: it is). */
export function skillDocProblems(v: unknown): string[] {
  const d = v as Partial<SkillDoc> | null;
  if (!d || typeof d !== "object" || Array.isArray(d)) return ["a skill document is an object"];
  const p: string[] = [];
  const keys = new Set(["schema", "slug", "description", "current", "pinned", "revisions", "given"]);
  for (const k of Object.keys(d)) if (!keys.has(k)) p.push(`unknown key ${k}`);
  if (d.schema !== SKILL_SCHEMA) p.push(`schema must be ${SKILL_SCHEMA}`);
  if (typeof d.slug !== "string" || !SKILL_SLUG.test(d.slug)) p.push("slug: a lowercase name");
  if (typeof d.description !== "string") p.push("description: a text");
  if (d.pinned !== undefined && typeof d.pinned !== "boolean") p.push("pinned: true or false");
  const revs = Array.isArray(d.revisions) ? d.revisions : (p.push("revisions: a list"), []);
  const seen = new Set<number>();
  revs.forEach((r, i) => {
    if (!r || typeof r !== "object" || !Number.isInteger(r.n) || r.n < 1 || seen.has(r.n) || typeof r.at !== "string") p.push(`revisions[${i}]: { n, at }, n a whole number from 1, once`);
    else seen.add(r.n);
    if (r && ((r.flow !== undefined && typeof r.flow !== "string") || (r.run !== undefined && typeof r.run !== "string"))) p.push(`revisions[${i}]: flow and run are texts`);
  });
  if (!Number.isInteger(d.current) || (revs.length > 0 && !seen.has(d.current as number))) p.push("current: one of the revisions");
  if (d.given !== undefined) {
    if (!Array.isArray(d.given)) p.push("given: a list");
    else d.given.forEach((g, i) => {
      if (!g || typeof g.agent !== "string" || !AGENT.test(g.agent) || !seen.has(g.revision) || typeof g.at !== "string") p.push(`given[${i}]: { agent, revision, at }, a revision of this skill`);
    });
  }
  return p;
}
