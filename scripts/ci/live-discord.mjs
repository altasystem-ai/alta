#!/usr/bin/env node
// scripts/ci/live-discord.mjs: Discord connected from the app's own page, on a real OpenClaw, against a fake Discord.
//
// usage: node scripts/ci/live-discord.mjs <folder where `npm i openclaw ws` was run> [--shots <folder>] [--lang en|fr]
//
// What is real: OpenClaw (its Gateway, its Discord plugin installed by the run, its config, its routing), Alta's server,
// its page in a browser. What is not: Discord (tests/fakes/discord/server.mjs, which OpenClaw meets through its own
// DISCORD_API_URL) and the model (a local server that answers which agent asked). So this proves what Alta writes is
// what OpenClaw needs to answer each agent in its own channel; it does not prove what discord.com itself accepts.
//
// Everything lives in a temporary home, removed at the end. Playwright's browser is needed (npx playwright install).
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { BOT, OWNER, STRANGER, fakeDiscord } from "../../tests/fakes/discord/server.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const [dir, ...rest] = process.argv.slice(2);
const opt = name => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const lang = opt("--lang") ?? "en", shots = opt("--shots");
const real = dir && join(resolve(dir), "node_modules/.bin/openclaw");
if (!real || !existsSync(real)) { console.error("live-discord: give the folder where openclaw and ws are installed"); process.exit(2); }
const { WebSocketServer } = createRequire(join(resolve(dir), "package.json"))("ws");

let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${detail ? `: ${detail}` : ""}`); return ok; };
const until = async (fn, ms = 60000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(400)) { const v = await fn(); if (v) return v; } return null; };

const work = mkdtempSync(join(tmpdir(), "alta-discord-")), home = join(work, "home"), fakes = join(work, "fakes");
for (const d of [home, fakes, join(home, "Applications")]) mkdirSync(d, { recursive: true });
const TOKEN = ["FAKE" + "a".repeat(20), "fakefk", "b".repeat(30)].join(".");
const GW = Number(process.env.LIVE_PORT ?? 29891), WEB = GW + 1;
const discord = await fakeDiscord({ token: TOKEN, WebSocketServer, dmClosed: rest.includes("--dm-closed") });

// The model: says which agent it speaks for (each agent has a model of its own name).
const model = createServer((req, res) => {
  const parts = []; req.on("data", c => parts.push(c)); req.on("end", () => {
    if (req.method !== "POST") { res.end(JSON.stringify({ data: [] })); return; }
    const id = JSON.parse(Buffer.concat(parts).toString()).model;
    res.writeHead(200, { "content-type": "text/event-stream" });
    const chunk = (delta, end) => res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: id, choices: [{ index: 0, delta, finish_reason: end ?? null }] })}\n\n`);
    chunk({ role: "assistant", content: `here is ${id}` }); chunk({}, "stop"); res.end("data: [DONE]\n\n");
  });
});
await new Promise(ok => model.listen(0, "127.0.0.1", () => ok(undefined)));

