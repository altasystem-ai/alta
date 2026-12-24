#!/usr/bin/env node
// The clean-install test for Alta OS: its setup (<alta-setup>) played as a person plays it, in a blank macOS VM (Tart),
// with the real programs and the real network. Playwright runs on this Mac and drives the app's own page through an SSH
// tunnel to the VM's server (its address and token from ~/.local/share/alta/server.json in the VM). This Mac's own app
// may be open on the same port: the tunnel listens on another one, and only this browser maps the address to it.
//
// The questions are answered (--runtime: the program of the agent, --mind, --memory, --agent, --name; every other choice is the one proposed), Install is
// pressed, then every change of the install is logged with its time, and a screenshot kept of each stop. A step that
// fails is tried again by the page itself. Halfway, the page is closed and opened again: the install goes on by itself. The app
// opens once everything it needs is there, the memory's model still being downloaded (RFC 0051): the agent is asked a
// question then, its button is pressed, and the seconds its Gateway is away are counted. The run
// ends when everything is installed and the agent has answered again, with the times of both and how long each run took,
// or when the page waits for a person, with what the program said.
//
//   node scripts/vm-test/drive-setup.mjs --vm <vm> [--runtime openclaw|hermes] [--mind claude|local] [--memory local] [--agent Nova] [--name Ada]
//        [--stall 1500000] [--out DIR]
import { spawn, execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { parse } from "../../runtimes/openclaw/exec/agent-message.mjs";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const VM = arg("vm", "alta-vmtest"), AGENT = arg("agent", "Nova"), NAME = arg("name", "Ada");
const RUNTIME = arg("runtime", "openclaw"), HERMES = RUNTIME === "hermes";
const WANT = [RUNTIME, arg("mind", "claude"), arg("memory", "local")].map(w => ({ openclaw: "OpenClaw", hermes: "Hermes", local: "On this Mac", claude: "Claude" })[w] ?? w);
const OUT = arg("out", join(process.env.HOME, ".alta-vm-test", "runs", VM));
const SSH = process.env.VM_SSH ?? join(process.env.HOME, ".alta-vm-test", "ssh");
const STALL_MS = Number(arg("stall", String(25 * 60 * 1000))), QUIET_MS = 5 * 60 * 1000;
mkdirSync(OUT, { recursive: true });

const t0 = Date.now();
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} +${Math.round((Date.now() - t0) / 1000)}s ${s}`; console.log(l); appendFileSync(join(OUT, "drive-setup.log"), l + "\n"); };

const hs = JSON.parse(execFileSync(SSH, [VM, "cat ~/.local/share/alta/server.json"], { encoding: "utf8" }));
const port = new URL(hs.url).port;
const here = await new Promise(r => { const s = createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => r(p)); }); });
const tunnel = spawn(SSH, [VM, "-N", "-L", `${here}:127.0.0.1:${port}`], { stdio: "ignore" });
process.on("exit", () => tunnel.kill());

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", args: [`--host-resolver-rules=MAP 127.0.0.1:${port} 127.0.0.1:${here}`] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", e => log(`page error: ${e}`));
let shots = 0;
const shot = name => page.screenshot({ path: join(OUT, `${String(++shots).padStart(3, "0")}-${name.replace(/[^\w.-]+/g, "_").slice(0, 60)}.png`) }).catch(() => {});
const finish = async (code, words) => { await shot("end"); log(`RESULT: ${words}`); await browser.close(); tunnel.kill(); process.exit(code); };

for (let i = 0; ; i++) {
  try { await page.goto(`${hs.url}/?t=${hs.token}#setup`); break; }
  catch (e) { if (i > 20) throw e; await page.waitForTimeout(500); }
}
const setup = page.locator("alta-setup"), title = setup.locator('h2[data-part="title"]');
const part = p => setup.locator(`[data-part="${p}"]`).filter({ visible: true });
const usable = (...ps) => setup.locator(ps.map(p => `[data-part="${p}"]:not([aria-disabled="true"])`).join()).filter({ visible: true });
// A setup already begun on a kept VM opens where it was, without its first screen.
const start = page.getByRole("button", { name: "Start", exact: true });
await start.or(title).first().waitFor({ timeout: 30_000 });
if (await start.count()) await start.click();

