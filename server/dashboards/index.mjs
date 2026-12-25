// The machine's dashboards (server/dashboards/store.mjs), over the real agents, working folders and projects of this
// server; with `--demo`, the example space's three dashboards (content/demo/dashboards.demo.json and the folder beside
// it), and nothing of the machine is read.

import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEMO } from "../lib/args.mjs";
import { core } from "../lib/core.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { createDashboards } from "./store.mjs";

const D = await core("dashboards/dashboard.ts");
const SECRET = randomBytes(32).toString("base64url");
export const DEMO_DASHBOARDS = join(ROOT, "content/demo/dashboards.demo.json");
export const DEMO_DASHBOARDS_DIR = join(ROOT, "content/demo/dashboards");

/**
 * The demo's dashboards: the index names each one's place (an agent of the example space, or one of its projects) and
 * how long ago it was written; its title is its manifest's, its page the file beside it.
 */
export function demoDashboards({ file = DEMO_DASHBOARDS, dir = DEMO_DASHBOARDS_DIR, secret = SECRET, now = () => Date.now() } = {}) {
  let index;
  try { index = JSON.parse(readFileSync(file, "utf8")); } catch { index = { space: "", dashboards: [] }; }
  const agents = (index.dashboards ?? []).map(d => d.agent).filter(Boolean).map(a => ({ name: `${a.chart}--${a.agent}`, ...a }));
  const projects = (index.dashboards ?? []).map(d => d.project).filter(Boolean);
  // Every example sits in one folder: an agent's or a project's "working folder" is that folder's parent.
  const store = createDashboards({ secret, agentsOf: s => (s === index.space ? agents : []), workOf: () => join(dir, ".."), projectsOf: s => (s === index.space ? projects.map(p => ({ ...p, path: join(dir, "..") })) : []) });
  const rowOf = d => {
    let manifest;
    try { manifest = JSON.parse(readFileSync(join(dir, `${d.name}.json`), "utf8")); } catch { return null; }
    if (D.checkDashboard(manifest).length) return null;
    const id = D.dashboardId(d.project ? { project: d.project.id, name: d.name } : { chart: d.agent.chart, agent: d.agent.agent, name: d.name });
    let bytes;
    try { bytes = readFileSync(join(dir, `${d.name}.html`)).length; } catch { return null; }
    return { id, space: index.space, title: manifest.title, ...(d.agent ? { agent: d.agent } : {}), ...(d.project ? { project: d.project } : {}),
      updatedAt: new Date(now() - (d.minutesAgo ?? 0) * 60000).toISOString(), bytes, frame: store.frameOf(index.space, id) };
  };
  return {
    list: space => ({ dashboards: space === index.space ? (index.dashboards ?? []).map(rowOf).filter(Boolean) : [] }),
    page: (space, id, key) => (space === index.space && (index.dashboards ?? []).some(d => rowOf(d)?.id === id) ? store.page(space, id, key) : null),
  };
}

async function real() {
  const { sessions } = await import("../sessions/index.mjs");
  const R = await import("../runtimes/index.mjs");
  const { readSpaces } = await import("../spaces/store.mjs");
  const { spaceHome } = await import("../spaces/paths.mjs");
  return createDashboards({
    secret: SECRET,
    agentsOf: space => sessions.agents(space),
    workOf: name => { const rt = R.machineRuntime(); return rt ? R.locate(rt, name)?.work ?? null : null; },
    instanceOf: (space, chart) => join(spaceHome(space, HOME), "charts", chart),
    projectsOf: space => (readSpaces(HOME)?.spaces.find(s => s.id === space)?.projects ?? []).filter(p => typeof p?.path === "string"),
  });
}

let store;
/** The dashboards of this server: the demo's with `--demo`, else the machine's. Nothing is read until a route asks. */
export const dashboards = async () => (store ??= DEMO ? demoDashboards() : await real());
