// `alta flow`: the flows of this machine and their runs, through the machine's server (docs/standards/alta-flow-0.1.md
// §12, the flows API). The same things the Flows page does, from a terminal: for a developer or a coding agent.
//
//   alta flow list                          the flows of this machine (each by its key, with its space), then what waits
//   alta flow show <flow>                   one flow: its inputs, its steps, its problems and the files to approve
//   alta flow start <flow> [name=value…]    starts a run; a file input is a local path, sent to the server first
//   alta flow runs [<flow>]                 the runs, newest first
//   alta flow status <run> [--watch]        one run step by step, with the exact command that answers a waiting step
//   alta flow answer <run> <step[@item]> yes | no "<comment>" | --text "<text>" | --files <path>… | --pick <id,id> ["<comment>"]
//   alta flow retry <run>
//   alta flow cancel <run>
//   alta flow approve <flow> [--yes]        the files of a flow and their sha256; with --yes, approves them as shown
//
// A flow is named by its key (alta-flow-0.1 §9, §12): its id, or `<space>--<id>` for the flow of a space other than
// default; `--space <space>` with the id names the same flow. Every command printed names the flow by its key.
//
// Reading needs nothing; starting, answering, cancelling, approving and sending a file need the server's `flows`
// capability. The server's token comes from the file the running server writes (or ALTA_TOKEN), never an argument.

import { existsSync, openAsBlob, statSync } from "node:fs";
import { basename, resolve } from "node:path";
import { server, type Server } from "./net";
import { why, type ChartIO } from "./release";
import { FLOW_ID, NAME } from "../../../core/flows/flow";
import { runError, RUN_ID, type Run } from "../../../core/flows/run";
import { saidEn } from "../../../core/flows/said";
import { isSpaceId } from "../../../core/spaces/space-id";

type Json = Record<string, any>;
const en = (t: unknown) => (t && typeof t === "object" ? String((t as Json).en ?? (t as Json).fr ?? "") : String(t ?? ""));
/** An instance of a run: a step's id, `@` and its item for a step run per item. */
const KEY = new RegExp(`^${NAME.source.slice(1, -1)}(@.{1,200})?$`);
export const SUBS = ["list", "show", "start", "runs", "status", "answer", "retry", "cancel", "approve"] as const;
export const MARK: Record<string, string> = { waiting: "○", running: "✱", asking: "?", done: "✓", skipped: "–", failed: "✗" };
const TERMINAL = ["done", "failed", "cancelled"];
const day = (s: unknown) => (typeof s === "string" ? s.slice(0, 16).replace("T", " ") : "");
const pad = (s: unknown, n: number) => String(s ?? "").padEnd(n);
const q = (s: string) => (/^[\w@.,:/=+-]+$/.test(s) ? s : `"${s.replace(/(["\\$`])/g, "\\$1")}"`);

/** A flow's key: its id, or `<space>--<id>` for a space other than default (server/flows/store.mjs flowKey). */
export const flowKey = (id: string, space?: string) => (space && space !== "default" ? `${space}--${id}` : id);

export interface FlowOptions { space?: string; json?: boolean; server?: string; title?: string; engine?: string; watch?: boolean; text?: string; files?: boolean; pick?: string; yes?: boolean; intervalMs?: number }

