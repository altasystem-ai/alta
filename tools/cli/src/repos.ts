// `alta repo add|remove|update|list` and the machine files of the repositories (docs/standards/alta-index-0.1.md §7):
//
//   ~/.config/alta/repos.json                    alta.repos/0.1, mode 0600: the repositories the owner added
//   ~/.cache/alta/repos/<name>/index.json        what `alta repo update` fetched (+ index.json.sig, meta.json)
//   ~/.local/share/alta/charts/<repo>/<id>/      a chart `alta pull` downloaded and verified
//
// ALTA_HOME replaces the home folder (tests), then ALTA_USER_HOME. Nothing is deleted: a removed repository's cache goes to
// ~/.local/share/archive/<date>/. Only `alta repo update` touches the network (through net.ts).

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { checkIndex, type Index } from "../../../core/charts/index-format";
import { DEFAULT_REPO, checkRepoUrl, checkRepos, defaultRepos, emptyRepos, repoNameProblem, withoutRepo, withRepo, type RepoEntry, type Repos } from "../../../core/charts/repos";
import { INDEX_LIMIT, remoteGet, remoteRules } from "./net";
import { verifyEnvelope } from "../../../core/charts/attest";
import { sha256 } from "../../../packages/sdk/src/index";
import { edVerify, SPKI_ED25519 } from "./ed25519";

export interface RepoIO { out: (s: string) => void; err: (s: string) => void; cwd: string }

export const altaHome = (): string => process.env.ALTA_HOME ?? process.env.ALTA_USER_HOME ?? homedir();
export function machinePaths() {
  const h = altaHome();
  return {
    reposFile: join(h, ".config", "alta", "repos.json"),
    cache: join(h, ".cache", "alta", "repos"),
    pulled: join(h, ".local", "share", "alta", "charts"),
    archive: join(h, ".local", "share", "archive"),
  };
}

let seq = 0;
const stamp = () => `${new Date().toISOString().slice(11, 23).replace(/[:.]/g, "")}-${process.pid}-${seq++}`;

/** Writes a file atomically, private to the owner. */
export function writePrivate(file: string, data: string | Uint8Array): void {
  mkdirSync(join(file, ".."), { recursive: true, mode: 0o700 });
  const tmp = `${file}.tmp-${stamp()}`;
  writeFileSync(tmp, data, { mode: 0o600 });
  renameSync(tmp, file);
}

/** Moves a file or folder to today's archive (never deleted); returns where it went. */
export function archive(path: string, label: string): string | undefined {
  if (!existsSync(path)) return undefined;
  const dir = join(machinePaths().archive, new Date().toISOString().slice(0, 10));
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const to = join(dir, `${label}.${stamp()}`);
  renameSync(path, to);
  return to;
}

/** The repositories the owner added. No file yet: the official catalogue (`alta`, DEFAULT_REPO) only. Throws on
 *  a malformed file. */
export function readRepos(): Repos {
  const f = machinePaths().reposFile;
  if (!existsSync(f)) return defaultRepos();
  let doc: unknown;
  try { doc = JSON.parse(readFileSync(f, "utf8")); } catch { throw new Error(`${f} is not JSON; fix it or move it away`); }
  const p = checkRepos(doc, remoteRules());
  if (p.length) throw new Error(`${f}:\n  ${p.join("\n  ")}`);
  return doc as Repos;
}
const writeRepos = (r: Repos) => writePrivate(machinePaths().reposFile, JSON.stringify(r, null, 2) + "\n");

export interface CacheMeta { updatedAt: string; etag?: string; signature: "absent-allowed" | "present-not-checked" | "verified" }
/** A repository's cached index and what `alta repo update` recorded about it. */
export function cached(name: string): { index?: Index; meta?: CacheMeta } {
  const dir = join(machinePaths().cache, name);
  const read = (f: string) => { try { return JSON.parse(readFileSync(join(dir, f), "utf8")); } catch { return undefined; } };
  return { index: read("index.json"), meta: read("meta.json") };
}

/** Why the list of repositories cannot be read, for a command that would otherwise show none; undefined when it can. */
export function reposProblem(): string | undefined {
  try { readRepos(); return undefined; } catch (e) { return (e as Error).message; }
}

/** Every cached index, by repository name, in the order of repos.json. */
export function cachedIndexes(only?: string): { name: string; index: Index; meta?: CacheMeta }[] {
  let repos: Repos;
  try { repos = readRepos(); } catch { return []; }
  return repos.repos.filter(r => !only || r.name === only).flatMap(r => { const c = cached(r.name); return c.index ? [{ name: r.name, index: c.index, meta: c.meta }] : []; });
}

