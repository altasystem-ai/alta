// A file's path is read from its address with `fileURLToPath`, never with `.pathname`: that one keeps a space written
// %20, so the file is never found in a folder with a space, which "Alta OS.app" is (the guard ran no repair there,
// a virtual Mac, 2026-12-22).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const ROOT = resolve(__dirname, "..");

it("no file reads its own path with `import.meta.url` and `.pathname`", () => {
  const files = execFileSync("git", ["ls-files", "*.mjs", "*.js", "*.ts", "*.tsx"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").filter(f => f && existsSync(join(ROOT, f)));
  expect(files.length).toBeGreaterThan(100);
  expect(files.filter(f => /import\.meta\.url\s*\)\s*\.pathname/.test(readFileSync(join(ROOT, f), "utf8")))).toEqual([]);
});
