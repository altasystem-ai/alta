// The runtimes of `alta` (docs/standards/alta-runtime-0.1.md §10, §11): the program that keeps agents alive, behind its
// adapter. Nothing here names a runtime: every id, title and capability comes from the registry (core/runtimes/).
//
//   alta runtime list [--json]   the adapters of the registry, their capability levels, what they provide, and whether
//                                each one's runtime chart is installed here (read from the release records; offline)
//   alta runtime new <id>        a skeleton adapter in runtimes/<id>/: manifest (every capability "none"), adapter.mjs
//                                whose verbs answer "not yet" (describe and detect excepted), a test, its runtime chart
//   alta runtime test <id>       the conformance charts (runtimes/conformance/) against that adapter's manifest: lint,
//                                required capabilities, degradation and binding, the expected result of each; with the
//                                sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH), the
//                                adapter's own code too (its verbs, describe, detect)
//   alta runtime test <id> --live   then drives the verbs through the server's dispatcher on the runtime itself, in
//                                the home ALTA_USER_HOME names (required): for each conformance chart the runtime can run, a
//                                release record of the chart, each agent's RenderInput (server/runtimes/render-input.mjs)
//                                to agent.render plan and apply, the check agent, locate, its automations on and off
//                                (automation.set, with the chart's owner label); once every agent of the chart is
//                                rendered, `observe` (alta-runtime §3.2) against expect.json `observe.after` (each
//                                agent present and each automation listed with the chart's label, or that list
//                                "unknown") and its conformance (closed, the same twice, no model and no line of an
//                                agent's files); then agent.remove and the check again; the release record goes to
//                                the archive after; then the separation of two instances of one space (expect.json
//                                `threads.isolation`): each threads chart rendered as its own instance, then the check
//                                `agent { id, server }` says each agent reaches its own instance's Alta server and never
//                                the other one's. It writes to that runtime: run it in a test machine (a VM), or with
//                                the sandbox on (ALTA_SANDBOX=1, the fakes). Never from a packaged `alta` (no server).
//
// Also: `runsOn` (the line `alta lint` prints for each chart) and `runtimeLines` (the runtime block of `alta template`
// and `alta chart plan`). Read only, except `runtime new`, which writes the skeleton's files and nothing else.

import { writtenField } from "../../../core/charts/short";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { RUNTIMES, runtimeById } from "../../../core/runtimes/registry";
import { RUNTIME_CAPABILITIES, RUNTIME_ID, RUNTIME_SCHEMA, checkRuntime, type RuntimeManifest } from "../../../core/runtimes/runtime";
import { degrade, requiredCapabilities, type Degrade } from "../../../core/runtimes/capabilities";
import { bindRuntime, type BindRuntime } from "../../../core/runtimes/select";
import { observeConformance } from "../../../core/runtimes/observe";
import { ALTA_SERVER } from "../../../core/charts/mcp";
import { altaServerName, runtimeName } from "../../../core/spaces/spaces";
import type { Host } from "../../../core/platform/platform";
import { check } from "./check";
import { releaseRecords } from "./release";
import { repoRoot } from "./repo";
import { readChart } from "../../../packages/sdk/src/node";

export interface RuntimeIO { out: (s: string) => void; err: (s: string) => void; cwd: string }
type Json = Record<string, any>;
const isObj = (x: unknown): x is Json => !!x && typeof x === "object" && !Array.isArray(x);

/** The twelve verbs every adapter answers (alta-runtime §3); the writing ones have plan, apply and check. */
export const ADAPTER_VERBS = ["describe", "detect", "runtime.install", "runtime.update", "agent.render", "agent.remove", "locate", "bind", "automation.set", "check", "repair", "send"] as const;
export const WRITING_VERBS = ["runtime.install", "runtime.update", "agent.render", "agent.remove", "bind", "automation.set", "repair"] as const;
/** The conformance charts, in the order they are run. */
export const CONFORMANCE = ["hello", "clock", "drill"] as const;

// ---------------------------------------------------------------- what a chart runs on

/** What a runtime leaves out, in the author's words: a tool by its name, anything else by the field that asks for it. */
const leftWords = (chart: unknown, at: readonly string[]): string => at.map(p => {
  const m = /^agents\[(\d+)\]\.permissions\.tools\.allow\[(\d+)\]$/.exec(p);
  return (m && (chart as Json).agents?.[Number(m[1])]?.permissions?.tools?.allow?.[Number(m[2])]) || writtenField(chart, p);
}).join(", ");

/** The runtimes of the registry a chart runs on, as `alta lint` prints it: "runs on: <id>, …" or "runs on: none — <why>". */
export function runsOn(chart: unknown, registry: readonly RuntimeManifest[] = RUNTIMES): { ids: string[]; line: string } {
  if (isObj(chart) && chart.kind === "runtime") {
    const id = typeof chart.runtime === "string" ? chart.runtime : "";
    return runtimeById(id, registry) ? { ids: [id], line: `installs the runtime: ${id}` } : { ids: [], line: `installs the runtime: none — ${id || "no runtime named"} is not an adapter of the registry` };
  }
  const ids: string[] = [], shown: string[] = [], why: string[] = [];
  for (const m of registry) {
    const b = bindRuntime(chart, { runtime: m.id }, undefined, registry);
    if (b.ok) { ids.push(m.id); shown.push(b.degrade.state === "degraded" ? `${m.id} (without ${leftWords(chart, b.degrade.leftOut)})` : m.id); }
    else why.push(b.why.en);
  }
  return { ids, line: ids.length ? `runs on: ${shown.join(", ")}` : `runs on: none — ${why[0] ?? "no runtime in the registry"}` };
}

