// The threads of this server (RFC 0023): the relay of relay.mjs with what this machine gives it: the instances of a
// space read from the release records, the runtime's verbs `send` and `locate`, the machine's events, the capability
// `ask`. `threadsFor(home)` is the relay of one home folder (Alta's MCP server gives the home in each call's ctx); the
// relay of this server's own home is `threads`.
//
// The `thread.result` document (RFC 0021 §2) is written through `writeDocument`, given by the knowledge of a space
// when it is served (`setDocumentWriter`); until then a thread done adds no document.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DEMO } from "../lib/args.mjs";
import { CAPS } from "../lib/caps.mjs";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { CHART_ID } from "../lib/charts.mjs";
import { DEFAULT_SPACE } from "../spaces/paths.mjs";
import { createThreads } from "./relay.mjs";
import * as R from "../runtimes/index.mjs";
import { emit } from "../events/emit.mjs";

const SP = await core("spaces/spaces.ts");
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const isObj = x => !!x && typeof x === "object" && !Array.isArray(x);

/** The tools an agent of a chart allows, those it denies taken away. */
export function allowedTools(a) {
  const t = isObj(a?.permissions?.tools) ? a.permissions.tools : {};
  const deny = Array.isArray(t.deny) ? t.deny : [];
  return (Array.isArray(t.allow) ? t.allow : []).filter(x => typeof x === "string" && !deny.includes(x));
}

/**
 * The instance of a space a chart file makes: { chart, title, runtime, agents: [{ id, name, role?, threads?, tools }] }
 * (the shape relay.mjs reads). The role of an agent is the one its chart gives it (`space.roles`).
 */
export function instanceOf(chart, runtime = null) {
  const roleOf = Object.fromEntries(Object.entries(SP.chartRoles(chart)).map(([role, agent]) => [agent, role]));
  return {
    chart: chart.id, title: chart.title, runtime,
    agents: (Array.isArray(chart.agents) ? chart.agents : []).filter(a => isObj(a) && typeof a.id === "string").map(a => ({
      id: a.id, name: a.name, ...(roleOf[a.id] ? { role: roleOf[a.id] } : {}), ...(isObj(a.threads) ? { threads: a.threads } : {}), tools: allowedTools(a),
    })),
  };
}

/**
 * The instances installed in a space, from the release records of `home`: each release of a chart of space scope
 * whose `space` is this one (a release without `space` is of the space `default`).
 */
export function releaseInstances(home, boundRuntime = () => null) {
  return space => {
    const dir = join(home, ".local/state/alta/charts");
    let ids = [];
    try { ids = readdirSync(dir).filter(id => CHART_ID.test(id)); } catch { return []; }
    const out = [];
    for (const id of ids) {
      const r = readJson(join(dir, id, "release.json"));
      if (!r || r.chart !== id || (r.space ?? DEFAULT_SPACE) !== space) continue;
      const folder = [r.kept, r.folder].find(f => typeof f === "string" && existsSync(join(f, "chart.json")));
      const chart = folder ? readJson(join(folder, "chart.json")) : null;
      if (chart?.id !== id || SP.chartScope(chart) !== "space") continue;
      out.push(instanceOf(chart, boundRuntime(id)));
    }
    return out;
  };
}

/**
 * What the consent of a chart's threads knows of the space it installs in (core/charts/plan.ts, option `threads`):
 * the agents of the other instances of the space now, and their charts' titles.
 */
export function consentPeers(space, chartId, home = HOME) {
  const instances = releaseInstances(home)(space).filter(i => i.chart !== chartId);
  return {
    peers: instances.flatMap(i => i.agents.map(a => ({ chart: i.chart, agent: a.id, ...(a.role ? { role: a.role } : {}), ...(a.name ? { name: a.name } : {}), ...(a.threads ? { threads: a.threads } : {}) }))),
    chartTitles: Object.fromEntries(instances.filter(i => i.title).map(i => [i.chart, i.title])),
  };
}

let writeDocument = null;
/** The knowledge of a space gives the writer of its documents here (RFC 0021): `(space, doc) => { id }`. */
export const setDocumentWriter = fn => { writeDocument = typeof fn === "function" ? fn : null; };

const relays = new Map();
/** The relay of one home folder, made once. */
export function threadsFor(home = HOME) {
  if (relays.has(home)) return relays.get(home);
  const relay = createThreads({
    home, caps: CAPS, demo: DEMO,
    instancesOf: releaseInstances(home, id => R.boundRuntime(id)),
    send: async ({ runtime, ...input }, { signal }) => R.call(runtime ?? R.machineRuntime(), "send", input, "apply", { signal }),
    locate: ({ runtime, agent }) => R.locate(runtime ?? R.machineRuntime(), agent),
    // A demo says no event, like a mission: nothing of a demo reaches the machine's journal.
    emit: (name, data, { space }) => { if (!DEMO) try { emit(name, data, { source: "threads", space }); } catch {} },
    writeDocument: (space, doc) => (writeDocument ? writeDocument(space, doc) : null),
  });
  relays.set(home, relay);
  return relay;
}

export const threads = threadsFor(HOME);
