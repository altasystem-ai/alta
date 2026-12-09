#!/usr/bin/env node
// The files and outputs the quickstart shows, produced by running the quickstart's commands with the real `alta`
// in a temporary folder (docs-site/.generated/quickstart/). The page draws its blocks from them; the test
// tests/docs-snippets.test.ts replays the commands read from the page and compares.
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, writeOrCheck } from "./lib.mjs";

export const PACK = "my-first-pack";
const ALTA = join(ROOT, "tools/cli/bin/alta.mjs");

/** Runs `alta <args>` in `cwd`; returns stdout and stderr together and the exit code. */
export function alta(args, cwd) {
  try {
    return { out: execFileSync(process.execPath, [ALTA, ...args], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NO_COLOR: "1" } }), code: 0 };
  } catch (e) {
    return { out: `${e.stdout ?? ""}${e.stderr ?? ""}`, code: e.status ?? 1 };
  }
}

/**
 * Starts `alta world dev <pack>` in `cwd` on `port` and resolves once it prints the address to open (`Open: http://…`).
 * Returns that address and a `stop()` that ends the server (Ctrl+C in the quickstart).
 */
export function startDev(pack, cwd, port, timeoutMs = 240_000) {
  const child = spawn(process.execPath, [ALTA, "world", "dev", pack, "--port", String(port)], { cwd, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NO_COLOR: "1" } });
  let log = "";
  const stop = () => new Promise(r => { if (child.exitCode !== null) return r(); child.once("exit", () => r()); child.kill("SIGINT"); });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { stop(); reject(new Error(`alta world dev printed no address in time:\n${log}`)); }, timeoutMs);
    const read = c => {
      log += String(c);
      const m = log.match(/Open: (http:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve({ url: m[1], log, stop }); }
    };
    child.stdout.on("data", read);
    child.stderr.on("data", read);
    child.on("exit", code => { clearTimeout(timer); reject(new Error(`alta world dev ended (${code}):\n${log}`)); });
  });
}

/** The quickstart's step 7: the first `"kind"` of the file, misspelled. */
export const breakIt = text => text.replace('"kind": "manual"', '"knd": "manual"');

export function generate() {
  const dir = mkdtempSync(join(tmpdir(), "alta-quickstart-"));
  try {
    const created = alta(["world", "new", "quest-pack", PACK], dir);
    const file = join(dir, PACK, "quests.json");
    const quests = readFileSync(file, "utf8");
    const checked = alta(["check", PACK], dir);
    writeFileSync(file, breakIt(quests));
    const broken = alta(["check", PACK], dir);
    if (created.code || checked.code || broken.code !== 1) throw new Error(`the quickstart does not run as written:\n${created.out}\n${checked.out}\n${broken.out}`);
    return {
      ".generated/quickstart/new.txt": created.out,
      ".generated/quickstart/quests.json": quests,
      ".generated/quickstart/check.txt": checked.out,
      ".generated/quickstart/check-broken.txt": broken.out,
    };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "quickstart");
