#!/usr/bin/env node
// The tester's Inngest worker on the Mac mini: one function, `alta-tester/test-release`, started by the event
// `alta/tester.run` { candidate?: path of a .dmg or .app, flows?: [names], version?: string }. It plays the flows
// (lib.mjs) and sends `alta/tester.finished` { version, pass, report, flows: [{ flow, status, summary }] }.
// One run at a time (concurrency 1): two testers clicking the same screen would fail each other.
//
//   env: ALTA_TESTER_PORT (3949), INNGEST_DEV=1 or INNGEST_BASE_URL + INNGEST_SIGNING_KEY + INNGEST_EVENT_KEY; on a
//   machine with the flows engine installed, the three are read from ~/.local/state/alta/flows/inngest.env.

import { Inngest } from "inngest";
import { serve } from "inngest/node";
import http from "node:http";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { testRelease } from "./lib.mjs";

const KEYS = ["INNGEST_BASE_URL", "INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"];
if (!process.env.INNGEST_DEV) {
  try {
    for (const line of readFileSync(process.env.ALTA_TESTER_INNGEST_ENV ?? join(homedir(), ".local/state/alta/flows/inngest.env"), "utf8").split("\n")) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
      if (m && KEYS.includes(m[1]) && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch { /* no file: the environment, or `inngest dev` */ }
}
const port = Number(process.env.ALTA_TESTER_PORT ?? 3949);
const say = s => console.log(`${new Date().toISOString()} ${s}`);
const inngest = new Inngest({ id: "alta-tester" });

const testReleaseFn = inngest.createFunction(
  { id: "test-release", name: "Alta OS release tester (ChatGPT)", concurrency: { limit: 1 }, retries: 0, triggers: [{ event: "alta/tester.run" }] },
  async ({ event, step }) => {
    const { candidate, flows, version } = event.data ?? {};
    const report = await step.run("play-flows", async () => {
      say(`test of ${version ?? candidate ?? "the installed app"}: ${(flows ?? ["all"]).join(", ")}`);
      const r = await testRelease({ candidate, flows });
      say(`${r.pass ? "passed" : "NOT passed"}: ${r.dir}/report.md`);
      return { version: r.version, pass: r.pass, report: `${r.dir}/report.md`, flows: r.flows.map(f => ({ flow: f.flow, status: f.status, summary: f.summary, gesture: f.gesture, screenshots: f.proof.screenshots })) };
    });
    await step.sendEvent("finished", { name: "alta/tester.finished", data: report });
    return report;
  },
);

const handler = serve({ client: inngest, functions: [testReleaseFn] });
http.createServer((req, res) => {
  if (req.url === "/health") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ worker: "alta-tester", functions: ["test-release"] })); }
  return handler(req, res);
}).listen(port, "127.0.0.1", async () => {
  say(`alta-tester listens on 127.0.0.1:${port}`);
  // Tell the Inngest server where the function is (what a deploy does).
  try { const r = await fetch(`http://127.0.0.1:${port}/api/inngest`, { method: "PUT" }); say(`registered with Inngest: ${r.status}`); } catch (e) { say(`not registered yet: ${e.message}`); }
});
