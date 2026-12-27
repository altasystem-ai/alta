// The threads of this server (RFC 0023): the relay of relay.mjs with what this machine gives it: the instances of a
// space read from the release records, the runtime's verbs `send` and `locate`, the machine's events, the capability
// `ask`. `threadsFor(home)` is the relay of one home folder (Alta's MCP server gives the home in each call's ctx); the
// relay of this server's own home is `threads`.
//
// The `thread.result` document (RFC 0021 §2) is written through `writeDocument`, the knowledge store's
// `writeThreadResult(space, doc, { home })` (server/knowledge/store.mjs), given at the server's start
// (`setDocumentWriter`); without one a thread done adds no document.

import { DEMO } from "../lib/args.mjs";
import { CAPS } from "../lib/caps.mjs";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { instanceFile, instances, mainHolderOf } from "../lib/charts.mjs";
import { createThreads } from "./relay.mjs";
import * as R from "../runtimes/index.mjs";
import { emit } from "../events/emit.mjs";
import { holdBack } from "../activity/activity.mjs";

const SP = await core("spaces/spaces.ts");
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
export function instanceOf(chart, runtime = null, main = []) {
  const roleOf = Object.fromEntries(Object.entries(SP.chartRoles(chart)).map(([role, agent]) => [agent, role]));
  return {
    chart: chart.id, title: chart.title, runtime,
    // The agent its plugins go to is another's: it is not one of this instance.
    agents: (Array.isArray(chart.agents) ? chart.agents : []).filter(a => isObj(a) && typeof a.id === "string" && a.on === undefined).map(a => ({
      id: a.id, name: a.name, ...(roleOf[a.id] ? { role: roleOf[a.id] } : {}), ...(isObj(a.threads) ? { threads: a.threads } : {}), tools: allowedTools(a),
      // The machine's main agent (RFC 0032, the release's `main`): reached in the runtime as `main`.
      ...(Array.isArray(main) && main.includes(a.id) ? { as: SP.MAIN_AGENT } : {}),
    })),
  };
}

/**
 * The instances installed in a space, from the release records of `home` kept under that space (server/lib/charts.mjs
 * `instances`, `instanceFile`): each chart of space scope, its record not being removed.
 * @param {string} [home]
 * @param {(chart: string) => string | null} [boundRuntime]
 */
export function releaseInstances(home = HOME, boundRuntime = () => null) {
  return space => {
    if (!SP.isSpaceId(space)) return [];
    const out = [];
    for (const x of instances(home)) {
      if (x.scope !== space) continue;
      const f = instanceFile(x.id, x.scope, home);
      if (!f || f.record.removing || SP.chartScope(f.chart) !== "space") continue;
      out.push(instanceOf(f.chart, boundRuntime(x.id), f.record.main));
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
/** The knowledge of a space gives the writer of its documents here (RFC 0021): `(space, doc, { home }) => { ok, id }`. */
export const setDocumentWriter = fn => { writeDocument = typeof fn === "function" ? fn : null; };

const relays = new Map();
/** The relay of one home folder, made once. */
export function threadsFor(home = HOME) {
  if (relays.has(home)) return relays.get(home);
  const relay = createThreads({
    home, caps: CAPS, demo: DEMO,
    instancesOf: releaseInstances(home, id => R.boundRuntime(id)),
    mainRoles: space => Object.keys(SP.chartRoles(mainHolderOf(space, home) ?? {})),
    send: async ({ runtime, ...input }, { signal }) => R.call(runtime ?? R.machineRuntime(), "send", input, "apply", { signal }),
    locate: ({ runtime, agent }) => R.locate(runtime ?? R.machineRuntime(), agent),
    // A demo says no event, like a mission: nothing of a demo reaches the machine's journal.
    emit: (name, data, { space }) => { if (!DEMO) try { emit(name, data, { source: "threads", space }); } catch { /* an event never stops the thread */ } },
    writeDocument: (space, doc) => (writeDocument ? writeDocument(space, doc, { home }) : null),
    // The cap of messages of the day (alta-activity-0.1 §3): a demo moves nothing, so holds nothing.
    hold: (space, agent, thread) => (DEMO ? null : holdBack({ space, agent, via: "thread", thread, home })?.error.en ?? null),
  });
  relays.set(home, relay);
  return relay;
}

export const threads = threadsFor(HOME);
