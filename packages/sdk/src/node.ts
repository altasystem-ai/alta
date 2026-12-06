// @altasystem/sdk/node: what needs Node's file system. Reads a folder into files and packs it (see pack.ts).
import { lstatSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { excluded, pack, type PackFile, type Packed } from "./pack";

/** Every file under `dir`, with posix paths relative to it, without what `pack` leaves out. */
export function readTree(dir: string): PackFile[] {
  const out: PackFile[] = [];
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const rel = relative(dir, p).split(sep).join("/");
      if (excluded(rel)) continue;
      const st = statSync(p, { throwIfNoEntry: false });
      if (!st) continue;
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) out.push({ path: rel, bytes: new Uint8Array(readFileSync(p)) });
    }
  };
  walk(dir);
  return out;
}

const TEXT_EXT = /\.(md|json|txt|toml|ya?ml|sh|py|js|mjs|ts)$/i;
/**
 * The files of a chart folder as `checkChart` takes them (core/charts/chart.ts): size, the text of text files, and
 * whether a link leaves the folder. The chart itself is never run.
 */
export function readChartFolder(dir: string): Record<string, { size: number; text?: string; escapes?: boolean }> {
  const out: Record<string, { size: number; text?: string; escapes?: boolean }> = {};
  const root = realpathSync(dir);
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const rel = relative(dir, p).split(sep).join("/");
      if (excluded(rel)) continue;
      const ls = lstatSync(p, { throwIfNoEntry: false });
      if (!ls) continue;
      let escapes = false;
      if (ls.isSymbolicLink()) {
        let target = "";
        try { target = realpathSync(p); } catch { escapes = true; }
        if (target && !(target === root || target.startsWith(root + sep))) escapes = true;
      }
      const st = statSync(p, { throwIfNoEntry: false });
      if (!st) { out[rel] = { size: 0, escapes: true }; continue; }
      if (st.isDirectory()) { if (!escapes) walk(p); else out[rel] = { size: 0, escapes }; }
      else if (st.isFile()) out[rel] = { size: st.size, ...(TEXT_EXT.test(name) && st.size <= 1024 * 1024 ? { text: readFileSync(p, "utf8") } : {}), ...(escapes ? { escapes } : {}) };
    }
  };
  walk(dir);
  return out;
}

/** Packs a folder: deterministic archive, its sha256 and the tree digest (alta.tree/1). */
export function packDir(dir: string): Packed {
  return pack(readTree(dir));
}
