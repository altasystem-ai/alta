// The release tester of Alta OS: plays the reference flows on the real Mac, like a person, through Codex (the agent of
// the ChatGPT app, signed in with the owner's ChatGPT plan, no API key) and its Computer Use. The tester is a separate
// agent from the one that wrote the code: it installs the candidate, clicks through the app, checks the effect, and
// writes a report in three parts (played to the end with its proof, not tried, gesture awaited). See README.md.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname, basename, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const HERE = dirname(fileURLToPath(import.meta.url));
export const FLOWS = ["telegram", "whatsapp", "claude-renew"];
export const APP = "/Applications/Alta OS.app";
export const runsHome = () => process.env.ALTA_TESTER_RUNS ?? join(homedir(), "alta_system", "qa", "tester-runs");

/** The Codex command: ALTA_TESTER_CODEX, `codex` on the PATH, or the one shipped inside ChatGPT.app. */
export function codexBin() {
  if (process.env.ALTA_TESTER_CODEX) return process.env.ALTA_TESTER_CODEX;
  const which = spawnSync("/usr/bin/which", ["codex"], { encoding: "utf8" });
  if (which.status === 0 && which.stdout.trim()) return which.stdout.trim();
  const bundled = "/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex";
  return existsSync(bundled) ? bundled : null;
}

/** Why the tester cannot run now, or null: Codex missing, or not signed in with a ChatGPT plan. */
export function preflight(bin = codexBin()) {
  if (!bin) return "Codex is not installed: install the ChatGPT app (it ships Codex) and sign in";
  const r = spawnSync(bin, ["login", "status"], { encoding: "utf8", timeout: 20_000 });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (!/Logged in using ChatGPT/i.test(out)) return `Codex is not signed in with ChatGPT (${out.trim().slice(0, 120) || "no answer"}): run \`codex login\``;
  return null;
}

