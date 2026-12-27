// The files of an Agent Plugin's folder, as core/plugins/plugin.ts reads them (docs/standards/alta-plugin-0.1.md §2). Read only,
// nothing is run. A link that stays in the folder is what it points at; one that leaves it is named, never followed.

import { closeSync, lstatSync, openSync, readdirSync, readFileSync, readSync, realpathSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { core } from "./core.mjs";

const { HEAD_BYTES, isTaken, MAX_PLUGIN_BYTES, MAX_PLUGIN_FILES, MAX_PLUGIN_PATHS, readPlugin, runs } = await core("plugins/plugin.ts");

const SKIP = new Set([".git", "node_modules", ".DS_Store"]);
const MAX_TEXT = 1024 * 1024;

/** The first bytes of a file: a skill's file is judged on them, not on its name alone. */
export function headOf(path) {
  const fd = openSync(path, "r");
  try { const b = Buffer.alloc(HEAD_BYTES); return b.subarray(0, readSync(fd, b, 0, HEAD_BYTES, 0)); } finally { closeSync(fd); }
}

/**
 * Every path of the folder (`PluginEntry`), sorted; only the files Alta takes are opened. Stops just after the format's
 * limits: the reader then refuses the plugin.
 */
export function pluginEntries(dir) {
  const root = realpathSync(dir);
  const out = [];
  let files = 0, bytes = 0;
  // `above`: the real folders this one is in, so that a link to one of them does not turn forever.
  const walk = (d, rel, above) => {
    let names;
    // A folder that cannot be read costs its own skill only.
    try { names = readdirSync(d).sort(); } catch (e) { if (!rel) throw e; out.push({ path: `${rel}/`, kind: "other", bytes: 0 }); return; }
    for (const name of names) {
      if (files > MAX_PLUGIN_FILES || out.length > MAX_PLUGIN_PATHS || bytes > MAX_PLUGIN_BYTES) return;
      const path = rel ? `${rel}/${name}` : name;
      // What git and npm keep beside a plugin is not its own; inside a skill, it is a file of the skill like any other.
      if (SKIP.has(name) && !path.startsWith("skills/")) continue;
      let real, st;
      try { real = realpathSync(join(d, name)); st = statSync(real); } catch { out.push({ path, kind: "outside", bytes: 0 }); continue; }
      if (real !== root && (!real.startsWith(root + sep) || (!path.startsWith("skills/") || lstatSync(join(d, name)).isSymbolicLink()) && relative(root, real).split(sep).some(x => SKIP.has(x)))) { out.push({ path, kind: "outside", bytes: 0 }); continue; }
      if (st.isDirectory()) {
        if (above.includes(real)) { out.push({ path, kind: "other", bytes: 0 }); continue; }
        out.push({ path, kind: "dir", bytes: 0 });
        walk(real, path, [...above, real]);
      } else if (st.isFile()) {
        const taken = isTaken(path);
        if (taken) { files += 1; bytes += st.size; }
        try {
          const buf = taken && st.size <= MAX_TEXT ? readFileSync(real) : undefined;
          out.push({ path, kind: "file", bytes: st.size, ...(buf && !buf.includes(0) ? { text: buf.toString("utf8") } : {}), ...(taken && runs(path, buf?.subarray(0, HEAD_BYTES) ?? headOf(real)) ? { runs: true } : {}) });
        } catch { out.push({ path, kind: "other", bytes: 0 }); }
      } else out.push({ path, kind: "other", bytes: 0 });
    }
  };
  walk(root, "", [root]);
  return out;
}

/** The plugin of a folder of this machine (`PluginRead`). */
export function readPluginFolder(dir) {
  if (!lstatSync(dir, { throwIfNoEntry: false })) return { ok: false, problems: [{ en: "The folder does not exist.", fr: "Le dossier n'existe pas." }] };
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) return { ok: false, problems: [{ en: "This is not a folder.", fr: "Ce n'est pas un dossier." }] };
  return readPlugin(pluginEntries(dir));
}