/** The runtime a plan installs on: the one picked (`--runtime`), else the one the rules of alta-runtime §5.1 choose. */
export function planRuntime(chart: unknown, o: { runtime?: string; host?: Host; bindings?: Record<string, string | undefined> }): { bound: BindRuntime; title?: string; required: ReturnType<typeof requiredCapabilities> } {
  const required = requiredCapabilities(chart, o.bindings);
  const bound = bindRuntime(chart, o.runtime ? { runtime: o.runtime } : {}, o.host, RUNTIMES, o.bindings);
  return { bound, title: bound.ok ? runtimeById(bound.id)?.title.en : undefined, required };
}

/** The runtime block of a plan, in words: where it runs, what it asks of the runtime, what is left out or blocks it. */
export function runtimeLines(chart: Json, p: ReturnType<typeof planRuntime>): string[] {
  const name = typeof chart.title?.en === "string" ? chart.title.en : String(chart.id ?? "This chart");
  const lines = [p.bound.ok ? `runtime: ${name} will run on ${p.title} (${p.bound.id})` : `runtime: none — ${p.bound.why.en} (${p.bound.reason})`];
  if (p.required.length) lines.push(`  requires: ${p.required.map(r => `${r.cap}${r.sources.every(s => s.optional) ? " (optional)" : ""}`).join(", ")}`);
  if (p.bound.ok) {
    const d = p.bound.degrade;
    lines.push(`  result: ${d.state}${d.leftOut.length ? ` (installed without ${leftWords(chart, d.leftOut)})` : ""}`, ...d.reasons.map(r => `  ${r.en}`));
  }
  return lines;
}

/** The same block for --json. */
export function runtimeJson(p: ReturnType<typeof planRuntime>): Json {
  return {
    required: p.required.map(r => ({ cap: r.cap, optional: r.sources.every(s => s.optional), sources: r.sources })),
    ...(p.bound.ok ? { id: p.bound.id, state: p.bound.degrade.state, leftOut: p.bound.degrade.leftOut, reasons: p.bound.degrade.reasons }
      : { id: null, state: "blocked", reason: p.bound.reason, why: p.bound.why }),
  };
}

// ---------------------------------------------------------------- alta runtime list

/** Whether the runtime chart of each adapter is installed here, from its release record (null: no record readable). */
function installed(m: RuntimeManifest): Json | null {
  try {
    const { current } = releaseRecords(m.chart);
    if (!current) return null;
    const rt = isObj(current.runtime) ? current.runtime : {};
    return { chart: m.chart, version: String(current.version ?? ""), revision: Number(current.revision ?? 1), ...(typeof rt.version === "string" ? { runtimeVersion: rt.version } : {}) };
  } catch { return null; }
}

export function runtimeList(o: { json?: boolean }, io: RuntimeIO): number {
  const rows = RUNTIMES.map(m => ({ m, here: installed(m) }));
  if (o.json) {
    io.out(JSON.stringify({ schema: "alta.runtimes/1", runtimes: rows.map(({ m, here }) => ({
      id: m.id, title: m.title, adapter: m.adapter, runtime: m.runtime, chart: m.chart, local: m.local, hosts: m.hosts,
      capabilities: m.capabilities, provides: m.provides, repairs: m.repairs, installed: here })) }, null, 2));
    return 0;
  }
  const lines: string[] = [];
  for (const { m, here } of rows) {
    lines.push(`${m.id}  ${m.title.en} · adapter ${m.adapter} · runtime ${m.runtime} · ${m.local ? "runs on the machine" : "needs an online service"}`,
      `  installed here: ${here ? `yes, ${here.chart} ${here.version} (revision ${here.revision})${here.runtimeVersion ? `, runtime ${here.runtimeVersion}` : ""}` : `no (${m.chart} has no release on this machine)`}`);
    for (const level of ["native", "assisted", "none"] as const) {
      const caps = RUNTIME_CAPABILITIES.filter(c => (m.capabilities[c] ?? "none") === level);
      if (caps.length) lines.push(`  ${level.padEnd(9)} ${caps.join(", ")}`);
    }
    const prov = (["mind", "channel", "browser"] as const).map(k => `${k}: ${(m.provides[k] ?? []).join(", ") || "-"}`).join(" · ");
    lines.push(`  provides  ${prov}`, `  repairs   ${m.repairs.join(", ") || "-"}`, "");
  }
  lines.push(`${rows.length} runtime${rows.length === 1 ? "" : "s"} in the registry`);
  io.out(lines.join("\n"));
  return 0;
}

// ---------------------------------------------------------------- alta runtime new

