// Starts the game server for a test: a temporary home, the fake programs of tests/fakes/, the sandbox on.
// Nothing here reads the developer's home or runs the real `openclaw`.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = join(__dirname, "..", "..");
export const FAKES = join(ROOT, "tests", "fakes");

/**
 * Environment of a sandboxed server or engine: temporary home (its own ~/.config too, even where XDG_CONFIG_HOME is
 * set, as on a CI runner), fake programs only. The host is an Apple silicon Mac (ALTA_HOST_OS, ALTA_HOST_ARCH, read
 * only in the sandbox) whatever machine runs the tests, so the Mac flows the tests describe (a Terminal window through
 * the fake `open`, the executors and charts listed for macOS) run the same on a Linux runner.
 */
export function sandboxEnv(home = mkdtempSync(join(tmpdir(), "world-test-")), extra: Record<string, string> = {}) {
  return {
    // The first round of the automatic updates comes 30 s after the start: in the middle of a test on a slow machine.
    // A test that wants it says when.
    ALTA_CHART_UPDATES_AFTER_MS: String(3600_000),
    ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_BIN_PATH: join(FAKES, "bin"), ALTA_OPENCLAW: join(FAKES, "openclaw", "openclaw"),
    FAKE_LOG: join(home, "calls.jsonl"), ALTA_TOKEN: "test-token", ALTA_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
    ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(home, ".config"), ...extra,
  };
}

/** The fake programs' journal of a home. */
export function calls(home: string): { bin: string; argv: string[]; stdinBytes?: number }[] {
  const f = join(home, "calls.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
}

export interface Running { port: number; home: string; base: string; proc: ChildProcess; out: () => string;
  /** Stops the server; resolves once it is gone, so that its home can be removed (it writes until its end). */
  stop(): Promise<void> }

/** The line the server prints once it listens, with the port it really got (`--port 0`: the system picks a free one). */
const LISTENING = /Alta server on 127\.0\.0\.1:(\d+)/;

/**
 * Starts a game server on a port the system picks (`--port 0`, never a port drawn at random that another test file
 * may hold) and waits for the line that names the real port. `args` come after `--port 0`; `script` and `cwd` serve a
 * staged copy of the server (`alta world dev`). Refused with the server's output if it ends or says nothing in time.
 */
export async function launchServer(args: string[], opts: { env: Record<string, string>; home?: string; script?: string; cwd?: string; timeoutMs?: number }): Promise<Running> {
  const proc = spawn(process.execPath, [opts.script ?? join(ROOT, "server/server.mjs"), "--port", "0", ...args], { cwd: opts.cwd, env: { ...process.env, ...opts.env }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "";
  const port = await new Promise<number | undefined>(resolve => {
    const t = setTimeout(() => resolve(undefined), opts.timeoutMs ?? 8000);
    const read = (c: Buffer) => { out += c; const m = LISTENING.exec(out); if (m) { clearTimeout(t); resolve(Number(m[1])); } };
    proc.stdout!.on("data", read);
    proc.stderr!.on("data", read);
    proc.on("exit", () => { clearTimeout(t); resolve(undefined); });
  });
  if (port === undefined) { proc.kill(); throw new Error(`server did not start: ${out}`); }
  return { port, home: opts.home ?? opts.env.ALTA_USER_HOME, base: `http://127.0.0.1:${port}`, proc, out: () => out, stop: () => new Promise<void>(gone => {
    if (proc.exitCode !== null || proc.signalCode !== null) return gone();
    const late = setTimeout(() => proc.kill("SIGKILL"), 5000);
    proc.once("exit", () => { clearTimeout(late); gone(); });
    proc.kill();
  }) };
}

/**
 * Waits for the document a server writes soon after its start (readAccountsAtStart), and removes it: a test that places
 * a document of its own under a live server does it after, or a slow start would write over it.
 */
export async function pastFirstDocument(home: string, timeoutMs = 15000) {
  const f = join(home, ".local/state/alta/system.json");
  for (const end = Date.now() + timeoutMs; !existsSync(f); await new Promise(r => setTimeout(r, 50)))
    if (Date.now() > end) throw new Error("the server wrote no document after its start");
  rmSync(f);
}

export async function startServer(args: string[] = [], env: Record<string, string> = {}): Promise<Running> {
  const e = sandboxEnv(undefined, env);
  return launchServer(["--demo", ...args], { env: e, home: e.ALTA_USER_HOME });
}

/** Runs the server and waits for it to exit (for refusals at start). */
export function runServer(args: string[], env: Record<string, string>): Promise<{ code: number | null; out: string }> {
  return new Promise(resolve => {
    let out = "";
    // `--port 0`: should a refusal fail and the server start, it holds no port another test file uses.
    const p = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "0", ...args], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    p.stdout!.on("data", c => { out += c; }); p.stderr!.on("data", c => { out += c; });
    const t = setTimeout(() => p.kill(), 5000);
    p.on("exit", code => { clearTimeout(t); resolve({ code, out }); });
  });
}
