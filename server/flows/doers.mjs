// How a step is done (docs/standards/alta-flow-0.1.md §5): a script of the flow's folder, or an agent. A person's step
// is not done here: the engine waits for their answer. Every doer returns an Outcome of core/flows/run.ts and never
// throws. Nothing here knows an engine: the local engine and the Inngest runner call the same functions.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { CHART_COPY, chartCopy, chartFolder, flowsHome, isSpace, spacesFlowsHome } from "./store.mjs";
import { readChart } from "../lib/chart-file.mjs";
import { core } from "../lib/core.mjs";
import { holdBack } from "../activity/activity.mjs";
import { onEnded, stopChild } from "../lib/child.mjs";
import { limitEnd } from "../lib/limit.mjs";
import { unreachedUntil } from "../lib/unreached.mjs";

const { engineSecret } = await core("flows/flow.ts");
const { cutSaid, mapSaid, readSaid, saidEn } = await core("flows/said.ts");
const MAX_OUT = 1024 * 1024;
/**
 * What a failed program said, in one line: from its last error line when it has one (a Node stack ends with the
 * runtime's own frames and its version, which say nothing of the cause), else its last three lines.
 */
export const tail = (s, n = 400) => {
  const lines = String(s).trim().split("\n");
  const at = lines.findLastIndex(l => /^\s*(\w*Error|Exception|Traceback|error)\b[:\s]/i.test(l) && !/^\s+at /.test(l));
  return (at >= 0 ? lines.slice(at, at + 2) : lines.slice(-3)).map(l => l.trim()).join(" ").slice(-n);
};

const NO_ANSWER = { en: "the agent did not answer", fr: "l'agent n'a pas répondu" };

/**
 * Why a script failed (alta-flow §5.2): what its last line says (`{"error": …}`, in both languages), else the end of
 * its standard error, else that last line as it is; undefined when it said nothing.
 */
export function whyFailed(r) {
  const last = r.out.trim().split("\n").at(-1).trim();
  try { const said = readSaid(JSON.parse(last)?.error); if (said) return cutSaid(said, 400); } catch { /* not JSON: words */ }
  return tail(r.err) || last.slice(-400) || undefined;
}

/** The program that starts a script, from its extension (closed, SCRIPT_RUNNERS of core/flows/flow.ts). */
export function interpreter(path) {
  const ext = /\.([a-z]+)$/.exec(path)?.[1];
  if (ext === "mjs" || ext === "js") return process.execPath;
  if (ext === "py") return "python3";
  if (ext === "sh") return "/bin/sh";
  return null;
}

/**
 * The secrets of the flows of a space, NAME=value lines, mode 600: `<flows home>/secrets.env` for the machine and
 * `default`, `<flows home>/spaces/<space>/secrets.env` for another space, whose flows never use another's.
 */
export const secretsFile = space => (isSpace(space) && space !== "default" ? join(spacesFlowsHome(), space, "secrets.env") : join(flowsHome(), "secrets.env"));

/** The value a space's secrets file holds for a name: what every engine reads, the worker's too. */
function kept(name, space) {
  // The engine's own variables (ALTA_*, INNGEST_*: the page's token, the host's key) never go to a step, whatever the
  // flow says (core/flows/flow.ts `engineSecret`; the check refuses such a flow before it runs).
  if (!name || engineSecret(name)) return undefined;
  const file = secretsFile(space);
  if (!existsSync(file)) return undefined;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && m[1] === name) return m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  return undefined;
}

/** The value of a secret a service names, for a flow of `space`: its secrets file, else the environment of the engine that runs the step. */
export const secretValue = (name, space) => kept(name, space) ?? (name && !engineSecret(name) ? process.env[name] || undefined : undefined);

/** Whether a secret is in the space's secrets file. This process's environment says nothing of the worker's: it is not looked at. */
export const secretKept = (name, space) => !!kept(name, space);

/** Where a secret goes when it is not in the engine's environment (shown to the owner: the default path with `~`). */
export const secretsPlace = space => {
  const file = secretsFile(space);
  const home = process.env.HOME;
  return home && file.startsWith(home + "/") ? `~${file.slice(home.length)}` : file;
};

/**
 * The secrets a flow's steps need (alta-flow §7): one per service that names a `secret` and that a script step uses, with
 * whether it is set here (its space's secrets file, else this process's environment). Never the value.
 */
