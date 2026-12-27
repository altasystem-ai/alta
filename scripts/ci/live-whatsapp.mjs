#!/usr/bin/env node
// scripts/ci/live-whatsapp.mjs: WhatsApp linked from Alta OS on a real OpenClaw, and who gets an answer afterwards.
//
// usage: node scripts/ci/live-whatsapp.mjs --port <port> [--shots <folder>]
//        (run by scripts/ci/live-openclaw.sh, in its throwaway home and profile, its own Gateway stopped)
//
// Real: OpenClaw, its Gateway, its WhatsApp plugin, and the executor of the page's button. Stood in for: WhatsApp's
// servers and the phones (./live-whatsapp/phone.mjs, put in the plugin's copy of this throwaway home), and the model (a
// local program that always answers the same words). It fails when:
//   - the QR code does not come, is not renewed, or the linked phone is not seen;
//   - a contact who writes, in private or in a group, gets anything: an answer or a pairing code;
//   - the owner who writes in the chat with themselves gets no answer from the agent.
// A last control puts OpenClaw's own default back and sees the contact get a pairing code: without it, "nothing was
// sent" would prove nothing.
// --shots: the same run played from the page, in a browser (Playwright), a picture of each screen in that folder.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { oc, ocJson } from "../../runtimes/openclaw/lib/oc.mjs";
import reading from "../../runtimes/openclaw/exec/whatsapp-read.mjs";
import channelDefault from "../../runtimes/openclaw/exec/channel-default.mjs";
import connect from "../../runtimes/openclaw/exec/channel-connect.mjs";
import community, { kept } from "../../runtimes/openclaw/exec/whatsapp-groups.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url)), ROOT = join(HERE, "..", "..");
const out = s => process.stdout.write(`${s}\n`);
const opt = n => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
let failed = 0;
const check = (ok, what, detail = "") => { if (!ok) failed++; out(`${ok ? "ok  " : "FAIL"} ${what}${detail ? `: ${detail}` : ""}`); return ok; };
const die = why => { out(`live-whatsapp: ${why}`); process.exit(2); };

const HOME = process.env.ALTA_USER_HOME, PORT = opt("--port"), SHOTS = opt("--shots");
if (process.env.ALTA_SANDBOX === "1" || !process.env.ALTA_RUNTIME_PROFILE || !HOME || HOME !== process.env.HOME) die("run it from scripts/ci/live-openclaw.sh: it needs a throwaway home and its own OpenClaw profile");
if (!/^\d{5}$/.test(PORT ?? "")) die("--port: the Gateway's port");

