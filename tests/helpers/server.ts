// Starts the game server for a test: a temporary home, the fake programs of tests/fakes/, the sandbox on.
// Nothing here reads the developer's home or runs the real `openclaw`.
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const ROOT = join(__dirname, "..", "..");
export const FAKES = join(ROOT, "tests", "fakes");

/**
 * Environment of a sandboxed server or engine: temporary home (its own ~/.config too, even where XDG_CONFIG_HOME is
 * set, as on a CI runner), fake programs only. The host is an Apple silicon Mac (WORLD_HOST_OS, WORLD_HOST_ARCH, read
 * only in the sandbox) whatever machine runs the tests, so the Mac flows the tests describe (a Terminal window through
 * the fake `open`, the executors and charts listed for macOS) run the same on a Linux runner.
 */
export function sandboxEnv(home = mkdtempSync(join(tmpdir(), "world-test-")), extra: Record<string, string> = {}) {
  return {
    WORLD_HOME: home, WORLD_SANDBOX: "1", WORLD_BIN_PATH: join(FAKES, "bin"), WORLD_OPENCLAW: join(FAKES, "openclaw", "openclaw"),
    FAKE_LOG: join(home, "calls.jsonl"), WORLD_TOKEN: "test-token", WORLD_HOST_MACHINE: "cpu:8,memory:16Gi,disk:100Gi,gpu:1",
    WORLD_HOST_OS: "macos", WORLD_HOST_ARCH: "arm64", XDG_CONFIG_HOME: join(home, ".config"), ...extra,
  };
}

/** The fake programs' journal of a home. */
export function calls(home: string): { bin: string; argv: string[]; stdinBytes?: number }[] {
  const f = join(home, "calls.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
}

export interface Running { port: number; home: string; base: string; proc: ChildProcess; out: () => string; stop(): void }

export async function startServer(args: string[] = [], env: Record<string, string> = {}): Promise<Running> {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const e = sandboxEnv(undefined, env);
  let out = "";
  const proc = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--demo", "--port", String(port), ...args], { env: { ...process.env, ...e }, stdio: ["ignore", "pipe", "pipe"] });
  proc.stdout!.on("data", c => { out += c; });
  proc.stderr!.on("data", c => { out += c; });
  const ok = await new Promise<boolean>(resolve => {
    const t = setTimeout(() => resolve(false), 8000);
    const check = () => { if (/World server on/.test(out)) { clearTimeout(t); resolve(true); } };
    proc.stdout!.on("data", check);
    proc.on("exit", () => { clearTimeout(t); resolve(false); });
  });
  if (!ok) { proc.kill(); throw new Error(`server did not start: ${out}`); }
  return { port, home: e.WORLD_HOME, base: `http://127.0.0.1:${port}`, proc, out: () => out, stop: () => proc.kill() };
}

/** Runs the server and waits for it to exit (for refusals at start). */
export function runServer(args: string[], env: Record<string, string>): Promise<{ code: number | null; out: string }> {
  return new Promise(resolve => {
    let out = "";
    const p = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", "20999", ...args], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    p.stdout!.on("data", c => { out += c; }); p.stderr!.on("data", c => { out += c; });
    const t = setTimeout(() => p.kill(), 5000);
    p.on("exit", code => { clearTimeout(t); resolve({ code, out }); });
  });
}
