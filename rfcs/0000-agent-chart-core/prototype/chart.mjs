#!/usr/bin/env node
// The prototype's command: check | plan | build | install a chart of the short format.
//   node chart.mjs check <folder>…
//   node chart.mjs plan <folder> [--answer hour=08:00]
//   node chart.mjs build <folder> <out> [--answer …]
//   node chart.mjs install <folder> --server <address> [--answer …] [--bind model=…]
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { needKind, readChart } from "./reader.mjs";
import { beyond, expand, KNOWN, takeAnswers, write } from "./expand.mjs";

const [verb, ...rest] = process.argv.slice(2);
const args = [], answers = {}, binds = [];
let server;
for (let i = 0; i < rest.length; i++) {
  const pair = () => { const s = rest[++i] ?? "", at = s.indexOf("="); return [s.slice(0, at), s.slice(at + 1)]; };
  if (rest[i] === "--answer") { const [k, v] = pair(); answers[k] = v; }
  else if (rest[i] === "--bind") { const [k, v] = pair(); binds.push("--bind", `${needKind(k) === "model" ? k.replace(/^model/, "mind") : k}=${v}`); }
  else if (rest[i] === "--server") server = rest[++i];
  else args.push(rest[i]);
}
const fail = (s, code = 1) => { console.error(s); process.exit(code); };
if (!["check", "plan", "build", "install"].includes(verb) || !args.length) fail("chart.mjs check <folder>… | plan <folder> | build <folder> <out> | install <folder> --server <address>   [--answer <question>=<value>]", 2);

const show = (folder, r) => {
  for (const p of r.problems) console.log(`${folder}  error  ${p.at || "chart"}: ${p.msg}  (${p.rule})`);
  for (const p of r.warnings) console.log(`${folder}  note   ${p.at}: ${p.msg}  (${p.rule})`);
  if (r.ok) console.log(`${folder}  ok`);
};
if (verb === "check") { let bad = 0; for (const f of args) { const r = readChart(f); show(f, r); bad += !r.ok; } process.exit(bad ? 1 : 0); }

const r = readChart(args[0]);
if (!r.ok) { show(args[0], r); process.exit(1); }
const unknown = (r.chart.requires ?? []).filter(x => !KNOWN.includes(x));
if (unknown.length) fail(`not installed: this chart cannot work without ${unknown.join(", ")}, which this host does not know`);
const cannot = beyond(r);
if (cannot.length) fail(cannot.join("\n"));
for (const x of Object.keys(r.chart.extensions ?? {})) if (!KNOWN.includes(x)) console.log(`${x} is not known here: left out`);
const { answers: given, missing } = takeAnswers(r.questions, answers);
if (missing.length) fail(`answers needed:\n${missing.map(m => `  ${m}`).join("\n")}`);

if (verb === "plan") {
  const { chart } = expand(r, { answers: given });
  for (const p of chart.parts) console.log(`${p.id.padEnd(24)} ${p.do.padEnd(20)} ${p.when ? `only when ${p.when.value} is ${p.when.is.join(" or ")}` : (p.requires ?? []).join(", ")}`);
  for (const p of chart.proofs.alive ?? []) console.log(`check: ${p.title.en}  ${JSON.stringify(p.check)}`);
} else if (verb === "build") { write(r, resolve(args[1] ?? fail("where to write it?", 2)), { answers: given }); console.log(`written: ${resolve(args[1])}`); }
else {
  if (!server) fail("--server <address>", 2);
  const out = join(mkdtempSync(join(tmpdir(), "agent-chart-")), r.chart.name);
  write(r, out, { answers: given });
  process.exit(spawnSync(process.execPath, [join(import.meta.dirname, "../../../tools/cli/bin/alta.mjs"), "install", out, "--server", server, "--yes", ...binds], { stdio: "inherit" }).status ?? 1);
}
