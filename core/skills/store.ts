// The skills made on this machine (docs/standards/alta-skill-0.1.md, RFC 0025): a skill a flow delivered, kept by
// revision, and the agents it was given to. Pure rules: what a skill folder must be before it is kept, and the
// document that lists its revisions (`skill.json`, alta.skill/0.1). The disk is server/skills/store.mjs.

export const SKILL_SCHEMA = "alta.skill/0.1";
export const SKILL_FILE = "SKILL.md";
/** A learned skill's name: the `name` of its SKILL.md, and its folder in the store. */
export const SKILL_SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const MAX_SKILL_FILES = 200;
export const MAX_SKILL_BYTES = 2 * 1024 * 1024;
export const MAX_SKILL_DESCRIPTION = 1024;
/** The files a skill a flow made may hold: text an agent reads, never a program or an archive. */
export const SKILL_EXTENSIONS = [".md", ".txt", ".json", ".yaml", ".yml", ".csv"] as const;
const AGENT = /^[a-z][a-z0-9-]{0,63}$/;

/** One file of a skill folder, as the disk shows it: its path under the folder, its size, and what it is. */
export interface SkillEntry { path: string; bytes: number; kind: "file" | "dir" | "link" | "other" }

export interface SkillRevision {
  n: number;
  at: string;
  /** The flow and the run that made it. */
  flow?: string;
  run?: string;
  /** The runtime whose agent learned it on its own, and that agent's runtime name. */
  runtime?: string;
  agent?: string;
  /** The space of that agent: another space sees neither the revision nor its text. */
  space?: string;
}
/** Who made a revision: a run of a flow, or an agent that learned on its own. */
export type SkillMaker = Omit<SkillRevision, "n" | "at">;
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

const MAKER = ["flow", "run", "runtime", "agent", "space"] as const;

