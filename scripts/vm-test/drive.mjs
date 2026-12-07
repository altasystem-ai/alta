#!/usr/bin/env node
// The clean-install test, played as a person plays it: the real Alta World app in a blank macOS VM (Tart), the real
// programs, the real network. Playwright runs on this Mac and drives the app's own page through an SSH tunnel to the
// VM's server (its address and token from ~/.local/share/alta/server.json in the VM, server/lib/handshake.mjs).
// It only clicks what a person clicks: Skip, Continue, the step's own action, its agreement, a choice, a field. It stops
// at the first step that fails, is blocked, or does not move for too long, with a screenshot and the step's words.
//
//   node scripts/vm-test/drive.mjs --vm alta-run8 [--mind local|claude] [--name Nova] [--until settle|wake] [--out DIR]
//
// The VM: scripts/vm-test/README.md (a clone of a blank image, logged in, the app installed from the DMG). --mind
// claude needs the owner's test token (scripts/vm-test/claude-test-token.sh); it goes to the VM's Claude Code only.
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const VM = arg("vm", "alta-run8"), MIND = arg("mind", "local"), NAME = arg("name", "Nova"), UNTIL = arg("until", "settle");
const OUT = arg("out", join(process.env.HOME, ".alta-vm-test", "runs", `${VM}-${new Date().toISOString().replace(/[:.]/g, "-")}`)); // outside test-results: Playwright empties it
const SSH = process.env.VM_SSH ?? join(process.env.HOME, ".alta-vm-test", "ssh"); // a wrapper: ssh admin@<vm ip> "$@"
const STALL_MS = Number(arg("stall", String(25 * 60 * 1000)));
mkdirSync(OUT, { recursive: true });

const sh = cmd => execFileSync(SSH, [VM, cmd], { encoding: "utf8" });
const log = (...a) => { const l = `${new Date().toISOString().slice(11, 19)} ${a.join(" ")}`; console.log(l); writeFileSync(join(OUT, "drive.log"), l + "\n", { flag: "a" }); };

// The app's server in the VM, and a tunnel to it on the same port (the server checks Host).
const hs = JSON.parse(sh("cat ~/.local/share/alta/server.json"));
const port = new URL(hs.url).port;
const tunnel = spawn(SSH, [VM, "-N", "-L", `${port}:127.0.0.1:${port}`], { stdio: "ignore" });
process.on("exit", () => tunnel.kill());
await new Promise(r => setTimeout(r, 2500));

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" }); // as playwright.config.ts
const page = await browser.newPage({ viewport: { width: 1400, height: 880 } });
page.setDefaultTimeout(3000); // a missing element is read as absent at once, not after 30 s
const errors = [];
page.on("pageerror", e => errors.push(String(e)));
let shots = 0;
const shot = async name => { const f = join(OUT, `${String(++shots).padStart(3, "0")}-${name}.png`); await page.screenshot({ path: f }); return f; };
await page.goto(`${hs.url}/?t=${hs.token}`);
await page.waitForFunction(() => window.__world?.eval, null, { timeout: 60_000 });
log("page open", hs.url);

const vis = async sel => { const l = page.locator(sel).first(); return (await l.count()) && (await l.isVisible().catch(() => false)) ? l : null; };
const click = async (l, what) => { log("click", what); await l.click({ timeout: 5000 }).catch(e => log("  (missed:", String(e).split("\n")[0], ")")); };

let lastKey = "", lastMove = Date.now(), done = false;
while (!done) {
  await page.waitForTimeout(1500);
  // Films and intros: skipped as a person may.
  for (const sel of ["#cutSkip", "#trailerSkip", "button:has-text('Skip')", ".cutRecap button.primary"]) {
    const l = await vis(sel); if (l) { await click(l, sel); continue; }
  }
  const cur = page.locator('#rail [data-part="step"][aria-current="step"]').first();
  const step = (await cur.count()) ? await cur.getAttribute("data-step") : null;
  const quest = await page.locator("#rail h2").first().textContent().catch(() => "");
  const say = await page.locator("#gSay").getAttribute("data-full").catch(() => "");
  const key = `${quest}|${step}|${say}|${await cur.getAttribute("data-state").catch(() => "")}|${await page.locator("alta-run-progress [data-part=line]").first().textContent().catch(() => "")}`;
  if (key !== lastKey) { lastKey = key; lastMove = Date.now(); log("now:", quest, "·", step ?? "-", "·", (say ?? "").slice(0, 80)); await shot(`now-${step ?? "guide"}`); }
  else if (Date.now() - lastMove > STALL_MS) { log("STALLED", key); await shot("stalled"); process.exitCode = 2; break; }

  if (step) {
    // A failure or a block: the test stops there, with the step's own words.
    const failed = await vis(`#rail [data-step="${step}"] alta-run-progress[data-state="failed"]`);
    const blocked = await vis(`#rail [data-step="${step}"] alta-plan-card[data-state="blocked"]`);
    if (failed || blocked) {
      const text = await (failed ?? blocked).innerText();
      log(failed ? "FAILED" : "BLOCKED", step, "\n" + text);
      await shot(`${failed ? "failed" : "blocked"}-${step}`);
      process.exitCode = 1; break;
    }
    // A macOS window (the admin password) that nobody can answer in an unattended run: said at once, not after the stall.
    const dialog = await vis(`#rail [data-step="${step}"] alta-run-progress[data-state="waiting"]`);
    if (dialog && /system window/i.test(await dialog.innerText().catch(() => ""))) {
      log("BLOCKED", step, "on a macOS window (the admin password?): the VM needs --sudo-free for an unattended run");
      await shot(`dialog-${step}`); process.exitCode = 1; break;
    }
    if (UNTIL === "wake" && quest === "Build its home") { done = true; break; }
    // The step's own controls, in the order a person meets them.
    const choice = await vis(`#rail [data-step="${step}"] [data-part="choice"][data-choice="${MIND}"]`);
    if (choice) { await shot(`choice-${step}`); await click(choice, `choice ${MIND}`); continue; }
    const name = await vis(`#rail [data-step="${step}"] [data-part="values"] input:not([type=hidden])`);
    if (name && !(await name.inputValue())) {
      log("fill", step); await name.fill(NAME);
      const send = await vis(`#rail [data-step="${step}"] [data-part="values"] [data-part="submit"]`); if (send) await click(send, "send values");
      continue;
    }
    const agree = await vis(`#rail [data-step="${step}"] alta-agreement [data-part="action"]`);
    if (agree && await agree.isEnabled()) { await shot(`card-${step}`); await click(agree, `agree ${step}`); continue; }
    const install = await vis(`#rail [data-step="${step}"] [data-part="install-first"]`);
    if (install) { await click(install, `install first (${step})`); continue; }
    const did = await vis(`#rail [data-step="${step}"] [data-part="game-body"] button.primary, #rail [data-step="${step}"] [data-part="game-body"] button`);
    if (did) { await click(did, `game body (${step})`); continue; }
  }
  // The guide's Continue, when it can be pressed.
  const go = await vis("#gBtns .btn.primary");
  if (go && await go.isEnabled()) { await click(go, "Continue"); continue; }
  // The guide is over: the prologue is played.
  if (!(await vis("#guide"))) {
    if (UNTIL === "settle") { log("guide over"); done = true; }
  }
}
await shot("end");
if (errors.length) log("page errors:", errors.join(" | "));
log(process.exitCode ? "RESULT: stopped" : "RESULT: played to the end");
await browser.close();
tunnel.kill();
process.exit(process.exitCode ?? 0);