export async function flow(sub: string | undefined, words: string[], o: FlowOptions, io: ChartIO): Promise<number> {
  const usage = () => { io.err("usage: alta flow list | show <flow> | start <flow> [name=value…] [--title <words>] [--engine local|inngest] | runs [<flow>] | status <run> [--watch] | answer <run> <step[@item]> yes | no \"<comment>\" | --text \"<text>\" | --files <path>… | --pick <id,id> [\"<comment>\"] | retry <run> | cancel <run> | approve <flow> [--yes]  (<flow>: its key, or its id with --space <space>)"); return 2; };
  if (!sub || !(SUBS as readonly string[]).includes(sub)) return usage();
  const [given, ...more] = words;
  let first = given;
  const n = words.length;
  if ((sub === "list" && n) || ((sub === "show" || sub === "status" || sub === "retry" || sub === "cancel" || sub === "approve") && n !== 1) || (sub === "runs" && n > 1)) return usage();
  if ((sub === "start" || sub === "answer") && !first) return usage();
  if (["show", "start", "approve", "runs"].includes(sub) && first !== undefined && !FLOW_ID.test(first)) { io.err(`${first}: not a flow id (alta flow list)`); return 2; }
  if (o.space !== undefined) {
    if (!["show", "start", "approve", "runs"].includes(sub) || first === undefined) { io.err("--space: with alta flow show, start, runs or approve and a flow's id"); return 2; }
    if (!isSpaceId(o.space)) { io.err(`${o.space}: not a space id (alta space list)`); return 2; }
    if (first.includes("--")) { io.err(`${first}: already a flow's key (<space>--<flow>): give it alone, or its id with --space`); return 2; }
    first = flowKey(first, o.space);
  }
  if (["status", "answer", "retry", "cancel"].includes(sub) && !RUN_ID.test(first)) { io.err(`${first}: not a run id (alta flow runs)`); return 2; }
  if (o.engine !== undefined && (sub !== "start" || !["local", "inngest"].includes(o.engine))) { io.err("--engine: local or inngest, for alta flow start"); return 2; }
  if (o.title !== undefined && sub !== "start") return usage();
  if (o.watch && sub !== "status") return usage();
  if ((o.text !== undefined || o.files || o.pick !== undefined) && sub !== "answer") return usage();
  if (o.yes && sub !== "approve") return usage();
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  try {
    switch (sub) {
      case "list": return await list(s, o, io);
      case "show": return await show(s, first, o, io);
      case "start": return await start(s, first, more, o, io);
      case "runs": return await runs(s, first, o, io);
      case "status": return await status(s, first, o, io);
      case "answer": return await answer(s, first, more, o, io);
      case "retry": return await retry(s, first, o, io);
      case "cancel": return await cancel(s, first, o, io);
      default: return await approve(s, first, o, io);
    }
  } catch (e) {
    if ((e as Error)?.name === "UsageError") { io.err((e as Error).message); return 2; }
    io.err(`no server answers at ${s.base}: open the app that runs it, or pass --server`);
    return 1;
  }
}

/** A refusal of the server, in a sentence: 403 turned off says how to turn it on. */
function refused(s: Server, r: { status: number; body: Json }, io: ChartIO): number {
  if (r.status === 403 && /turned off/.test(String(r.body?.error))) io.err(`${s.base}: the server does not allow flows to be started or answered (it was started without --allow-flows)`);
  else io.err(`${s.base}: ${why(r.body)}`);
  return 1;
}
const json = (io: ChartIO, b: unknown) => io.out(JSON.stringify(b, null, 2));

// ---- reading -----------------------------------------------------------------------------------------------------

async function list(s: Server, o: FlowOptions, io: ChartIO): Promise<number> {
  const r = await s.get("/api/flows");
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  const flows = (r.body.flows ?? []) as Json[];
  const lines: string[] = [];
  if (!flows.length) lines.push("no flow on this machine yet: a chart adds one when it is installed (a flow.add part)");
  else {
    // The key is what a command takes: `<space>--<id>` for a flow of a space other than default.
    const keyOf = (f: Json) => String(f.key ?? f.id);
    const w = Math.max(20, ...flows.map(f => keyOf(f).length + 1)), wsp = Math.max(10, ...flows.map(f => String(f.space ?? "").length + 1));
    lines.push(`${pad("FLOW", w)} ${pad("SPACE", wsp)} ${pad("VERSION", 9)} ${pad("STEPS", 6)} ${pad("RUNS", 6)} STATE`);
    for (const f of flows) {
      const k = keyOf(f);
      const state = f.problems?.length ? `${f.problems.length} problem(s): alta flow show ${k}` : f.unapproved?.length ? `${f.unapproved.length} file(s) to approve: alta flow approve ${k}` : "ready";
      lines.push(`${pad(k, w)} ${pad(f.space ?? "-", wsp)} ${pad(f.version, 9)} ${pad(f.steps, 6)} ${pad(f.runs?.total ?? 0, 6)} ${state}  ${en(f.title)}`);
    }
  }
  const engines = (r.body.engines ?? []) as Json[];
  if (engines.length) lines.push("", `engines: ${engines.map(e => `${e.id}${e.available ? "" : " (not available)"}${e.default ? " (default)" : ""}`).join(", ")}`);
  const asking = (r.body.asking ?? []) as Json[];
  if (asking.length) {
    lines.push("", "waiting for a person:");
    for (const a of asking) lines.push(`  ${a.run}  ${a.key}  ${en(a.title)} (${a.ask}${a.to ? `, asked of ${en(a.to)}` : ""})  alta flow status ${a.run}`);
  }
  if (r.body.can && r.body.can.write === false) lines.push("", "this server shows flows but does not start or answer them (started without --allow-flows)");
  io.out(lines.join("\n"));
  return 0;
}