// Numbers of nobody. The last one is new at each run: OpenClaw sends a person one code only while their request waits.
const ME = "15550100001", CONTACT = "15550100002", OTHER = `155501${String(10000 + (Date.now() % 90000))}`, GROUP = "120363000000000001";
const ANSWER = "Hello from the agent.";
const DIR = mkdtempSync(join(realpathSync(HOME), "wa-"));
const LOG = openSync(join(DIR, "gateway.log"), "a");
const sent = () => { try { return readFileSync(join(DIR, "sent.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };
const given = () => { try { return readFileSync(join(DIR, "seen.jsonl"), "utf8").trim().split("\n").length; } catch { return 0; } };
let n = 0;
/** A message arrives; resolves once OpenClaw was given it. */
async function arrives(m) {
  const before = given();
  writeFileSync(join(DIR, "tmp"), JSON.stringify(m)); renameSync(join(DIR, "tmp"), join(DIR, `in-${++n}.json`));
  return until(() => given() > before, 15000);
}
async function until(f, ms) { const end = Date.now() + ms; for (;;) { if (await f()) return true; if (Date.now() > end) return false; await sleep(250); } }

const children = [];
const stop = () => { for (const c of children) c.kill(); };
process.on("exit", stop);

// The model: every request gets the same words, in the shape of OpenAI's chat completions. A message that holds
// `CALL<json>END` makes it call OpenClaw's tool `message` first, as an agent that decides to write to someone;
// `CALL:<tool><json>END` another tool.
/** The workspace of the second agent: its turns name it. */
const DESK = join(HOME, "workspace-desk");
/** What OpenClaw told the model of each call. */
const told = [];
const model = createServer((req, res) => {
  let body = "";
  req.on("data", c => { body += c; }).on("end", () => {
    const base = { id: "live", object: "chat.completion", created: 1, model: "one" };
    if (!/"stream":\s*true/.test(body)) { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ ...base, choices: [{ index: 0, message: { role: "assistant", content: ANSWER }, finish_reason: "stop" }] })); return; }
    res.setHeader("Content-Type", "text/event-stream");
    const chunk = (delta, finish_reason = null) => res.write(`data: ${JSON.stringify({ ...base, object: "chat.completion.chunk", choices: [{ index: 0, delta, finish_reason }] })}\n\n`);
    const all = JSON.parse(body).messages ?? [], text = m => (typeof m?.content === "string" ? m.content : (m?.content ?? []).map(x => x.text ?? "").join(""));
    const call = all.at(-1)?.role === "tool" ? null : /CALL(?::(\w+))?(\{.*?\})END/s.exec(text(all.findLast(m => m.role === "user")));
    if (all.at(-1)?.role === "tool") told.push(text(all.at(-1)));
    if (call) { chunk({ role: "assistant", tool_calls: [{ index: 0, id: `call${Date.now()}`, type: "function", function: { name: call[1] ?? "message", arguments: call[2] } }] }); chunk({}, "tool_calls"); }
    else { chunk({ role: "assistant", content: body.includes(DESK) ? `${ANSWER} (desk)` : ANSWER }); chunk({}, "stop"); } res.end("data: [DONE]\n\n");
  });
});
await new Promise(ok => model.listen(0, "127.0.0.1", ok));

async function gateway() {
  const g = spawn("openclaw", ["gateway", "run", "--port", PORT], { env: { ...process.env, ALTA_LIVE_WA_DIR: DIR, ALTA_LIVE_WA_ME: ME, ALTA_LIVE_WA_QR_MS: "8000" }, stdio: ["ignore", LOG, LOG] });
  children.push(g);
  if (!await until(async () => (await oc(["gateway", "status", "--require-rpc"], { timeout: 20000, quiet: true })).ok, 90000)) die(`the Gateway did not answer\n${readFileSync(join(DIR, "gateway.log"), "utf8").split("\n").slice(-30).join("\n")}`);
  return g;
}
const gone = async g => { const end = new Promise(ok => g.once("exit", ok)); g.kill(); await Promise.race([end, sleep(20000)]); if (g.exitCode === null && g.signalCode === null) { g.kill("SIGKILL"); await end; } };

/** The plugin's copies of baileys in this home: their socket becomes the stand-in. */
function standIn(dir, found = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const p = join(dir, e.name);
    if (e.name === "baileys" && existsSync(join(p, "lib/Socket/index.js"))) { copyFileSync(join(HERE, "live-whatsapp/phone.mjs"), join(p, "lib/Socket/index.js")); found.push(p); } else standIn(p, found);
  }
  return found;
}

out("== WhatsApp: the plugin, the stand-ins, a Gateway");
let g = await gateway();
const plugin = await oc(["plugins", "install", process.env.ALTA_LIVE_WA_PLUGIN ?? "@openclaw/whatsapp", ...(process.env.ALTA_LIVE_WA_PLUGIN ? ["--force"] : [])], { timeout: 300000 });
if (!plugin.ok) die(`the plugin was not added: ${plugin.err.trim().split("\n").pop()}`);
await gone(g);
const file = String((await oc(["config", "file"], { timeout: 20000 })).out).trim().split("\n").pop().replace(/^~/, HOME);
// OpenClaw keeps the plugins it adds in `extensions` (2026.12.21) or in `npm` (before).
if (!["extensions", "npm"].map(d => join(file, "..", d)).filter(existsSync).flatMap(d => standIn(d)).length) die("no baileys in the plugin: the stand-in has no place");
for (const [path, value] of [
  ["models.providers.live", { baseUrl: `http://127.0.0.1:${model.address().port}/v1`, apiKey: "none", api: "openai-completions", models: [{ id: "one", name: "One", contextWindow: 200000, maxTokens: 1000 }] }],
  ["agents.defaults.model.primary", "live/one"],
]) {
  const r = await oc(["config", "set", path, JSON.stringify(value), "--strict-json"], { timeout: 60000 });
  if (!r.ok) die(`the model could not be set: ${r.err.trim().split("\n").pop()}`);
}
g = await gateway();

