#!/usr/bin/env node
// The Inngest worker of Alta flows (docs/standards/alta-flow-0.1.md §8.2): serves one Inngest function per flow, on
// 127.0.0.1, for an Inngest server on the same machine (`inngest dev` while building, `inngest start` on a server or
// a Mac mini).
//
//   node runners/inngest/worker.mjs                       the flows of this machine (`alta-flow add`), followed: a
//                                                         flow added, changed, approved or removed is served or
//                                                         dropped within a few seconds, without a restart
//   node runners/inngest/worker.mjs <flow folder>...      these folders only (or ALTA_FLOWS=<folder>:<folder>); each
//                                                         must be valid and approved, or the worker does not start
//   env: ALTA_FLOW_WORKER_PORT (3939), ALTA_FLOW_AGENTS (runtime | claude), ALTA_FLOW_WORKER_WATCH (seconds, 5),
//        ALTA_FLOW_SCORES=0 (no score written for a verdict), ALTA_FLOW_WORKER_HEAL (seconds, 60, 0 never: how often a run
//        that Inngest lost is looked for and taken up again),
//        INNGEST_DEV=1, or INNGEST_BASE_URL + INNGEST_SIGNING_KEY + INNGEST_EVENT_KEY for `inngest start`. Where the
//        module flows-inngest is installed, the three come from <flows home>/inngest.env when the environment has none.
//
// An update of Alta refreshes the code this worker runs from: it ends between two steps and its service starts it again
// (update.mjs).
//
// GET /health answers { worker: "alta-flows", flows: [ids], versions: { id: version } }: the flows Inngest was told of (a check reads it, and a
// start waits for its flow there, server/flows/inngest.mjs `notServed`).
// A flow of the machine that is not valid, or whose scripts are not approved as they are now, is not served (a line
// says why): Inngest starts nothing for an event no function answers, so a run of it is refused until it is served.

import { Inngest, NonRetriableError } from "inngest";
import { serve } from "inngest/node";
import http from "node:http";
import { flowProblems } from "../../server/flows/local.mjs";
import { INNGEST_ENV_KEYS, inngestEnvFile } from "../../server/flows/inngest.mjs";
import { listLibrary, readFlowFolder } from "../../server/flows/store.mjs";
import { flush } from "../../server/events/emit.mjs";
import { healRuns } from "../../server/flows/heal.mjs";
import { flowFunctions } from "./function.mjs";
import { registry, servable } from "./serving.mjs";
import { followUpdate } from "./update.mjs";

// The SDK reads its settings from the environment: give it the module's when the environment has none.
if (!process.env.INNGEST_DEV) for (const k of INNGEST_ENV_KEYS) if (!process.env[k] && inngestEnvFile()[k]) process.env[k] = inngestEnvFile()[k];

const folders = [...process.argv.slice(2), ...(process.env.ALTA_FLOWS ?? "").split(":")].filter(Boolean);
const port = Number(process.env.ALTA_FLOW_WORKER_PORT ?? 3939);
const watchMs = Math.max(1, Number(process.env.ALTA_FLOW_WORKER_WATCH ?? 5)) * 1000;
const agents = process.env.ALTA_FLOW_AGENTS;
// Scores are a beta of the SDK: with them a verdict is also a score on the Inngest run (score.mjs); without, nothing changes.
let middleware = [];
if (process.env.ALTA_FLOW_SCORES !== "0") try { middleware = [(await import("inngest/experimental")).scoreMiddleware()]; } catch { middleware = []; }
const inngest = new Inngest({ id: "alta-flows", middleware });
const say = s => console.log(`${new Date().toISOString()} ${s}`);
// An update of Alta changed the code this worker loaded: it ends between two steps, its service starts it again.
const update = folders.length ? null : followUpdate({ leave: () => { say("Alta was updated: starting again on its new code"); process.exit(0); } });