/** The files of a skeleton adapter, relative to runtimes/<id>/. */
export function skeleton(id: string): { path: string; content: string }[] {
  const title = id.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const manifest = {
    $comment: "Fill it honestly (docs/standards/alta-runtime-0.1.md §2): a capability this runtime cannot enforce stays \"none\".",
    schema: RUNTIME_SCHEMA, id, title: { en: title, fr: title }, adapter: "0.1.0", runtime: ">=0.1.0", chart: `runtime-${id}`,
    hosts: { platforms: [{ os: "macos" }, { os: "linux" }], hosted: "no" }, local: true,
    capabilities: Object.fromEntries(RUNTIME_CAPABILITIES.map(c => [c, "none"])),
    provides: { mind: [], channel: [], browser: [] }, repairs: [],
    tools: { map: {} },
    home: `~/.${id}`,
  };
  const adapter = `// The adapter ${id} (alta.runtime/0.1, docs/standards/alta-runtime-0.1.md §3), a skeleton of \`alta runtime new\`.
// describe and detect answer; every other verb answers "not yet" until it is written. A writing verb has three modes:
// plan (reads the live state, returns the plan card, writes nothing), apply (after the owner's yes), check (proofs).
// Inputs and outputs are JSON. Nothing is deleted (it moves to the archive), no secret in any answer.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const manifest = JSON.parse(readFileSync(new URL("./runtime.json", import.meta.url), "utf8"));
// Where the runtime keeps its state (§2.3): the manifest's home, ~/ expanded. ctx.profile, when the owner chose one and
// the manifest has a profile block, selects a named second install.
const home = (ctx = {}) => {
  const p = ctx.profile && manifest.profile ? manifest.profile.home.split("{profile}").join(ctx.profile) : manifest.home;
  return p.startsWith("~/") ? join(process.env.ALTA_USER_HOME ?? homedir(), p.slice(2)) : p;
};
const notYet = async () => ({ ok: false, error: "not yet" });
const writing = () => ({ plan: notYet, apply: notYet, check: notYet });

const verbs = {
  describe: () => manifest,
  // Read only: the runtime's version and whether it answers. Never a model call, never the network.
  detect: async () => ({ present: false, detail: "not yet: detect does not read the runtime yet" }),
  "runtime.install": writing(),
  "runtime.update": writing(),
  "agent.render": writing(),
  "agent.remove": writing(),
  // Read only, answered at once (no promise): where the runtime keeps its state and, for an agent, where its folders
  // and chart files are, absolute.
  locate: (i, ctx = {}) => ({ runtime: { home: home(ctx), ...(ctx.profile ? { profile: ctx.profile } : {}) }, ...(i?.agent ? { home: "", work: "", files: [] } : {}) }),
  bind: writing(),
  "automation.set": writing(),
  // A check this adapter does not answer is unverifiable, never pass.
  check: async () => ({ status: "unverifiable", detail: "not yet" }),
  repair: writing(),
  send: notYet,
};

export default { manifest, verbs };
`;
  const test = `// The skeleton's own test: node --test runtimes/${id}/adapter.test.mjs
// The conformance charts run with \`alta runtime test ${id}\`.
import assert from "node:assert/strict";
import { test } from "node:test";
import adapter from "./adapter.mjs";

const VERBS = ${JSON.stringify(ADAPTER_VERBS)};
const WRITING = ${JSON.stringify(WRITING_VERBS)};

test("the adapter answers the twelve verbs", () => {
  for (const v of VERBS) assert.ok(adapter.verbs[v], v);
  for (const v of WRITING) for (const m of ["plan", "apply", "check"]) assert.equal(typeof adapter.verbs[v][m], "function", \`\${v}.\${m}\`);
});

test("describe is the manifest, detect reads", async () => {
  assert.equal(adapter.verbs.describe({}).id, "${id}");
  const d = await adapter.verbs.detect({});
  assert.equal(typeof d.present, "boolean");
  assert.equal(typeof d.detail, "string");
});

test("every answer is JSON", async () => {
  for (const v of WRITING) for (const m of ["plan", "apply", "check"]) {
    const r = await adapter.verbs[v][m]({});
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
  }
});
`;
  const chart = {
    schema: "alta.chart/0.2", name: `runtime-${id}`, version: "0.1.0", displayName: title,
    description: { en: `The runtime the agents run on: ${title}, installed on this machine and kept alive.`, fr: `Le runtime sur lequel tournent les agents : ${title}, installé sur cette machine et maintenu en vie.` },
    author: { name: "Alta" }, license: "Apache-2.0", requires: ["ai.altasystem.engine"],
    extensions: { "ai.altasystem.engine": {
      origin: "alta", kind: "runtime", runtime: id, locality: "local", support: { platforms: [{ os: "macos" }, { os: "linux" }] },
      parts: [{ id: "runtime", title: { en: title, fr: title }, do: "runtime.install", args: { runtime: id }, undo: "command", proof: [{ type: "runtime", id }] }],
      proofs: {
        installed: [{ type: "runtime", id }],
        ready: [{ type: "runtime", id }],
        alive: [{ id: "runtime-alive", check: { type: "runtime", id, state: "alive" }, every: "5m" }],
      },
    } },
  };
  return [
    { path: "runtime.json", content: JSON.stringify(manifest, null, 2) + "\n" },
    { path: "adapter.mjs", content: adapter },
    { path: "adapter.test.mjs", content: test },
    { path: `runtime-${id}/chart.json`, content: JSON.stringify(chart, null, 2) + "\n" },
  ];
}

