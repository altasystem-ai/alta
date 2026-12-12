#!/usr/bin/env node
// The clean-install test for Alta OS: its Setup page played as a person plays it, in a blank macOS VM (Tart), the real
// programs, the real network. Playwright runs on this Mac and drives the app's own page through an SSH tunnel to the
// VM's server (its address and token from ~/.local/share/alta/server.json in the VM), as drive.mjs did for the game.
// Loop: the step marked Now in the list (<alta-journey>), its card in the panel on the right (<alta-quest-rail> with the
// <alta-step-chain>), the choice or the value when asked, its button; then it waits for the step to be Done. Each step
// is logged with its title, its duration and how it ended; a screenshot on every change and on a failure. A failed
// step gets one "Try again"; the second failure stops the run, with what the program said.
//
//   node scripts/vm-test/drive-setup.mjs --vm alta-vmtest-1 [--mind claude|local] [--channel local] [--name Ada]
//        [--until <step id or title>] [--skip-voice] [--stall 1500000] [--out DIR]
//
// --until: stops once that step is Done (e.g. part-install, the flows engine). --skip-voice: stops at the voice beat.
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const flag = k => process.argv.includes(`--${k}`);
const VM = arg("vm", "alta-vmtest"), MIND = arg("mind", "claude"), CHANNEL = arg("channel", "local"), NAME = arg("name", "Ada");
const UNTIL = arg("until", ""), SKIP_VOICE = flag("skip-voice");
const OUT = arg("out", join(process.env.HOME, ".alta-vm-test", "runs", VM));
const SSH = process.env.VM_SSH ?? join(process.env.HOME, ".alta-vm-test", "ssh");
const STALL_MS = Number(arg("stall", String(25 * 60 * 1000)));
mkdirSync(OUT, { recursive: true });

const sh = cmd => execFileSync(SSH, [VM, cmd], { encoding: "utf8" });
const log = (...a) => { const l = `${new Date().toISOString().slice(11, 19)} ${a.join(" ")}`; console.log(l); writeFileSync(join(OUT, "drive-setup.log"), l + "\n", { flag: "a" }); };
const secs = ms => `${Math.round(ms / 1000)}s`;

const hs = JSON.parse(sh("cat ~/.local/share/alta/server.json"));
const port = new URL(hs.url).port;
const tunnel = spawn(SSH, [VM, "-N", "-L", `${port}:127.0.0.1:${port}`], { stdio: "ignore" });
process.on("exit", () => tunnel.kill());
await new Promise(r => setTimeout(r, 2500));

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(3000);
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
let shots = 0;
const shot = async name => { const f = join(OUT, `${new Date().toISOString().slice(11, 19).replace(/:/g, "")}-${String(++shots).padStart(3, "0")}-${name.replace(/[^\w.-]+/g, "_").slice(0, 60)}.png`); await page.screenshot({ path: f }).catch(() => {}); return f; };
await page.goto(`${hs.url}/?t=${hs.token}#setup`);
await page.locator("alta-journey").waitFor({ timeout: 60_000 });
log("page open", hs.url);

const vis = async (sel, root = page) => { const l = root.locator(sel).first(); return (await l.count()) && (await l.isVisible().catch(() => false)) ? l : null; };
const click = async (l, what) => { log("  click", what); await l.click({ timeout: 5000 }).catch(e => log("  (missed:", String(e).split("\n")[0], ")")); };
const rows = page.locator('alta-journey > [data-part="list"] > [data-part="step"]');
const panel = page.locator("alta-journey alta-quest-rail");
const curChain = panel.locator('alta-step-chain [data-part="step"][aria-current="step"], alta-step-chain [data-part="step"][data-state="current"]').first();

const listState = async () => rows.evaluateAll(els => els.map(e => ({
  quest: e.dataset.quest, step: e.dataset.step, state: e.dataset.state, already: e.dataset.already !== undefined,
  title: e.querySelector('[data-part="step-title"]')?.textContent?.trim() ?? "",
  word: e.querySelector('[data-part="step-state"]')?.textContent?.trim() ?? "",
  note: e.querySelector('[data-part="step-note"]')?.textContent?.trim() ?? "",
})));