export function flowSecrets(flow, space) {
  const used = new Set((flow.steps ?? []).filter(s => s.by === "script").map(s => s.service).filter(Boolean));
  const out = [];
  for (const sv of flow.services ?? []) {
    if (!sv.secret || !used.has(sv.id) || out.some(x => x.name === sv.secret)) continue;
    out.push({ name: sv.secret, service: sv.id, set: !!secretValue(sv.secret, space) });
  }
  return out;
}

/** Why a run of the flow cannot start for want of a secret, one line per missing secret (empty: none missing). */
export function secretProblems(flow, space) {
  return flowSecrets(flow, space).filter(x => !x.set).map(x =>
    `the secret ${x.name} (service ${x.service}) is not set: add a line ${x.name}=<value> to ${secretsPlace(space)} (mode 600), or set it in the engine's environment`);
}

/** Runs a child with a constant argv, the text on standard input, a time limit; keeps its output in `log`. */
export function runChild(argv, { cwd, env, stdin, timeoutMs, log, signal }) {
  return new Promise(resolve => {
    let out = "", err = "", done = false, child, timer;
    const cancel = () => { stopChild(child, 5000); finish({ code: -1, out, err: `${err}\ncancelled` }); };
    const finish = r => { if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener("abort", cancel); if (log) { try { writeFileSync(log, `$ ${argv.join(" ")}\n--- message\n${stdin ?? ""}\n--- stdout\n${out}\n--- stderr\n${err}\n--- ${JSON.stringify(r)}\n`, { mode: 0o600 }); } catch { /* the log is best effort */ } } resolve(r); };
    try { child = spawn(argv[0], argv.slice(1), { cwd, env, stdio: ["pipe", "pipe", "pipe"] }); }
    catch (e) { return finish({ code: -1, out, err: String(e?.message ?? e) }); }
    timer = setTimeout(() => { stopChild(child, 5000); finish({ code: -1, out, err: `${err}\ntimed out after ${Math.round(timeoutMs / 1000)} s` }); }, timeoutMs);
    child.stdout.setEncoding("utf8").on("data", c => { if (out.length < MAX_OUT) out += c; });
    child.stderr.setEncoding("utf8").on("data", c => { if (err.length < MAX_OUT) err += c; });
    if (signal?.aborted) cancel(); else signal?.addEventListener("abort", cancel, { once: true });
    child.on("error", e => finish({ code: -1, out, err: `${err}\n${e.message}` }));
    onEnded(child, code => finish({ code, out, err }));
    child.stdin.on("error", () => {});
    child.stdin.end(stdin ?? "");
  });
}

const logFile = (dir, input, by) => {
  mkdirSync(join(dir, "logs"), { recursive: true });
  return join(dir, "logs", `${input.step}${input.item ? "@" + input.item : ""}.r${input.round}.${by}.${Date.now()}.log`);
};
const makeWrites = input => { for (const w of Object.values(input.writes ?? {})) mkdirSync(w, { recursive: true }); };

/**
 * A script step: `<interpreter> <flow folder>/<run>` in the run's folder, the step's JSON (scriptInput) on standard input,
 * a small environment (PATH, HOME, LANG, the run and step, and the one secret its service names). Exit 0 is success; the
 * last line of its output may be `{"verdict":…,"comment":…,"note":…}`. Any other exit is a failure: `whyFailed`.
 */