const stepWords = (st: Json) => {
  const what = st.by === "agent" ? `agent ${st.agent ?? ""}` : st.by === "script" ? `run ${st.run ?? st.service ?? ""}` : st.by === "human" ? `ask ${st.ask ?? ""}${st.to ? ` (${en(st.to)})` : ""}` : String(st.by ?? "");
  return [what.trim(), st.each ? `each ${st.each}` : "", st.after?.length ? `after ${st.after.join(", ")}` : ""].filter(Boolean).join(" · ");
};

async function show(s: Server, id: string, o: FlowOptions, io: ChartIO): Promise<number> {
  const r = await s.get(`/api/flows/${id}`);
  if (r.status === 404) { io.err(`${id}: not a flow of this machine (alta flow list)`); return 1; }
  if (r.status !== 200) return refused(s, r, io);
  const b = r.body, f = (b.flow ?? {}) as Json;
  if (o.json) { json(io, b); return b.problems?.length ? 1 : 0; }
  const inputs = Object.entries((f.inputs ?? {}) as Record<string, Json>);
  const steps = (f.steps ?? []) as Json[];
  const wi = Math.max(12, ...inputs.map(([k]) => k.length + 1)), ws = Math.max(12, ...steps.map(x => String(x.id).length + 1));
  const space = b.summary?.space as string | undefined;
  const lines = [`${id} ${f.version}  ${en(f.title)}${space ? `  (space ${space})` : ""}`, ...(f.summary ? [`  ${en(f.summary)}`] : []), ""];
  lines.push(inputs.length ? "inputs:" : "inputs: none");
  for (const [k, i] of inputs) {
    const choices = Array.isArray(i.choices) ? `  one of ${i.choices.map((c: Json) => c.id).join(", ")}` : "";
    const how = i.kind === "file" ? "a local path" : i.kind === "files" ? "local paths, a,b" : i.kind === "choices" ? "ids, a,b" : i.kind === "choice" ? "an id" : "words";
    lines.push(`  ${pad(k, wi)} ${pad(i.kind, 8)} ${i.required === false ? "optional" : "required"}  ${en(i.label)} (${how})${choices}`);
  }
  lines.push("", "steps:");
  for (const st of steps) lines.push(`  ${pad(st.id, ws)} ${pad(st.by, 7)} ${en(st.title)}  ${stepWords(st)}`);
  for (const p of b.problems ?? []) lines.push(`error    ${p}`);
  for (const w of b.warnings ?? []) lines.push(`warning  ${w}`);
  if (b.unapproved?.length) lines.push(`approve  ${b.unapproved.length} file(s) changed since they were approved: ${b.unapproved.join(", ")} (alta flow approve ${id})`);
  for (const x of (b.secrets ?? []) as Json[]) lines.push(x.set ? `secret   ${x.name} (service ${x.service}): set` : `secret   ${x.name} (service ${x.service}): not set; add a line ${x.name}=<value> to ${b.secretsPlace ?? "secrets.env"} (mode 600)`);
  const unset = ((b.secrets ?? []) as Json[]).filter(x => !x.set);
  const example = inputs.filter(([, i]) => i.required !== false).map(([k, i]) => `${k}=${i.kind === "file" ? "./file" : i.kind === "files" ? "./a,./b" : Array.isArray(i.choices) ? (i.kind === "choices" ? i.choices.slice(0, 2) : i.choices.slice(0, 1)).map((c: Json) => c.id).join(",") : "\"…\""}`);
  if (!b.problems?.length && !b.unapproved?.length && !unset.length) lines.push("", `start a run: alta flow start ${id}${example.length ? ` ${example.join(" ")}` : ""}`);
  io.out(lines.join("\n"));
  return b.problems?.length ? 1 : 0;
}

