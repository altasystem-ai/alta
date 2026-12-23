#!/usr/bin/env node
// Makes an OpenClaw update that breaks the machine, for broken-update.sh: the published package of <version>, named one
// version later, whose Gateway stops as soon as it starts. Everything else in it is the real program: `openclaw` runs,
// says its new version and answers its other commands, as after an update that went wrong.
//
//   node broken-openclaw.mjs <version> <empty folder>        prints { version, tarball }
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [version, dir] = process.argv.slice(2);
if (!/^\d{4}\.\d+\.\d+(-[\w.-]+)?$/.test(version ?? "") || !dir) { console.error("usage: broken-openclaw.mjs <version> <empty folder>"); process.exit(64); }
mkdirSync(dir, { recursive: true });
const npm = (args, cwd) => JSON.parse(execFileSync("npm", [...args, "--json"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 }));
const [{ filename }] = Object.values(npm(["pack", `openclaw@${version}`, "--ignore-scripts"], dir));
execFileSync("tar", ["-xzf", filename], { cwd: dir });

const pkg = join(dir, "package"), [y, m, n] = version.split("-")[0].split(".").map(Number), next = `${y}.${m}.${n + 1}`;
for (const f of ["package.json", "dist/build-info.json", "dist/cli-startup-metadata.json"]) {
  if (!existsSync(join(pkg, f))) continue;
  const text = readFileSync(join(pkg, f), "utf8");
  // Its own version only: the dependencies published with it keep theirs, no later one exists.
  writeFileSync(join(pkg, f), f === "package.json" ? JSON.stringify({ ...JSON.parse(text), version: next }, null, 2) + "\n" : text.replaceAll(version, next));
}
// `openclaw gateway`, `openclaw gateway run` and what the service runs (`gateway --port …`); not `gateway status`.
const stop = 'if (process.argv[2] === "gateway" && (!process.argv[3] || process.argv[3] === "run" || process.argv[3].startsWith("--")) && !process.argv.includes("--help")) { console.error("broken on purpose: the Gateway of this version does not start"); process.exit(1); }';
for (const f of ["openclaw.mjs", "dist/index.js", "dist/entry.js"]) {
  if (!existsSync(join(pkg, f))) continue;
  const lines = readFileSync(join(pkg, f), "utf8").split("\n");
  lines.splice(lines[0].startsWith("#!") ? 1 : 0, 0, stop);
  writeFileSync(join(pkg, f), lines.join("\n"));
}
const tarball = `openclaw-${next}-broken.tgz`;
execFileSync("tar", ["-czf", tarball, "package"], { cwd: dir });
console.log(JSON.stringify({ version: next, tarball: join(dir, tarball) }));