export function runtimeNew(id: string | undefined, io: RuntimeIO): number {
  if (!id || !RUNTIME_ID.test(id)) { io.err("alta runtime new <id>: 2 to 32 lower-case letters, digits and dashes, starting with a letter"); return 2; }
  if (id === "conformance") { io.err("conformance is the folder of the conformance charts, not a runtime id"); return 2; }
  if (runtimeById(id)) { io.err(`${id} is already an adapter of the registry`); return 1; }
  const dir = resolve(io.cwd, "runtimes", id);
  if (existsSync(dir)) { io.err(`${relative(io.cwd, dir)} already exists: not overwriting it`); return 1; }
  const files = skeleton(id);
  for (const f of files) { mkdirSync(dirname(join(dir, f.path)), { recursive: true }); writeFileSync(join(dir, f.path), f.content); }
  io.out([`created ${files.map(f => join("runtimes", id, f.path)).join(", ")}`,
    "next: fill runtime.json honestly (a capability it cannot enforce stays \"none\"), write detect, then each verb's plan first;",
    `      \`alta runtime test ${id}\` runs the conformance charts; when it passes, \`npm run runtimes:gen\` adds the adapter to the registry`].join("\n"));
  return 0;
}

// ---------------------------------------------------------------- alta runtime test

/** Where an adapter's manifest is: runtimes/<id>/ of the current folder, else of the repository, else the registry's. */
function findManifest(id: string, cwd: string): { manifest?: unknown; dir?: string; error?: string } {
  const root = repoRoot();
  for (const base of [cwd, root].filter(Boolean) as string[]) {
    const f = join(base, "runtimes", id, "runtime.json");
    if (existsSync(f)) {
      try { return { manifest: JSON.parse(readFileSync(f, "utf8")), dir: dirname(f) }; } catch { return { error: `${f} is not JSON` }; }
    }
  }
  const m = runtimeById(id);
  return m ? { manifest: m } : { error: `no adapter ${id}: not in the registry, no runtimes/${id}/runtime.json here (alta runtime new ${id})` };
}

function conformanceDir(cwd: string): string | undefined {
  for (const base of [repoRoot(), cwd].filter(Boolean) as string[]) {
    const d = join(base, "runtimes", "conformance");
    if (existsSync(join(d, "expect.json"))) return d;
  }
  return undefined;
}

/** The state a runtime must reach, from the capabilities the chart needs and the levels the runtime offers. */
export function expectedState(caps: Record<string, "required" | "optional">, m: RuntimeManifest): Degrade["state"] {
  const lacks = (c: string) => ((m.capabilities as Record<string, string>)[c] ?? "none") === "none";
  const entries = Object.entries(caps);
  if (entries.some(([c, k]) => k === "required" && lacks(c))) return "blocked";
  if (entries.some(([c, k]) => k === "optional" && lacks(c))) return "degraded";
  return "ok";
}

const sandboxed = () => {
  const home = process.env.ALTA_USER_HOME;
  return process.env.ALTA_SANDBOX === "1" && !!home && resolve(home).startsWith(resolve(tmpdir())) && !!process.env.ALTA_BIN_PATH;
};

export interface TestLine { chart: string; what: string; ok: boolean; detail: string }

/** The server's dispatcher and RenderInput builder, from the repository (the live conformance only). */
async function serverSide(): Promise<{ R: Json; RI: Json; C: Json } | { error: string }> {
  const root = repoRoot();
  const f = root ? join(root, "server", "runtimes", "index.mjs") : "";
  if (!f || !existsSync(f)) return { error: "--live drives the server's dispatcher: run it in the Alta OS repository" };
  const url = (rel: string) => pathToFileURL(join(root!, rel)).href;
  return {
    R: await import(/* @vite-ignore */ url("server/runtimes/index.mjs")),
    RI: await import(/* @vite-ignore */ url("server/runtimes/render-input.mjs")),
    C: await import(/* @vite-ignore */ url("server/lib/charts.mjs")),
  };
}

/**
 * The live conformance (alta-runtime §11): the verbs of runtime `id`, through the dispatcher, with RenderInput, on each
 * conformance chart it can run. Writes to that runtime; every record it writes goes to the archive after.
 */
/**
 * `observe` once a conformance chart's agents are rendered (alta-runtime §3.2, expect.json `observe.after`): each agent
 * listed present and each automation listed (when the runtime schedules), with `owner`; or that list "unknown". Then
 * the conformance of two answers in a row (`observeConformance`) with `forbidden`: the model ids and the lines of the
 * agents' files the adapter was given.
 */