/** The public key of a file: the 32 raw bytes of an Ed25519 key in base64, or its PEM ("PUBLIC KEY", SPKI). */
export function readPublicKey(file: string): string | undefined {
  let text: string;
  try { text = readFileSync(file, "utf8"); } catch { return undefined; }
  const body = text.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, "").replace(/\s+/g, "");
  let raw: Uint8Array;
  try { raw = Uint8Array.from(atob(body), ch => ch.charCodeAt(0)); } catch { return undefined; }
  // SPKI of Ed25519: 12 bytes of header, then the key.
  if (raw.length === 44 && SPKI_ED25519.every((b, i) => raw[i] === b)) raw = raw.slice(12);
  if (raw.length !== 32) return undefined;
  return btoa(String.fromCharCode(...raw));
}

/**
 * Checks an index's detached signature (`index.json.sig`, a DSSE envelope whose in-toto subject is `index.json` and
 * the sha256 of its bytes) against the key recorded by `alta repo add --key`. A repository added without a key has
 * nothing to check a signature with: its index is refused, unless it was added with --insecure-unsigned.
 */
export function verifyIndex(index: Uint8Array, signature: Uint8Array | undefined, entry: RepoEntry): { ok: true; state: CacheMeta["signature"]; say: string } | { ok: false; say: string } {
  if (!signature) {
    if (entry.key) return { ok: false, say: `no signature, and ${entry.name} was added with a key: its index is refused` };
    if (entry.unsigned) return { ok: true, state: "absent-allowed", say: `no signature, accepted because ${entry.name} was added with --insecure-unsigned` };
    return { ok: false, say: "no signature; an unsigned index is refused (add the repository with --insecure-unsigned only if you trust its address)" };
  }
  if (!entry.key) {
    if (entry.unsigned) return { ok: true, state: "present-not-checked", say: `signature present, not checked: ${entry.name} was added without --key (accepted because of --insecure-unsigned)` };
    return { ok: false, say: `a signature is there but ${entry.name} was added without --key, so nothing can check it: alta repo remove ${entry.name}, then add it again with --key <public key file>` };
  }
  let env: unknown;
  try { env = JSON.parse(new TextDecoder().decode(signature)); } catch { return { ok: false, say: "the signature file is not JSON (a DSSE envelope is expected)" }; }
  const v = verifyEnvelope(env, { name: "index.json", sha256: sha256(index), type: "index" }, [{ id: `the key of ${entry.name}`, public: entry.key.public }], edVerify);
  if (!v.ok) return { ok: false, say: `the signature does not hold: ${v.problems.join("; ")}` };
  return { ok: true, state: "verified", say: `signature verified with the key of ${entry.name}` };
}

/** The key Alta signs its index with. In the test sandbox only, ALTA_TEST_INDEX_KEY replaces it, as on the server. */
const altaKey = () => (process.env.ALTA_SANDBOX === "1" && process.env.ALTA_TEST_INDEX_KEY) || DEFAULT_REPO.key!.public;

/** Is this cached index signed with Alta's key? Checked on the files, whatever the repository is called. */
export function signedByAlta(name: string): boolean {
  const dir = join(machinePaths().cache, name);
  try { return verifyIndex(readFileSync(join(dir, "index.json")), readFileSync(join(dir, "index.json.sig")), { name, url: "", added: "", key: { alg: "ed25519", public: altaKey() } }).ok; } catch { return false; }
}

/** `alta repo add <name> <url> [--key <file>] [--insecure-unsigned]`: records the repository; fetches nothing. */
export function repoAdd(name: string | undefined, url: string | undefined, o: { key?: string; insecureUnsigned?: boolean }, io: RepoIO): number {
  if (!name || !url) { io.err("usage: alta repo add <name> <url> [--key <public key file>] [--insecure-unsigned]"); return 2; }
  const n = repoNameProblem(name);
  if (n) { io.err(`alta repo add: ${n}`); return 2; }
  const u = checkRepoUrl(url, remoteRules());
  if (u) { io.err(`alta repo add: ${u}`); return 2; }
  if (o.key && o.insecureUnsigned) { io.err("alta repo add: --key checks the signature of the index, --insecure-unsigned goes without one: give one of the two"); return 2; }
  let key: RepoEntry["key"];
  if (o.key) {
    const pub = readPublicKey(resolve(io.cwd, o.key));
    if (!pub) { io.err(`--key: ${o.key} is not an Ed25519 public key (32 bytes in base64, or a PEM "PUBLIC KEY")`); return 2; }
    key = { alg: "ed25519", public: pub };
  }
  let repos: Repos;
  try { repos = readRepos(); } catch (e) { io.err((e as Error).message); return 1; }
  const next = withRepo(repos, { name, url, added: new Date().toISOString(), ...(key ? { key } : {}), ...(o.insecureUnsigned ? { unsigned: true as const } : {}) });
  if (typeof next === "string") { io.err(`alta repo add: ${next}`); return 1; }
  writeRepos(next);
  if (o.insecureUnsigned) io.err(`warning: ${name} was added with --insecure-unsigned: its index is accepted without a signature`);
  io.out(`added ${name} (${url}); nothing was downloaded\nnext: alta repo update ${name}`);
  return 0;
}

