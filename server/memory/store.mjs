// The memory of a space, read in GBrain (alta-memory-0.2, RFC 0084). The chart that keeps it (one installed in the
// space whose chart.json declares `extensions["alta.os"].memory`) writes its pages in a source of the brain, and says
// which one in `memory/state.json`, in the folder of its instance, with what the brain does not hold. This file asks
// GBrain where that source's folder is, reads the Markdown GBrain keeps there, and gives the memory in parts. It
// writes nothing. Only a regular file reached through no link is read, within its size; a page is read again only
// when its file changed, so an answer costs the listing of the folder.
//
//   createMemory(deps)     the store over what the server lends it: tests give their own; index.mjs wires the real ones
//     index(space)         { state: "none", offers } | { state: "empty" | "ready" | "broken", chart, title, flows, … }
//     page(space, id)      one page whole, or null
//     source(space, id)    what a source of the memory says, or null
//     moments(space, a, b) the moments of the months a to b, or []
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";
import { core } from "../lib/core.mjs";

const M = await core("memory/memory.ts");
const B = await core("memory/brain.ts");
const { isSpaceId } = await core("spaces/space-id.ts");

/** The largest file read of a page, and how much of a source's: its words are not shown, only what it is. */
const PAGE_BYTES = 2 * 1024 * 1024, SOURCE_BYTES = 16 * 1024;
const MOST_FILES = M.MAX_MEMORY_PAGES + M.MAX_MEMORY_SOURCES;
/** How long the folder GBrain named is kept, and how long a memory just read answers the parts asked after it. */
const FOLDER_MS = 10 * 60_000, FRESH_MS = 3000;
const AT_ONCE = 32;

