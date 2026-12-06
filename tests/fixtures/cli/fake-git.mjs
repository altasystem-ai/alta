#!/usr/bin/env node
// A fake `git` for `alta publish` tests (ALTA_GIT points here): answers from the scenario in FAKE_GIT_SCENARIO (JSON:
// { top, status, head, tag, remotes, url }), logs every argv to FAKE_LOG, and never touches a repository or the network.
import { appendFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const argv = process.argv.slice(2);
const s = JSON.parse(process.env.FAKE_GIT_SCENARIO ?? "{}");
if (process.env.FAKE_LOG) appendFileSync(process.env.FAKE_LOG, JSON.stringify({ bin: "git", argv }) + "\n");
const say = (x, code = 0) => { if (x) process.stdout.write(String(x) + "\n"); process.exit(code); };
const files = dir => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });

const [cmd, ...rest] = argv;
if (cmd === "rev-parse" && rest[0] === "--show-toplevel") say(s.top, s.top ? 0 : 128);
else if (cmd === "rev-parse" && rest[0] === "HEAD") say(s.head, s.head ? 0 : 128);
else if (cmd === "status") say(s.status ?? "");
else if (cmd === "describe") say(s.tag, s.tag ? 0 : 128);
else if (cmd === "branch") say(s.remotes ?? "");
else if (cmd === "remote") say(s.url, s.url ? 0 : 2);
else if (cmd === "ls-files") { process.stdout.write(files(process.cwd()).map(p => relative(process.cwd(), p)).join("\0")); process.exit(0); }
else say(`fake git: ${cmd} not handled`, 1);
