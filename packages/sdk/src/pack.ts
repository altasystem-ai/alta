// Packing a folder of content (alta.pack/1): a deterministic tar archive and the digest of the tree it holds.
// Pure: it takes the files in memory ({ path, bytes }); reading a folder is `packDir` in the node entry.
//
// Two digests, both sha256 in hex:
//   - tree (alta.tree/1): over the lines `<sha256 of the file> <size> <path>\n`, sorted by path (posix, bytewise).
//     It depends only on the files' paths and bytes, never on dates, owners or the archive format. It is the
//     `sha256` of a chart's pointer in a charts repository (`sources/<name>.json`), the one the import (lot S2) recomputes from the git commit.
//   - archive: the sha256 of the .tar bytes. Same files give the same archive, on any machine: fixed mode, owner,
//     dates (0) and order.

export interface PackFile { path: string; bytes: Uint8Array }
export interface Packed { archive: Uint8Array; sha256: string; tree: string; files: { path: string; size: number; sha256: string }[] }

export const TREE_SCHEMA = "alta.tree/1";
/** Never packed: version control, dependencies, system litter, and earlier archives. */
export const PACK_EXCLUDE = [/^\.git(\/|$)/, /(^|\/)node_modules(\/|$)/, /(^|\/)\.DS_Store$/, /\.alta\.tar$/];
/** A packed path: relative, posix, no "..", no empty segment, at most 100 bytes (plain ustar name field). */
export const SAFE_PATH = /^(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._@+-]+(\/[A-Za-z0-9._@+-]+)*$/;

// sha256 (FIPS 180-4), synchronous and pure: core/platform/sha256.ts.
import { sha256 as digest } from "../../../core/platform/sha256";
/** The sha256 of bytes (or of a string, as UTF-8), in lower-case hex. */
export function sha256(input: Uint8Array | string): string {
  return digest(input);
}

// ---------------------------------------------------------------- tar (ustar), deterministic

const enc = new TextEncoder();
function header(path: string, size: number): Uint8Array {
  const b = new Uint8Array(512);
  const put = (s: string, at: number, len: number) => b.set(enc.encode(s).subarray(0, len), at);
  const oct = (n: number, len: number) => n.toString(8).padStart(len - 1, "0") + "\0";
  put(path, 0, 100);
  put(oct(0o644, 8), 100, 8);
  put(oct(0, 8), 108, 8);           // uid
  put(oct(0, 8), 116, 8);           // gid
  put(oct(size, 12), 124, 12);
  put(oct(0, 12), 136, 12);         // mtime: 0, always
  put("        ", 148, 8);          // checksum placeholder
  put("0", 156, 1);                 // regular file
  put("ustar\0" + "00", 257, 8);
  let sum = 0;
  for (const x of b) sum += x;
  put(sum.toString(8).padStart(6, "0") + "\0 ", 148, 8);
  return b;
}

/** Problems of a list of files to pack (empty = it can be packed). */
export function checkPackFiles(files: PackFile[]): string[] {
  const p: string[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    if (!SAFE_PATH.test(f.path) || enc.encode(f.path).length > 100) p.push(`${f.path}: path must be relative, plain and at most 100 bytes`);
    if (seen.has(f.path)) p.push(`${f.path}: listed twice`);
    seen.add(f.path);
  }
  if (!files.length) p.push("nothing to pack");
  return p;
}

const byPath = (a: PackFile, b: PackFile) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
export const excluded = (path: string) => PACK_EXCLUDE.some(re => re.test(path));

/** The tree digest (alta.tree/1) of files. */
export function treeDigest(files: PackFile[]): string {
  return sha256([...files].sort(byPath).map(f => `${sha256(f.bytes)} ${f.bytes.length} ${f.path}\n`).join(""));
}

/** Packs files into a deterministic tar, with both digests. Throws on a bad path (see checkPackFiles). */
export function pack(input: PackFile[]): Packed {
  const files = input.filter(f => !excluded(f.path)).sort(byPath);
  const problems = checkPackFiles(files);
  if (problems.length) throw new Error(problems.join("\n"));
  const blocks: Uint8Array[] = [];
  for (const f of files) {
    blocks.push(header(f.path, f.bytes.length), f.bytes);
    const pad = (512 - (f.bytes.length % 512)) % 512;
    if (pad) blocks.push(new Uint8Array(pad));
  }
  blocks.push(new Uint8Array(1024));
  const archive = new Uint8Array(blocks.reduce((n, b) => n + b.length, 0));
  let at = 0;
  for (const b of blocks) { archive.set(b, at); at += b.length; }
  return {
    archive, sha256: sha256(archive), tree: treeDigest(files),
    files: files.map(f => ({ path: f.path, size: f.bytes.length, sha256: sha256(f.bytes) })),
  };
}

/** Reads back the files of an archive made by `pack`. Throws on what is not one. */
export function unpack(archive: Uint8Array): PackFile[] {
  const out: PackFile[] = [];
  const dec = new TextDecoder();
  for (let at = 0; at + 512 <= archive.length;) {
    const h = archive.subarray(at, at + 512);
    if (h.every(x => x === 0)) break;
    const path = dec.decode(h.subarray(0, 100)).replace(/\0.*$/s, "");
    const size = parseInt(dec.decode(h.subarray(124, 136)).replace(/\0.*$/s, "").trim(), 8);
    if (!(size >= 0) || at + 512 + size > archive.length) throw new Error("not an archive of `alta package`: a file goes past its end");
    out.push({ path, bytes: archive.slice(at + 512, at + 512 + size) });
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}
