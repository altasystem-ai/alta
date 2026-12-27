#!/usr/bin/env node
// scripts/ci/live-channels.mjs: the channel connections of Alta OS played on a real OpenClaw.
//
// usage: node scripts/ci/live-channels.mjs        (run by scripts/ci/live-openclaw.sh, in its throwaway home and profile)
//
// The unit and browser tests meet the fake `openclaw` of tests/fakes, whose `config set` and `channels` always succeed.
// This script runs the same executor the page's card runs (runtimes/openclaw/exec/channel-connect.mjs) against the real
// program, and reads back what the real program then says. It is what stands between "tried on the fakes" and a
// release (AGENTS.md §4).
//
// Telegram, always:
//   - nothing is connected before; the card's run ends well; the config holds a reference, never the token;
//   - the Gateway still answers afterwards, twice (a reload it gave up leaves it refusing every call);
//   - the executor's own proof passes; the undo commands of the card bring the machine back.
// Telegram, with a real bot (ALTA_LIVE_TELEGRAM_TOKEN, a bot kept for tests, never the owner's own):
//   - OpenClaw's own credential check passes and the bot is connected (`channels status --probe`).
//   Without it the token is a made-up one of the right shape. The executor asks Telegram before it stores anything, so
//   the run must end badly, say so in clear, and leave nothing in OpenClaw. The card's own commands (COMMANDS.page) then
//   write that token all the same: the reference, the Gateway's reload, the proof that must not pass and the undo stay
//   played on the real program. The last line says the bot's answer was not tried. A machine that cannot reach Telegram
//   fails here, and the detail printed says so.
// The fake, always: the same run is played on the fake `openclaw` of tests/fakes in a sandbox of its own, and what the
//   two programs then say is compared (accounts, the reference read back, the fields of the status Alta reads, the
//   undo). Where they differ, the tests on the fake prove nothing: the check fails and names the difference.
// WhatsApp, on demand (ALTA_LIVE_WHATSAPP=1, a machine that reaches WhatsApp): its plugin, then a QR code comes back as
//   an image. The run is then cancelled: nobody scans it here.
//
// Nothing of the account is touched: the caller gives the home, the profile and ALTA_PLATFORM_SECURITY (a program that
// does nothing: the token is never written to the login keychain of the machine that runs this).

import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { oc, ocJson } from "../../runtimes/openclaw/lib/oc.mjs";
import connect, { COMMANDS, STORE_NAME, undoCommands } from "../../runtimes/openclaw/exec/channel-connect.mjs";

const out = s => process.stdout.write(`${s}\n`);
let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; out(`${ok ? "ok  " : "FAIL"} ${what}${detail ? `: ${detail}` : ""}`); return ok; };
const die = why => { out(`live-channels: ${why}`); process.exit(2); };

const OBSERVE = process.argv.includes("--observe");
if (!OBSERVE) {
  if (process.env.ALTA_SANDBOX === "1") die("ALTA_SANDBOX=1 names the fake openclaw: this script is for the real one");
  if (!process.env.ALTA_RUNTIME_PROFILE || !process.env.ALTA_USER_HOME) die("run it from scripts/ci/live-openclaw.sh: it needs a throwaway home and its own OpenClaw profile");
  if (process.platform === "darwin" && !process.env.ALTA_PLATFORM_SECURITY) die("ALTA_PLATFORM_SECURITY must name a program that does nothing: the test token never goes to the login keychain");
}

const real = OBSERVE ? "" : (process.env.ALTA_LIVE_TELEGRAM_TOKEN ?? "").trim();
// The shape BotFather gives, of no bot: digits, a colon, 35 letters and digits.
const token = real || `${"1234567890"}:${"AAFakeTokenOfNoBotForTheLiveTests0000".slice(0, 35)}`;
const log = (...a) => OBSERVE || out(`      ${a.map(x => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")}`);
const status = async (channel, probe) => (await ocJson(["channels", "status", "--channel", channel, ...(probe ? ["--probe"] : []), "--json"], { timeout: 60000 })).json;
/** What OpenClaw holds of the channel: the reference in its config, the locked value in its store. */
const held = async () => {
  const ref = (await ocJson(["config", "get", "channels.telegram.botToken", "--json"], { timeout: 20000 })).json;
  const list = (await ocJson(["secrets", "store", "list", "--json"], { timeout: 20000 })).json;
  return { config: typeof ref?.source === "string", store: Array.isArray(list) ? list.some(x => x?.name === STORE_NAME) : null };
};
const rpc = async () => (await oc(["gateway", "status", "--require-rpc"], { timeout: 30000, quiet: true })).ok;