export async function doScript({ flowDir, step, secret, input, timeoutMs, parse, signal }) {
  const exe = interpreter(step.run);
  if (!exe) return { ok: false, final: true, error: { en: `no interpreter for ${step.run}`, fr: `aucun interpréteur pour ${step.run}` } };
  const path = join(flowDir, step.run);
  if (!existsSync(path)) return { ok: false, final: true, error: { en: `${step.run} is not in the flow's folder`, fr: `${step.run} n'est pas dans le dossier du flow` } };
  makeWrites(input);
  const env = { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: process.env.HOME ?? "", LANG: process.env.LANG ?? "C.UTF-8",
    ALTA_FLOW_RUN: input.run, ALTA_FLOW_STEP: input.step, ALTA_FLOW_DIR: input.dir, ...(input.item ? { ALTA_FLOW_ITEM: input.item } : {}),
    // The run's space (RFC 0020 §7): what `alta-event emit` and the SDK's `emit` say when none is given.
    ...(input.space ? { ALTA_SPACE: input.space } : {}),
    // The flow's own settings: the engine's variables named FLOW_* (never a secret: those go through a service).
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^FLOW_[A-Z0-9_]+$/.test(k))),
    // In the Mac app the server's own program is the app (Electron): it runs a script as Node only when told so.
    ...(exe === process.execPath && process.versions.electron ? { ELECTRON_RUN_AS_NODE: "1" } : {}) };
  if (secret) {
    const v = secretValue(secret, input.space);
    if (!v) return { ok: false, final: true, error: { en: `the secret ${secret} is not set: add a line ${secret}=<value> to ${secretsPlace(input.space)} (mode 600), or set it in the engine's environment`,
      fr: `le secret ${secret} n'est pas défini : ajouter une ligne ${secret}=<valeur> à ${secretsPlace(input.space)} (mode 600), ou le définir dans l'environnement du moteur` } };
    env[secret] = v;
  }
  const r = await runChild([exe, path], { cwd: input.dir, env, stdin: JSON.stringify(input), timeoutMs, log: logFile(input.dir, input, "script"), signal });
  if (r.code !== 0) return { ok: false, error: whyFailed(r) ?? { en: `${step.run} exited with ${r.code}`, fr: `${step.run} s'est arrêté avec le code ${r.code}` } };
  return parse(r.out);
}

// Alta tools (alta-runtime §6) → Claude Code's own tool names, for the `claude` agent doer.
const CLAUDE_TOOLS = { "fs.read": ["Read", "Glob", "Grep"], "fs.write": ["Write"], "fs.edit": ["Edit"], "fs.patch": ["Edit"], "shell.run": ["Bash"],
  "web.fetch": ["WebFetch"], "web.search": ["WebSearch"] };

/**
 * Who an agent of the flow's chart is, for the `claude` doer: its files (SOUL.md, AGENTS.md…), said before each message,
 * and its Claude model, from the chart the copy of the flow carries (store.mjs `CHART_COPY`). A model pinned to another
 * provider cannot run in Claude Code: an error, never a silent change of model.
 */
const modelOf = (chart, agent) => typeof agent?.model === "string" ? (agent.model.startsWith("need:") ? chart?.needs?.[agent.model.slice(5)]?.model : undefined) : agent?.model?.id;

/**
 * What stops a flow from running through Claude Code, before any step runs: a step tool Claude Code is not given (an MCP
 * server's, a browser, a message to another agent: it would be dropped silently), an agent pinned to a model of another
 * provider. `folder`: the flow's folder (its chart next to it) or a copy (its .chart/).
 */
export function claudeProblems(folder, flow) {
  const from = chartFolder(folder, flow);
  let chart = null;
  try { chart = from ? readChart(from) : null; } catch { /* no readable chart: no agent pinned */ }
  const p = [];
  for (const s of flow?.steps ?? []) {
    if (s?.by !== "agent") continue;
    const other = (s.tools ?? []).filter(t => !CLAUDE_TOOLS[t]);
    if (other.length) p.push(`${s.id}: Claude Code is not given ${other.join(", ")} (it gets ${Object.keys(CLAUDE_TOOLS).join(", ")}): take it off the step, or run the flow on the machine's runtime`);
    const m = modelOf(chart, chart?.agents?.find(a => a?.id === s.agent));
    if (m && !m.startsWith("anthropic/")) p.push(`${s.id}: the agent ${s.agent} is pinned to ${m}: Claude Code runs Claude models only (pin an anthropic/ model, or call that model from a script step)`);
  }
  return [...new Set(p)];
}

/**
 * The preamble (and the model, when pinned) of a chart's agent for Claude Code, or why Claude Code cannot be it.
 * @param {string} flowDir
 * @param {string} id
 * @returns {{ preamble?: string, model?: string, error?: { en: string, fr: string } }}
 */
export function claudeAgent(flowDir, id) {
  const chart = chartCopy(flowDir);
  const agent = chart?.agents?.find(a => a?.id === id);
  if (!agent) return { preamble: "" };
  const m = modelOf(chart, agent);
  if (m && !m.startsWith("anthropic/")) return { error: { en: `the agent ${id} is pinned to ${m}: Claude Code runs Claude models only (run the flow on the machine's runtime, or call that model from a script step)`,
    fr: `l'agent ${id} est fixé sur ${m} : Claude Code ne lance que des modèles Claude (lancer le flow sur le runtime de la machine, ou appeler ce modèle depuis une étape script)` } };
  const files = (agent.files ?? []).flatMap(f => f.from ?? []).flatMap(f => { try { return [readFileSync(join(flowDir, CHART_COPY, f), "utf8").trim()]; } catch { return []; } });
  return { ...(m ? { model: m.slice("anthropic/".length) } : {}), preamble: files.length ? `# Who you are: ${id}\n\n${files.join("\n\n")}\n\n---\n\n` : "" };
}