export async function liveObserve(R: Json, id: string, chart: string, want: { agents?: string[]; automations?: string[] } | undefined, owner: Json, schedules: boolean,
  forbidden: string[], say: (chart: string, what: string, ok: boolean, detail: string) => void): Promise<void> {
  if (!want) { say(chart, "observe", false, "no observe.after for this chart in expect.json"); return; }
  let first: unknown, second: unknown;
  try { first = await R.call(id, "observe", {}, "check"); second = await R.call(id, "observe", {}, "check"); } catch (e) {
    // An adapter without the verb: the dispatcher answers "unknown" for it, which conforms.
    if ((e as { code?: string }).code === "RuntimeLacksVerb" || !R.answers?.(id, "observe", "check")) { say(chart, "observe", true, "unknown: the adapter has no observe"); return; }
    say(chart, "observe", false, (e as Error).message); return;
  }
  const problems = observeConformance(first, second, forbidden);
  say(chart, "observe conformance", !problems.length, problems.length ? problems.map(p => `${p.at || "-"}: ${p.msg} [${p.id}]`).join("; ") : "closed, the same twice, nothing private");
  const seen = (await R.observe(id)) as Json;
  const same = (o: unknown) => JSON.stringify(o) === JSON.stringify(owner);
  if (seen.agents === "unknown") say(chart, "observe agents", true, "unknown: the runtime cannot tell");
  else for (const a of want.agents ?? []) {
    const x = (seen.agents as Json[]).find(y => y.agent === a);
    say(chart, `observe agent ${a}`, x?.present === true && same(x?.owner), x ? `present ${x.present}, owner ${JSON.stringify(x.owner ?? null)}` : "not listed");
  }
  if (!schedules) return;
  if (seen.automations === "unknown") say(chart, "observe automations", true, "unknown: the runtime cannot tell");
  else for (const k of want.automations ?? []) {
    const x = (seen.automations as Json[]).find(y => y.key === k);
    say(chart, `observe automation ${k}`, !!x && same(x.owner), x ? `${x.state}, owner ${JSON.stringify(x.owner ?? null)}` : "not listed");
  }
}

async function liveConformance(id: string, dir: string, m: RuntimeManifest, expect: Json, say: (chart: string, what: string, ok: boolean, detail: string) => void): Promise<void> {
  const home = process.env.ALTA_USER_HOME;
  if (!home) { say("-", "live", false, "--live needs ALTA_USER_HOME: the home of the runtime to test (a test machine's own, or a temporary one with the sandbox on)"); return; }
  const side = await serverSide();
  if ("error" in side) { say("-", "live", false, side.error); return; }
  const { R, RI, C } = side;
  if (!R.adapter(id)) { say("-", "live", false, `the server has no adapter ${id}`); return; }
  const { withDefaults } = await import("../../../core/charts/values");
  const call = async (verb: string, input: Json, mode: string, ctx: Json = {}) => { try { return await R.call(id, verb, input, mode, { log: () => {}, ...ctx }); } catch (e) { return { ok: false, error: (e as Error).message }; } };
  const det = await call("detect", {}, "check");
  say("-", "live detect", det?.present === true, det?.present ? `present${det.version ? ` ${det.version}` : ""}: ${det.detail ?? ""}` : `not present: ${det?.detail ?? det?.error ?? ""}`);
  if (det?.present !== true) return;
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const record = { id, adapter: String(m.adapter ?? "0.0.0"), target: "local", ...(typeof det.version === "string" ? { version: det.version } : {}) };
  for (const c of CONFORMANCE) {
    const e = expect.charts[c];
    if (expectedState(e.capabilities, m) === "blocked") { say(c, "live", true, `skipped: blocked on ${id}`); continue; }
    const chart = readChart(join(dir, c)) as Json;
    const rel = C.releasePath(chart.id) as string;
    if (existsSync(rel)) { say(c, "live", false, `${chart.id} is already installed in ${home}: not touched`); continue; }
    mkdirSync(dirname(rel), { recursive: true, mode: 0o700 });
    writeFileSync(rel, JSON.stringify({ chart: chart.id, version: chart.version, digest: "0".repeat(64), values: withDefaults(chart.values, {}), render: { timezone: zone },
      installedAt: new Date().toISOString(), conditions: {}, folder: join(dir, c), runtime: record, reason: "conformance" }), { mode: 0o600 });
    try {
      const schedules = ((m.capabilities as Record<string, string>).schedule ?? "none") !== "none";
      const rendered: string[] = [], forbidden: string[] = [];
      let owner: Json | undefined;
      for (const a of chart.agents ?? []) {
        const input = RI.renderInput({ chart: chart.id, agent: a.id });
        if (input.error) { say(c, `${a.id}: RenderInput`, false, input.error); continue; }
        owner = input.owner;
        for (const f of input.files) forbidden.push(...String(f.text).split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 24));
        if (typeof input.model === "string") forbidden.push(input.model);
        say(c, `${a.id}: RenderInput`, true, `${input.files.length} files, tools ${input.tools?.allow?.length ?? 0} allowed, ${input.automations?.length ?? 0} automations`);
        const card = await call("agent.render", input, "plan");
        say(c, `${a.id}: render plan`, isObj(card) && !card.error && !card.blocked && !!(card.title || card.summary), isObj(card) ? String(card.summary ?? card.title?.en ?? card.error ?? "") : "no card");
        const done = await call("agent.render", input, "apply");
        say(c, `${a.id}: render apply`, done?.ok === true, done?.ok ? "applied" : String(done?.error ?? "failed"));
        const there = await call("check", { type: "agent", id: a.id }, "check");
        say(c, `${a.id}: check agent`, there?.status === "pass", `${there?.status}: ${there?.detail ?? there?.error ?? ""}`);
        const l = await call("locate", { agent: a.id }, "check");
        const paths = new Set((Array.isArray(l?.files) ? l.files : []).map((f: Json) => f.path));
        const missing = input.files.map((f: Json) => f.path).filter((p: string) => !paths.has(p));
        say(c, `${a.id}: locate`, typeof l?.home === "string" && typeof l?.work === "string" && !missing.length, missing.length ? `not found: ${missing.join(", ")}` : `${paths.size} files; home ${l?.home}`);
        for (const au of schedules ? input.automations ?? [] : []) {
          for (const state of ["on", "off"]) {
            const r = await call("automation.set", { chart: chart.id, agent: a.id, key: au.key, state, owner: input.owner }, "apply");
            say(c, `${au.key}: ${state}`, r?.ok === true, r?.ok ? "applied" : String(r?.error ?? "failed"));
          }
        }
        if (done?.ok === true) rendered.push(a.id);
      }
      if (owner && rendered.length === (chart.agents ?? []).length) await liveObserve(R, id, c, expect.observe?.after?.[c], owner, schedules, forbidden, say);
      for (const a of chart.agents ?? []) {
        if (!rendered.includes(a.id)) continue;
        const gone = await call("agent.remove", { chart: chart.id, agent: a.id }, "apply");
        say(c, `${a.id}: remove`, gone?.ok === true, gone?.ok ? "removed (its files in the archive)" : String(gone?.error ?? "failed"));
        const after = await call("check", { type: "agent", id: a.id }, "check");
        say(c, `${a.id}: check agent after`, after?.status === "fail", `${after?.status}: ${after?.detail ?? after?.error ?? ""}`);
      }
    } finally {
      const slot = C.archiveSlot(`alta-conformance/${chart.id}`);
      mkdirSync(slot.dir, { recursive: true, mode: 0o700 });
      renameSync(rel, join(slot.dir, `release.${slot.stamp}.json`));
    }
  }
  await threadsIsolation(call, !!R.answers?.(id, "mcp.set", "apply"), dir, expect, say);
}