async function runs(s: Server, id: string | undefined, o: FlowOptions, io: ChartIO): Promise<number> {
  const r = await s.get(`/api/flows/runs${id ? `?flow=${id}` : ""}`);
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  const all = (r.body.runs ?? []) as Json[];
  if (!all.length) { io.out(id ? `no run of ${id} yet: alta flow start ${id}` : "no run yet: alta flow start <flow>"); return 0; }
  const fk = (x: Json) => flowKey(String(x.flow?.id ?? ""), x.space);
  const wr = Math.max(16, ...all.map(x => String(x.id).length + 1)), wf = Math.max(16, ...all.map(x => fk(x).length + 1));
  io.out([
    `${pad("RUN", wr)} ${pad("FLOW", wf)} ${pad("STATE", 10)} ${pad("ENGINE", 8)} ${pad("DONE", 7)} ${pad("ASKING", 7)} STARTED`,
    ...all.map(x => `${pad(x.id, wr)} ${pad(fk(x), wf)} ${pad(x.state, 10)} ${pad(x.engine ?? "local", 8)} ${pad(`${x.progress?.done ?? 0}/${x.progress?.total ?? 0}`, 7)} ${pad(x.asking || "", 7)} ${day(x.startedAt)}${x.title ? `  "${x.title}"` : ""}`),
  ].join("\n"));
  return 0;
}

/** The command that answers a waiting instance, as a person types it. */
export const answerCommand = (run: string, key: string, ask: string) =>
  ask === "review" ? `alta flow answer ${run} ${key} yes   (or: no "<what to change>")` : ask === "pick" ? `alta flow answer ${run} ${key} --pick <id,id>   (the ids of the items proposed)` : ask === "text" ? `alta flow answer ${run} ${key} --text "<text>"` : `alta flow answer ${run} ${key} --files <path>…`;

/** One run step by step (the spirit of `alta-flow status <run>`), with what is asked and how to answer. */
export function runLines(d: Json): string[] {
  const run = (d.run ?? {}) as Json, f = (d.flow ?? {}) as Json;
  const steps = (f.steps ?? []) as Json[];
  const order = steps.map(x => x.id);
  const all = (run.steps ?? {}) as Record<string, Json>;
  const keys = Object.keys(all).sort((a, b) => order.indexOf(all[a].step) - order.indexOf(all[b].step) || a.localeCompare(b));
  const w = Math.max(20, ...keys.map(k => k.length + 1));
  const sum = (d.summary ?? {}) as Json;
  const lines = [`${run.id}${run.title ? `  "${run.title}"` : ""}  ${flowKey(String(f.id ?? run.flow?.id), run.space)} ${f.version ?? run.flow?.version}  ${run.state}${run.error ? `: ${saidEn(runError(run as Run)!)}` : ""}  (engine ${run.engine ?? "local"}${sum.progress ? `, ${sum.progress.done}/${sum.progress.total} done` : ""})`];
  const live = !TERMINAL.includes(run.state);
  for (const key of keys) {
    const r = all[key], st = steps.find(x => x.id === r.step) ?? {};
    const extra = [r.round > 1 ? `round ${r.round}` : "", r.note ? saidEn(r.note) : "", r.block ? `waits for the block ${r.block}` : "", r.error ? `error: ${saidEn(r.error)}` : ""].filter(Boolean).join(" · ");
    lines.push(`  ${MARK[r.state] ?? "·"} ${pad(key, w)} ${en(st.title)}${extra ? `  ${extra}` : ""}`);
    if (r.state === "asking" && live) {
      lines.push(`      asks ${st.ask}${st.to ? ` of ${en(st.to)}` : ""}: ${answerCommand(run.id, key, st.ask)}`);
    }
  }
  if (Array.isArray(d.files) && d.files.length) lines.push(`  files: ${d.files.slice(0, 8).join(", ")}${d.files.length > 8 ? `, … (${d.files.length})` : ""}`);
  if (d.dashboard) lines.push(`  engine's page: ${d.dashboard}`);
  return lines;
}

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

