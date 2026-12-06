// The author profile's root (`--root <dir>`): every path a tool takes is relative to it and stays in it. Refused:
// an absolute path, a `..` segment, a hidden name (`.git`, `.env`, `.mcp.json`…), a key file, a symbolic link
// anywhere on the way (followed or not, inside or outside the root). Writes are atomic (a new file renamed in place,
// which replaces a link rather than following it) and limited to text formats of content.

import { closeSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeSync, constants } from "node:fs";
import { join } from "node:path";

export class AuthorError extends Error {
  toolError = true;
  constructor(message: string, public data?: unknown) { super(message); }
}

/** File types a tool may write (content is JSON; notes and briefs are Markdown or text). */
export const WRITABLE = [".json", ".md", ".txt"];
export const MAX_WRITE = 1024 * 1024;
export const MAX_READ = 512 * 1024;
/** Names never read nor written: keys and credentials, whatever folder they are in. */
const SECRET_FILE = /(^id_(rsa|dsa|ecdsa|ed25519)(\b|_)|\.(pem|key|p12|pfx|keychain|kdbx)$|^credentials(\.json)?$|^secrets?(\.json)?$)/i;
const SEGMENT = /^[A-Za-z0-9_@+][A-Za-z0-9._@+-]*$/;

export interface Jail {
  root: string;
  /** Absolute path of `rel` inside the root, after every check; `rel` "" or "." is the root itself. */
  resolve(rel: string, what?: string): string;
  /** The path relative to the root, with "/" (for messages). */
  show(abs: string): string;
  read(rel: string): { path: string; text: string; bytes: number };
  write(rel: string, text: string, overwrite: boolean): { path: string; bytes: number; created: boolean };
  /** Refuses a folder that holds a symbolic link (check and pack walk folders). */
  assertNoLinks(abs: string): void;
}

export function makeJail(rootArg: string): Jail {
  let root: string;
  try { root = realpathSync(rootArg); } catch { throw new Error(`--root: not found: ${rootArg}`); }
  if (!lstatSync(root).isDirectory()) throw new Error(`--root: not a folder: ${rootArg}`);

  const segments = (rel: string, what: string): string[] => {
    if (typeof rel !== "string") throw new AuthorError(`${what} must be a string`);
    if (rel.includes("\0")) throw new AuthorError(`${what}: refused (NUL byte)`);
    if (rel.startsWith("/") || rel.startsWith("~") || /^[A-Za-z]:/.test(rel) || rel.startsWith("\\")) {
      throw new AuthorError(`${what}: refused, absolute paths are not accepted; give a path relative to the root (${rel})`);
    }
    if (rel.includes("\\")) throw new AuthorError(`${what}: refused, use "/" between folders (${rel})`);
    const parts = rel.split("/").filter(s => s !== "" && s !== ".");
    for (const s of parts) {
      if (s === "..") throw new AuthorError(`${what}: refused, ".." would leave the root (${rel})`);
      if (s.startsWith(".")) throw new AuthorError(`${what}: refused, hidden names are not accessible (${s})`);
      if (!SEGMENT.test(s)) throw new AuthorError(`${what}: refused, "${s}" has characters a content path does not use (letters, digits, . _ - @ +)`);
      if (SECRET_FILE.test(s)) throw new AuthorError(`${what}: refused, "${s}" looks like a key or credentials file`);
    }
    return parts;
  };

  /** Walks the existing part of the path: no component may be a symbolic link. */
  const noLinkOnTheWay = (parts: string[], what: string): string => {
    let at = root;
    for (const s of parts) {
      at = join(at, s);
      let st;
      try { st = lstatSync(at); } catch { break; }
      if (st.isSymbolicLink()) throw new AuthorError(`${what}: refused, ${show(at)} is a symbolic link (links are not followed)`);
    }
    return join(root, ...parts);
  };

  const show = (abs: string) => {
    if (abs === root) return ".";
    return abs.startsWith(root + "/") ? abs.slice(root.length + 1) : abs;
  };

  const resolve = (rel: string, what = "path") => noLinkOnTheWay(segments(rel ?? "", what), what);

  const assertNoLinks = (abs: string) => {
    const links: string[] = [];
    const walk = (d: string) => {
      const st = lstatSync(d);
      if (st.isSymbolicLink()) { links.push(show(d)); return; }
      if (!st.isDirectory()) return;
      for (const name of readdirSync(d)) {
        if (name === "node_modules" || name === ".git") continue;
        walk(join(d, name));
      }
    };
    walk(abs);
    if (links.length) throw new AuthorError(`refused: symbolic links inside (${links.slice(0, 10).join(", ")}); links are not followed`, { links });
  };

  const read = (rel: string) => {
    const abs = resolve(rel, "path");
    let st;
    try { st = lstatSync(abs); } catch { throw new AuthorError(`not found: ${rel}`); }
    if (!st.isFile()) throw new AuthorError(`not a file: ${rel} (use list for a folder)`);
    if (st.size > MAX_READ) throw new AuthorError(`too large to read: ${rel} (${st.size} bytes, at most ${MAX_READ})`);
    // O_NOFOLLOW: a link put in place after the check is not followed either.
    const fd = openSync(abs, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const text = readFileSync(fd, "utf8");
      if (text.includes("\0")) throw new AuthorError(`not a text file: ${rel}`);
      return { path: show(abs), text, bytes: st.size };
    } finally { closeSync(fd); }
  };

  const write = (rel: string, text: string, overwrite: boolean) => {
    const parts = segments(rel, "path");
    if (!parts.length) throw new AuthorError("path: give a file name");
    const name = parts[parts.length - 1];
    if (!WRITABLE.some(ext => name.toLowerCase().endsWith(ext))) throw new AuthorError(`path: refused, only ${WRITABLE.join(", ")} files are written (${name})`);
    const bytes = new TextEncoder().encode(text).length;
    if (bytes > MAX_WRITE) throw new AuthorError(`content too large (${bytes} bytes, at most ${MAX_WRITE})`);
    const abs = noLinkOnTheWay(parts, "path");
    // Folders on the way: created one by one, each checked (never through a link).
    let at = root;
    for (const s of parts.slice(0, -1)) {
      at = join(at, s);
      let st;
      try { st = lstatSync(at); } catch { st = undefined; }
      if (!st) mkdirSync(at);
      else if (st.isSymbolicLink()) throw new AuthorError(`path: refused, ${show(at)} is a symbolic link`);
      else if (!st.isDirectory()) throw new AuthorError(`path: ${show(at)} is a file, not a folder`);
    }
    let existing;
    try { existing = lstatSync(abs); } catch { existing = undefined; }
    if (existing?.isSymbolicLink()) throw new AuthorError(`path: refused, ${show(abs)} is a symbolic link`);
    if (existing && !existing.isFile()) throw new AuthorError(`path: ${show(abs)} is not a file`);
    if (existing && !overwrite) throw new AuthorError(`${show(abs)} exists: pass overwrite: true to replace it (read it first)`);
    const tmp = join(at, `.alta-mcp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.tmp`);
    const fd = openSync(tmp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o644);
    try { writeSync(fd, text); } finally { closeSync(fd); }
    try { renameSync(tmp, abs); } catch (e) { rmSync(tmp, { force: true }); throw e; }
    return { path: show(abs), bytes, created: !existing };
  };

  return { root, resolve, show, read, write, assertNoLinks };
}