// The owner gives access to their messages before the scan; their phone holds a recent past.
writeFileSync(join(DIR, "history.json"), JSON.stringify({ people: [{ number: CONTACT, name: "Maxime" }], messages: [{ with: CONTACT, text: "Saturday dinner at eight?", ago: 20 * 86400 }] }));
const access = await reading.run({ channel: "whatsapp", state: "on" }, {});
if (!access.ok) die(`access to the messages was not given: ${access.error}`);

const conf = async () => { const r = await ocJson(["config", "get", "channels.whatsapp", "--json"], { timeout: 20000 }); return r.ok ? r.json : null; };
const scan = () => writeFileSync(join(DIR, "scan"), "");

async function fromExecutor() {
  out("== The phone linked, by the action of the page's button");
  const qrs = new Set(), a = { channel: "whatsapp" }, stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 180000);
  let closedAt = null, scanned = false;
  const r = await connect.run(a, { signal: stop.signal, env: {}, log: m => out(`      ${m}`), live: async v => {
    if (!v?.qr) return;
    qrs.add(v.qr);
    closedAt ??= conf();
    if (qrs.size === 2 && !scanned) { scanned = true; scan(); }
  } });
  clearTimeout(timer);
  const c = await closedAt;
  check(c?.dmPolicy === "allowlist" && Array.isArray(c.allowFrom) && !c.allowFrom.length && c.groupPolicy === "disabled", "closed to everyone when the first QR code shows", JSON.stringify(c && { dmPolicy: c.dmPolicy, allowFrom: c.allowFrom?.length, groupPolicy: c.groupPolicy }));
  check(qrs.size >= 2, "the QR code comes as an image and is renewed", `${qrs.size} codes`);
  check(r.ok === true, "the linked phone is seen by itself", r.ok ? "" : String(r.error));
  check((await connect.verify(a)).ok === true, "the executor's proof passes");
}

async function fromPage() {
  out("== The phone linked, from the page, in a browser");
  mkdirSync(SHOTS, { recursive: true });
  const { chromium } = await import("@playwright/test");
  const port = Number(PORT) + 11, token = "live-whatsapp", base = `http://127.0.0.1:${port}`;
  const env = { ...process.env, ALTA_TOKEN: token, XDG_CONFIG_HOME: join(HOME, ".config"), ALTA_HOST_OS: "macos", ALTA_HOST_ARCH: "arm64" };
  const s = spawn(process.execPath, [join(ROOT, "server/server.mjs"), "--port", String(port), "--allow-install", "--allow-setup"], { env, stdio: ["ignore", "pipe", "inherit"] });
  children.push(s);
  if (!await until(async () => { try { return (await fetch(`${base}/`)).status < 500; } catch { return false; } }, 30000)) die("the server of Alta OS did not start");
  const browser = await chromium.launch(process.env.ALTA_LIVE_CHROMIUM ? { executablePath: process.env.ALTA_LIVE_CHROMIUM } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 900 }, colorScheme: "dark", locale: process.env.ALTA_LIVE_LANG === "fr" ? "fr-FR" : "en-US" });
    const shot = name => page.screenshot({ path: join(SHOTS, `${name}.png`) });
    await page.goto(`${base}/?t=${token}#system/channels/provider/whatsapp`);
    const show = page.locator('[data-act="show-qr"]');
    if (!await show.waitFor({ timeout: 30000 }).then(() => true, () => false)) { await shot("0-no-button"); check(false, "the page offers the QR code"); return; }
    await sleep(1500);
    await shot("1-before");
    await show.click();
    const img = page.locator('[data-part="wa-qr"] img');
    // The parts of the run as they go: the last picture before the code.
    const seen = await until(async () => { if (await img.isVisible()) return true; await shot("2-parts"); return false; }, 120000);
    await shot(seen ? "3-qr" : "3-no-qr");
    if (!check(seen, "one press shows the QR code in the page")) return;
    const c = await conf();
    check(c?.dmPolicy === "allowlist" && c.groupPolicy === "disabled", "closed to everyone when the QR code shows");
    const first = await img.getAttribute("src");
    check(await until(async () => { const now = await img.getAttribute("src", { timeout: 1000 }).catch(() => null); return !!now && now !== first; }, 30000), "the QR code is renewed in the page");
    scan();
    const linked = await page.locator('[data-part="wa-next"]').waitFor({ timeout: 60000 }).then(() => true, () => false);
    await sleep(500);
    await shot(linked ? "4-linked" : "4-not-linked");
    check(linked, "the linked phone is seen by itself, and the page says where to write");
  } finally { await browser.close(); }
}
await (SHOTS ? fromPage() : fromExecutor());