let handler = null;
let mark = null;
// What the Inngest server was told of: what is served once a sync went through (or at once where nothing is synced from here).
const registered = registry();
// The version of each flow served (GET /health).
const versions = {};
// Where each flow given on the command line is (the flows of this machine are found by their id).
const given = new Map();
function build(flows) {
  registered.serve(flows.map(f => f.key ?? f.id));
  const folderOf = given.size ? id => given.get(id) ?? null : undefined;
  handler = flows.length ? serve({ client: inngest, functions: flows.flatMap(f => flowFunctions(inngest, f, { agents, failed: msg => new NonRetriableError(msg), folderOf })) }) : null;
}
/** Asks the worker's own endpoint to register with the Inngest server (what a deploy does): a PUT, as the SDK documents. */
async function sync() {
  if (!handler) return;
  const now = registered.ticket();
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/inngest`, { method: "PUT", signal: AbortSignal.timeout(10_000) });
    if (r.ok) registered.told(now);
    else say(`sync refused: ${r.status} ${(await r.text()).slice(0, 200)}`);
  } catch (e) { say(`sync failed: ${e.message}`); }
}

if (folders.length) {
  const flows = [];
  for (const folder of folders) {
    const p = flowProblems(folder);
    if (p.length) { console.error(`${folder}:\n  ${p.join("\n  ")}`); process.exit(1); }
    const { flow } = readFlowFolder(folder);
    flows.push(flow);
    given.set(flow.id, folder);
    versions[flow.id] = flow.version;
    say(`flow ${flow.id} ${flow.version}: ${flow.steps.length} steps`);
  }
  build(flows);
  registered.told(registered.ticket());
} else {
  // The version each flow of the machine has now: a new one is said in the log as soon as it is added (its runs take it
  // at their next step, `retry --flow` for a run going on), even when nothing Inngest knows of changed.
  let seen = "";
  const follow = async first => {
    const now = servable(listLibrary());
    const named = now.flows.map(f => `${f.key ?? f.id} ${versions[f.key ?? f.id] = f.version}`).join(", ");
    if (named !== seen && mark !== null && now.mark === mark) say(`served: ${named}`);
    seen = named;
    if (now.mark === mark) return;
    mark = now.mark;
    build(now.flows);
    say(`serving ${now.flows.length} flow(s) of this machine${now.flows.length ? `: ${named}` : ""}`);
    for (const s of now.skipped) say(`not served: ${s.id}: ${s.why}`);
    // Until Inngest knows of the change, a flow that just came is not said to be served; one that left is gone at once.
    if (process.env.INNGEST_DEV) registered.told(registered.ticket());
    else if (!first) await sync();
  };
  await follow(true);
  // A sync that did not go through (Inngest started after the worker, or was restarting) is tried again at each look:
  // the worker never stays unknown to Inngest because of the order two services started in.
  // A flow that changed and kept its id counts too.
  setInterval(() => follow(false).then(() => (registered.pending() ? sync() : undefined)).catch(e => say(`follow failed: ${e.message}`)), watchMs).unref?.();
}

if (update) setInterval(update.look, watchMs).unref?.();

// The events Inngest has not taken yet (it was down, or a command ended before its send): given at each look.
setInterval(() => { flush().catch(() => {}); }, watchMs).unref?.();

// A run whose Inngest function gave up while this worker was away is taken up again (server/flows/heal.mjs): at start,
// then every ALTA_FLOW_WORKER_HEAL seconds (60, from 5 to a day; 0 never).
const healSeconds = Number(process.env.ALTA_FLOW_WORKER_HEAL ?? 60);
const healMs = healSeconds === 0 ? 0 : Math.min(86_400, Math.max(5, Number.isFinite(healSeconds) ? healSeconds : 60)) * 1000;
let healing = false;
const heal = async () => {
  if (healing || !registered.ids().length) return;
  healing = true;
  try { for (const line of await healRuns({ served: registered.ids() })) say(line); } catch (e) { say(`heal failed: ${e.message}`); } finally { healing = false; }
};
if (healMs) {
  setInterval(() => { heal(); }, healMs).unref?.();
  setTimeout(() => { heal(); }, Math.min(healMs, 15_000)).unref?.();
}

http.createServer((req, res) => {
  // What a check reads: the worker is up and which flows it serves. Nothing else of the machine.
  if (req.method === "GET" && req.url === "/health") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ worker: "alta-flows", flows: registered.ids(), versions: Object.fromEntries(registered.ids().map(id => [id, versions[id]])) })); }
  if (!req.url?.startsWith("/api/inngest")) { res.writeHead(404); return res.end(); }
  if (!handler) { res.writeHead(503, { "content-type": "application/json" }); return res.end(JSON.stringify({ error: "no flow to serve yet" })); }
  if (update) res.once("close", update.began());
  return handler(req, res);
}).listen(port, "127.0.0.1", async () => {
  say(`alta flows worker on http://127.0.0.1:${port}/api/inngest`);
  if (!folders.length && !process.env.INNGEST_DEV) await sync();
});