/** Ends, by the app's own route, a sign-in the page left running on the server: it refuses any other run meanwhile. */
async function endLeftSignin() {
  const rows = execFileSync(SSH, [VM, "cat ~/.local/share/alta/world/logs/runs.jsonl 2>/dev/null || true"], { encoding: "utf8" }).split("\n").filter(Boolean).map(l => JSON.parse(l));
  const left = rows.filter(r => r.executor === "signin.cli" && r.event === "start" && !rows.some(x => x.run === r.run && x.event === "end"));
  for (const { run } of left) {
    // From the page: the server takes only its own origin.
    const status = await page.evaluate(([id, token]) => fetch("/api/runs/cancel", { method: "POST", headers: { "Content-Type": "application/json", "X-Alta-Token": token }, body: JSON.stringify({ id }) }).then(r => r.status), [run, hs.token]);
    log(`APP DEFECT: the sign-in ${run} still ran after its page was closed, and would refuse the install ("a run is already going"); cancelled: HTTP ${status}`);
  }
}

// The questions, one screen each, until the list of what is installed.
let reopened = false;
await title.waitFor({ timeout: 60_000 });
const resumed = (await title.textContent()).trim() === "Installing";
if (resumed) log("the setup was already installing: it goes on");
await endLeftSignin();
for (let last = ""; !resumed;) {
  await page.waitForFunction(l => { const t = document.querySelector('alta-setup h2[data-part="title"]')?.textContent; return t && t !== l; }, last, { timeout: 120_000 })
    .catch(() => finish(1, `still on "${last}" after two minutes`));
  last = (await title.textContent()).trim();
  log(`question: ${last}`);
  await shot(last);
  // A sign-in first downloads its program, then goes on by itself when the account is there already.
  for (let asked = 0, end = Date.now() + STALL_MS; ; await page.waitForTimeout(500)) {
    if ((await title.textContent().catch(() => last))?.trim() !== last || await usable("install", "next", "keep").count()) break;
    if (!await setup.locator("alta-signin").count()) asked = 0;
    else if (Date.now() - (asked ||= Date.now()) > 30_000) {
      if (reopened) await finish(1, `"${last}" needs an account: install-app.sh --claude signs in before (claude-test-token.sh)`);
      // The account was put in the VM before: the page should see it once the program is there. Said, not hidden.
      log(`APP DEFECT: "${last}" asks for an account that this Mac may already have; the page is opened again to see`);
      await shot("defect-signin"); reopened = true; asked = 0;
      await page.goto("about:blank"); await page.goto(`${hs.url}/?t=${hs.token}#setup`);
      await title.waitFor({ timeout: 60_000 });
      await endLeftSignin();
    }
    if (Date.now() > end) await finish(2, `nothing moved on "${last}"`);
  }
  if ((await title.textContent()).trim() !== last) continue;
  if (await part("install").count()) break;
  if (await part("keep").count()) { await part("keep").click(); continue; }
  const names = part("field-input");
  if (await names.count()) { await names.nth(0).fill(AGENT); await names.nth(1).fill(NAME); }
  // One answer per question, in their order (the program, the mind, then the memory): the last two can offer "On this Mac".
  const wanted = WANT.length ? part("choice").filter({ hasText: WANT[0] }) : null;
  if (wanted && await wanted.count()) { log(`answer: ${WANT.shift()}`); await wanted.first().click(); }
  await part("next").click();
}
const pressed = Date.now(), since = () => `${Math.floor((Date.now() - pressed) / 60_000)} min ${Math.round((Date.now() - pressed) / 1000) % 60} s after Install`;
if (!resumed) { await part("install").click({ timeout: 60_000 }); log("Install pressed"); }
else if (await part("try").count()) { await part("try").first().click(); log("Try now pressed"); }

/** One question to the agent, in the VM, as the app sends it: what is wrong with its answer, or null. */
async function askAgent(a, b) {
  // A login shell, plus where the setup puts OpenClaw and its Node, or Hermes.
  const cmd = HERMES ? `/bin/zsh -lc 'export PATH="$HOME/.local/bin:$PATH"; hermes chat -Q --query-file -'` : `/bin/zsh -lc 'export PATH="$HOME/.openclaw/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; openclaw agent --agent main --timeout 300 --message-file - --json'`;
  log(`question to the agent: ${a} times ${b}`);
  // Not waiting on it here: the page goes on meanwhile.
  const { code, out, err } = await new Promise(done => {
    const p = spawn(SSH, [VM, cmd], { timeout: 360_000 }); let out = "", err = "";
    p.stdout.on("data", d => { out += d; }); p.stderr.on("data", d => { err += d; });
    p.on("close", code => done({ code, out, err })); p.on("error", e => done({ code: 1, out, err: String(e) }));
    p.stdin.end(`How much is ${a} times ${b}? Answer with the number only.`);
  });
  if (code !== 0) { log(`${out}\n${err}`.trim().slice(-2000)); return "the agent did not answer"; }
  const reply = HERMES ? out.trim() : parse(out), model = /"model": ?"([^"]+)"/.exec(out)?.[1] ?? "?";
  log(`answer (${model}): ${reply}`);
  return new RegExp(`\\b${a * b}\\b`).test(reply) ? null : "the agent's answer is not the right one";
}

