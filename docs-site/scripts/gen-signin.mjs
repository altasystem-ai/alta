#!/usr/bin/env node
// The declarations and outputs the sign-in guide shows (guides/quests/sign-in-step), produced by running its commands
// with the real `alta` in a temporary folder: `alta world new signin my-sign-in --template <flow>` for each template, then
// `alta lint my-sign-in` (docs-site/.generated/signin/). The page draws its blocks from them, so a template that
// stops passing `alta lint` breaks the docs build, not a reader.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeOrCheck } from "./lib.mjs";
import { alta } from "./gen-quickstart.mjs";

export const SIGNIN_PACK = "my-sign-in";
const FLOWS = ["link-code", "device-code", "email-link", "secret", "tool-browser"];

export function generate() {
  const files = {};
  for (const flow of FLOWS) {
    const dir = mkdtempSync(join(tmpdir(), "alta-signin-"));
    try {
      const created = alta(["world", "new", "signin", SIGNIN_PACK, "--template", flow], dir);
      const checked = alta(["check", SIGNIN_PACK], dir);
      if (created.code || checked.code) throw new Error(`the ${flow} template does not pass alta lint:\n${created.out}\n${checked.out}`);
      files[`.generated/signin/${flow}.json`] = readFileSync(join(dir, SIGNIN_PACK, "quests.json"), "utf8");
      if (flow === "link-code") {
        files[".generated/signin/new.txt"] = created.out;
        files[".generated/signin/check.txt"] = checked.out;
      }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  return files;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) writeOrCheck(generate(), process.argv.includes("--check"), "signin");
