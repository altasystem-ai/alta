#!/usr/bin/env node
// scripts/ci/live-telegram-group.mjs: the Telegram group with one topic per agent, played on a real OpenClaw.
//
// usage: node scripts/ci/live-telegram-group.mjs     (run by scripts/ci/live-openclaw.sh, in its throwaway home and profile)
//
// A release of the Mac app waits for it (scripts/ci/app-release-gate.sh): the group is what an owner is offered once the
// bot is connected, so a version that lost it, or that OpenClaw no longer follows, is not released. The page itself is
// played by tests/e2e/system-channels.spec.ts, on every pull request.
//
// OpenClaw is the real one, its Gateway reading the bot; Telegram is the one of the tests (tests/fakes/telegram), on the
// loopback, with a person's gestures. What is checked, in order:
//   - each thing to do in Telegram shows as left, then as done once the person did it, the bot read by OpenClaw alone
//     (no 409 Conflict);
//   - one topic per agent, made once; a message in a topic goes to its agent, one in General to the main agent;
//   - an agent added later gets its topic, and only that one is made;
//   - the undo takes the group out of OpenClaw's list.

import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { createTelegram, OWNER } from "../../tests/fakes/telegram/bot-api.mjs";

const out = s => process.stdout.write(`${s}\n`);
let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; out(`${ok ? "ok  " : "FAIL"} ${what}${!ok && detail ? `: ${detail}` : ""}`); return ok; };
if (!process.env.ALTA_RUNTIME_PROFILE || !process.env.ALTA_USER_HOME || process.env.ALTA_SANDBOX === "1") {
  out("live-telegram-group: run it from scripts/ci/live-openclaw.sh: it needs a throwaway home and its own OpenClaw profile");
  process.exit(2);
}

// A token of the shape BotFather gives, of no bot: the Telegram of the tests knows it alone.
const TOKEN = `${"1234567890"}:${"AAFakeTokenOfNoBotForTheLiveTests0000".slice(0, 35)}`;
const telegram = await createTelegram({ token: TOKEN });

// The adapter talks to another Telegram only in a sandbox, where every program is one of a `fakes` folder: this one holds
// the real openclaw under its name, and a keychain that knows the made-up token.
const box = mkdtempSync(join(tmpdir(), "alta-group-")), fakes = join(box, "fakes"), home = join(box, "home");
mkdirSync(fakes); mkdirSync(home);
const program = (name, body) => { const p = join(fakes, name); writeFileSync(p, `#!/bin/sh\n${body}\n`); chmodSync(p, 0o755); return p; };
const real = execFileSync("/bin/sh", ["-c", "command -v openclaw"], { encoding: "utf8" }).trim();
Object.assign(process.env, {
  ALTA_OPENCLAW: program("openclaw", `HOME='${process.env.HOME}' exec '${real}' "$@"`),
  ALTA_PLATFORM_SECURITY: program("security", `[ "$1" = find-generic-password ] || exit 44\necho '${TOKEN}'`),
  ALTA_FAKES_DIR: fakes, ALTA_SANDBOX: "1", ALTA_TELEGRAM_API: telegram.url, ALTA_USER_HOME: home,
  NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost",
});
const { oc, ocJson } = await import("../../runtimes/openclaw/lib/oc.mjs");
const topics = (await import("../../runtimes/openclaw/exec/channel-topics.mjs")).default;

const owner = String(OWNER.id), args = { channel: "telegram", topics: true, names: { writer: "Writing", watcher: "Watch" }, owner };
const until = async (fn, ms = 60000) => { const end = Date.now() + ms; let v; do { v = await fn(); if (v) return v; await sleep(1000); } while (Date.now() < end); return v; };
/** The steps done, as the card says them now. */
const plan = async () => topics.plan(args, await topics.probe(args));
const done = card => (card.todo ?? []).filter(t => t.done).map(t => t.id).join(" ");
const agentAdd = id => oc(["agents", "add", id, "--workspace", join(home, id), "--non-interactive", "--json"], { timeout: 60000 });
const sessions = async () => ((await ocJson(["sessions", "--all-agents", "--json"], { timeout: 60000 })).json?.sessions ?? []).map(s => s.key);