/**
 * The threads (expect.json `threads`, RFC 0023): the two charts of runtimes/conformance/threads pass lint, and each Alta
 * tool of the column Peer is narrowed by the manifest (left out of its map) or mapped to the unit of Alta's own server
 * of the instance, never to another unit.
 */
export async function threadsConformance(dir: string, m: RuntimeManifest, expect: Json, say: (chart: string, what: string, ok: boolean, detail: string) => void): Promise<void> {
  const e = expect.threads;
  if (!isObj(e) || !Array.isArray(e.charts)) return;
  const base = join(dir, "threads");
  const lint = await check(e.charts.map((c: string) => join(base, c)), { cwd: base });
  for (const c of e.charts as string[]) {
    const f = lint.files.find(x => x.path === c);
    say("threads", `lint ${c}`, !!f?.ok, f?.ok ? "passes alta lint" : (f?.problems ?? []).map(p => p.message ?? p.rule).join("; ") || "not found");
  }
  const tools = (m as unknown as Json).tools ?? {};
  for (const [tool, unit] of Object.entries((e.units ?? {}) as Record<string, string>)) {
    const mapped = isObj(tools.map) ? tools.map[tool] : undefined;
    const want = typeof tools.mcp === "string" ? tools.mcp.replace("{server}", "alta").replace("{tool}", unit) : undefined;
    const ok = mapped === undefined || (want !== undefined && mapped === want);
    say("threads", tool, ok, mapped === undefined ? "narrowed: left out of the map (the agent answers threads, it opens none)" : ok ? `mapped to ${mapped}, Alta's own server` : `mapped to ${String(mapped)}, not to ${want ?? "a unit of Alta's own server"}`);
  }
}

/**
 * The separation of two instances of one space (expect.json `threads.isolation`, RFC 0020 §6, RFC 0023 §10), with
 * `--live` (it writes to the runtime), through the dispatcher: each chart of `threads.charts` is rendered as its own instance of the space
 * `isolation.space` (the RenderInput the server would give: the agent's runtime name, its tools, its instance's Alta
 * server `alta`, the agents of its instance); on an adapter that registers MCP servers (`mcp.set`), each instance's Alta
 * server is registered for its own agents, as the server's executor alta.connect does. Then the check `agent { id, server }` must fail for the other instance's
 * Alta server (never reached) and pass for its own on such an adapter; every server
 * and every agent is taken away after.
 */