const summary = [];
let current = null; // { key, title, start, retried }
let lastKey = "", lastMove = Date.now(), stop = false;
const fails = new Map();
const pref = { mind: MIND, channel: CHANNEL };

const said = async () => {
  // What the program said: the folded log under the failed run.
  const t = await vis('[data-part="log-toggle"]', panel);
  if (t && (await t.getAttribute("aria-expanded")) !== "true") await t.click().catch(() => {});
  await page.waitForTimeout(500);
  const term = panel.locator("alta-terminal").first();
  return (await term.count()) ? (await term.innerText().catch(() => "")).trim() : "";
};

const listInitial = await listState();
log(`steps (${listInitial.length}):`, "\n" + listInitial.map((r, i) => `  ${String(i + 1).padStart(2)}. [${r.word}] ${r.title} (${r.quest}/${r.step})`).join("\n"));

while (!stop) {
  await page.waitForTimeout(2000);
  const list = await listState();
  const cur = list.find(r => r.state === "current");
  const jstate = await page.locator("alta-journey").getAttribute("data-state").catch(() => "");
  const prog = await page.locator('alta-journey [data-part="progress-text"]').textContent().catch(() => "");
  const runLine = await panel.locator("alta-run-progress").first().getAttribute("data-state").catch(() => null);
  const key = `${cur?.quest}/${cur?.step}|${runLine}|${prog}|${jstate}`;
  if (key !== lastKey) {
    lastKey = key; lastMove = Date.now();
    log("now:", prog, "·", cur ? `${cur.title} (${cur.quest}/${cur.step})` : "-", "· run:", runLine ?? "-", cur?.note ? `· ${cur.note.slice(0, 100)}` : "");
    await shot(`now-${cur?.step ?? jstate}-${runLine ?? ""}`);
  } else if (Date.now() - lastMove > STALL_MS) {
    log("STALLED", key, cur ? `on ${cur.title}` : ""); await shot("stalled");
    summary.push({ title: cur?.title, outcome: "stalled", d: current ? Date.now() - current.start : 0 });
    process.exitCode = 2; break;
  }

  // A step finished: the previous current is done (or already), the next one is now.
  const ckey = cur ? `${cur.quest}/${cur.step}` : "";
  if (current && current.key !== ckey) {
    const was = list.find(r => `${r.quest}/${r.step}` === current.key);
    const d = Date.now() - current.start;
    log(`STEP ${was?.word ?? "?"}: ${current.title} in ${secs(d)}${current.retried ? " (after Try again)" : ""}`);
    summary.push({ title: current.title, outcome: was?.word ?? "?", d, retried: current.retried });
    if (UNTIL && (current.key.endsWith(`/${UNTIL}`) || current.title === UNTIL)) { log("reached", UNTIL); break; }
    current = null;
  }
  if (!cur) {
    if (list.length && list.every(r => r.state !== "current" && r.state !== "todo" && r.state !== "locked")) { log("every step is done"); break; }
    if (jstate === "error") { log("journey error:", await page.locator('alta-journey [data-part="error"]').textContent().catch(() => "")); const r = await vis('alta-journey [data-part="retry"]'); if (r) await click(r, "journey retry"); }
    continue;
  }
  if (!current) {
    current = { key: ckey, title: cur.title, start: Date.now(), retried: false };
    log(`STEP start: ${cur.title} (${ckey})`);
    if (SKIP_VOICE && cur.quest === "core.hear") { log("voice beat reached: stopping (--skip-voice)"); summary.push({ title: cur.title, outcome: "not played (--skip-voice)", d: 0 }); break; }
  }

  // The panel: opened by the current row when it is closed (while a run goes, it shows its brief progress only).
  const going = ["running", "starting", "proving", "stopping", "waiting"].includes(runLine ?? "");
  if (!going && (await panel.getAttribute("data-panel").catch(() => "")) === "closed" || !(await curChain.isVisible().catch(() => false))) {
    const row = rows.and(page.locator('[aria-current="step"]')).first();
    if (await row.count()) { await click(row, `open the panel (${cur.title})`); await page.waitForTimeout(800); }
  }

  // A failed run: Try again once, then stop with what the program said.
  const failed = await vis('alta-run-progress[data-state="failed"]', panel) ?? await vis('alta-plan-card [data-part="problems"]', panel);
  if (failed) {
    const n = (fails.get(ckey) ?? 0) + 1; fails.set(ckey, n);
    const words = (await failed.innerText().catch(() => "")).trim();
    const prog = await said();
    log(`FAILED (${n}) ${cur.title}:\n${words}\n--- what the program said ---\n${prog}\n---`);
    await shot(`failed${n}-${cur.step}`);
    const again = await vis('[data-part="retry"]', panel);
    if (n >= 2 || !again) { summary.push({ title: cur.title, outcome: `FAILED x${n}`, d: Date.now() - current.start }); process.exitCode = 1; break; }
    current.retried = true; await click(again, "Try again"); await page.waitForTimeout(3000); continue;
  }
  // A macOS window (the admin password) nobody can answer in an unattended run.
  const waiting = await vis('alta-run-progress[data-state="waiting"]', panel);
  if (waiting && /window|password/i.test(await waiting.innerText().catch(() => ""))) {
    if (!current.dialogSaid) { current.dialogSaid = true; log("WAITING on a macOS window:", (await waiting.innerText()).slice(0, 300)); await shot(`dialog-${cur.step}`); }
  }

  // The step's own controls, in the order a person meets them.
  const choices = panel.locator('alta-step-chain [data-part="choice"]');
  if (await choices.count() && await choices.first().isVisible().catch(() => false)) {
    const ids = await choices.evaluateAll(cs => cs.map(c => `${c.dataset.choice ?? ""}:${c.getAttribute("aria-checked") ?? ""}:${(c.textContent ?? "").trim().slice(0, 60)}`));
    log("  choices:", ids.join(" | "));
    const want = cur.step.includes("mind") ? pref.mind : cur.step.includes("channel") ? pref.channel : null;
    let pick = want ? panel.locator(`alta-step-chain [data-part="choice"][data-choice="${want}"]`).first() : null;
    if (!pick || !(await pick.count())) pick = choices.first();
    await shot(`choice-${cur.step}`);
    await click(pick, `choice ${(await pick.getAttribute("data-choice")) ?? "first"}`);
    const cont = await vis('alta-step-chain [data-part="continue"]', panel);
    if (cont && await cont.isEnabled()) await click(cont, "Continue");
    await page.waitForTimeout(2500); continue;
  }
  const input = await vis('alta-step-chain input:not([type=hidden]):not([type=checkbox]):not([type=radio]):visible, alta-step-chain textarea:visible', panel);
  if (input && !(await input.inputValue().catch(() => "x"))) {
    const v = cur.step.includes("slug") ? NAME.toLowerCase().replace(/[^a-z0-9]/g, "") : cur.step.includes("name") ? NAME : null;
    if (v) { log("  fill", cur.step, v); await input.fill(v); await page.waitForTimeout(300); await input.press("Enter"); await page.waitForTimeout(1500); continue; }
  }
  const action = await vis('alta-step-chain [data-part="step"][aria-current="step"] [data-part="action"], alta-step-chain [data-part="action"]', panel);
  if (action && await action.isEnabled() && (await action.getAttribute("aria-disabled")) !== "true") {
    await shot(`card-${cur.step}`);
    await click(action, `"${(await action.innerText()).trim()}" (${cur.title})`); await page.waitForTimeout(2500); continue;
  }
  const first = await vis('[data-part="install-first"]', panel);
  if (first) { await click(first, `install first (${cur.title})`); continue; }
  const submit = await vis('alta-step-chain [data-part="submit"] button, alta-step-chain button[type=submit]', panel);
  if (submit && await submit.isEnabled()) { await click(submit, "submit"); continue; }
}

await shot("end");
if (errors.length) log("page errors:", errors.join(" | "));
log("SUMMARY\n" + summary.map(s => `  ${s.title}: ${s.outcome} in ${secs(s.d)}${s.retried ? " (Try again used)" : ""}`).join("\n"));
log(process.exitCode ? "RESULT: stopped" : "RESULT: reached the end of the run");
await browser.close();
tunnel.kill();
process.exit(process.exitCode ?? 0);