/** What a program says at each point of the run, in the words Alta reads: compared between the real and the fake. */
const seen = {};
const FIELDS = ["configured", "enabled", "running"];
const fieldsOf = st => Object.fromEntries(FIELDS.map(k => [k, typeof st?.channelAccounts?.telegram?.[0]?.[k]]));

/** The same run on the fake openclaw, in a sandbox home of its own: what it says, or null. */
function fakeSays() {
  const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "..", "..");
  // The sandbox wants a home inside the temporary folder it sees: the child gets the same one, by its real path
  // (macOS: $TMPDIR is under /var, a link to /private/var, and a child with no TMPDIR would look in /tmp).
  const tmp = realpathSync(tmpdir());
  const home = mkdtempSync(join(tmp, "alta-fake-channels-"));
  try {
    const env = { PATH: process.env.PATH, HOME: home, TMPDIR: tmp, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", ALTA_OPENCLAW: join(root, "tests", "fakes", "openclaw", "openclaw"),
      // The fake's Telegram refuses the token when the real run has no real bot, as Telegram does.
      ...(real ? {} : { FAKE_OPENCLAW_TOKEN_BAD: "1" }) };
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--observe"], { env, encoding: "utf8", timeout: 120000 });
    if (r.status !== 0) { out(`      the fake's run ended with ${r.status}: ${String(r.stderr ?? "").trim().split("\n").pop()}`); return null; }
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } catch { return null; } finally { rmSync(home, { recursive: true, force: true }); }
}

async function telegram() {
  out("== Telegram: the card's run on the real OpenClaw");
  const a = { channel: "telegram" };
  const before = await connect.probe(a, {});
  seen.before = before.accounts;
  if (!check(before.accounts === 0, "no Telegram account before", `accounts: ${before.accounts}`)) return;

  // The fake's Telegram, asked before anything is stored: it refuses the token, as the real one does.
  const refuses = OBSERVE && process.env.FAKE_OPENCLAW_TOKEN_BAD === "1"
    ? createServer((_q, res) => { res.writeHead(401, { "content-type": "application/json" }); res.end('{"ok":false,"error_code":401,"description":"Unauthorized"}'); }) : null;
  if (refuses) {
    await new Promise(ok => refuses.listen(0, "127.0.0.1", () => ok(undefined)));
    process.env.ALTA_TELEGRAM_API = `http://127.0.0.1:${/** @type {any} */ (refuses.address()).port}`;
  }

  const t0 = Date.now();
  const r = await connect.run(a, { secret: () => Buffer.from(token, "utf8"), log, env: {} });
  seen.run = r.ok === true;
  const refused = r.ok === false && /does not accept this token/.test(String(r.error));
  seen.refused = refused;
  if (real || OBSERVE && process.env.FAKE_OPENCLAW_TOKEN_BAD !== "1") check(r.ok === true, "the run ends well", r.ok ? `${Math.round((Date.now() - t0) / 1000)} s` : String(r.error));
  else {
    check(refused, "a made-up token is refused, in clear", r.ok ? "the run ended well with a token of no bot" : String(r.error));
    seen.nothing = await held();
    check(seen.nothing.config === false && seen.nothing.store === false, "a refused token leaves nothing in OpenClaw", JSON.stringify(seen.nothing));
    const wrote = [];
    for (const cmd of COMMANDS.page.telegram) wrote.push((await oc(cmd, { stdin: cmd[0] === "secrets" ? token : null, timeout: 90000, quiet: true })).ok);
    seen.write = wrote;
    check(wrote.every(Boolean), "the card's commands write it all the same", JSON.stringify(wrote));
  }
  refuses?.close();

  const ref = (await ocJson(["config", "get", "channels.telegram.botToken", "--json"], { timeout: 20000 })).json;
  seen.ref = { source: ref?.source ?? null, provider: ref?.provider ?? null, id: ref?.id ?? null };
  if (OBSERVE) {
    seen.status = fieldsOf(await status("telegram", false));
    seen.proof = (await connect.verify(a)).ok === true;
    for (const cmd of undoCommands("telegram", true)) await oc(cmd, { timeout: 60000, quiet: true });
    seen.undone = { accounts: (await connect.probe(a, {})).accounts, ...(await held()) };
    return;
  }
  check(ref?.source === "store", "the config holds a reference to the locked value", JSON.stringify(ref));
  const file = String((await oc(["config", "file"], { timeout: 20000 })).out ?? "").trim().split("\n").pop();
  let text = "";
  try { text = readFileSync(file.replace(/^~/, process.env.HOME ?? ""), "utf8"); } catch { /* said below */ }
  check(text !== "" && !text.includes(token.split(":")[1]), "the token is not in the config file", text === "" ? `could not read ${file}` : "");

  check(await rpc(), "the Gateway answers after the write");
  await sleep(8000);
  const s1 = await status("telegram", false);
  check(s1?.channels?.telegram?.configured === true && s1.channels.telegram.enabled === true, "the Gateway answers again 8 s later, Telegram configured and on",
    JSON.stringify({ configured: s1?.channels?.telegram?.configured, enabled: s1?.channels?.telegram?.enabled, lastError: s1?.channels?.telegram?.lastError ?? null }));
  seen.status = fieldsOf(s1);
  seen.proof = (await connect.verify(a)).ok === true;
  check(seen.proof === !!real, real ? "the executor's proof passes" : "the executor's proof does not pass on a refused token");

  if (real) {
    let s = null;
    for (let i = 0; i < 12; i++) { s = (await status("telegram", true))?.channelAccounts?.telegram?.[0]; if (s?.connected === true) break; await sleep(5000); }
    check(s?.connected === true, "the bot is connected, by OpenClaw's own credential check", JSON.stringify({ connected: s?.connected, lifecycle: s?.lifecycle, lastError: s?.lastError ?? null }));
  }

  for (const cmd of undoCommands("telegram", true)) await oc(cmd, { timeout: 60000, quiet: true });
  const after = await connect.probe(a, {});
  seen.undone = { accounts: after.accounts, ...(await held()) };
  if (!check(after.accounts === 0 && !seen.undone.config && seen.undone.store === false, "the card's undo removes it", JSON.stringify(seen.undone))) {
    // Leave the profile clean for what follows, whatever the card's own commands did.
    await oc(["config", "unset", "channels.telegram"], { timeout: 60000, quiet: true });
    await sleep(3000);
    await oc(["secrets", "store", "rm", "TELEGRAM_BOT_TOKEN", "--yes"], { timeout: 60000, quiet: true });
    await sleep(3000);
  }
  check(await rpc(), "the Gateway answers after the undo");
}