export async function threadsIsolation(call: (verb: string, input: Json, mode: string, ctx?: Json) => Promise<Json>, registers: boolean, dir: string, expect: Json,
  say: (chart: string, what: string, ok: boolean, detail: string) => void): Promise<void> {
  const e = expect.threads, iso = e?.isolation;
  if (!isObj(iso) || typeof iso.space !== "string" || !Array.isArray(e.charts)) return;
  const charts = (e.charts as string[]).map(c => readChart(join(dir, "threads", c)) as Json);
  const altaOf = (c: Json) => altaServerName(iso.space, c.id);
  const rendered: { chart: Json; agent: string }[] = [];
  for (const c of charts) {
    const agents = (c.agents ?? []) as Json[];
    for (const a of agents) {
      const input = { chart: c.id, agent: runtimeName(iso.space, a.id), owner: { chart: c.id, revision: 1, space: iso.space }, files: [],
        ...(a.permissions?.tools ? { tools: { allow: a.permissions.tools.allow ?? [], deny: a.permissions.tools.deny ?? [] } } : {}),
        alta: altaOf(c), instanceAgents: agents.map(x => runtimeName(iso.space, x.id)) };
      const r = await call("agent.render", input, "apply");
      say("threads", `${input.agent}: render`, r?.ok === true, r?.ok ? `rendered as an instance of ${iso.space}, Alta's server ${input.alta}` : String(r?.error ?? "failed"));
      if (r?.ok === true) rendered.push({ chart: c, agent: input.agent });
    }
  }
  // Each instance's own Alta server (server/alta-mcp/connect.mjs): the same input, with a token nothing accepts.
  const alta = (c: Json, off = false) => ({ chart: c.id, server: ALTA_SERVER, name: altaOf(c), owner: { chart: c.id, revision: 1, space: iso.space },
    step: { do: off ? "mcp.remove" : "mcp.add", args: { chart: c.id, server: ALTA_SERVER } },
    ...(off ? { state: "off" } : {
      agents: rendered.filter(r => r.chart === c).map(r => r.agent),
      http: { url: "http://127.0.0.1:9/mcp", transport: "streamable-http", headers: { Authorization: { secret: "secret1", prefix: "Bearer " } } },
      secrets: [{ arg: "secret1", label: { en: "A token of the conformance test", fr: "Un jeton du test de conformité" } }],
    }) });
  const connected: Json[] = [];
  if (registers) for (const c of charts) {
    if (!rendered.some(r => r.chart === c)) continue;
    const r = await call("mcp.set", alta(c), "apply", { secrets: { secret1: randomBytes(32).toString("hex") } });
    say("threads", `${altaOf(c)}: register`, r?.ok === true, r?.ok ? `registered for the agents of ${c.id} only` : String(r?.error ?? "failed"));
    if (r?.ok === true) connected.push(c);
  }
  for (const { chart, agent } of rendered) {
    for (const other of charts) {
      const server = altaOf(other), own = other.id === chart.id;
      const k = await call("check", { type: "agent", id: agent, server }, "check");
      if (own) {
        const ok = registers ? k?.status === "pass" : k?.status !== "unverifiable";
        say("threads", `${agent}: own server`, ok, `${k?.status}: ${k?.detail ?? k?.error ?? ""}${registers ? "" : " (this adapter registers no MCP server)"}`);
      } else say("threads", `${agent}: not ${other.id}'s server`, k?.status === "fail", `${k?.status}: ${k?.detail ?? k?.error ?? ""}`);
    }
  }
  for (const c of connected) {
    const gone = await call("mcp.set", alta(c, true), "apply");
    if (gone?.ok !== true) say("threads", `${altaOf(c)}: take away`, false, String(gone?.error ?? "failed"));
  }
  for (const { chart, agent } of rendered) {
    const gone = await call("agent.remove", { chart: chart.id, agent }, "apply");
    if (gone?.ok !== true) say("threads", `${agent}: remove`, false, String(gone?.error ?? "failed"));
  }
}

