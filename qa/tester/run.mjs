#!/usr/bin/env node
// Plays the reference flows of Alta OS on this Mac with Codex (ChatGPT) and writes the report.
//
//   node qa/tester/run.mjs                                   the installed app, all flows
//   node qa/tester/run.mjs --app <Alta-OS.dmg|.app>          installs that candidate first (--candidate: the same)
//   node qa/tester/run.mjs --flows telegram,whatsapp         some flows only (telegram, whatsapp, claude-renew)
//
// Exit code 0 only when every flow was played to the end with its proof; 1 otherwise; 2 when the tester cannot run.

import { parseArgs } from "node:util";
import { FLOWS, testRelease } from "./lib.mjs";

const { values } = parseArgs({ options: { candidate: { type: "string" }, app: { type: "string" }, flows: { type: "string" }, quiet: { type: "boolean" } } });
const flows = values.flows ? values.flows.split(",").map(s => s.trim()).filter(Boolean) : FLOWS;
try {
  const report = await testRelease({
    candidate: values.app ?? values.candidate, flows,
    onLine: (flow, line) => {
      if (values.quiet) return;
      try { const e = JSON.parse(line); const it = e.item; if (e.type === "item.completed" && it?.type === "agent_message") console.log(`[${flow}] ${it.text}`); else if (e.type === "item.started" && it?.type === "mcp_tool_call") console.log(`[${flow}] … ${it.arguments?.title ?? it.tool}`); } catch { /* not JSON: a line of Codex's own */ }
    },
  });
  for (const f of report.flows) console.log(`${f.status.padEnd(7)} ${f.flow}: ${f.summary}`);
  console.log(`report: ${report.dir}/report.md`);
  process.exit(report.pass ? 0 : 1);
} catch (e) {
  console.error(`tester: ${e.message}`);
  process.exit(2);
}