out("== Who gets an answer");
const ready = async () => (await ocJson(["channels", "status", "--channel", "whatsapp", "--json"], { timeout: 30000 })).json?.channelAccounts?.whatsapp?.[0]?.connected === true;
check(await until(ready, 60000), "the number is connected");
const asks = async () => { const r = (await ocJson(["pairing", "list", "whatsapp", "--json"], { timeout: 20000 })).json?.requests; return Array.isArray(r) ? r.length : null; };
const askedBefore = await asks();
const took = [
  await arrives({ from: CONTACT, text: "Hello, who is this?" }),
  await arrives({ from: CONTACT, group: GROUP, text: "@Alta hello everyone" }),
  await arrives({ from: ME, group: GROUP, fromMe: true, text: "The owner, in a group" }),
  await arrives({ from: CONTACT, fromMe: true, text: "The owner, to a contact" }),
];
check(took.every(Boolean), "OpenClaw was given the four messages");
await sleep(12000);
check(!sent().length, "a contact who writes, in private and in a group, gets nothing", sent().map(x => `${x.to}: ${String(x.text).slice(0, 60)}`).join(" | "));
check(askedBefore !== null && await asks() === askedBefore, "no pairing request was made");
await arrives({ from: ME, fromMe: true, text: "Hello" });
const answered = await until(() => sent().some(x => x.to.startsWith(ME) && String(x.text).includes(ANSWER)), 60000);
check(answered, "the owner who writes to themselves gets the agent's answer", answered ? "" : JSON.stringify(sent()).slice(0, 300));
check(sent().every(x => x.to.startsWith(ME)), "nothing went to anyone else");

out("== What an agent starts by itself");
const FAMILY = "120363000000000103@g.us", toAnyone = () => sent().filter(x => !x.to.startsWith(ME));
/** The owner asks; the agent calls its tool; true when it was told that Alta holds the message. */
async function agentTries(params) {
  const before = told.length;
  await arrives({ from: ME, fromMe: true, text: `CALL${JSON.stringify(params)}END` });
  await until(() => told.length > before, 45000);
  await sleep(2000);
  return /Alta holds this WhatsApp message back/.test(told.at(-1) ?? "");
}
writeFileSync(join(HOME, "note.txt"), "A note.\n");
check(await agentTries({ action: "send", channel: "whatsapp", target: "Family", message: "Hello" }), "a message to a group, by its name, is held");
check(await agentTries({ action: "send", channel: "whatsapp", target: FAMILY, message: "Hello" }), "a message to a group, by its address, is held");
check(await agentTries({ action: "upload-file", channel: "whatsapp", target: FAMILY, media: join(HOME, "note.txt") }), "a file to a group is held");
check(await agentTries({ action: "poll", channel: "whatsapp", target: FAMILY, pollQuestion: "When?", pollOption: ["Today", "Tomorrow"] }), "a poll to a group is held");
check(await agentTries({ action: "send", channel: "whatsapp", target: `+${CONTACT}`, message: "Hello" }), "a message to a contact is held");
check(!(await oc(["message", "send", "--channel", "whatsapp", "--target", FAMILY, "--message", "Hello"], { timeout: 60000 })).ok, "the same from the command line is held");
check(!toAnyone().length, "nothing left for anyone else", toAnyone().map(x => x.to).join(", "));
await until(() => false, 3000);

