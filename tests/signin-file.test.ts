// check signin { tool } with `read: "file"` (core/runs/signin.ts): rmapi is paired when its own file is there. The file
// is never read and nothing runs. A temporary home with the fake programs of tests/fakes.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-signin-file-"));
Object.assign(process.env, sandboxEnv(home));
const signin = (await import("../server/checks/signin.mjs" as any)).default;

it("rmapi: not paired, then paired once its file is there; rmapi itself never runs", async () => {
  expect(await signin({ tool: "rmapi" })).toEqual({ status: "fail", detail: "not signed in to rmapi yet" });
  mkdirSync(join(home, "Library/Application Support/rmapi"), { recursive: true });
  writeFileSync(join(home, "Library/Application Support/rmapi/rmapi.conf"), "devicetoken: fake\n");
  expect(await signin({ tool: "rmapi" })).toEqual({ status: "pass", detail: "signed in to rmapi" });
  expect(calls(home).filter(c => c.bin === "rmapi")).toEqual([]);
});
