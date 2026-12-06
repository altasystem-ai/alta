#!/usr/bin/env node
// `alta mcp --author --root <dir>`: the MCP server of Alta OS, author profile (PLAN-V4 §5.3, lot K2), over stdio.
// Builds its tools (dist/author.js) when their sources, the SDK's, the CLI's or core/'s are newer, then serves.
//
//   node tools/mcp/author/bin/alta-mcp-author.mjs --root <dir>
//
// Hardened (recommended): Node's permission model enforces what the code already does (no network, no program,
// writes in the root only). Build once first (node tools/mcp/author/build.mjs), then:
//   node --permission --allow-fs-read=<repo>,<dir> --allow-fs-write=<dir> tools/mcp/author/bin/alta-mcp-author.mjs --root <dir>
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AUTHOR = join(HERE, "..");
const REPO = join(AUTHOR, "..", "..", "..");
const OUT = join(AUTHOR, "dist", "author.js");

const USAGE = `alta mcp --author --root <dir>
  Serves the Alta OS author tools over stdio (MCP). Every path is relative to <dir>; nothing outside it is written.
  Options: --root <dir> (required)   --help`;

function args(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") o.help = true;
    else if (a === "--author") o.author = true;
    else if (a === "--root") o.root = argv[++i];
    else if (a.startsWith("--root=")) o.root = a.slice(7);
    else { o.unknown = a; break; }
  }
  return o;
}

function newest(dir) {
  let t = 0;
  if (!existsSync(dir)) return t;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name), s = statSync(p);
    t = Math.max(t, s.isDirectory() ? newest(p) : s.mtimeMs);
  }
  return t;
}

const o = args(process.argv.slice(2));
if (o.help) { process.stderr.write(USAGE + "\n"); process.exit(0); }
if (o.unknown || !o.root) { process.stderr.write(`${o.unknown ? `unknown option ${o.unknown}\n` : "--root is required\n"}${USAGE}\n`); process.exit(2); }

// The repository the guides, standards, examples and the game are read from (read only).
process.env.ALTA_ROOT ??= REPO;

const sources = [join(AUTHOR, "src"), join(REPO, "tools", "cli", "src"), join(REPO, "packages", "sdk", "src"), join(REPO, "core")];
if (!existsSync(OUT) || Math.max(...sources.map(newest)) > statSync(OUT).mtimeMs) {
  const { buildAuthor } = await import(pathToFileURL(join(AUTHOR, "build.mjs")).href);
  await buildAuthor();
}
const { authorTools, AUTHOR_VERSION } = await import(pathToFileURL(OUT).href);
const { createServer, serveStdio } = await import(pathToFileURL(join(AUTHOR, "..", "server.mjs")).href);

let profile;
try { profile = authorTools({ root: resolve(o.root) }); }
catch (e) { process.stderr.write(`${e.message}\n`); process.exit(2); }

const server = createServer({
  name: "alta-author", title: "Alta OS author", version: AUTHOR_VERSION,
  instructions: profile.instructions, tools: profile.tools,
  log: line => process.stderr.write(`alta-author: ${line}\n`),
});
process.stderr.write(`alta-author ${AUTHOR_VERSION}: serving on stdio, root ${profile.jail.root}\n`);
await serveStdio(server);