out("== The automatic messages, with no destination of their own");
const toWa = { provider: "whatsapp", primary: true }, had = sent().length;
const bound = await channelDefault.run(toWa, {});
check(bound.ok === true && (await channelDefault.verify(toWa)).ok === true, "WhatsApp is the default channel", bound.error ?? "");
const job = (await ocJson(["automations", "add", "--name", "live", "--at", "24h", "--session", "isolated", "--message", "The reminder", "--announce", "--keep-after-run", "--json"], { timeout: 60000 }));
const id = job.json?.id ?? job.json?.job?.id;
const ran = id ? await oc(["automations", "run", id, "--wait", "--wait-timeout", "90s"], { timeout: 120000 }) : job;
check(ran.ok, "the automation ran and its message was delivered", ran.ok ? "" : `${ran.out} ${ran.err}`.trim().slice(-400));
await sleep(8000);
const extra = sent().slice(had);
check(extra.length === 1 && extra[0].to.startsWith(ME), "the reminder arrives once in the owner's chat with themselves, and nowhere else", extra.map(x => `${x.to}: ${String(x.text).slice(0, 60)}`).join(" | "));

out("== One group per agent, in a community made by Alta");
const added = await oc(["agents", "add", "desk", "--workspace", DESK, "--non-interactive"], { timeout: 60000 });
if (!added.ok && !/already exists/.test(added.err + added.out)) die(`the second agent was not added: ${added.err.trim().split("\n").pop()}`);
const asked = { channel: "whatsapp", names: { desk: "Bureau" }, agents: "desk" };
const offered = community.plan(asked, await community.probe(asked));
check(!offered.blocked && !offered.already && offered.items.some(i => i.id === "desk"), "the card offers a group for the agent", JSON.stringify(offered.blocked ?? offered.items.map(i => i.id)));
const groupsMade = await community.run(asked, { log: m => out(`      ${m}`) });
check(groupsMade.ok, "the community and its groups are made", groupsMade.error ?? "");
check((await community.verify(asked)).ok, "OpenClaw answers in these groups, to the owner alone");
const places = kept()?.groups ?? {}, inGroup = id => String(id).replace("@g.us", "");
const all = JSON.parse(readFileSync(join(DIR, "groups.json"), "utf8"));
check(all[places.desk]?.subject === "Bureau" && !all[places.desk].invited.length && all[places.main]?.subject === "General", "each has its name, and nobody else was added");
await until(async () => (await ocJson(["channels", "status", "--channel", "whatsapp", "--json"], { timeout: 30000 })).json?.channelAccounts?.whatsapp?.[0]?.connected === true, 60000);
/** What a message brings: what is sent after it. */
async function answerTo(m, wait) {
  const b = sent().length;
  await arrives(m);
  if (wait) await sleep(wait); else { await until(() => sent().length > b, 45000); await sleep(1500); }
  return sent().slice(b);
}
const desk = await answerTo({ from: ME, fromMe: true, group: inGroup(places.desk), text: "Hello desk" });
check(desk.length === 1 && desk[0].to === places.desk && /\(desk\)/.test(desk[0].text), "the owner writes in the agent's group: that agent answers there", desk.map(x => x.text).join(" | "));
const general = await answerTo({ from: ME, fromMe: true, group: inGroup(places.main), text: "Hello all" });
check(general.length === 1 && general[0].to === places.main && !/\(desk\)/.test(general[0].text), "the general group: the main agent answers there", general.map(x => x.text).join(" | "));
check((await answerTo({ from: ME, fromMe: true, text: "Hello me" })).some(x => x.to.startsWith(ME)), "the chat with oneself still answers");
check(!(await answerTo({ from: CONTACT, group: inGroup(places.desk), text: "Hello agents" }, 10000)).length, "somebody else in the agent's group gets nothing");
check(!(await answerTo({ from: ME, fromMe: true, group: inGroup(FAMILY), text: "Hello family" }, 10000)).length, "the owner in another group: no agent answers");
check(!(await answerTo({ from: CONTACT, text: "Hello" }, 10000)).length, "a contact in private still gets nothing");
check(await agentTries({ action: "send", channel: "whatsapp", target: "Family", message: "Hello" }), "a message to another group is still held");
check(!await agentTries({ action: "send", channel: "whatsapp", target: places.desk, message: "News" }) && sent().some(x => x.to === places.desk && x.text === "News"), "an agent may write in a group made for the agents");
const count = Object.keys(all).length;
const again = await community.run(asked, {});
check(again.ok && again.made === 0 && Object.keys(JSON.parse(readFileSync(join(DIR, "groups.json"), "utf8"))).length === count, "played again, it makes nothing twice");
delete all[places.desk];
writeFileSync(join(DIR, "groups.json"), JSON.stringify(all));
const remade = await community.run(asked, {});
check(remade.ok && remade.made === 1 && kept().groups.desk !== places.desk && kept().groups.main === places.main, "a group deleted on the phone is made again, and only it", remade.error ?? "");
check((await community.undo(asked, { result: groupsMade })).ok && !(await community.verify(asked)).ok, "undone, the groups are closed");