async function status(s: Server, id: string, o: FlowOptions, io: ChartIO): Promise<number> {
  let last = "";
  for (;;) {
    const r = await s.get(`/api/flows/runs/${id}`);
    if (r.status === 404) { io.err(`${id}: no such run on this machine (alta flow runs)`); return 1; }
    if (r.status !== 200) return refused(s, r, io);
    const run = (r.body.run ?? {}) as Json;
    const seen = JSON.stringify([run.state, run.error, Object.entries(run.steps ?? {}).map(([k, x]: [string, any]) => [k, x.state, x.round, x.note, x.block, x.error])]);
    if (seen !== last) {
      if (o.json) io.out(JSON.stringify(r.body, o.watch ? undefined : null, o.watch ? undefined : 2));
      else io.out((last ? "\n" : "") + runLines(r.body).join("\n"));
      last = seen;
    }
    if (!o.watch) return 0;
    if (run.state === "done" || run.state === "asking") return 0;
    if (run.state === "failed" || run.state === "cancelled") return 1;
    await pause(o.intervalMs ?? 2000);
  }
}

// ---- acting ------------------------------------------------------------------------------------------------------

class UsageError extends Error { name = "UsageError"; }

/** Sends a local file to the server, read as it is sent (a file can be several GB); its path on the server. */
async function upload(s: Server, path: string, io: ChartIO): Promise<string | number> {
  if (!existsSync(path) || !statSync(path).isFile()) throw new UsageError(`${path}: no such file`);
  const r = await s.put(`/api/flows/uploads/${encodeURIComponent(basename(path))}`, await openAsBlob(path));
  if (r.status !== 201 || typeof r.body.path !== "string") return refused(s, r, io);
  return r.body.path;
}

const notApproved = (id: string, files: string[]) => `not started: ${files.length} file(s) of ${id} changed since they were approved: ${files.join(", ")}\nsee them, then approve them: alta flow approve ${id}`;

const secretsMissing = (id: string, unset: Json[], place?: string) =>
  `not started: ${id} needs ${unset.length === 1 ? "a secret that is" : `${unset.length} secrets that are`} not set on this machine:\n${unset.map(x => `  ${x.name} (service ${x.service})`).join("\n")}\n`
  + `add one line NAME=value for each to ${place ?? "~/.local/state/alta/flows/secrets.env"} (mode 600: chmod 600 <file>), then start again`;

