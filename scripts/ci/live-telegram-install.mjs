#!/usr/bin/env node
// scripts/ci/live-telegram-install.mjs: Telegram connected after an install made without a channel, on a real OpenClaw.
//
// usage: node scripts/ci/live-telegram-install.mjs     (run by scripts/ci/live-openclaw.sh, in its throwaway home and profile)
//
// The install's own steps, in the order the machine plays them: the part agents with no channel, the main agent's name,
// the bot, the pairing, then what the second revision of the chart alta-os does again or for the first time (the part
// agents with Telegram, the destination of the automatic messages, the alert channel). What is checked, in order:
//   - the part agents ends well with no channel, then with Telegram and no group;
//   - the message of the owner waits for its code, and the code lets it in;
//   - OpenClaw's default destination and the alert channel are the person paired, the recorded skip is gone;
//   - the main agent keeps its name when OpenClaw fills its workspace at the first turn;
//   - with Telegram from the first install, the automations of the agents are made with no group.
//
// OpenClaw and the install engine are the real ones; Telegram is the one of the tests (tests/fakes/telegram). The parts
// the agents need (machine, mind, memory) are only marked as done: they are played by scripts/vm-test.

import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createTelegram, OWNER } from "../../tests/fakes/telegram/bot-api.mjs";

const out = s => process.stdout.write(`${s}\n`);
let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; out(`${ok ? "ok  " : "FAIL"} ${what}${!ok && detail ? `: ${detail}` : ""}`); return ok; };
const HOME = process.env.HOME ?? "";
if (!process.env.ALTA_RUNTIME_PROFILE || !HOME || process.env.ALTA_USER_HOME !== HOME || process.env.ALTA_SANDBOX === "1") {
  out("live-telegram-install: run it from scripts/ci/live-openclaw.sh: it needs a throwaway home and its own OpenClaw profile");
  process.exit(2);
}

// A token of the shape BotFather gives, of no bot: the Telegram of the tests knows it alone.
const TOKEN = `${"1234567890"}:${"AAFakeTokenOfNoBotForTheLiveTests0000".slice(0, 35)}`;
const telegram = await createTelegram({ token: TOKEN });
const box = mkdtempSync(join(tmpdir(), "alta-install-")), fakes = join(box, "fakes");
mkdirSync(fakes);
const program = (name, body) => { const p = join(fakes, name); writeFileSync(p, `#!/bin/sh\n${body}\n`); chmodSync(p, 0o755); return p; };
const real = execFileSync("/bin/sh", ["-c", "command -v openclaw"], { encoding: "utf8" }).trim();
Object.assign(process.env, {
  ALTA_OPENCLAW: program("openclaw", `exec '${real}' "$@"`),
  ALTA_PLATFORM_SECURITY: program("security", `case "$1" in find-generic-password|lookup) echo '${TOKEN}';; *) exit 44;; esac`),
  ALTA_FAKES_DIR: fakes, ALTA_SANDBOX: "1", ALTA_TELEGRAM_API: telegram.url, ALTA_RUNTIME: "openclaw",
  NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost",
});
const { oc, ocJson } = await import("../../runtimes/openclaw/lib/oc.mjs");
const pair = (await import("../../runtimes/openclaw/exec/channel-pair.mjs")).default;
const destination = (await import("../../runtimes/openclaw/exec/channel-default.mjs")).default;
const mainName = (await import("../../runtimes/openclaw/exec/main-name.mjs")).default;
const alert = (await import("../../server/exec/alert-connect.mjs")).default;
const { keepPaired } = await import("../../server/lib/paired.mjs");

const owner = String(OWNER.id), NAME = "Nova", CORE = ["operator", "reviewer", "guardian", "architect"];
const until = async (fn, ms = 60000) => { const end = Date.now() + ms; let v; do { v = await fn(); if (v) return v; await sleep(1000); } while (Date.now() < end); return v; };
const toml = () => readFileSync(join(HOME, ".config/alta/system.toml"), "utf8");
const identity = join(HOME, `.openclaw-${process.env.ALTA_RUNTIME_PROFILE}`, "workspace/IDENTITY.md");
const answers = join(box, "answers.json");
writeFileSync(answers, JSON.stringify({ slug: "tester", display_name: "Tester", language: "en", timezone: "UTC", default_model: "anthropic/claude-opus-5-5" }));
const jobs = async () => (await ocJson(["automations", "list", "--all", "--json"], { timeout: 60000 })).json?.jobs ?? [];

/** One part of the install engine, with its answer; its report's failed lines in `fails`. */
const engine = (...args) => new Promise(done => {
  const p = spawn("python3.13", [join(import.meta.dirname, "../../engine/scripts/install/alta-step"), ...args, "--json", ...(process.platform === "darwin" ? [] : ["--untested-platform"])], { stdio: ["ignore", "pipe", "pipe"] });
  let answer = "", report = "";
  p.stdout.on("data", d => { answer += d; });
  p.stderr.on("data", d => { report += d; });
  p.on("error", e => done({ status: "engine", fails: String(e.message) }));
  p.on("close", () => {
    let j = {};
    try { j = JSON.parse(answer.trim().split("\n").at(-1) ?? ""); } catch { /* no answer: the report says why */ }
    const fails = (j.steps ?? []).filter(s => s.kind === "FAIL").map(s => `${s.where}: ${s.text}`).join("; ");
    done({ status: j.status ?? "engine", steps: j.steps ?? [], fails: fails || (j.status === "ok" ? "" : `${j.status}: ${report.trim().split("\n").at(-1)}`) });
  });
});
const agents = channel => engine("agents", "apply", "--channel", channel, "--answers", answers);

