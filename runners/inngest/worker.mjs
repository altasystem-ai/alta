#!/usr/bin/env node
// The Inngest worker of Alta flows (docs/standards/alta-flow-0.1.md §8.2): serves one Inngest function per flow folder
// given, on 127.0.0.1, for an Inngest server on the same machine (`inngest dev` while building, `inngest start` on a
// server or a Mac mini). Each flow is checked first, and its scripts must be approved (`alta-flow approve <folder>`).
//
//   node runners/inngest/worker.mjs <flow folder>...      (or ALTA_FLOWS=<folder>:<folder>)
//   env: ALTA_FLOW_WORKER_PORT (3939), ALTA_FLOW_AGENTS (runtime | claude), INNGEST_DEV=1 or INNGEST_BASE_URL +
//        INNGEST_SIGNING_KEY + INNGEST_EVENT_KEY for a self-hosted server started with `inngest start`.

import { Inngest } from "inngest";
import { serve } from "inngest/node";
import http from "node:http";
import { flowProblems } from "../../server/flows/local.mjs";
import { readFlowFolder } from "../../server/flows/store.mjs";
import { flowFunction } from "./function.mjs";

const folders = [...process.argv.slice(2), ...(process.env.ALTA_FLOWS ?? "").split(":")].filter(Boolean);
if (!folders.length) { console.error("give the folders of the flows to serve"); process.exit(2); }
const port = Number(process.env.ALTA_FLOW_WORKER_PORT ?? 3939);

const inngest = new Inngest({ id: "alta-flows" });
const functions = [];
for (const folder of folders) {
  const p = flowProblems(folder);
  if (p.length) { console.error(`${folder}:\n  ${p.join("\n  ")}`); process.exit(1); }
  const { flow } = readFlowFolder(folder);
  functions.push(flowFunction(inngest, flow, { agents: process.env.ALTA_FLOW_AGENTS }));
  console.log(`flow ${flow.id} ${flow.version}: ${flow.steps.length} steps`);
}

const handler = serve({ client: inngest, functions });
http.createServer((req, res) => (req.url?.startsWith("/api/inngest") ? handler(req, res) : (res.writeHead(404), res.end())))
  .listen(port, "127.0.0.1", () => console.log(`alta flows worker on http://127.0.0.1:${port}/api/inngest`));