// OpenClaw in the temporary home, found by Alta's sandbox as its openclaw. NO_PROXY: this machine's own servers.
const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(OPENCLAW_|ALTA_)/.test(k)));
// DISCORD_API_URL is set inside the process once the run has enabled the plugin: present at the start, it makes the
// Gateway add the plugin by itself and leave it off, which no owner's machine does.
const late = join(work, "late.mjs");
writeFileSync(late, `import { readFileSync } from "node:fs";
const on = () => { try { if (JSON.parse(readFileSync(${JSON.stringify(join(home, ".openclaw/openclaw.json"))}, "utf8")).plugins?.entries?.discord?.enabled !== true) return false; } catch { return false; } process.env.DISCORD_API_URL = ${JSON.stringify(`${discord.base}/api/v10`)}; return true; };
if (!on()) { const t = setInterval(() => { if (on()) clearInterval(t); }, 50); t.unref(); }
`);
const env = { ...clean, HOME: home, NODE_OPTIONS: `--import=${late}`, NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost", OPENCLAW_TELEMETRY: "0", DO_NOT_TRACK: "1", NO_COLOR: "1" };
const bin = join(fakes, "openclaw");
writeFileSync(bin, `#!/bin/sh\n${["HOME", "NODE_OPTIONS", "NO_PROXY", "no_proxy", "OPENCLAW_TELEMETRY", "DO_NOT_TRACK"].map(k => `export ${k}='${env[k]}'`).join("\n")}\nexec '${process.execPath}' '${join(resolve(dir), "node_modules/openclaw/openclaw.mjs")}' "$@"\n`);
chmodSync(bin, 0o755);
const oc = (...args) => { const r = spawnSync(bin, args, { env, encoding: "utf8", timeout: 120000 }); if (r.status !== 0) throw new Error(`openclaw ${args[0]} ${args[1]}: ${r.stderr || r.stdout}`); return r.stdout; };
const keychain = join(work, "keychain"), security = join(work, "security");
writeFileSync(security, `#!/bin/sh\nif [ "$1" = "-i" ]; then sed -n 's/.*-w "\\(.*\\)"$/\\1/p' > "${keychain}"; else cat "${keychain}" 2>/dev/null; fi\n`);
chmodSync(security, 0o755);

const procs = [];
const start = (cmd, args, e, log) => { const p = spawn(cmd, args, { env: e, stdio: ["ignore", "pipe", "pipe"] }); let out = ""; for (const s of [p.stdout, p.stderr]) s.on("data", c => { out += c; if (log) writeFileSync(log, out); }); procs.push(p); return { p, out: () => out }; };
let browser, gw;
try {
  oc("setup", "--non-interactive", "--accept-risk", "--mode", "local", "--auth-choice", "skip", "--gateway-port", String(GW), "--gateway-bind", "loopback", "--no-install-daemon", "--skip-channels", "--skip-health", "--skip-search");
  const m = id => ({ id, name: id, reasoning: false, input: ["text"], cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, contextWindow: 200000, maxTokens: 4000 });
  oc("config", "set", "--batch-json", JSON.stringify([
    { path: "models.providers.echo", value: { baseUrl: `http://127.0.0.1:${model.address().port}/v1`, apiKey: "none", api: "openai-completions", models: [m("main"), m("budget")] } },
    { path: "agents.defaults.model.primary", value: "echo/main" }]));
  oc("agents", "add", "budget", "--workspace", join(home, "budget"), "--model", "echo/budget", "--non-interactive");
  gw = start(bin, ["gateway", "run", "--port", String(GW)], env, join(work, "gateway.log"));
  if (!await until(() => spawnSync(bin, ["gateway", "status", "--require-rpc"], { env }).status === 0, 90000)) throw new Error("the Gateway did not start");
  console.log(`      ${oc("--version").trim()}`);

  const F = join(ROOT, "tests/fakes");
  const web = start(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(WEB), "--allow-install", "--allow-setup", "--ui", join(ROOT, "desktop/ui-dist")], {
    ...clean, NO_PROXY: env.NO_PROXY, no_proxy: env.no_proxy, ALTA_USER_HOME: home, ALTA_SANDBOX: "1", XDG_CONFIG_HOME: join(home, ".config"), ALTA_TOKEN: "live-discord", ALTA_APP_DIRS: join(home, "Applications"),
    ALTA_BIN_PATH: join(F, "bin"), ALTA_FAKES_DIR: fakes, ALTA_OPENCLAW: bin, ALTA_PLATFORM_SECURITY: security, ALTA_DISCORD_API: discord.base,
    ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64", ALTA_HOST_MACHINE: "cpu:8,memory:24Gi,disk:200Gi,gpu:1" }, join(work, "web.log"));
  if (!await until(() => /Alta server on/.test(web.out()), 20000)) throw new Error(`Alta's server did not start: ${web.out()}`);

  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: lang, deviceScaleFactor: 2 });
  // discord.com is not reached: its page says the bot was added, which is what a person does there.
  const opened = [];
  await context.route(/discord\.com/, r => { opened.push(r.request().url()); return r.fulfill({ contentType: "text/html", body: "<title>Discord</title>" }); });
  const page = await context.newPage();
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  let n = 0;
  const shot = async name => { if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: join(shots, `${String(++n).padStart(2, "0")}-${name}-${lang}.png`), fullPage: true }); } };
  const url = `http://127.0.0.1:${WEB}/?t=live-discord#system/channels/provider/discord`;
  const now = step => page.locator(`.channels-steps > li[data-step="${step}"][data-state="now"]`);

  await page.goto(url);
  await now("token").locator("alta-secret-field").waitFor({ timeout: 60000 });
  await shot("creer-et-coller");
  await now("token").locator("alta-secret-field").click();
  await page.keyboard.type(TOKEN);
  await now("token").locator('alta-agreement [data-part="action"]').first().click();
  await page.waitForTimeout(1500);
  await shot("connexion");
  const add = page.locator('[data-act="add-bot"]');
  const stopped = page.getByText(/stopped before the end|arrêté avant la fin/).first();
  await Promise.race([add.waitFor({ timeout: 240000 }), stopped.waitFor({ timeout: 240000 }).then(() => { throw new Error("the connection stopped"); })]).catch(async e => { await shot("bloque"); throw e; });
  check(true, "the token alone led to the third step, with the button that adds the bot");
  check(!!(discord.state.app.flags & (1 << 19)), "Message Content was turned on by the API, not by hand");
  check(await page.locator("alta-values-form").count() === 0, "no pairing code is asked");
  await shot("ajouter-au-serveur");
  // No action of the app is held while the person is in Discord.
  await add.click();
  const invite = await until(() => opened.find(u => u.includes("/oauth2/authorize")), 10000);
  check(!!invite, "the button opens Discord's page that adds the bot", invite ?? "");
  const guild = discord.join(invite);
  await page.bringToFront();
  await page.locator('[data-part="rooms-ok"]').waitFor({ timeout: 120000 }).catch(async e => { await shot("bloque"); throw e; });
  check(true, "the bot's arrival was seen, and the channels made, with nothing else to press");
  await page.waitForTimeout(500);
  await shot("connecte");
  const room = name => discord.state.channels.find(c => c.name === name && c.guild_id === guild.id && c.type === 0);
  check(!!room("budget"), "one channel per agent", discord.state.channels.filter(c => c.type === 0).map(c => `#${c.name}`).join(" "));

  // OpenClaw's own Discord connection, then what each agent answers.
  check(!!await until(() => discord.state.sessions.size > 0, 60000), "OpenClaw's Gateway holds its connection to Discord");
  const answer = async (cid, who, text, ms = 60000) => {
    const at = discord.state.messages.length;
    discord.say(cid, who, text);
    const got = await until(() => discord.state.messages.slice(at).find(x => x.channel_id === cid && x.author.id === BOT && x.content), ms);
    return got?.content ?? "";
  };
  const mainRoom = Object.entries(JSON.parse(readFileSync(join(home, ".openclaw/alta-discord.json"), "utf8")).rooms).find(([a]) => a === "main")[1];
  let r = await answer(room("budget").id, OWNER, "hello");
  check(/here is budget/.test(r), "in its channel, without a mention, the agent budget answers", r);
  r = await answer(mainRoom, OWNER, "hello");
  check(/here is main/.test(r), "in its channel, the main agent answers", r);
  r = await answer(room("budget").id, STRANGER, "hello", 8000);
  check(r === "", "somebody else gets no answer", r);
  r = await answer(room("general").id, OWNER, "hello everyone", 8000);
  check(r === "", "elsewhere on the server, nothing without a mention", r);
  r = await answer(room("general").id, OWNER, `<@${BOT}> hello`);
  check(/here is main/.test(r), "elsewhere on the server, the main agent answers a mention", r);
  const dm = discord.state.channels.find(c => c.type === 1);
  r = await answer(dm.id, OWNER, "hello", rest.includes("--dm-closed") ? 8000 : 60000);
  if (rest.includes("--dm-closed")) check(r === "", "direct messages closed: no answer there, the channels work all the same", r);
  else check(/here is main/.test(r), "in a direct message, the main agent answers, with no pairing code", r);
  r = await answer((discord.state.channels.push({ id: "499999999999999999", type: 1, recipient: STRANGER, recipients: [] }), "499999999999999999"), STRANGER, "hello", 15000);
  check(r === "", "a stranger's direct message gets no answer, not even a pairing code", r.slice(0, 80));

  // An agent added later: the page offers its channel alone.
  oc("agents", "add", "voyages", "--workspace", join(home, "voyages"), "--model", "echo/budget", "--non-interactive");
  await page.goto("about:blank"); await page.goto(url);
  const make = page.locator('[data-act="make-rooms"]');
  await make.waitFor({ timeout: 60000 }).catch(async e => { await shot("bloque"); throw e; });
  await shot("agent-ajoute-plus-tard");
  await make.click();
  await page.locator('[data-part="rooms-ok"]').waitFor({ timeout: 120000 });
  await shot("a-jour");
  check(!!room("voyages") && discord.state.channels.filter(c => c.name === "budget").length === 1, "an agent added later gets its channel, the others are not made twice");
  r = await answer(room("voyages").id, OWNER, "hello");
  check(/here is budget/.test(r), "it answers there", r);

  const all = [web.out(), gw.out(), readFileSync(join(home, ".openclaw/openclaw.json"), "utf8")].join("\n");
  check(!all.includes(TOKEN), "the token is in no log and not in OpenClaw's config");
  check(!errors.length, "no error in the page", errors.join(" | "));
} catch (e) {
  failed++;
  console.log(`FAIL ${e.message}`);
  if (gw) console.log(gw.out().split("\n").slice(-12).join("\n"));
  console.log(discord.state.calls.slice(-15).map(c => `${c.method} ${c.path} ${c.code}`).join("\n"));
} finally {
  await browser?.close();
  for (const p of procs) p.kill();
  await sleep(1500);
  await discord.close(); model.closeAllConnections(); model.close();
  if (process.env.KEEP) console.log(work); else rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
console.log(failed ? `live-discord: ${failed} failed` : "live-discord: all passed (OpenClaw real, Discord simulated)");
process.exit(failed ? 1 : 0);
