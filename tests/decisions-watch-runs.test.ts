// A step asked by a run that another process plays (the worker) reaches the queue of decisions when its record is
// written, not at the next build of the minute (alta-decisions-0.1 §6). The writer here is another program.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-watch-runs-"));
Object.assign(process.env, sandboxEnv(HOME), { ALTA_FLOWS_HOME: join(HOME, "flows") });
const { watchRuns } = await import("../server/decisions/build.mjs" as any);
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const write = (file: string) => execFileSync(process.execPath, ["-e", `
  const fs = require("node:fs"), f = process.argv[1];
  fs.mkdirSync(require("node:path").dirname(f), { recursive: true });
  fs.writeFileSync(f + ".tmp", "{}"); fs.renameSync(f + ".tmp", f);`, join(HOME, "flows/ledger", file)]);
let stop = () => {};
afterEach(() => stop());

it("a run record written by another process is told, the first one and the next; another file is not", async () => {
  let told = 0;
  stop = watchRuns(() => { told++; });
  expect(existsSync(join(HOME, "flows/ledger"))).toBe(true);
  await wait(300);
  const until = async (n: number) => { for (let i = 0; i < 50 && told <= n; i++) await wait(100); return told > n; };
  write("run-a/run.json");
  expect(await until(0)).toBe(true);
  await wait(500);
  let before = told;
  write("run-a/run.json");
  expect(await until(before)).toBe(true);
  await wait(500);
  before = told;
  write("run-a/approval.json");
  await wait(700);
  expect(told).toBe(before);
}, 20_000);
