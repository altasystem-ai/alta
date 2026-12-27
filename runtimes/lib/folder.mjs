// Reads two folders of text the adapters copy from one to the other (a skill given to an agent). Reads only.

import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Does `to` hold every file of `from`, as it is there? Links and `.git` are left out, as in the copy; a file more in
 * `to` (what the agent or a script wrote beside) says nothing.
 * @param {string} from
 * @param {string} to
 */
export function holdsFolder(from, to) {
  try {
    for (const name of readdirSync(from)) {
      if (name === ".git") continue;
      const a = join(from, name), b = join(to, name), st = lstatSync(a);
      if (st.isDirectory()) { if (!holdsFolder(a, b)) return false; }
      else if (st.isFile() && !readFileSync(a).equals(readFileSync(b))) return false;
    }
    return lstatSync(to).isDirectory();
  } catch { return false; }
}