/** The agent opened before the rest is installed: its button, a question, then its Gateway watched until the end. */
let first, away, early;
async function firstAgent() {
  first = since();
  log(`APP OPEN: ${first}, the last download still going on`);
  await shot("app-open");
  const hello = page.getByRole("button", { name: /^Say hello to / });
  await hello.click();
  await page.waitForTimeout(1000);
  // Hermes is talked to in the app: its button leaves the setup, whose page goes on being read.
  if (HERMES) {
    if (!/#sessions\/new/.test(page.url())) { log("APP DEFECT: the button opened no conversation in the app"); await shot("defect-hello"); }
    await page.goto(`${hs.url}/#setup`);
  }
  await page.waitForFunction(() => [...document.querySelectorAll(".setup-go button")].some(b => !b.disabled), undefined, { timeout: 60_000 }).catch(() => {});
  if (await page.getByText("The conversation did not open").count()) { log("APP DEFECT: the conversation did not open during the last download"); await shot("defect-hello"); }
  // One line each time the Gateway goes away or comes back, with the VM's clock.
  const watch = spawn(SSH, [VM, `was=1; while :; do if ${HERMES ? `kill -0 "$(sed -n 's/.*"pid": *\\([0-9]*\\).*/\\1/p' "$HOME/.hermes/gateway_state.json" | head -1)" 2>/dev/null` : "nc -z -G 2 127.0.0.1 18789 2>/dev/null"}; then now=1; else now=0; fi; [ $now = $was ] || echo "$now $(date +%s)"; was=$now; sleep 1; done`], { stdio: ["ignore", "pipe", "ignore"] });
  process.on("exit", () => watch.kill());
  away = []; let left = "";
  watch.stdout.on("data", d => {
    const rows = (left + d).split("\n"); left = rows.pop();
    for (const [now, at] of rows.map(x => x.split(" ").map(Number))) if (now) { const a = away.at(-1); if (a) { a.back = at; log(`the Gateway is back after ${at - a.at} s`); } } else { away.push({ at }); log("the Gateway is away"); }
  });
  const wrong = await askAgent(19, 3);
  early = wrong ? `asked then, ${wrong}` : `its answer ${since()}`;
  log(`first question, during the last download: ${early}`);
}
/** The page closed and opened again halfway, nothing kept by the browser: the install goes on, agreed to once. */
async function reopen() {
  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank"); await page.goto(`${hs.url}/?t=${hs.token}#setup`);
  await setup.waitFor({ state: "attached", timeout: 60_000 });
  const goesOn = await page.waitForFunction(() => ["install", "done"].includes(document.querySelector("alta-setup")?.dataset.state), undefined, { timeout: 30_000 }).then(() => true, () => false);
  if (goesOn && !await part("install").count()) log("page opened again: the install goes on, nothing asked");
  else { log("APP DEFECT: opened again, the page does not go on with the install by itself"); await shot("defect-reopened"); }
}

/** Everything is installed: the times, then the agent's answer, which ends the run. */
async function installedToTheEnd() {
  const all = since();
  log(`EVERYTHING INSTALLED: ${all}`);
  await opened;
  const rows = execFileSync(SSH, [VM, "cat ~/.local/share/alta/world/logs/runs.jsonl 2>/dev/null || true"], { encoding: "utf8" }).split("\n").filter(Boolean).map(l => JSON.parse(l));
  for (const a of rows.filter(r => r.event === "start")) { const b = rows.find(r => r.run === a.run && r.event === "end"); log(`  ran ${a.executor}: ${b ? `${Math.round((Date.parse(b.at) - Date.parse(a.at)) / 1000)} s, ${b.state}` : "no end"}`); }
  log(`TIMES: app open ${first ?? "at the end"}${early ? ` (${early})` : ""}; everything ${all}; Gateway away ${away?.length ? away.map(a => (a.back ? `${a.back - a.at} s` : "to the end")).join(", ") : "never seen"}`);
  const wrong = await askAgent(17, 3);
  if (wrong) return finish(1, `installed, but ${wrong}`);
  if (early?.startsWith("asked then")) return finish(1, `installed, the agent answers now, but not when the app opened`);
  return finish(0, "installed, the agent answers");
}

/**
 * What the page says, one text per line: the line about the rest once the agent is opened, the setup's own texts (hidden
 * then, so read one element at a time), and the state of each part by its name, so that the log times every one of them.
 */
const words = () => page.evaluate(() => {
  const texts = e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; while (w.nextNode()) out.push(w.currentNode.data.trim()); return out; };
  const el = document.querySelector("alta-setup"), rest = document.querySelector(".ready-rest");
  const rows = [...el?.querySelectorAll("[data-row]") ?? []].map(r => `${r.dataset.row}: ${r.querySelector('[data-part="row-state"]')?.textContent.trim() ?? ""}`);
  return [...(rest ? texts(rest) : []), ...(!el ? [] : rest ? texts(el) : el.innerText.split("\n")), ...rows].filter(Boolean).join("\n");
}).catch(() => "");

