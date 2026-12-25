// A program found once, then removed while the server runs, is not said to be there any more (server/lib/bins.mjs).
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it, vi } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "alta-bins-")), a = join(dir, "a"), b = join(dir, "b");
afterAll(() => { vi.unstubAllEnvs(); rmSync(dir, { recursive: true, force: true }); });

it("a program removed is looked for again, elsewhere on the path or nowhere", async () => {
  vi.stubEnv("ALTA_BIN_PATH", `${a}:${b}`);
  vi.resetModules();
  const { bin } = await import("../server/lib/bins.mjs");
  for (const d of [a, b]) { mkdirSync(d); symlinkSync(process.execPath, join(d, "prog")); }
  expect(bin("prog")).toBe(join(a, "prog"));
  rmSync(join(a, "prog"));
  expect(bin("prog")).toBe(join(b, "prog"));
  rmSync(join(b, "prog"));
  expect(bin("prog")).toBe("prog");
});