const restarts = readFileSync(join(DIR, "gateway.log"), "utf8").split("restart mode:").length - 1;
check(restarts === 1, "OpenClaw restarted once, before the QR code, and never after", String(restarts));

out("== The owner's messages, for their main agent");
/** The owner asks; the main agent reads its messages; what the tool answered. */
async function agentReads(params) {
  const before = told.length;
  await arrives({ from: ME, fromMe: true, text: `CALL:whatsapp_messages${JSON.stringify(params)}END` });
  await until(() => told.length > before, 45000);
  await sleep(1500);
  return told.length > before ? told.at(-1) : "";
}
const shown = async () => reading.plan({ channel: "whatsapp", state: "on" }, await reading.probe({ channel: "whatsapp", state: "on" }));
const messagesDb = join(file, "..", "alta", "whatsapp", "messages.db");
check((await shown()).already === true && /message/.test((await shown()).lead.en), "access given before the scan is on", (await shown()).lead.en);
const past = await agentReads({ action: "read", query: "dinner", days: 60 });
check(/Saturday dinner/.test(past) && /Maxime/.test(past), "the recent past, sent by the phone when it was linked, is read by the main agent", past.slice(0, 120));
const waits = await agentReads({ action: "chats", unanswered: true });
check(/Maxime|A contact/.test(waits) && !waits.includes("Hello me"), "the main agent sees who waits for an answer, and not the owner's own chat", waits.slice(0, 200));
check(!sent().some(x => x.to.startsWith(CONTACT) || x.to.startsWith(OTHER) || x.to === FAMILY), "reading sends nothing to anyone");
const leaves = (await shown()).items.find(i => i.name === "Maxime");
check((await reading.run({ channel: "whatsapp", state: "on", except: leaves?.id ?? "none" }, {})).ok && !/dinner/.test(await agentReads({ action: "read", query: "dinner", days: 60 })), "a discussion left aside is not read any more");
check((await shown()).kept.some(k => k.name === "Maxime"), "and the page says which");
check((await reading.run({ channel: "whatsapp", state: "off" }, {})).ok && (await reading.verify({ channel: "whatsapp", state: "off" })).ok && !existsSync(messagesDb), "access stopped: the copies are deleted from the disk");
await arrives({ from: CONTACT, text: "After the end" });
await sleep(3000);
check(!existsSync(join(messagesDb, "..")), "and nothing is kept after it");

out("== The control: OpenClaw's own default");
await oc(["config", "set", "channels.whatsapp.dmPolicy", '"pairing"', "--strict-json"], { timeout: 60000, quiet: true });
check((await connect.verify({ channel: "whatsapp" })).ok === false, "Alta says it is open to others");
// A pairing code; past three requests waiting, "try again later" (docs/channels/pairing.md): a message all the same.
await arrives({ from: OTHER, text: "Hello, who is this?" });
check(await until(() => sent().some(x => x.to.startsWith(OTHER)), 20000), "with OpenClaw's default, a contact does get a message (so the silence above is the settings')");

out(failed ? `live-whatsapp: ${failed} check(s) failed` : "live-whatsapp: every check passed (WhatsApp's servers, the phones and the model stood in for)");
model.close(); stop();
rmSync(DIR, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
