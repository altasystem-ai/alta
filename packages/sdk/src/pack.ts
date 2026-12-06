// Packing a folder of content (alta.pack/1): a deterministic tar archive and the digest of the tree it holds.
// Pure: it takes the files in memory ({ path, bytes }); reading a folder is `packDir` in the node entry.
//
// Two digests, both sha256 in hex:
//   - tree (alta.tree/1): over the lines `<sha256 of the file> <size> <path>\n`, sorted by path (posix, bytewise).
//     It depends only on the files' paths and bytes, never on dates, owners or the archive format. It is the
//     `source.sha256` of a community chart (alta.chart/0.1), the one the import (lot S2) recomputes from the git commit.
//   - archive: the sha256 of the .tar bytes. Same files give the same archive, on any machine: fixed mode, owner,
//     dates (0) and order.

export interface PackFile { path: string; bytes: Uint8Array }
export interface Packed { archive: Uint8Array; sha256: string; tree: string; files: { path: string; size: number; sha256: string }[] }

export const TREE_SCHEMA = "alta.tree/1";
/** Never packed: version control, dependencies, system litter, and earlier archives. */
export const PACK_EXCLUDE = [/^\.git(\/|$)/, /(^|\/)node_modules(\/|$)/, /(^|\/)\.DS_Store$/, /\.alta\.tar$/];
/** A packed path: relative, posix, no "..", no empty segment, at most 100 bytes (plain ustar name field). */
export const SAFE_PATH = /^(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._@+-]+(\/[A-Za-z0-9._@+-]+)*$/;

// ---------------------------------------------------------------- sha256 (FIPS 180-4), synchronous and pure

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** The sha256 of bytes (or of a string, as UTF-8), in lower-case hex. */
export function sha256(input: Uint8Array | string): string {
  const data = typeof input === "string" ? new TextEncoder().encode(input) : input;
  const bitLen = data.length * 8;
  const padded = new Uint8Array(((data.length + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(padded.length - 4, bitLen >>> 0);
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  return Array.from(h, x => x.toString(16).padStart(8, "0")).join("");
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

/** Reads back the files of an archive made by `pack` (used by tests and by `alta dev` on an archive). */
export function unpack(archive: Uint8Array): PackFile[] {
  const out: PackFile[] = [];
  const dec = new TextDecoder();
  for (let at = 0; at + 512 <= archive.length;) {
    const h = archive.subarray(at, at + 512);
    if (h.every(x => x === 0)) break;
    const path = dec.decode(h.subarray(0, 100)).replace(/\0.*$/s, "");
    const size = parseInt(dec.decode(h.subarray(124, 136)).replace(/\0.*$/s, "").trim(), 8);
    out.push({ path, bytes: archive.slice(at + 512, at + 512 + size) });
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}
