// The worker follows an update of Alta. The app refreshes the copy of Alta OS this worker runs from
// (server/lib/alta-os.mjs), under a process that keeps the code it loaded: a file it loads later then no longer agrees
// with those it holds. So once the copy holds other files, the worker ends between two steps, and the service that
// keeps it running (modules/flows-inngest) starts it again on the new code. A checkout has no marker: nothing to follow.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** The fingerprint of the files of the copy at `root`: null while it is being refreshed, undefined with no marker. */
export function copyFiles(root = ROOT) {
  try { return JSON.parse(readFileSync(join(root, ".alta-copy.json"), "utf8")).files ?? null; } catch { return undefined; }
}

/**
 * `began()` at each request that runs a step, its answer called once at the end of that request; `look()` now and then.
 * `leave` is called once: the copy holds other files than at the start, whole, and no step runs.
 * @param {{ leave: () => void, files?: () => string | null | undefined }} o
 */
export function followUpdate({ leave, files = copyFiles }) {
  const first = files();
  let going = 0, left = false;
  const look = () => {
    if (left || going) return;
    const now = files();
    if (!now || now === first) return;
    left = true;
    leave();
  };
  return {
    look,
    began() {
      going++;
      let over = false;
      return () => { if (over) return; over = true; going--; look(); };
    },
  };
}