out("== Telegram connected after an install without a channel, on the real OpenClaw");
try {
  if (!existsSync(join(HOME, ".gitconfig"))) writeFileSync(join(HOME, ".gitconfig"), "[user]\n\tname = Tester\n\temail = tester@example.invalid\n");
  const steps = join(HOME, ".local/state/alta/steps");
  mkdirSync(steps, { recursive: true });
  for (const part of ["machine", "mind", "memory"]) writeFileSync(join(steps, `${part}.json`), JSON.stringify({ part, status: "ok" }));
  const links = await engine("machine", "apply", "--steps", "S4");
  check(links.status === "ok", "the engine's commands are linked", links.fails);

  const first = await agents("none");
  check(first.status === "ok", "the part agents ends well with no channel", first.fails);
  check(/^telegram = "skip"$/m.test(toml()), "no channel is recorded as such");

  const named = await mainName.run({ name: NAME }, {});
  check(named.ok, "the main agent is named", named.error);
  // The first turn: OpenClaw fills the workspace before it asks the model (there is none here, so the turn itself fails).
  await oc(["agent", "--agent", "main", "--message", "Hello", "--json"], { timeout: 120000, quiet: true });
  check(existsSync(identity) && readFileSync(identity, "utf8").includes(NAME), "the main agent keeps its name at its first turn");

  const set = await oc(["config", "set", "channels.telegram", JSON.stringify({ enabled: true, apiRoot: telegram.url, botToken: TOKEN, dmPolicy: "pairing", network: { dangerouslyAllowPrivateNetwork: true } }), "--strict-json"], { timeout: 60000 });
  check(set.ok, "OpenClaw takes the bot");
  check(await until(() => telegram.state.calls.some(c => c.method === "getMe")), "OpenClaw reads the bot");
  await sleep(3000);
  telegram.person.dm("/start");
  const code = await until(async () => (await ocJson(["pairing", "list", "telegram", "--json"], { timeout: 20000 })).json?.requests?.[0]?.code);
  check(typeof code === "string", "the owner's message waits for its code");
  const paired = await pair.run({ channel: "telegram", code: String(code) }, {});
  check(paired.ok && paired.who === owner, "the code lets the owner in", paired.error);
  check(keepPaired("telegram", paired.who), "who is paired is kept");

  const again = await agents("telegram");
  check(again.status === "ok", "the part agents ends well with Telegram and no group", again.fails);
  check(!/^telegram\b/m.test(toml()), "the recorded skip is gone");
  const to = { kind: "channel", provider: "telegram", primary: true, to: owner };
  const bound = await destination.run(to, {});
  check(bound.ok && (await destination.verify(to)).ok, "the automatic messages go to the person paired", bound.error);
  const told = await alert.run({ provider: "telegram" }, {});
  const file = join(HOME, ".config/alta/alert.json");
  check(told.ok && JSON.parse(readFileSync(file, "utf8"))["telegram-bot"]?.chat_id === owner && !readFileSync(file, "utf8").includes(TOKEN), "the alert channel is the person paired, with no token in its file", told.error);
  check(readFileSync(identity, "utf8").includes(NAME), "the main agent still has its name");

  // Telegram from the first install: the same part, with none of the automations there yet.
  const before = (await jobs()).filter(j => String(j.declarationKey).startsWith("alta:agent-"));
  for (const j of before) await oc(["automations", "rm", j.id], { timeout: 60000, quiet: true });
  const fresh = await agents("telegram");
  const after = (await jobs()).filter(j => String(j.declarationKey).startsWith("alta:agent-"));
  check(fresh.status === "ok" && before.length > 0 && after.length === before.length, "with Telegram from the first install, every automation is made with no group", fresh.fails || `${after.length} of ${before.length}`);
} catch (e) { check(false, "the flow goes to its end", String(e?.stack ?? e)); } finally {
  for (const j of (await jobs()).filter(x => String(x.declarationKey).startsWith("alta:agent-"))) await oc(["automations", "rm", j.id], { timeout: 60000, quiet: true });
  for (const path of ["channels.telegram", "cron.delivery"]) await oc(["config", "unset", path], { timeout: 60000, quiet: true });
  for (const id of CORE) await oc(["agents", "delete", id, "--force", "--json"], { timeout: 60000, quiet: true });
  telegram.close();
  rmSync(box, { recursive: true, force: true });
}
check(spawnSync(real, ["gateway", "status", "--require-rpc"], { timeout: 60000 }).status === 0, "the Gateway answers afterwards");
out(failed ? `live-telegram-install: ${failed} check(s) failed` : "live-telegram-install: every check passed (Telegram's own side is the one of the tests; a real bot NOT tried)");
process.exit(failed ? 1 : 0);