export async function runtimeTest(id: string | undefined, o: { json?: boolean; live?: boolean }, io: RuntimeIO): Promise<number> {
  if (!id || !RUNTIME_ID.test(id)) { io.err("alta runtime test <id>: the id of an adapter (alta runtime list)"); return 2; }
  const found = findManifest(id, io.cwd);
  if (!found.manifest) { io.err(found.error!); return 1; }
  const dir = conformanceDir(io.cwd);
  if (!dir) { io.err("the conformance charts are not here: run it in the Alta OS repository (runtimes/conformance/)"); return 2; }
  const lines: TestLine[] = [];
  const say = (chart: string, what: string, ok: boolean, detail: string) => lines.push({ chart, what, ok, detail });

  // The manifest.
  const problems = checkRuntime(found.manifest);
  say("-", "manifest", !problems.length, problems.length ? problems.map(p => `${p.at}: ${p.msg} [${p.id}]`).join("; ") : `${id} passes the rules of ${RUNTIME_SCHEMA}`);
  const m = found.manifest as RuntimeManifest;
  if (!problems.length) {
    const expect = JSON.parse(readFileSync(join(dir, "expect.json"), "utf8")) as { charts: Record<string, { capabilities: Record<string, "required" | "optional">; cases?: Json[] }> };
    // Lint, then each chart on this runtime.
    const lint = await check(CONFORMANCE.map(c => join(dir, c)), { cwd: dir });
    for (const c of CONFORMANCE) {
      const e = expect.charts[c];
      const f = lint.files.find(x => x.path === c);
      say(c, "lint", !!f?.ok, f?.ok ? "passes alta lint" : (f?.problems ?? []).map(p => p.message ?? p.rule).join("; ") || "not found");
      const chart = readChart(join(dir, c)) as Json;
      const req = requiredCapabilities(chart);
      const got = Object.fromEntries(req.map(r => [r.cap, r.sources.every(s => s.optional) ? "optional" : "required"]));
      const same = JSON.stringify(Object.entries(got).sort()) === JSON.stringify(Object.entries(e.capabilities).sort());
      say(c, "capabilities", same, same ? Object.entries(got).map(([k, v]) => v === "optional" ? `${k} (optional)` : k).join(", ") : `computed ${JSON.stringify(got)}, expected ${JSON.stringify(e.capabilities)}`);
      // On this runtime: degrade and bindRuntime agree with what its levels promise.
      const run = (man: RuntimeManifest, want: Degrade["state"], label: string, leftOut?: string[]) => {
        const d = degrade(req, man);
        const b = bindRuntime(chart, { runtime: man.id }, undefined, [man]);
        const bindOk = want === "blocked" ? !b.ok && b.reason === "RuntimeLacks" : b.ok && b.id === man.id;
        const leftOk = !leftOut || JSON.stringify(d.leftOut) === JSON.stringify(leftOut);
        const ok = d.state === want && bindOk && leftOk;
        say(c, label, ok, `${d.state}${d.leftOut.length && d.state !== "blocked" ? ` without ${d.leftOut.join(", ")}` : ""}${b.ok ? "" : ` (${b.why.en})`}${ok ? "" : `; expected ${want}${leftOut ? ` without ${leftOut.join(", ")}` : ""}`}`);
      };
      run(m, expectedState(e.capabilities, m), `on ${id}`);
      for (const k of e.cases ?? []) {
        if (typeof k.runtime === "string") { if (k.runtime === id) run(m, k.state, `case on ${id}`, k.leftOut); continue; }
        if (Array.isArray(k.lacks)) {
          const lacking = { ...m, capabilities: { ...m.capabilities, ...Object.fromEntries(k.lacks.map((x: string) => [x, "none"])) } } as RuntimeManifest;
          // A case says what happens when a capability is missing; it only tests this runtime when it offers the rest.
          if (expectedState(e.capabilities, lacking) !== k.state) { say(c, `case without ${k.lacks.join(", ")}`, true, `skipped: ${id} lacks more than that`); continue; }
          run(lacking, k.state, `case without ${k.lacks.join(", ")}`, k.leftOut);
        }
      }
    }
    await threadsConformance(dir, m, expect as unknown as Json, say);
    // The adapter's own code: only with the sandbox on (a temporary home, the fakes only).
    const file = found.dir ? join(found.dir, "adapter.mjs") : undefined;
    if (!file || !existsSync(file)) say("-", "adapter", false, `no adapter.mjs next to runtimes/${id}/runtime.json`);
    else if (!sandboxed()) say("-", "adapter", true, "skipped: its code runs only with the sandbox on (ALTA_SANDBOX=1, a temporary ALTA_USER_HOME, the fakes on ALTA_BIN_PATH)");
    else {
      try {
        const mod = (await import(/* @vite-ignore */ pathToFileURL(file).href)).default as { manifest?: unknown; verbs?: Json };
        const verbs = mod?.verbs ?? {};
        const missing = ADAPTER_VERBS.filter(v => !verbs[v]);
        const halves = WRITING_VERBS.filter(v => verbs[v] && !(typeof verbs[v].plan === "function" && typeof verbs[v].apply === "function" && typeof verbs[v].check === "function"));
        say("-", "verbs", !missing.length && !halves.length, missing.length ? `missing ${missing.join(", ")}` : halves.length ? `${halves.join(", ")}: plan, apply and check` : `the ${ADAPTER_VERBS.length} verbs, each writing one with plan, apply, check`);
        const described = await verbs.describe?.({});
        const same = JSON.stringify(described) === JSON.stringify(found.manifest);
        say("-", "describe", same, same ? "answers its runtime.json" : "does not answer its runtime.json");
        const d = await verbs.detect?.({});
        const shape = isObj(d) && typeof d.present === "boolean" && typeof d.detail === "string" && JSON.stringify(JSON.parse(JSON.stringify(d))) === JSON.stringify(d);
        say("-", "detect", shape, shape ? `${d.present ? "present" : "not present"}: ${d.detail}` : "answers { present, detail } in JSON");
      } catch (e) { say("-", "adapter", false, `could not load it: ${(e as Error).message}`); }
    }
    if (o.live) await liveConformance(id, dir, m, expect, say);
  }
  const ok = lines.every(l => l.ok);
  if (o.json) io.out(JSON.stringify({ schema: "alta.runtime-test/1", runtime: id, ok, results: lines }, null, 2));
  else io.out([...lines.map(l => `${l.ok ? "ok  " : "FAIL"} ${l.chart.padEnd(6)} ${l.what.padEnd(24)} ${l.detail}`),
    `${ok ? "conformant" : "not conformant"}: ${lines.filter(l => !l.ok).length} failed, ${lines.length} checked`].join("\n"));
  return ok ? 0 : 1;
}