out("== Telegram: a group with one topic per agent, on the real OpenClaw");
try {
  for (const id of ["writer", "watcher"]) await agentAdd(id);
  const set = await oc(["config", "set", "channels.telegram", JSON.stringify({ enabled: true, apiRoot: telegram.url, botToken: TOKEN, dmPolicy: "pairing", network: { dangerouslyAllowPrivateNetwork: true } }), "--strict-json"], { timeout: 60000 });
  check(set.ok, "OpenClaw takes the bot");
  // A change of the bot is taken up by the Gateway within seconds: it then asks Telegram who the bot is.
  check(await until(() => telegram.state.calls.some(c => c.method === "getMe")), "OpenClaw reads the bot");
  await sleep(3000);

  let card = await plan();
  check(card.blocked && card.todo?.length === 4 && done(card) === "", "nothing is done yet: four things to do, no run offered", JSON.stringify(card.blocked ?? card.todo));

  let chat = telegram.person.newGroup("Maison");
  card = await until(async () => { const c = await plan(); return done(c) ? c : null; }) ?? card;
  check((card.todo ?? []).filter(t => t.done).length === 2, "the group and the bot in it are seen", done(card));
  chat = telegram.person.topics(chat, true);
  card = await until(async () => { const c = await plan(); return c.todo?.filter(t => t.done).length >= 3 ? c : null; }) ?? card;
  check((card.todo ?? []).filter(t => t.done).length === 3, "Topics on is seen, though the group changed its id", done(card));
  telegram.person.admin(chat, { can_manage_topics: true });
  card = await plan();
  check(!card.blocked && card.todo?.every(t => t.done), "the right to manage topics is seen: the run is offered", done(card));

  const run = await topics.run(args, {});
  const made = () => telegram.state.chats[chat].topics ?? {};
  check(run.ok && run.made === 2, "the run makes one topic per agent", JSON.stringify(run));
  check(Object.values(made()).sort().join() === "Watch,Writing", "each topic has its agent's name", JSON.stringify(made()));
  check((await topics.verify(args)).ok, "its proof passes");
  check((await topics.run(args, {})).made === 0, "played again, it makes none");

  const topic = name => Object.keys(made()).find(k => made()[k] === name);
  await sleep(5000);
  telegram.person.write(chat, "Hello");
  telegram.person.write(chat, "A draft, please", { thread: topic("Writing") });
  telegram.person.write(chat, "What is new?", { thread: topic("Watch") });
  const want = [`agent:main:telegram:group:${chat}:topic:1`, `agent:writer:telegram:group:${chat}:topic:${topic("Writing")}`, `agent:watcher:telegram:group:${chat}:topic:${topic("Watch")}`];
  let keys = [];
  await until(async () => { keys = await sessions(); return want.every(k => keys.includes(k)); }, 90000);
  check(want.every(k => keys.includes(k)), "General goes to the main agent, each topic to its own", keys.join(" "));

  await agentAdd("editor");
  const later = await topics.run({ ...args, kept: true }, {});
  check(later.ok && later.made === 1 && Object.values(made()).includes("editor"), "an agent added later gets its topic, and only that one is made", JSON.stringify(later));
  check(telegram.state.conflicts === 0, "OpenClaw alone reads the bot", `${telegram.state.conflicts} conflicts`);

  check((await topics.undo(args, { result: run })).ok, "the undo takes the group out");
} catch (e) { check(false, "the flow goes to its end", String(e?.stack ?? e)); } finally {
  await oc(["config", "unset", "channels.telegram"], { timeout: 60000, quiet: true });
  for (const id of ["writer", "watcher", "editor"]) await oc(["agents", "delete", id, "--force", "--json"], { timeout: 60000, quiet: true });
  telegram.close();
  rmSync(box, { recursive: true, force: true });
}
check(spawnSync(real, ["gateway", "status", "--require-rpc"], { timeout: 60000 }).status === 0, "the Gateway answers afterwards");
out(failed ? `live-telegram-group: ${failed} check(s) failed` : "live-telegram-group: every check passed (Telegram's own side is the one of the tests; a real group NOT tried)");
process.exit(failed ? 1 : 0);