/** The last line of the run going on in the VM: { at, msg }, or null when none runs. A slow download moves it only. */
async function lastLine() {
  try {
    const rows = execFileSync(SSH, [VM, "cat ~/.local/share/alta/world/logs/runs.jsonl 2>/dev/null || true"], { encoding: "utf8", timeout: 30_000 }).split("\n").filter(Boolean).map(l => JSON.parse(l));
    const going = rows.findLast(r => r.event === "start" && !rows.some(x => x.run === r.run && x.event === "end"));
    if (!going) return null;
    const run = await page.evaluate(async ([id, token]) => (await fetch(`/api/runs/${id}`, { headers: { "X-Alta-Token": token } })).json(), [going.run, hs.token]);
    const l = run.log?.at(-1);
    return l ? { at: Date.parse(l.at), msg: l.msg } : null;
  } catch { return null; }
}

// The install: it goes on by itself. Percentages and countdowns are not changes.
let opened = null, again = false, shown = "";
let before = new Set(), key = "", moved = Date.now(), held = 0, percent = "", counted = Date.now(), looked = 0, heard = 0, alive = 0, told = null;
for (;;) {
  await page.waitForTimeout(2000);
  if ((await setup.getAttribute("data-state", { timeout: 60_000 }).catch(() => null)) === "done") await installedToTheEnd();
  if (!again && await setup.locator(`[data-row="${RUNTIME}"][data-state="done"]`).count()) { again = true; await reopen(); }
  if (!opened && await page.locator(".ready-rest").count()) opened = firstAgent().catch(e => { early ??= `asked then, ${e.message}`; log(`the agent opened early: ${e.message}`); });
  const text = await words();
  const lines = text.split("\n").map(l => l.trim()).filter(l => l && !/^\d+ ?%$|minutes? left$| in \d+ s\./.test(l));
  // What the page shows of the progress (percentage, minutes left, the part it is about), each time it changes: progress.log.
  const progress = text.split("\n").map(l => l.trim()).filter(l => /\d ?%|minutes? left|In progress$/.test(l)).join(" | ").slice(0, 400);
  if (progress && progress !== shown) { shown = progress; appendFileSync(join(OUT, "progress.log"), `${new Date().toISOString().slice(11, 19)} +${Math.round((Date.now() - pressed) / 1000)}s ${progress}\n`); }
  if (lines.join("\n") !== key) {
    const fresh = lines.filter(l => !before.has(l));
    if (fresh.length) log(`${/\d+ ?%/.exec(text)?.[0] ?? ""} ${fresh.join(" / ").slice(0, 900)}`);
    if (/the install stopped/.test(text) && !/the install stopped/.test(key)) await shot("stopped");
    key = lines.join("\n"); before = new Set(lines); moved = Date.now();
  }
  // Every try by itself is over, or only a person can settle it.
  held = /Several tries did not work|once this is settled/.test(text) ? held + 1 : 0;
  if (held > 5) { if (await part("details").count()) await part("details").first().click().catch(() => {}); log(await setup.innerText()); await finish(1, "the install waits for a person"); }
  // A percentage that goes up is something a person sees, though no line of the log.
  const pc = (text.match(/\d+ ?%/g) ?? []).join(" ");
  if (pc !== percent) { percent = pc; counted = Date.now(); }
  // A screen that stands still while the run writes: not a stop, but a person sees nothing either. Asked once a minute.
  const still = Date.now() - Math.max(moved, counted);
  if (still > QUIET_MS && Date.now() - looked > 60_000) {
    looked = Date.now();
    const l = await lastLine();
    if (l && l.at > heard) {
      heard = l.at; alive = Date.now();
      if (told !== key) { told = key; log(`APP DEFECT: the screen has not moved for ${Math.round(still / 60_000)} min, and the install goes on: ${l.msg.slice(0, 200)}`); await shot("defect-silent"); }
    }
  }
  if (Date.now() - Math.max(moved, alive) > STALL_MS) await finish(2, "nothing moved on the screen, nor in the install's journal");
}