async function start(s: Server, id: string, pairs: string[], o: FlowOptions, io: ChartIO): Promise<number> {
  const d = await s.get(`/api/flows/${id}`);
  if (d.status === 404) { io.err(`${id}: not a flow of this machine (alta flow list)`); return 1; }
  if (d.status !== 200) return refused(s, d, io);
  const f = (d.body.flow ?? {}) as Json;
  // Refused before any file is sent: a flow with problems, or files not approved (the server says the same at start).
  if (d.body.problems?.length) { io.err(`not started: ${id} has problems:\n  ${d.body.problems.join("\n  ")}`); return 1; }
  if (d.body.unapproved?.length) { io.err(notApproved(id, d.body.unapproved)); return 1; }
  const unset = ((d.body.secrets ?? []) as Json[]).filter(x => !x.set);
  if (unset.length) { io.err(secretsMissing(id, unset, d.body.secretsPlace)); return 1; }
  const kinds = (f.inputs ?? {}) as Record<string, Json>;
  const inputs: Record<string, string | string[]> = {};
  for (const p of pairs) {
    const i = p.indexOf("=");
    if (i < 1) throw new UsageError(`${p}: write name=value (the inputs of ${id}: ${Object.keys(kinds).join(", ") || "none"})`);
    const name = p.slice(0, i), v = p.slice(i + 1);
    if (!kinds[name]) throw new UsageError(`${name}: not an input of ${id} (its inputs: ${Object.keys(kinds).join(", ") || "none"}; alta flow show ${id})`);
    const kind = kinds[name].kind;
    inputs[name] = kind === "files" || kind === "choices" ? v.split(",").filter(Boolean) : v;
  }
  // Each local file goes to the server first; the run is given the path the server gave back.
  for (const [name, v] of Object.entries(inputs)) {
    const kind = kinds[name].kind;
    if (kind !== "file" && kind !== "files") continue;
    const sent: string[] = [];
    for (const local of Array.isArray(v) ? v : [v]) {
      const p = await upload(s, resolve(io.cwd, local), io);
      if (typeof p === "number") return p;
      sent.push(p);
    }
    inputs[name] = kind === "file" ? sent[0] : sent;
  }
  const r = await s.post(`/api/flows/${id}/runs`, { inputs, ...(o.title !== undefined ? { title: o.title } : {}), ...(o.engine ? { engine: o.engine } : {}) });
  if (r.status === 409) {
    const b = r.body;
    if (b.error === "not approved") io.err(notApproved(id, b.unapproved ?? []));
    else if (b.error === "secret not set") io.err(secretsMissing(id, ((b.secrets ?? []) as Json[]).filter(x => !x.set), b.place));
    else if (b.error === "engine not available") io.err(`not started: the engine ${b.engine} does not answer on this machine (start it, or pass --engine local)`);
    else if (b.error === "flow not served") io.err(`not started: the engine ${b.engine} does not serve ${id} yet${b.why ? ` (${b.why})` : ""}; try again in a few seconds`);
    else io.err(`not started: ${why(b)}`);
    return 1;
  }
  if (r.status === 400) { io.err(`not started:\n  ${((r.body.problems ?? [r.body.error]) as unknown[]).join("\n  ")}`); return 1; }
  if (r.status !== 201) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  const run = r.body.run as Json;
  io.out(`started ${run.id}${run.title ? `  "${run.title}"` : ""}  ${id} ${run.flow?.version}  on the ${run.engine ?? "local"} engine  (${run.state})${run.error ? `: ${saidEn(run.error)}` : ""}\nfollow it: alta flow status ${run.id} --watch`);
  return run.state === "failed" ? 1 : 0;
}

async function answer(s: Server, id: string, rest: string[], o: FlowOptions, io: ChartIO): Promise<number> {
  const [key, ...words] = rest;
  const shape = `alta flow answer ${id} <step[@item]> yes | no "<comment>" | --text "<text>" | --files <path>… | --pick <id,id> ["<comment>"]`;
  if (!key || !KEY.test(key)) throw new UsageError(`usage: ${shape}`);
  const body: Json = {};
  if (o.pick !== undefined) {
    if (o.text !== undefined || o.files || words.length > 1) throw new UsageError(`usage: ${shape}`);
    body.picked = o.pick.split(",").map(x => x.trim()).filter(Boolean);
    if (words[0] !== undefined) body.comment = words[0];
  } else if (o.text !== undefined) { if (o.files || words.length) throw new UsageError(`usage: ${shape}`); body.text = o.text; }
  else if (o.files) {
    if (!words.length) throw new UsageError("--files: one local path or more");
    body.files = [];
    for (const local of words) { const p = await upload(s, resolve(io.cwd, local), io); if (typeof p === "number") return p; body.files.push(p); }
  } else if (words[0] === "yes" || words[0] === "no") {
    if (words.length > 2) throw new UsageError(`the comment in one argument, in quotes: ${shape}`);
    body.decision = words[0];
    if (words[1] !== undefined) body.comment = words[1];
    if (body.decision === "no" && !body.comment) throw new UsageError(`a no says what to change: alta flow answer ${id} ${key} no "<what to change>"`);
  } else throw new UsageError(`usage: ${shape}`);
  const r = await s.post(`/api/flows/runs/${id}/answer`, { key, ...body });
  if (r.status === 404) { io.err(`${id}: no such run on this machine (alta flow runs)`); return 1; }
  if (r.status === 400 || r.status === 409) { io.err(`not taken: ${why(r.body)}\nsee the run: alta flow status ${id}`); return 1; }
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  const run = r.body.run as Json;
  // On Inngest the answer is an event: the worker takes it a moment later, so the run still reads as before.
  if (run.engine === "inngest") { io.out(`${key}: answer sent; the Inngest worker takes it in a few seconds\nfollow it: alta flow status ${id}`); return 0; }
  io.out(`${key}: answer taken; the run is ${run.state} (${run.progress?.done ?? 0}/${run.progress?.total ?? 0} done${run.asking ? `, ${run.asking} waiting for a person` : ""})\nfollow it: alta flow status ${id}${TERMINAL.includes(run.state) ? "" : " --watch"}`);
  return 0;
}