async function whatsapp() {
  out("== WhatsApp: a QR code from the real OpenClaw");
  const a = { channel: "whatsapp" }, stop = new AbortController();
  let qr = false;
  const timer = setTimeout(() => stop.abort(), 240000);
  const r = await connect.run(a, { signal: stop.signal, log, env: {}, live: v => { if (v?.qr && !qr) { qr = true; stop.abort(); } } });
  clearTimeout(timer);
  check(qr, "a QR code comes back as an image", qr ? "not scanned: the run was cancelled here" : String(r?.error ?? "none in 4 min"));
  for (const cmd of undoCommands("whatsapp", false)) await oc(cmd, { timeout: 60000, quiet: true });
  check(await rpc(), "the Gateway answers after the undo");
}

await telegram();
if (OBSERVE) { process.stdout.write(`${JSON.stringify(seen)}\n`); process.exit(0); }

out("== The fake openclaw of the tests, on the same run");
const fake = fakeSays();
if (check(fake !== null, "the fake plays the run")) {
  for (const k of Object.keys(seen)) {
    const a = JSON.stringify(seen[k]), b = JSON.stringify(fake[k]);
    check(a === b, `the fake says the same: ${k}`, a === b ? "" : `OpenClaw ${a}, the fake ${b}`);
  }
}
if (process.env.ALTA_LIVE_WHATSAPP === "1") await whatsapp();

out("");
out(`Telegram: ${real ? "played to the end with a real bot (connected)" : "the write, the refusal of a made-up token and the undo tried on the real OpenClaw; a real bot's answer NOT tried (no ~/.alta-live/telegram-token)"}.`);
out(`WhatsApp: ${process.env.ALTA_LIVE_WHATSAPP === "1" ? "a QR code asked; the scan NOT tried" : "NOT tried (ALTA_LIVE_WHATSAPP=1 asks for it)"}. Slack and Discord: NOT tried.`);
out(failed ? `live-channels: ${failed} check(s) failed` : "live-channels: every check passed");
process.exit(failed ? 1 : 0);
