#!/usr/bin/env node
// `alta`: the Alta OS command for authors. In the repository, it builds itself (tools/cli/dist/alta.js) when its
// sources, the SDK's or core/'s are newer than the build, then runs. Installed from the package (no sources next to
// it), it runs dist/alta.js as it is. See tools/cli/src/main.ts (the entry: tools/cli/src/world/cli.ts).
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const OUT = join(HERE, "..", "dist", "alta.js");
const SOURCES = [join(HERE, "..", "src"), join(ROOT, "packages", "sdk", "src"), join(ROOT, "core")];
/** A checkout of the repository: the CLI's sources, the SDK's and core/ are all there. */
const CHECKOUT = SOURCES.every(d => existsSync(d)) && existsSync(join(HERE, "..", "build.mjs"));

function newest(dir) {
  let t = 0;
  if (!existsSync(dir)) return t;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name), s = statSync(p);
    t = Math.max(t, s.isDirectory() ? newest(p) : s.mtimeMs);
  }
  return t;
}

// `alta mcp --author --root <dir>`: the author MCP server on stdio, in this process.
const args = process.argv.slice(2);
if (args[0] === "mcp" && args.includes("--author")) {
  const server = join(ROOT, "tools", "mcp", "author", "bin", "alta-mcp-author.mjs");
  if (!existsSync(server)) {
    console.error("alta mcp --author runs from the Alta OS repository: the author server is not part of this package");
    process.exitCode = 2;
  } else {
    process.argv = [process.argv[0], server, ...args.slice(1).filter(a => a !== "--author")];
    await import(pathToFileURL(server).href);
  }
} else if (!CHECKOUT && !existsSync(OUT)) {
  console.error(`alta: the build is missing (${OUT}); reinstall the package`);
  process.exitCode = 1;
} else {
  if (CHECKOUT && (!existsSync(OUT) || Math.max(...SOURCES.map(newest)) > statSync(OUT).mtimeMs)) {
    const { buildCli } = await import(pathToFileURL(join(HERE, "..", "build.mjs")).href);
    await buildCli();
  }
  const { main, askOnce } = await import(pathToFileURL(OUT).href);
  // The telemetry question, once, only at a terminal (never in CI or a script): off until answered.
  if (askOnce && args.length && !["telemetry", "help", "--help", "-h", "version", "--version"].includes(args[0])) await askOnce();
  process.exitCode = await main(args);
}