/** One key of a front matter, as YAML writes a text: plain or quoted, on one line or several, or a block (`>`, `|`). */
function frontField(front: string, key: string): string | undefined {
  const lines = front.split(/\r?\n/);
  const i = lines.findIndex(l => l.startsWith(`${key}:`) && /^(\s|$)/.test(l.slice(key.length + 1)));
  if (i < 0) return undefined;
  const first = lines[i].slice(key.length + 1).trim();
  const more: string[] = [];
  for (const l of lines.slice(i + 1)) { if (l.trim() && !/^\s/.test(l)) break; more.push(l); }
  const block = /^([>|])[+-]?\d?[+-]?(\s+#.*)?$/.exec(first);
  // Folded, a line break is a space and an empty line is a break.
  const fold = (ls: string[]) => ls.map(l => l.trim()).join("\n").replace(/\n+/g, m => (m.length === 1 ? " " : m.slice(1))).trim();
  let v: string;
  if (block?.[1] === "|") {
    const pad = more.filter(l => l.trim()).reduce((n, l) => Math.min(n, /^\s*/.exec(l)![0].length), Infinity);
    v = more.map(l => l.slice(pad)).join("\n").trim();
  } else if (block) v = fold(more);
  else {
    v = fold([first, ...more]);
    if (/^"/.test(v)) v = /^"((?:[^"\\]|\\.)*)"/s.exec(v)?.[1].replace(/\\(["\\/nt])/g, (_, c: string) => (c === "n" ? "\n" : c === "t" ? "\t" : c)) ?? v;
    else if (/^'/.test(v)) v = /^'((?:[^']|'')*)'/s.exec(v)?.[1].replace(/''/g, "'") ?? v;
    else v = v.replace(/(^|\s)#.*$/s, "").trim();
  }
  return v || undefined;
}

/** The front matter of a SKILL.md: its `name` and `description`; null when there is none. */
export function skillFront(text: string): { name?: string; description?: string } | null {
  const m = /^\ufeff?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/.exec(String(text ?? ""));
  return m ? { name: frontField(m[1], "name"), description: frontField(m[1], "description") } : null;
}

/**
 * The text of a SKILL.md whose front matter every YAML reader takes: a plain `description` that holds a colon and a space
 * ("Use when …; source: …") is no YAML text, and a strict reader refuses the whole front matter. It is written again
 * between double quotes, its words unchanged; anything else is left as it is.
 */
export function readableFront(text: string): string {
  const m = /^(\ufeff?---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/.exec(text);
  if (!m) return text;
  const lines = m[2].split(/\r?\n/), i = lines.findIndex(l => /^description:(\s|$)/.test(l));
  if (i < 0) return text;
  let end = i + 1;
  while (end < lines.length && (!lines[end].trim() || /^\s/.test(lines[end]))) end++;
  const plain = lines.slice(i, end).join(" ").slice("description:".length).trim();
  if (/^["'>|]/.test(plain) || !/:(\s|$)/.test(plain)) return text;
  lines.splice(i, end - i, `description: ${JSON.stringify(frontField(m[2], "description") ?? "")}`);
  return m[1] + lines.join("\n") + m[3] + text.slice(m[0].length);
}

/**
 * Why a folder cannot be kept as a skill (empty: it can). `entries`: every file and folder under it; `skillMd`: the
 * text of its SKILL.md (undefined when there is none). `learned`: an agent wrote it while it worked, and may have
 * put a script or an image beside its text; the runtime checked those when they were written.
 */
export function skillFolderProblems(entries: SkillEntry[], skillMd: string | undefined, { learned = false } = {}): string[] {
  const p: string[] = [];
  if (skillMd === undefined) return [`no ${SKILL_FILE} in the folder`];
  const front = skillFront(skillMd);
  if (!front) p.push(`${SKILL_FILE} starts with a front matter (--- name, description ---)`);
  else {
    if (!front.name || !SKILL_SLUG.test(front.name)) p.push(`${SKILL_FILE}: name is 1 to 63 lowercase letters, digits and dashes, not starting with a dash`);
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
    else if (!learned && e.kind === "file" && !(SKILL_EXTENSIONS as readonly string[]).some(x => e.path.toLowerCase().endsWith(x)))
      p.push(`${e.path}: a skill holds text only (${SKILL_EXTENSIONS.join(", ")})`);
    if (p.length >= 8) break;
  }
  return p;
}

/**
 * The document once a new revision is kept. A revision the same run already added is not added twice (`added: false`,
 * with its number). The new revision becomes `current` unless the owner pinned one.
 */
export function withRevision(doc: SkillDoc | null, slug: string, description: string, { at, ...by }: { at: string } & SkillMaker): { doc: SkillDoc; n: number; added: boolean } {
  const base: SkillDoc = doc ?? { schema: SKILL_SCHEMA, slug, description, current: 0, revisions: [] };
  const same = by.run ? base.revisions.find(r => r.run === by.run && r.flow === by.flow) : undefined;
  if (same) return { doc: base, n: same.n, added: false };
  const n = base.revisions.reduce((m, r) => Math.max(m, r.n), 0) + 1;
  const made = Object.fromEntries(MAKER.flatMap(k => (by[k] ? [[k, by[k]]] : [])));
  const rev: SkillRevision = { n, at, ...made };
  return { doc: { ...base, description, current: base.pinned ? base.current : n, revisions: [...base.revisions, rev] }, n, added: true };
}

/**
 * The document once an agent's own copy of the skill reads as revision `n`, which the store has: an agent that went
 * back to an earlier text. That revision is `current` again, unless the owner pinned one.
 */
export function backTo(doc: SkillDoc, n: number): SkillDoc {
  return doc.pinned ? doc : { ...doc, current: n };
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
    if (r && MAKER.some(k => r[k] !== undefined && typeof r[k] !== "string")) p.push(`revisions[${i}]: ${MAKER.join(", ")} are texts`);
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
