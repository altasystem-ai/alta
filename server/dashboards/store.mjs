// The dashboards agents made (alta-dashboard-0.1, RFC 0043): two files side by side, `<name>.html` and `<name>.json`,
// in the folder `dashboards/` of an agent's working folder, of a project's folder, or of a chart instance's own folder
// (where the scripts of its flows write). This file lists the dashboards of
// a space and reads one page; it writes nothing and runs nothing. A file is read only when it is a regular file of
// that folder, reached through no link, within the size limits, and its manifest passes `checkDashboard`.
//
//   createDashboards(deps)   the store over what the server lends it: tests give their own; index.mjs wires the real ones
//     list(space)            { dashboards: DashboardRow[] }, the newest first
//     page(space, id, key)   the bytes of one page for a frame, or null: `key` is the one `list` wrote in `frame`
//
// A frame cannot send the server's token, and the page it shows must never hold it: `frame` is a path that carries a
// key made from the dashboard's own id (an HMAC under a secret of this server's run). The key opens that one page and
// nothing else, and is worth nothing after the server stops.

import { createHmac, timingSafeEqual } from "node:crypto";
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";

const D = await core("dashboards/dashboard.ts");
const { isSpaceId } = await core("spaces/space-id.ts");

/** The path a frame reads a dashboard's page at. */
export const FRAME_PATH = /^\/dashboards\/([a-z][a-z0-9-]{1,31})\/([a-z0-9~-]{1,200})\/([A-Za-z0-9_-]{43})$/;

/** A folder `dashboards/` of `base` as the disk has it: a real folder directly under it, or null. */
function folderOf(base) {
  if (typeof base !== "string" || !base) return null;
  try {
    const dir = join(base, D.DASHBOARDS_DIR);
    const st = lstatSync(dir);
    if (!st.isDirectory() || st.isSymbolicLink()) return null;
    return realpathSync(dir) === join(realpathSync(base), D.DASHBOARDS_DIR) ? dir : null;
  } catch { return null; }
}
/** A regular file of `dir`, reached through no link, of `max` bytes at most: its stat, or null. */
function fileOf(dir, name, max) {
  try {
    const st = lstatSync(join(dir, name));
    return st.isFile() && st.size > 0 && st.size <= max ? st : null;
  } catch { return null; }
}
/** One dashboard of a folder: its manifest and its page's facts, or null when either file is not what the standard says. */
function entryOf(dir, name) {
  if (!D.DASHBOARD_NAME.test(name)) return null;
  const page = fileOf(dir, `${name}.html`, D.MAX_DASHBOARD_BYTES);
  if (!page || !fileOf(dir, `${name}.json`, D.MAX_MANIFEST_BYTES)) return null;
  let manifest;
  try { manifest = JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8")); } catch { return null; }
  if (D.checkDashboard(manifest).length) return null;
  return { manifest, bytes: page.size, at: manifest.updatedAt ? new Date(manifest.updatedAt).toISOString() : page.mtime.toISOString(), file: join(dir, `${name}.html`) };
}
/** The names of the dashboards a folder may hold: `<name>.html` files, by name, MAX_DASHBOARDS at most. */
function namesOf(dir) {
  try { return readdirSync(dir).filter(f => f.endsWith(".html")).map(f => f.slice(0, -5)).filter(n => D.DASHBOARD_NAME.test(n)).sort().slice(0, D.MAX_DASHBOARDS); } catch { return []; }
}

/**
 * @param {{
 *   secret: string,
 *   agentsOf: (space: string) => { name: string, chart: string, agent: string, title: unknown }[],
 *   workOf: (name: string) => string | null | undefined,
 *   projectsOf: (space: string) => { id: string, title: string, path: string }[],
 *   instanceOf?: (space: string, chart: string) => string | null | undefined,
 * }} deps
 */
export function createDashboards({ secret, agentsOf, workOf, projectsOf, instanceOf = () => null }) {
  const keyOf = (space, id) => createHmac("sha256", secret).update(`dashboard\n${space}\n${id}`).digest("base64url");
  const frameOf = (space, id) => `/dashboards/${space}/${id}/${keyOf(space, id)}`;

  /** The folder a place names in a space, and the agent or project it belongs to; null when the space has none such. */
  function placeIn(space, at) {
    if ("project" in at) {
      const p = projectsOf(space).find(x => x.id === at.project);
      return p ? { dir: folderOf(p.path), project: { id: p.id, title: p.title } } : null;
    }
    if ("instance" in at) {
      // An instance counts when the chart has an agent in the space: the folder of a chart that is not there is not read.
      return agentsOf(space).some(x => x.chart === at.instance) ? { dir: folderOf(instanceOf(space, at.instance)), instance: at.instance } : null;
    }
    const a = agentsOf(space).find(x => x.chart === at.chart && x.agent === at.agent);
    return a ? { dir: folderOf(workOf(a.name)), agent: { chart: a.chart, agent: a.agent, title: a.title } } : null;
  }

  function list(space) {
    if (!isSpaceId(space)) return { dashboards: [] };
    const agents = agentsOf(space);
    const out = [];
    const add = (place, where) => {
      const at = placeIn(space, place);
      if (!at?.dir) return;
      for (const name of namesOf(at.dir)) {
        const e = entryOf(at.dir, name);
        if (!e) continue;
        const id = D.dashboardId({ ...place, name });
        // In a project's folder the manifest says who made it; it counts only when that is an agent of the space.
        // In an instance's folder likewise, and only an agent of that chart.
        const said = where !== "agent" && e.manifest.agent ? agents.find(a => `${a.chart}/${a.agent}` === e.manifest.agent && (where === "project" || a.chart === place.instance)) : null;
        const agent = at.agent ?? (said ? { chart: said.chart, agent: said.agent, title: said.title } : undefined);
        out.push({ id, space, title: e.manifest.title, ...(agent ? { agent } : {}), ...(at.project ? { project: at.project } : {}), updatedAt: e.at, bytes: e.bytes, frame: frameOf(space, id) });
      }
    };
    for (const a of agents) add({ chart: a.chart, agent: a.agent }, "agent");
    for (const chart of [...new Set(agents.map(a => a.chart))]) add({ instance: chart }, "instance");
    for (const p of projectsOf(space)) add({ project: p.id }, "project");
    out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : a.id < b.id ? -1 : 1));
    return { dashboards: out };
  }

  function page(space, id, key) {
    if (!isSpaceId(space) || typeof key !== "string") return null;
    const place = D.placeOf(id);
    if (!place) return null;
    const want = Buffer.from(keyOf(space, id)), got = Buffer.from(key);
    if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
    const at = placeIn(space, place);
    const e = at?.dir ? entryOf(at.dir, place.name) : null;
    if (!e) return null;
    try { const b = readFileSync(e.file); return b.length <= D.MAX_DASHBOARD_BYTES ? b : null; } catch { return null; }
  }

  return { list, page, frameOf };
}