/**
 * The environment Claude Code is started with (alta-flow §5.1): what it needs to reach its model, and nothing else of
 * the engine's. A service's secret, a token of the machine or a cloud key the engine holds never reaches an agent (nor
 * its shell). Kept: the system's few (PATH, HOME, LANG, …), the proxy and certificate ones, every ANTHROPIC_* and
 * CLAUDE_*, the cloud's own when Claude Code is set to go through it (AWS_* for Bedrock, GOOGLE_* and CLOUD_ML_* for
 * Vertex), and the names the owner lists in ALTA_FLOW_AGENT_ENV (comma-separated).
 */
export function claudeEnv(from = process.env) {
  const base = new Set(["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "TERM", "TZ", "TMPDIR",
    "HTTPS_PROXY", "HTTP_PROXY", "NO_PROXY", "https_proxy", "http_proxy", "no_proxy", "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE"]);
  const extra = new Set(String(from.ALTA_FLOW_AGENT_ENV ?? "").split(",").map(x => x.trim()).filter(Boolean));
  // Claude Code's own settings, a closed list: its login, its provider and its limits. Never those of a Claude Code
  // session the engine was started from (its ids, its account, its tokens, its many internal switches).
  const claude = new Set(["CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDE_CODE_USE_BEDROCK", "CLAUDE_CODE_USE_VERTEX",
    "CLAUDE_CODE_USE_FOUNDRY", "CLAUDE_CODE_SKIP_BEDROCK_AUTH", "CLAUDE_CODE_SKIP_VERTEX_AUTH", "CLAUDE_CODE_SKIP_FOUNDRY_AUTH",
    "CLAUDE_CODE_MAX_OUTPUT_TOKENS", "CLAUDE_CODE_API_KEY_HELPER_TTL_MS", "CLAUDE_CODE_CLIENT_CERT", "CLAUDE_CODE_CLIENT_KEY",
    "CLAUDE_CODE_CLIENT_KEY_PASSPHRASE", "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "CLAUDE_CODE_SUBAGENT_MODEL"]);
  const keep = k => base.has(k) || extra.has(k) || /^ANTHROPIC_/.test(k) || claude.has(k) || /^(LC|XDG)_/.test(k)
    || (!!from.CLAUDE_CODE_USE_BEDROCK && /^AWS_/.test(k)) || (!!from.CLAUDE_CODE_USE_VERTEX && /^(GOOGLE|CLOUD_ML|VERTEX)_/.test(k));
  return Object.fromEntries(Object.entries(from).filter(([k, v]) => v !== undefined && keep(k)));
}

/**
 * An agent step. `via` says how the agent is reached:
 * - "runtime": the bound runtime's verb `send` (alta-runtime §3), as a mission is sent, whatever the adapter;
 * - "claude": Claude Code on this machine (`claude -p`), the message on standard input, its tools limited to the
 *   step's `tools` translated, working in the run's folder;
 * - a function `(agent, text, ctx) => Promise<{ ok, reply?, error? }>`, for tests and for other engines.
 * @param {{ via?: string | ((agent: string, text: string, ctx: any) => Promise<any>), chart?: any, flowDir?: string,
 *   step: any, input: any, text: string, session?: string, timeoutMs?: number, parse?: any, signal?: AbortSignal, attempt?: number }} opts
 */
export async function doAgent({ via = process.env.ALTA_FLOW_AGENTS ?? "runtime", chart, flowDir, step, input, text, session, timeoutMs, parse, signal, attempt }) {
  makeWrites(input);
  // The cap of messages of the day (alta-activity-0.1 §3): this step's `agent.asked` is journaled when the step began.
  // The step waits for the owner's next day, like an account at its limit; a cap of 0 is lifted by no day: it fails.
  const held = holdBack({ space: input?.space, agent: typeof chart === "string" ? `${chart}/${step.agent}` : step.agent, via: "flow", counted: true,
    run: input?.run, flow: input?.flow?.id, step: step.id, item: input?.item, attempt });
  if (held) return { ok: false, error: held.error, ...(held.until ? { until: held.until } : { final: true }) };
  let r, log = null;
  try {
    if (typeof via === "function") r = await via(step.agent, text, { chart, step, input, session, signal });
    else if (via === "claude") {
      const who = flowDir ? claudeAgent(flowDir, step.agent) : { preamble: "" };
      if (who.error) return { ok: false, final: true, error: who.error };
      const dropped = (step.tools ?? []).filter(t => !CLAUDE_TOOLS[t]);
      if (dropped.length) return { ok: false, final: true, error: { en: `Claude Code is not given ${dropped.join(", ")}: take it off the step, or run the flow on the machine's runtime`,
        fr: `Claude Code ne reçoit pas ${dropped.join(", ")} : le retirer de l'étape, ou lancer le flow sur le runtime de la machine` } };
      const tools = [...new Set((step.tools ?? ["fs.read", "fs.write"]).flatMap(t => CLAUDE_TOOLS[t] ?? []))];
      // Only the step's tools exist (--tools), allowed without a prompt (--allowedTools); the file tools stay in the
      // run's folder and no settings, MCP server or hook of the machine's Claude Code is loaded (--restricted,
      // --strict-mcp-config): an agent does what its step says, the same on every machine. Its session is not kept
      // (--no-session-persistence): what it read stays in the run's folder.
      const argv = [process.env.ALTA_FLOW_CLAUDE ?? "claude", "-p", "--output-format", "text", "--add-dir", input.dir,
        "--restricted", "--strict-mcp-config", "--no-session-persistence", "--tools", tools.join(","),
        ...(who.model ? ["--model", who.model] : []), ...(tools.length ? ["--allowedTools", tools.join(",")] : [])];
      log = logFile(input.dir, input, "agent");
      const c = await runChild(argv, { cwd: input.dir, env: claudeEnv(), stdin: who.preamble + text, timeoutMs, log, signal });
      r = c.code === 0 ? { ok: true, reply: c.out } : { ok: false, error: tail(c.err) || tail(c.out) || NO_ANSWER, said: `${c.err}\n${c.out}` };
    } else if (via === "runtime") {
      const rt = await import("../runtimes/index.mjs");
      // A run of a space other than default speaks to the agent of its instance, `<space>--<agent>` (RFC 0020 §5, §7).
      const space = input?.space && input.space !== "default" ? input.space : null;
      // An agent of the instance that is the machine's main agent (RFC 0032, its release's `main`) is the runtime's `main`.
      const { agentRuntimeName } = await import("../lib/charts.mjs");
      const agent = typeof chart === "string" ? agentRuntimeName(chart, space ?? "default", step.agent) : space ? `${space}--${step.agent}` : step.agent;
      r = await rt.call(rt.boundRuntime(chart, space ?? undefined), "send", { agent, text, ...(session ? { session, dir: input.dir } : {}), timeoutMs }, "apply", { signal });
    } else r = { ok: false, error: `unknown agent doer ${via}` };
  } catch (e) { r = { ok: false, error: String(e?.message ?? e) }; }
  // What was sent and what came back is kept in the run's logs/ (§7), as for Claude Code and scripts.
  if (!log) {
    log = logFile(input.dir, input, "agent");
    const said = r?.ok ? `--- reply\n${String(r.reply ?? "")}` : `--- error\n${saidEn(r?.error ?? NO_ANSWER)}`;
    try { writeFileSync(log, `agent ${step.agent}${session ? ` · session ${session}` : ""}\n--- message\n${text}\n${said}\n`, { mode: 0o600 }); } catch { /* the log is best effort */ }
  }
  if (!r?.ok) {
    // However the agent is reached: an account at its limit, or a service out of reach, is read in the words said.
    const error = r?.error ?? NO_ANSWER, said = r?.said ?? saidEn(error);
    const until = r?.until ?? limitEnd(said) ?? unreachedUntil(said);
    return { ok: false, error, ...(until ? { until } : {}) };
  }
  const outcome = parse(String(r.reply ?? ""));
  // A refusal says where the agent's whole answer is: a weak model may refuse for no good reason.
  if (outcome.refused) return { ...outcome, error: mapSaid(outcome.error, (why, lang) => `${why} (${lang === "fr" ? "réponse entière :" : "whole answer:"} logs/${basename(log)})`) };
  return outcome;
}
