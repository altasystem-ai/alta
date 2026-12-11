// The repositories a machine reads charts from (alta.repos/0.1, docs/standards/alta-index-0.1.md §7): their names,
// addresses and keys, kept in ~/.config/alta/repos.json by `alta repo add` and `alta repo remove`. Pure.

import { REPO_ID, urlProblem, type UrlRules } from "./index-format";

export const REPOS_SCHEMA = "alta.repos/0.1";
/** Names a remote repository may not take: the local folders `alta repo list` already shows, and `local`, the folder
 *  of the copies `alta install <folder>` makes (~/.local/share/alta/charts/local/). */
export const RESERVED_REPO_NAMES = ["modules", "agents", "engine", "local"];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export interface RepoEntry { name: string; url: string; added: string; key?: { alg: "ed25519"; public: string }; unsigned?: true }
export interface Repos { schema: typeof REPOS_SCHEMA; repos: RepoEntry[] }

export const emptyRepos = (): Repos => ({ schema: REPOS_SCHEMA, repos: [] });
/** The official catalogue, known by default to a machine that has no repos.json yet: listed by `alta repo list`,
 *  removable like any other (the file written then no longer holds it). Nothing is fetched until the owner types
 *  `alta repo update`. Its index is checked with the registry's index key (docs/oss/DECISIONS.md, D7), whose public
 *  half is `index-key.pub` in altasystem-ai/registry (keyid 42c1dda7b7a8c181, created 2026-12-06). */
export const DEFAULT_REPO: RepoEntry = { name: "alta", url: "https://registry.altasystem.ai/index.json", added: "2026-12-06T00:00:00Z", key: { alg: "ed25519", public: "9ZhYvqjxN8D5/YEKLou0o7QKsr8xO9ZVLQIasUHq4nc=" } };
export const defaultRepos = (): Repos => ({ schema: REPOS_SCHEMA, repos: [{ ...DEFAULT_REPO }] });

/** Why a repository name cannot be used (undefined = it can). */
export function repoNameProblem(name: unknown): string | undefined {
  if (typeof name !== "string" || !REPO_ID.test(name)) return "a repository name is lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter";
  if (name === "local") return "local is the name of the local folder of the charts installed from a folder (alta install <folder>); choose another";
  if (RESERVED_REPO_NAMES.includes(name)) return `${name} is the name of a local folder; choose another`;
  return undefined;
}

/** Why an index address cannot be used (undefined = it can): https, no credentials; http only for 127.0.0.1 in tests. */
export function checkRepoUrl(url: unknown, rules: UrlRules = {}): string | undefined {
  const w = urlProblem(url, rules);
  return w ? `the address ${w}` : undefined;
}

/** Problems of a repos file (empty = valid). */
export function checkRepos(x: unknown, rules: UrlRules = {}): string[] {
  const o = x as Repos;
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== REPOS_SCHEMA) return [`schema must be ${REPOS_SCHEMA}`];
  if (!Array.isArray(o.repos)) return ["repos missing"];
  const p: string[] = [];
  const seen = new Set<string>();
  for (const r of o.repos) {
    const at = `repo ${r?.name}`;
    const n = repoNameProblem(r?.name);
    if (n) p.push(`${at}: ${n}`);
    if (seen.has(r?.name)) p.push(`${at}: listed twice`);
    seen.add(r?.name);
    const u = checkRepoUrl(r?.url, rules);
    if (u) p.push(`${at}: ${u}`);
    if (typeof r?.added !== "string" || !ISO.test(r.added)) p.push(`${at}: added must be an ISO date`);
    if (r?.key !== undefined && (r.key?.alg !== "ed25519" || typeof r.key?.public !== "string" || !/^[A-Za-z0-9+/]{43}=$/.test(r.key.public))) p.push(`${at}: key must be { alg: "ed25519", public: the 32-byte key in base64 }`);
    if (r?.unsigned !== undefined && r.unsigned !== true) p.push(`${at}: unsigned is true or absent`);
    for (const k of Object.keys(r ?? {})) if (!["name", "url", "added", "key", "unsigned"].includes(k)) p.push(`${at}: ${k}: unknown key`);
  }
  return p;
}

/** The repos with one added (refused when the name is taken). */
export function withRepo(repos: Repos, entry: RepoEntry): Repos | string {
  if (repos.repos.some(r => r.name === entry.name)) return `a repository named ${entry.name} is already there (alta repo remove ${entry.name} first)`;
  return { ...repos, repos: [...repos.repos, entry].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) };
}

/** The repos without one. */
export function withoutRepo(repos: Repos, name: string): Repos | string {
  if (!repos.repos.some(r => r.name === name)) return `no repository named ${name} (alta repo list)`;
  return { ...repos, repos: repos.repos.filter(r => r.name !== name) };
}