/** `alta repo remove <name>`: forgets it; its cache goes to the archive. */
export function repoRemove(name: string | undefined, io: RepoIO): number {
  if (!name) { io.err("usage: alta repo remove <name>"); return 2; }
  let repos: Repos;
  try { repos = readRepos(); } catch (e) { io.err((e as Error).message); return 1; }
  const next = withoutRepo(repos, name);
  if (typeof next === "string") { io.err(`alta repo remove: ${next}`); return 1; }
  writeRepos(next);
  const to = archive(join(machinePaths().cache, name), `repo-${name}`);
  io.out(`removed ${name}${to ? `; its cached index was moved to ${to}` : ""}. Charts already pulled from it stay where they are.`);
  return 0;
}

/** `alta repo update [<name>]`: fetches each index (and its signature), checks it, caches it. */
export async function repoUpdate(name: string | undefined, io: RepoIO): Promise<number> {
  let repos: Repos;
  try { repos = readRepos(); } catch (e) { io.err((e as Error).message); return 1; }
  const list = repos.repos.filter(r => !name || r.name === name);
  if (name && !list.length) { io.err(`no repository named ${name} (alta repo list)`); return 1; }
  if (!list.length) { io.out("no repository added: alta repo add <name> <url>"); return 0; }
  let failed = 0;
  for (const r of list) {
    const dir = join(machinePaths().cache, r.name);
    const before = cached(r.name);
    if (r.unsigned) io.err(`warning: ${r.name} accepts an index without a signature (--insecure-unsigned)`);
    try {
      const got = await remoteGet(r.url, { limit: INDEX_LIMIT, etag: before.index ? before.meta?.etag : undefined });
      if (got.status === 404) throw new Error(`${r.url}: not found`);
      if (got.status === 304) {
        writePrivate(join(dir, "meta.json"), JSON.stringify({ ...before.meta, updatedAt: new Date().toISOString() }, null, 2) + "\n");
        io.out(`${r.name}: up to date (${Object.keys(before.index?.charts ?? {}).length} charts)`);
        continue;
      }
      let doc: unknown;
      try { doc = JSON.parse(new TextDecoder().decode(got.bytes)); } catch { throw new Error(`${r.url}: not JSON`); }
      const p = checkIndex(doc, remoteRules());
      if (p.length) throw new Error(`${r.url} is not a valid alta.index/0.1:\n  ${p.slice(0, 20).join("\n  ")}${p.length > 20 ? `\n  … and ${p.length - 20} more` : ""}`);
      const sig = await remoteGet(`${r.url}.sig`, { limit: 64 * 1024 });
      const sigBytes = sig.status === 200 ? sig.bytes : undefined;
      const v = verifyIndex(got.bytes, sigBytes, r);
      if (!v.ok) throw new Error(`${r.url}.sig: ${v.say}`);
      // A signed index older than the one already here is refused: an old index, signed in its time, would bring back
      // versions withdrawn since (a mirror, a cache or anyone who serves the address can replay one).
      const was = before.index?.generatedAt, now = (doc as Index).generatedAt;
      if (was && Date.parse(now) < Date.parse(was)) throw new Error(`${r.url} was generated at ${now}, before the index already here (${was}): an older index is refused`);
      writePrivate(join(dir, "index.json"), got.bytes);
      if (sigBytes) writePrivate(join(dir, "index.json.sig"), sigBytes);
      const meta: CacheMeta = { updatedAt: new Date().toISOString(), ...(got.etag ? { etag: got.etag } : {}), signature: v.state };
      writePrivate(join(dir, "meta.json"), JSON.stringify(meta, null, 2) + "\n");
      io.out(`${r.name}: ${Object.keys((doc as Index).charts).length} charts (${v.say})`);
    } catch (e) {
      failed++;
      io.err(`${r.name}: not updated: ${(e as Error).message}${before.index ? " (the previous index is kept)" : ""}`);
    }
  }
  return failed ? 1 : 0;
}

/** The remote repositories for `alta repo list`. */
export function remoteRows(): { name: string; url: string; updated?: string; charts?: number; signature: string }[] {
  let repos: Repos;
  try { repos = readRepos(); } catch { return []; }
  return repos.repos.map(r => {
    const c = cached(r.name);
    return {
      name: r.name, url: r.url, ...(c.meta?.updatedAt ? { updated: c.meta.updatedAt } : {}), ...(c.index ? { charts: Object.keys(c.index.charts ?? {}).length } : {}),
      signature: c.meta?.signature === "verified" ? "verified" : r.unsigned ? "unsigned accepted" : c.meta?.signature === "present-not-checked" ? "present, not checked" : "required",
    };
  });
}

/** The names of the repositories added, for messages. */
export const repoNames = (): string[] => { try { return readRepos().repos.map(r => r.name); } catch { return []; } };