/** The version of an installed app (its Info.plist), or null. */
export function appVersion(app = APP) {
  const r = spawnSync("/usr/bin/defaults", ["read", join(app, "Contents", "Info.plist"), "CFBundleShortVersionString"], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

/**
 * Installs a candidate: a .dmg (mounted, its app copied over /Applications/Alta OS.app, unmounted) or a .app folder
 * (copied). The app running is quit first. Returns the version now installed.
 */
export function install(candidate, { app = APP, run = spawnSync } = {}) {
  if (resolve(candidate) === resolve(app)) return appVersion(app); // the installed app itself: nothing to copy
  const sh = (cmd, args) => { const r = run(cmd, args, { encoding: "utf8" }); if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")}: ${(r.stderr || r.stdout || "").trim().slice(0, 300)}`); return r.stdout ?? ""; };
  run("/usr/bin/osascript", ["-e", 'tell application id "ai.altasystem.os" to quit'], { encoding: "utf8" });
  let source = candidate, mount = null;
  if (candidate.endsWith(".dmg")) {
    const out = sh("/usr/bin/hdiutil", ["attach", "-nobrowse", "-readonly", candidate]);
    mount = out.split("\n").map(l => l.split("\t").pop()?.trim()).find(p => p?.startsWith("/Volumes/"));
    if (!mount) throw new Error(`no volume mounted from ${candidate}`);
    const found = readdirSync(mount).find(f => f.endsWith(".app"));
    if (!found) throw new Error(`no .app in ${candidate}`);
    source = join(mount, found);
  }
  try {
    sh("/bin/rm", ["-rf", app]);
    sh("/usr/bin/ditto", [source, app]);
  } finally {
    if (mount) run("/usr/bin/hdiutil", ["detach", mount, "-quiet"], { encoding: "utf8" });
  }
  return appVersion(app);
}

/** The environment the app is started with for a flow: Telegram runs on a dedicated OpenClaw profile, so its test bot
 *  never replaces the owner's own bot (OPENCLAW_PROFILE, honoured by every `openclaw` the app's server runs). */
export const flowEnv = flow => (flow === "telegram" ? { OPENCLAW_PROFILE: process.env.ALTA_TESTER_TELEGRAM_PROFILE ?? "alta-test" } : {});

/** Quits the app (and so its server) and starts it again with `env` added: `open --env` passes it to the app. */
export function launchApp(env = {}, { app = APP, run = spawnSync } = {}) {
  run("/usr/bin/osascript", ["-e", 'tell application id "ai.altasystem.os" to quit'], { encoding: "utf8" });
  for (let i = 0; i < 20 && run("/usr/bin/pgrep", ["-f", `${app}/Contents/MacOS/`], { encoding: "utf8" }).status === 0; i++) spawnSync("/bin/sleep", ["0.5"]);
  const args = ["-a", app, ...Object.entries(env).flatMap(([k, v]) => ["--env", `${k}=${v}`])];
  const r = run("/usr/bin/open", args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`open ${app}: ${(r.stderr || "").trim()}`);
}

/** A test secret from the login keychain (service name), or null. It is never put in a prompt: see withClipboard. */
export function keychain(service) {
  const r = spawnSync("/usr/bin/security", ["find-generic-password", "-s", service, "-w"], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** The test bot's token: the keychain (service alta-test-telegram-bot), else ~/.alta-live/telegram-token (0600), the
 *  file the release gate's live lane reads, so one test bot serves both. */
export function telegramToken() {
  const k = keychain(process.env.ALTA_TESTER_TELEGRAM_KEYCHAIN ?? "alta-test-telegram-bot");
  if (k) return k;
  try { return readFileSync(join(homedir(), ".alta-live", "telegram-token"), "utf8").trim() || null; } catch { return null; }
}

/** Puts a value on the clipboard for the length of `fn` (the tester pastes it with Cmd+V), then empties it. */
export async function withClipboard(value, fn) {
  if (!value) return fn();
  spawnSync("/usr/bin/pbcopy", [], { input: value });
  try { return await fn(); } finally { spawnSync("/usr/bin/pbcopy", [], { input: "" }); }
}

/** The prompt of a flow: its file in flows/, with {{name}} filled from `vars`. */
export function flowPrompt(flow, vars) {
  const common = readFileSync(join(HERE, "flows", "_common.md"), "utf8");
  const own = readFileSync(join(HERE, "flows", `${flow}.md`), "utf8");
  return `${common}\n\n${own}`.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** The result Codex gave (its last message, JSON by result.schema.json), checked; a broken answer is a failure. */
export function readResult(text) {
  let r;
  try { r = JSON.parse(String(text ?? "").trim()); } catch { return { status: "failed", summary: "the tester gave no readable result", steps: [], proof: { final_screen_text: "", screenshots: [] }, not_tried: ["the whole flow: no result"], gesture: "" }; }
  const status = ["played", "failed", "blocked"].includes(r?.status) ? r.status : "failed";
  return {
    status,
    summary: String(r?.summary ?? ""),
    steps: Array.isArray(r?.steps) ? r.steps.map(s => ({ action: String(s?.action ?? ""), saw: String(s?.saw ?? "") })) : [],
    proof: { final_screen_text: String(r?.proof?.final_screen_text ?? ""), screenshots: Array.isArray(r?.proof?.screenshots) ? r.proof.screenshots.map(String) : [] },
    not_tried: Array.isArray(r?.not_tried) ? r.not_tried.map(String) : [],
    gesture: String(r?.gesture ?? ""),
  };
}

/**
 * A flow counts as played to the end only when the tester says so AND left its proof: the final screen's text and at
 * least one screenshot that exists in the run folder. A "played" without proof is reported as failed.
 */
export function judge(result, dir) {
  const shots = result.proof.screenshots.map(p => (p.startsWith("/") ? p : join(dir, p))).filter(p => { try { return statSync(p).size > 0; } catch { return false; } });
  if (result.status === "played" && (!shots.length || !result.proof.final_screen_text.trim()))
    return { ...result, status: "failed", summary: `${result.summary} (said played, but left no proof: no screenshot or no final screen text)`.trim(), proof: { ...result.proof, screenshots: shots } };
  return { ...result, proof: { ...result.proof, screenshots: shots } };
}

/** A macOS notification to the owner (osascript, the text passed as an argument, never in the script). */
export function notify(text, { run = spawnSync } = {}) {
  run("/usr/bin/osascript", ["-e", "on run argv", "-e", 'display notification (item 1 of argv) with title "Alta OS tester" sound name "Glass"', "-e", "end run", String(text).slice(0, 200)], { encoding: "utf8" });
}

/** Runs one flow through `codex exec`; resolves with the judged result. `onLine` gets each JSON event line. */
export function runFlow(flow, { dir, vars = {}, bin = codexBin(), timeoutMs = 25 * 60_000, onLine = () => {} } = {}) {
  mkdirSync(dir, { recursive: true });
  const prompt = flowPrompt(flow, { ...vars, out: dir });
  writeFileSync(join(dir, "prompt.md"), prompt);
  const last = join(dir, "result.json");
  const args = [
    "exec", "--skip-git-repo-check", "--json", "--ephemeral",
    "-C", dir, "--add-dir", dir,
    "-s", "workspace-write",
    "-c", 'approval_policy="never"',
    "-c", "sandbox_workspace_write.network_access=true",
    "--output-schema", join(HERE, "result.schema.json"),
    "-o", last,
    "-",
  ];
  return new Promise(resolve => {
    const child = spawn(bin, args, { cwd: dir, stdio: ["pipe", "pipe", "pipe"] });
    // The tester asks the owner for a gesture by writing notify.txt: Codex's sandbox cannot post a notification itself.
    let told = 0;
    const tell = setInterval(() => {
      let lines;
      try { lines = readFileSync(join(dir, "notify.txt"), "utf8").split("\n").map(l => l.trim()).filter(Boolean); } catch { return; }
      for (; told < lines.length; told++) notify(lines[told]);
    }, 2000);
    const log = [];
    let buf = "";
    child.stdout.on("data", d => {
      buf += d;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); log.push(line); onLine(line); }
    });
    const err = [];
    child.stderr.on("data", d => err.push(d));
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs);
    child.on("close", code => {
      clearTimeout(timer);
      clearInterval(tell);
      writeFileSync(join(dir, "codex.jsonl"), log.join("\n"));
      writeFileSync(join(dir, "codex.stderr.txt"), Buffer.concat(err));
      let text = "";
      try { text = readFileSync(last, "utf8"); } catch { /* no last message: readResult reports it */ }
      const result = judge(readResult(text), dir);
      if (code !== 0 && result.status === "played") result.status = "failed";
      resolve({ flow, exitCode: code, ...result });
    });
    child.stdin.end(prompt);
  });
}

/** The report in three parts (AGENTS.md §4): played to the end with proof, not tried, gesture awaited. */
export function reportMarkdown({ version, startedAt, flows }) {
  const played = flows.filter(f => f.status === "played");
  const rest = flows.filter(f => f.status !== "played");
  const pass = flows.length > 0 && rest.length === 0;
  const lines = [`# Alta OS ${version ?? "?"}: test ${pass ? "passed" : "NOT passed"}`, "", `Started ${startedAt}, by Codex (ChatGPT) on ${process.env.HOSTNAME ?? "this Mac"}.`, ""];
  lines.push("## Played to the end", "");
  if (!played.length) lines.push("Nothing.", "");
  for (const f of played) {
    lines.push(`### ${f.flow}`, "", f.summary, "", "Final screen:", "", "```", f.proof.final_screen_text.trim(), "```", "");
    for (const s of f.proof.screenshots) lines.push(`![${f.flow}](${basename(dirname(s))}/${basename(s)})`);
    lines.push("");
  }
  lines.push("## Not tried, or not to the end", "");
  if (!rest.length && !flows.some(f => f.not_tried.length)) lines.push("Nothing.", "");
  for (const f of rest) lines.push(`- **${f.flow}** (${f.status}): ${f.summary}`);
  for (const f of flows) for (const n of f.not_tried) lines.push(`- ${f.flow}: ${n}`);
  lines.push("", "## Gesture awaited", "");
  const g = flows.filter(f => f.gesture.trim());
  if (!g.length) lines.push("None.");
  for (const f of g) lines.push(`- ${f.flow}: ${f.gesture}`);
  return { pass, markdown: lines.join("\n") + "\n" };
}

/** Plays the flows on the installed app, writes report.md and report.json in a new run folder; returns the report. */
export async function testRelease({ candidate, flows = FLOWS, vars = {}, onLine } = {}) {
  const startedAt = new Date().toISOString();
  if (candidate && !existsSync(candidate)) throw new Error(`no candidate at ${candidate}`);
  const why = preflight();
  if (why) throw new Error(why);
  const version = candidate ? install(candidate) : appVersion();
  const root = join(runsHome(), `${startedAt.replace(/[:.]/g, "-")}-${version ?? "unknown"}`);
  mkdirSync(root, { recursive: true });
  const results = [];
  try {
    for (const flow of flows) {
    if (!FLOWS.includes(flow)) throw new Error(`unknown flow ${flow}: ${FLOWS.join(", ")}`);
    const secret = flow === "telegram" ? telegramToken() : null;
    if (flow === "telegram" && !secret) {
      results.push({ flow, exitCode: null, status: "blocked", summary: "no test bot: its token is neither in the keychain (service alta-test-telegram-bot) nor in ~/.alta-live/telegram-token", steps: [], proof: { final_screen_text: "", screenshots: [] }, not_tried: ["the whole Telegram flow"], gesture: "create a Telegram test bot with BotFather; its token in ~/.alta-live/telegram-token (chmod 600)" });
      continue;
    }
    launchApp(flowEnv(flow));
    results.push(await withClipboard(secret, () => runFlow(flow, { dir: join(root, flow), vars: { version, bot: process.env.ALTA_TESTER_TELEGRAM_BOT ? ` (@${process.env.ALTA_TESTER_TELEGRAM_BOT.replace(/^@/, "")})` : "", ...vars }, onLine: l => onLine?.(flow, l) })));
  }
  } finally { launchApp({}); }
  const { pass, markdown } = reportMarkdown({ version, startedAt, flows: results });
  const report = { version, startedAt, endedAt: new Date().toISOString(), pass, dir: root, flows: results };
  writeFileSync(join(root, "report.md"), markdown);
  writeFileSync(join(root, "report.json"), JSON.stringify(report, null, 2));
  return report;
}