/** The Markdown files of a folder, by slug; what is hidden and what is a link are left out. */
async function files(root) {
  const out = [], dirs = [""];
  while (dirs.length && out.length < MOST_FILES) {
    const at = dirs.pop();
    for (const e of await readdir(join(root, at), { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      const rel = at ? `${at}/${e.name}` : e.name;
      if (e.isDirectory()) dirs.push(rel);
      else if (e.isFile() && e.name.endsWith(".md")) out.push(rel);
    }
  }
  return out.slice(0, MOST_FILES);
}

async function head(file, bytes) {
  const f = await open(file, "r");
  try { const b = Buffer.alloc(bytes), { bytesRead } = await f.read(b, 0, bytes, 0); return b.toString("utf8", 0, bytesRead); } finally { await f.close(); }
}

/**
 * @param {{
 *   chartsOf: (space: string) => { chart: string, title: unknown, memory: { import: string, follow?: string, ask?: string[] } }[],
 *   offersOf: (space: string) => { chart: string, title: unknown }[],
 *   instanceOf: (space: string, chart: string) => string,
 *   folderOf: (source: string) => Promise<string>,
 *   now?: () => number,
 * }} deps `chartsOf`: the installed charts of the space that keep a memory; `offersOf`: those of the catalog that would;
 * `folderOf`: the folder of a source of GBrain, refused with the reason when there is none.
 */
export function createMemory({ chartsOf, offersOf, instanceOf, folderOf, now = Date.now }) {
  const states = new Map(), folders = new Map(), brains = new Map();

  /** The state of an instance: `{ doc }`, `{ problems }` when it does not pass, or null when there is none. */
  function stateOf(dir) {
    const file = join(dir, M.MEMORY_FILE);
    let st;
    try {
      st = lstatSync(file);
      if (!st.isFile() || realpathSync(dirname(file)) !== join(realpathSync(dir), dirname(M.MEMORY_FILE))) return null;
    } catch { return null; }
    if (st.size > M.MAX_MEMORY_BYTES) return { problems: [`the state is larger than ${M.MAX_MEMORY_BYTES} bytes`] };
    const mark = `${st.ino} ${st.size} ${st.mtimeMs}`, was = states.get(file);
    if (was?.mark === mark) return was.got;
    let got;
    try { const doc = JSON.parse(readFileSync(file, "utf8")), problems = M.checkMemory(doc); got = problems.length ? { problems } : { doc }; }
    catch { got = { problems: ["memory: not JSON (memory.schema)"] }; }
    states.set(file, { mark, got });
    return got;
  }

  async function folder(source) {
    const was = folders.get(source);
    if (was && now() - was.at < FOLDER_MS) return was.dir;
    const dir = await folderOf(source);
    folders.set(source, { at: now(), dir });
    return dir;
  }

  /** The pages of a source of the brain, put together again only when a file came, went or changed. */
  async function look(source, brain) {
    const root = await realpath(await folder(source)), was = brain.kept ?? new Map(), kept = new Map();
    const all = await files(root);
    let changed = all.length !== was.size;
    const one = async rel => {
      const file = join(root, rel), slug = rel.slice(0, -3);
      try {
        const st = await lstat(file), mark = `${st.ino} ${st.size} ${st.mtimeMs}`, had = was.get(rel);
        if (!st.isFile()) return;
        if (had?.mark === mark) { kept.set(rel, had); return; }
        changed = true;
        kept.set(rel, { mark, read: B.brainPage(slug, await head(file, Math.min(st.size, slug.startsWith("sources/") ? SOURCE_BYTES : PAGE_BYTES))) });
      } catch { changed = true; /* gone since the folder was listed */ }
    };
    for (let i = 0; i < all.length; i += AT_ONCE) await Promise.all(all.slice(i, i + AT_ONCE).map(one));
    if (changed || !brain.pages) brain.pages = B.brainMemory([...kept.keys()].sort().map(k => kept.get(k).read));
    brain.kept = kept;
    return brain.pages;
  }
  /** One look at a time for a source; `fresh`: what was read a moment ago will do. */
  function pagesOf(source, fresh) {
    const brain = brains.get(source) ?? {};
    brains.set(source, brain);
    if (brain.going) return brain.going;
    if (fresh && brain.pages && now() - brain.at < FRESH_MS) return Promise.resolve(brain.pages);
    brain.going = look(source, brain).then(p => { brain.at = now(); return p; }).catch(e => { folders.delete(source); throw e; }).finally(() => { brain.going = undefined; });
    return brain.going;
  }

  const chartOf = space => (isSpaceId(space) ? chartsOf(space)[0] : undefined);
  const NONE = { sources: [], pages: [], links: [] };
  /** The memory of a space, or null when its chart wrote no state that passes. */
  async function memoryOf(space, fresh) {
    const at = chartOf(space), doc = at && stateOf(instanceOf(space, at.chart))?.doc;
    return doc ? { ...doc, ...(doc.source ? await pagesOf(doc.source, fresh) : NONE) } : null;
  }

  return {
    async index(space) {
      const at = chartOf(space);
      if (!at) return { state: "none", offers: isSpaceId(space) ? offersOf(space) : [] };
      const head = { chart: at.chart, title: at.title, flows: at.memory }, problems = stateOf(instanceOf(space, at.chart))?.problems;
      if (problems) return { state: "broken", ...head, problems: problems.slice(0, 5) };
      let m;
      try { m = await memoryOf(space); } catch (e) { return { state: "broken", ...head, problems: [`gbrain: ${e instanceof Error ? e.message : e}`.slice(0, 300)] }; }
      return { state: m?.pages.length ? "ready" : "empty", ...head, ...(m ? M.memoryIndex(m) : {}) };
    },
    async page(space, id) { const m = await memoryOf(space, true).catch(() => null); return (m && M.memoryPage(m, id)) ?? null; },
    async source(space, id) {
      const m = await memoryOf(space, true).catch(() => null), s = m?.sources.find(x => x.id === id && x.text);
      if (!s) return null;
      // Only a file the last look found: its name is never taken from what was asked.
      const rel = `${s.id}.md`, root = await realpath(await folder(m.source));
      if (!brains.get(m.source)?.kept?.has(rel) || !(await lstat(join(root, rel)).catch(() => null))?.isFile()) return null;
      const raw = await head(join(root, rel), PAGE_BYTES + 1), cut = Buffer.byteLength(raw) > PAGE_BYTES;
      return { id: s.id, kind: s.kind, title: s.title, says: B.brainSourceSays(raw), ...(cut ? { cut: true } : {}) };
    },
    async moments(space, from, to) { const m = await memoryOf(space, true).catch(() => null); return m ? M.memoryMoments(m, from, to) : []; },
  };
}

/** The folder of a source of GBrain, from what `gbrain sources list --json` prints. */
export function folderIn(out, source) {
  let list;
  try { list = JSON.parse(out).sources; } catch { throw new Error("did not list its sources"); }
  const s = Array.isArray(list) ? list.find(x => x?.id === source) : undefined;
  if (!s) throw new Error(`has no source ${source}`);
  if (s.archived === true) throw new Error(`the source ${source} is archived; gbrain sources restore ${source} takes it back`);
  if (typeof s.local_path !== "string" || !isAbsolute(s.local_path)) throw new Error(`the source ${source} has no folder`);
  return s.local_path;
}
