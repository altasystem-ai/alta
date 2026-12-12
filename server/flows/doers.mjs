// How a step is done (docs/standards/alta-flow-0.1.md §5): a script of the flow's folder, or an agent. A person's step
// is not done here: the engine waits for their answer. Every doer returns an Outcome of core/flows/run.ts and never
// throws. Nothing here knows an engine: the local engine and the Inngest runner call the same functions.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { flowsHome } from "./store.mjs";

const MAX_OUT = 1024 * 1024;
const tail = (s, n = 400) => String(s).trim().split("\n").slice(-3).join(" ").slice(-n);

/** The program that starts a script, from its extension (closed, SCRIPT_RUNNERS of core/flows/flow.ts). */
export function interpreter(path) {
  const ext = /\.([a-z]+)$/.exec(path)?.[1];
  if (ext === "mjs" || ext === "js") return process.execPath;
  if (ext === "py") return "python3";
  if (ext === "sh") return "/bin/sh";
  return null;
}

/** The value of a secret a service names: the runner's environment, else `<flows home>/secrets.env` (NAME=value lines, 0600). */
export function secretValue(name) {
  if (!name) return undefined;
  if (process.env[name]) return process.env[name];
  const file = join(flowsHome(), "secrets.env");
  if (!existsSync(file)) return undefined;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (m && m[1] === name) return m[2].replace(/^["']|["']$/g, "");
  }
  return undefined;
}

/** Runs a child with a constant argv, the text on standard input, a time limit; keeps its output in `log`. */
export function runChild(argv, { cwd, env, stdin, timeoutMs, log, signal }) {
  return new Promise(resolve => {
    let out = "", err = "", done = false;
    const finish = r => { if (done) return; done = true; clearTimeout(timer); if (log) { try { writeFileSync(log, `$ ${argv.join(" ")}\n--- stdout\n${out}\n--- stderr\n${err}\n--- ${JSON.stringify(r)}\n`, { mode: 0o600 }); } catch {} } resolve(r); };
    let child;
    try { child = spawn(argv[0], argv.slice(1), { cwd, env, stdio: ["pipe", "pipe", "pipe"], signal }); }
    catch (e) { return finish({ code: -1, out, err: String(e?.message ?? e) }); }
    const timer = setTimeout(() => { child.kill("SIGTERM"); setTimeout(() => child.kill("SIGKILL"), 5000).unref?.(); finish({ code: -1, out, err: `${err}\ntimed out after ${Math.round(timeoutMs / 1000)} s` }); }, timeoutMs);
    child.stdout.on("data", c => { if (out.length < MAX_OUT) out += c; });
    child.stderr.on("data", c => { if (err.length < MAX_OUT) err += c; });
    child.on("error", e => finish({ code: -1, out, err: `${err}\n${e.message}` }));
    child.on("close", code => finish({ code: code ?? -1, out, err }));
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
 * last line of its output may be `{"verdict":…,"comment":…,"note":…}`.
 */
export async function doScript({ flowDir, step, secret, input, timeoutMs, parse, signal }) {
  const exe = interpreter(step.run);
  if (!exe) return { ok: false, final: true, error: `no interpreter for ${step.run}` };
  const path = join(flowDir, step.run);
  if (!existsSync(path)) return { ok: false, final: true, error: `${step.run} is not in the flow's folder` };
  makeWrites(input);
  const env = { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: process.env.HOME ?? "", LANG: process.env.LANG ?? "C.UTF-8",
    ALTA_FLOW_RUN: input.run, ALTA_FLOW_STEP: input.step, ALTA_FLOW_DIR: input.dir, ...(input.item ? { ALTA_FLOW_ITEM: input.item } : {}),
    // The flow's own settings: the engine's variables named FLOW_* (never a secret: those go through a service).
    ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^FLOW_[A-Z0-9_]+$/.test(k))),
    // In the Mac app the server's own program is the app (Electron): it runs a script as Node only when told so.
    ...(exe === process.execPath && process.versions.electron ? { ELECTRON_RUN_AS_NODE: "1" } : {}) };
  if (secret) {
    const v = secretValue(secret);
    if (!v) return { ok: false, final: true, error: `the secret ${secret} is not set (environment or ${join(flowsHome(), "secrets.env")})` };
    env[secret] = v;
  }
  const r = await runChild([exe, path], { cwd: input.dir, env, stdin: JSON.stringify(input), timeoutMs, log: logFile(input.dir, input, "script"), signal });
  if (r.code !== 0) return { ok: false, error: tail(r.err) || `${step.run} exited with ${r.code}` };
  return parse(r.out);
}

// Alta tools (alta-runtime §6) → Claude Code's own tool names, for the `claude` agent doer.
const CLAUDE_TOOLS = { "fs.read": ["Read", "Glob", "Grep"], "fs.write": ["Write"], "fs.edit": ["Edit"], "fs.patch": ["Edit"], "shell.run": ["Bash"],
  "web.fetch": ["WebFetch"], "web.search": ["WebSearch"] };

/**
 * An agent step. `via` says how the agent is reached:
 * - "runtime": the bound runtime's verb `send` (alta-runtime §3), as a mission is sent, whatever the adapter;
 * - "claude": Claude Code on this machine (`claude -p`), the message on standard input, its tools limited to the
 *   step's `tools` translated, working in the run's folder;
 * - a function `(agent, text, ctx) => Promise<{ ok, reply?, error? }>`, for tests and for other engines.
 */
export async function doAgent({ via = process.env.ALTA_FLOW_AGENTS ?? "runtime", chart, step, input, text, timeoutMs, parse, signal }) {
  makeWrites(input);
  let r;
  try {
    if (typeof via === "function") r = await via(step.agent, text, { chart, step, input, signal });
    else if (via === "claude") {
      const tools = [...new Set((step.tools ?? ["fs.read", "fs.write"]).flatMap(t => CLAUDE_TOOLS[t] ?? []))];
      const argv = [process.env.ALTA_FLOW_CLAUDE ?? "claude", "-p", "--output-format", "text", "--add-dir", input.dir, ...(tools.length ? ["--allowedTools", tools.join(",")] : [])];
      const c = await runChild(argv, { cwd: input.dir, env: process.env, stdin: text, timeoutMs, log: logFile(input.dir, input, "agent"), signal });
      r = c.code === 0 ? { ok: true, reply: c.out } : { ok: false, error: tail(c.err) || "claude did not answer" };
    } else if (via === "runtime") {
      const rt = await import("../runtimes/index.mjs");
      r = await rt.call(rt.boundRuntime(chart), "send", { agent: step.agent, text }, "apply", { signal });
    } else r = { ok: false, error: `unknown agent doer ${via}` };
  } catch (e) { r = { ok: false, error: String(e?.message ?? e) }; }
  if (!r?.ok) return { ok: false, error: r?.error ?? "the agent did not answer" };
  return parse(String(r.reply ?? ""));
}