/** A failed run goes on from the step that failed; what was done stays done. */
async function retry(s: Server, id: string, o: FlowOptions, io: ChartIO): Promise<number> {
  const r = await s.post(`/api/flows/runs/${id}/retry`, {});
  if (r.status === 404) { io.err(`${id}: no such run on this machine (alta flow runs)`); return 1; }
  if (r.status === 409) { io.err(`not taken up again: ${why(r.body)}`); return 1; }
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  io.out(`${id} goes on from where it failed  (${r.body.run?.progress?.done ?? 0}/${r.body.run?.progress?.total ?? 0} done): alta flow status ${id} --watch`);
  return 0;
}

async function cancel(s: Server, id: string, o: FlowOptions, io: ChartIO): Promise<number> {
  const r = await s.post(`/api/flows/runs/${id}/cancel`, {});
  if (r.status === 404) { io.err(`${id}: no such run on this machine (alta flow runs)`); return 1; }
  if (r.status === 409) { io.err(`not cancelled: ${why(r.body)}`); return 1; }
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  io.out(`cancelled ${id}  (${r.body.run?.progress?.done ?? 0}/${r.body.run?.progress?.total ?? 0} done)`);
  return 0;
}

/** The files an approval covers and their sha256, as the server reads them now; with --yes, those exact digests are
 *  sent back: if a file changed in between, the server refuses and nothing is approved. */
async function approve(s: Server, id: string, o: FlowOptions, io: ChartIO): Promise<number> {
  const d = await s.get(`/api/flows/${id}`);
  if (d.status === 404) { io.err(`${id}: not a flow of this machine (alta flow list)`); return 1; }
  if (d.status !== 200) return refused(s, d, io);
  const g = await s.get(`/api/flows/${id}/digests`);
  if (g.status !== 200) return refused(s, g, io);
  const files = (g.body.files ?? {}) as Record<string, string>;
  const todo = new Set((d.body.unapproved ?? []) as string[]);
  if (!o.yes) {
    if (o.json) { json(io, { files, unapproved: [...todo] }); return 0; }
    const paths = Object.keys(files);
    io.out([
      ...(paths.length ? paths.map(p => `${todo.has(p) ? "changed " : "approved"}  ${p}  ${files[p]}`) : ["this flow runs no file that needs an approval"]),
      "",
      todo.size ? `${todo.size} file(s) changed since they were approved. Read them, then approve these exact files: alta flow approve ${id} --yes` : "nothing to approve",
    ].join("\n"));
    return 0;
  }
  const r = await s.post(`/api/flows/${id}/approve`, { files });
  if (r.status === 409) { io.err(`not approved: ${why(r.body)} (alta flow approve ${id})`); return 1; }
  if (r.status !== 200) return refused(s, r, io);
  if (o.json) { json(io, r.body); return 0; }
  io.out(`approved ${Object.keys(files).length} file(s) of ${id} as shown${r.body.unapproved?.length ? `; still to approve: ${r.body.unapproved.join(", ")}` : ""}`);
  return r.body.unapproved?.length ? 1 : 0;
}
