// The files of a chart folder and their digest (alta.tree/1), as `alta package` and the catalog compute them. Read only.

import { createHash } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const sha = b => createHash("sha256").update(b).digest("hex");
// The same as the SDK's PACK_EXCLUDE (packages/sdk/src/pack.ts): one digest for `alta package`, the catalog and here.
const EXCLUDE = [/^\.git(\/|$)/, /(^|\/)node_modules(\/|$)/, /(^|\/)\.DS_Store$/, /\.alta\.tar$/];

/** The files of a chart folder: path → bytes (links left out), sorted. */
export function tree(dir) {
  const out = [];
  let top = dir;
  try { top = realpathSync(dir); } catch { /* unresolvable: the folder as given */ }
  const walk = d => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name), rel = relative(dir, p).split(sep).join("/");
      if (EXCLUDE.some(re => re.test(rel))) continue;
      const st = lstatSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) out.push({ path: rel, bytes: readFileSync(p), mode: st.mode & 0o755 });
      else if (st.isSymbolicLink()) {
        // A link to a file of the same chart folder is that file (as `alta lint` reads it, and the copy holds it as a
        // plain file); a link that leaves the folder is never followed.
        let to = null;
        try { to = realpathSync(p); } catch { /* a broken link: kept with no content below */ }
        if (to && to.startsWith(top + sep) && statSync(to).isFile()) out.push({ path: rel, bytes: readFileSync(to), mode: statSync(to).mode & 0o755 });
        else out.push({ path: rel, bytes: null });
      }
    }
  };
  walk(dir);
  return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** The digest of a chart tree (alta.tree/1: the same as `alta package` and the catalog's `sha256`). */
export function digest(dir) {
  return sha(tree(dir).filter(f => f.bytes).map(f => `${sha(f.bytes)} ${f.bytes.length} ${f.path}\n`).join(""));
}
