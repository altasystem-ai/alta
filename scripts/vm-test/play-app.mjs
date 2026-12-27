#!/usr/bin/env node
// Alta OS used as a person uses it, on the test VM whose setup drive-setup.mjs played: its pages clicked by Playwright
// from this Mac (through an SSH tunnel), and each step proven by its effect on the machine, not by a screen. No model
// drives it: the only model is the agent's own, asked a few short questions.
//
//   node scripts/vm-test/play-app.mjs --vm <vm> [--only agent,automation] [--out DIR]
//
// One line per step: PASS, FAIL (its cause, its screenshot) or SKIPPED (what is missing, how to give it), then one line
// for the whole, and result.json in the run's folder. A step skipped was not tested. A failure stops only the steps that
// need it. Exit: 0 without a FAIL · 1 with one · 2 the app cannot be opened, or a wrong option.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { kept } from "./accounts.mjs";

const SSH = process.env.VM_SSH ?? join(process.env.HOME, ".alta-vm-test", "ssh");
const ACCOUNTS = join(dirname(fileURLToPath(import.meta.url)), "accounts.mjs");
const CONNECT = id => `npm run test:accounts -- --connect ${id}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export class Skip extends Error { constructor(why, how) { super(why); this.how = how; } }

/** The steps in their order; `needs`: the steps that must not have failed before it; `only`: the agent program it is about. */
export const STEPS = [
  { id: "agent", says: "the agent answers in a session of the app", run: agent },
  { id: "memory", says: "the memory is there with its models, and what one conversation says is known in another", needs: ["agent"], run: memory },
  { id: "restart", says: "the agent program stopped is started again by Alta", only: "hermes", run: restart },
  { id: "transcription", says: "a voice note is written down on the machine", only: "openclaw", run: transcription },
  { id: "voice", says: "Local voice is added, speaks, and its words are understood", only: "openclaw", needs: ["transcription"], run: voice },
  { id: "resume", says: "an add left halfway goes on from there, and its install left halfway ends", run: resume },
  { id: "briefs", says: "Briefs is added and a brief is made", needs: ["agent"], run: briefs },
  { id: "delivery", says: "the brief arrives where it is sent", needs: ["briefs"], run: delivery },
  { id: "automation", says: "an automation made in the page runs", needs: ["agent"], run: automation },
  { id: "remarkable", says: "a document goes to the reMarkable and comes back", run: remarkable },
  { id: "google", says: "Google is added, and the mail and the calendar are read", run: google },
  { id: "telegram", says: "Telegram is connected in the page", run: telegram },
  { id: "uninstall", says: "a chart is removed, and what it ran stops", run: uninstall },
];

/**
 * Plays steps in order. `play(step)` throws a Skip or an error; `onFail(step)` returns the screenshot's path.
 * A step whose need failed is skipped, and says which.
 */
export async function playAll(steps, play, onFail, say = () => {}) {
  const rows = [];
  for (const s of steps) {
    const t0 = Date.now(), row = { step: s.id, says: s.says };
    const lost = (s.needs ?? []).find(n => rows.some(r => r.step === n && (r.status === "FAIL" || r.lost)));
    if (lost) Object.assign(row, { status: "SKIPPED", why: `${lost} did not pass`, lost: true });
    else try { row.proof = await play(s); row.status = "PASS"; }
    catch (e) {
      if (e instanceof Skip) Object.assign(row, { status: "SKIPPED", why: e.message, ...(e.how ? { how: e.how } : {}) });
      else Object.assign(row, { status: "FAIL", why: String(e?.message ?? e).split("\n").slice(0, 3).join(" ").slice(0, 400), shot: await onFail(s) });
    }
    row.seconds = Math.round((Date.now() - t0) / 1000);
    rows.push(row); say(line(row));
  }
  return rows;
}
export const line = r => `${r.status.padEnd(7)} ${r.step} (${r.seconds}s): ${r.status === "PASS" ? r.proof : [r.why, r.how && `to test it: ${r.how}`, r.shot].filter(Boolean).join(" · ")}`;
export const summary = rows => {
  const n = s => rows.filter(r => r.status === s);
  return `RESULT: ${n("PASS").length} passed, ${n("FAIL").length} failed, ${n("SKIPPED").length} not tested${n("SKIPPED").length ? ` (${n("SKIPPED").map(r => r.step).join(", ")})` : ""}`;
};

// ---------------------------------------------------------------- the machine

/** A command in the VM's login shell, with where the setup puts its programs; a script goes on standard input. */
function vm(m, script, { timeout = 60_000 } = {}) {
  const env = 'export PATH="$HOME/.openclaw/bin:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"\n';
  try { return execFileSync(SSH, [m.vm, "/bin/zsh -l -s"], { encoding: "utf8", input: env + script, timeout, stdio: ["pipe", "pipe", "pipe"] }).trim(); }
  catch (e) { throw new Error(`in the VM: ${`${e.stderr ?? ""}${e.stdout ?? ""}`.trim().slice(-300) || e.code || "no answer"}`); }
}
const release = chart => `$HOME/.local/state/alta/charts/${chart}/release.json`;
const installed = (m, chart) => vm(m, `test -f "${release(chart)}" && echo yes || echo no`) === "yes";
/** Installed to the end: a chart whose add was left on the way has a release too, and nothing of it runs. */
const ready = (m, chart, parts = ["install"]) => { const c = record(m, chart).conditions ?? {}; return parts.every(p => c[`part-${p}`]?.state === "Ready"); };
const record = (m, chart) => { try { return JSON.parse(vm(m, `cat "${release(chart)}" 2>/dev/null || echo '{}'`)); } catch { return {}; } };
/** Briefs whole: its programs, and its two automations. */
const BRIEFS = ["install", "auto-morning-brief", "auto-evening-brief"];
const words = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
/** The words of a sentence that a transcription must hold, and how many it does. */
export const heard = (said, text) => { const got = new Set(words(text)); return words(said).filter(w => got.has(w)).length / words(said).length; };

/** Until `what` answers something, read again every few seconds. */
async function until(what, ms, words, every = 3000) {
  for (const end = Date.now() + ms; ;) {
    const v = await what();
    if (v) return v;
    if (Date.now() > end) throw new Error(`${typeof words === "function" ? words() : words} (waited ${Math.round(ms / 1000)} s)`);
    await sleep(every);
  }
}

// ---------------------------------------------------------------- the page

/** An address of the app, opened again from nothing: a step never starts on what the one before left. */
async function open(m, hash) {
  await m.page.goto("about:blank");
  await m.page.goto(`${m.url}/?t=${m.token}${hash}`);
  await m.page.locator("main").first().waitFor({ timeout: 30_000 });
}
const seen = (m, sel, opts) => m.page.locator(sel, opts).filter({ visible: true });
const text = m => m.page.locator("main").first().innerText().catch(() => "");

/** A question to the main agent in a new session of the app: its last words, once it is done. */
async function ask(m, question, ms) {
  await open(m, "#sessions/new");
  await seen(m, "textarea").first().fill(question);
  await seen(m, ".session-send").first().click();
  const talk = m.page.locator('main[data-view="session"]');
  await talk.waitFor({ timeout: 60_000 });
  return until(async () => {
    const error = seen(m, '[data-part="turn-error"], [data-part="refused"]');
    if (await error.count()) throw new Error(await error.first().innerText());
    // Done: the page no longer offers to stop the turn.
    if (await seen(m, '[data-part="stop"]').count()) return null;
    const said = seen(m, '[data-part="agent-text"]');
    return await said.count() ? (await said.last().innerText()).trim() : null;
  }, ms, "the agent did not finish its answer", 1500);
}

/** An add is over: its page says so, or, for a chart that is personalised, the conversation where its agent settles it opens. */
const added = async m => !!await seen(m, "main .charts-done h1", { hasText: /is added/i }).count() || m.page.evaluate(() => location.hash.startsWith("#sessions"));

/** The questions of an add (`answers`: a choice's words), up to the list of what is installed: "install", or "added" when it is there already. */
async function answerAdd(m, chart, answers = []) {
  await open(m, `#charts/${chart}/add`);
  const part = p => seen(m, `alta-setup [data-part="${p}"]:not([aria-disabled="true"])`);
  const title = () => seen(m, 'alta-setup h2[data-part="title"]').first().innerText().catch(() => "");
  // One screen at a time: a question, an account found on the machine (kept), then the list of what is installed.
  for (let last = null; ;) {
    let asked = 0;
    const at = await until(async () => {
      if (await part("install").count()) return "install";
      // Its install ended while no page was open: nothing is asked.
      if (await added(m)) return "added";
      if (await seen(m, "alta-setup alta-signin, alta-setup alta-step-chain").count()) {
        // It may still find the account by itself: it asks its provider, for 90 s at most (server/lib/signin-live.mjs).
        if (Date.now() - (asked ||= Date.now()) > 120_000) throw new Error(`${chart}: "${await title()}" asks for an account that was put on this VM (accounts.mjs --vm)`);
        return null;
      }
      asked = 0;
      if (await title() === last) return null;
      return await part("keep").count() ? "keep" : await part("next").count() ? "next" : null;
    }, 3 * 60_000, `${chart}: the page does not go on after "${last ?? "its opening"}"`, 500);
    if (at === "added" || at === "install") return at;
    last = await title();
    if (at === "next") for (const a of answers) { const c = part("choice").filter({ hasText: a }); if (await c.count()) { await c.first().click(); break; } }
    await part(at).first().click();
  }
}

/** Adds a chart from the Charts page: its questions (`answers`), its one agreement, its install. */
export async function add(m, chart, answers = [], still = 25 * 60_000) {
  if (await answerAdd(m, chart, answers) === "added") return;
  const part = p => seen(m, `alta-setup [data-part="${p}"]:not([aria-disabled="true"])`);
  await part("install").first().click();
  // Several GB on a slow network: the install stops when the page has not moved for `still`, not after a fixed time.
  let shown = "", moved = Date.now();
  await until(async () => {
    const t = await text(m);
    if (t !== shown) { shown = t; moved = Date.now(); }
    if (Date.now() - moved > still) throw new Error(`${chart} is not added: its page has not moved for ${Math.round(still / 60_000)} min`);
    if (await added(m)) return true;
    // An account found on the machine once its program is there: kept.
    if (await part("keep").count()) await part("keep").first().click();
    if (/Several tries did not work|once this is settled/i.test(t)) throw new Error(`${chart}: the install stopped: ${t.replace(/\s+/g, " ").slice(-250)}`);
    return false;
  }, 4 * 3600_000, `${chart} is not added`);
  if (!ready(m, chart)) throw new Error(`the page says ${chart} is added, the machine says its install is not done`);
}

/** Agrees to the plan in front, when a page shows one. */
async function agree(m) {
  const act = seen(m, 'main [data-part="action"]:not([aria-disabled="true"])');
  if (await act.count()) await act.first().click({ timeout: 5000 }).catch(() => {});
}

/** Changes one value of a chart on its own page. */
export async function change(m, chart, value, to) {
  await open(m, `#charts/${chart}/change/${value}`);
  const field = seen(m, ".charts-value-field");
  await field.waitFor({ timeout: 30_000 });
  if (await field.inputValue() === to) return;
  await field.fill(to);
  await seen(m, ".charts-remove-acts button").click();
  // The change is a new revision of the chart: each of its steps shows its plan, and runs once agreed.
  await until(async () => {
    if (await m.page.evaluate(() => location.hash) === `#charts/${chart}`) return true;
    await agree(m);
    return false;
  }, 10 * 60_000, `${chart}: "${value}" is not changed`, 1000);
}

// ---------------------------------------------------------------- the steps

/** The one folder of the test accounts that a test writes in, and removes from. */
const FOLDER = "/Alta-test";

async function agent(m) {
  const said = await ask(m, "How much is 17 times 23? Answer with the number only.", 4 * 60_000);
  if (!/\b391\b/.test(said)) throw new Error(`a wrong answer: ${said.slice(0, 200)}`);
  return "17 times 23 is 391";
}

/**
 * The memory itself, read in the VM without the agent: its program, its server, its models, then a note put in it and
 * found again. An agent answers from the files of its own program too: its answer alone does not prove that a memory is there.
 */
function memoryHolds(m) {
  const at = 'export PATH="$HOME/.bun/bin:$PATH"\n';
  const has = (script, words) => { try { return vm(m, at + script, { timeout: 180_000 }); } catch (e) { throw new Error(`${words}: ${e.message}`); } };
  has("command -v gbrain", "the memory's program, gbrain, is not installed");
  has("nc -z -G 5 127.0.0.1 3131", "the memory's server does not answer on 127.0.0.1:3131");
  const models = has("gbrain config get embedding_model; gbrain config get chat_model || true", "the memory has no embeddings model").split("\n").map(l => l.trim()).filter(l => /^[a-z]+:\S+$/.test(l));
  if (!models.length) throw new Error("the memory has no embeddings model");
  const listed = models.some(x => x.startsWith("ollama:")) ? has("ollama list", "Ollama does not answer") : "";
  for (const x of models.filter(x => x.startsWith("ollama:"))) if (!listed.includes(x.slice(7))) throw new Error(`the memory's model ${x.slice(7)} is not on the machine`);
  const word = `quartz${Math.floor(Math.random() * 9000) + 1000}`;
  const d = '"$HOME/alta-test/memory"';
  has(`mkdir -p ${d} && printf '# A test note\\n\\nThe drawer key is under the ${word} stone.\\n' > ${d}/${word}.md && gbrain import ${d} --allow-noncanonical-root`, "the memory does not take a note");
  if (!has(`gbrain search ${word}`, "the memory's search fails").includes(word)) throw new Error("the memory does not find the note it was given");
  return models.join(" and ");
}

/** The memory is there, then one conversation says it, another one, which has read nothing of the first, answers it. */
async function memory(m) {
  const models = memoryHolds(m);
  const cat = `Biscuit${Math.floor(Math.random() * 900) + 100}`;
  await ask(m, `Keep this in your memory: my sister's cat is called ${cat}.`, 5 * 60_000);
  const said = await ask(m, "What is my sister's cat called?", 5 * 60_000);
  if (!said.includes(cat)) throw new Error(`the other conversation does not know it: ${said.slice(0, 200)}`);
  return `${cat}, said in one conversation, answered in another; the memory works with ${models}`;
}

/** What Hermes' gateway says of itself, and whether its process lives. */
const hermesUp = m => vm(m, `f="$HOME/.hermes/gateway_state.json"; p=$(sed -n 's/.*"pid": *\\([0-9]*\\).*/\\1/p' "$f" | head -1); [ -n "$p" ] && kill -0 "$p" 2>/dev/null && echo "$p"; true`);
async function restart(m) {
  const before = hermesUp(m);
  if (!before) throw new Error("the agent program does not run before the test");
  vm(m, "hermes gateway stop", { timeout: 120_000 });
  await until(() => !hermesUp(m), 60_000, "the agent program does not stop");
  const t0 = Date.now(), pid = await until(() => hermesUp(m), 20 * 60_000, "Alta did not start it again", 5000);
  await agent(m);
  return `stopped, running again after ${Math.round((Date.now() - t0) / 1000)} s (process ${before}, then ${pid}), and it answers`;
}

const NOTE = "The blue train leaves the old station at seven in the morning";
/** What the agent's program writes down of a recording of the VM. */
const transcribe = (m, file) => vm(m, `openclaw infer audio transcribe --file "${file}" --json`, { timeout: 300_000 });

async function transcription(m) {
  vm(m, `mkdir -p "$HOME/alta-test" && /usr/bin/say -v Samantha -o "$HOME/alta-test/note.aiff" "${NOTE}"`);
  const got = transcribe(m, "$HOME/alta-test/note.aiff");
  if (heard(NOTE, got) < 0.8) throw new Error(`wrong words: ${got.slice(0, 250)}`);
  return `"${NOTE}" written down`;
}

async function voice(m) {
  const gb = Number(vm(m, "sysctl -n hw.memsize")) / 2 ** 30;
  if (!ready(m, "local-voice")) {
    if (gb < 16) throw new Skip(`Local voice needs 16 GB of memory, this VM has ${gb}`, "run.sh --memory 16384");
    await add(m, "local-voice");
  }
  vm(m, `rm -f "$HOME/alta-test/voice.mp3"; mkdir -p "$HOME/alta-test"; local-voice say "${NOTE}" "$HOME/alta-test/voice.mp3"`, { timeout: 300_000 });
  const got = transcribe(m, "$HOME/alta-test/voice.mp3");
  if (heard(NOTE, got) < 0.8) throw new Error(`its voice is not understood: ${got.slice(0, 250)}`);
  return "its voice says the sentence, and the machine writes it down";
}

/** The newest brief's PDF, when it is newer than `since` (seconds). */
const brief = (m, since) => vm(m, `for f in "$HOME"/.local/share/morning-briefing/*/*.pdf(N.om[1]); do [ "$(stat -f %m "$f")" -ge ${since} ] && echo "$f"; done; true`);
const target = m => vm(m, "alta-hook param briefing delivery_target");

const tablet = () => kept("remarkable") ? "reMarkable" : "iPad";

async function resume(m) {
  if (installed(m, "briefing")) throw new Skip("Briefs is on this VM already", "a new VM, or --only uninstall first");
  const chosen = tablet() === "iPad" ? "ipad" : "remarkable";
  await open(m, "#charts/briefing/add");
  const part = p => seen(m, `alta-setup [data-part="${p}"]:not([aria-disabled="true"])`);
  await part("choice").filter({ hasText: tablet() }).first().click({ timeout: 60_000 });
  const title = () => seen(m, 'alta-setup h2[data-part="title"]').first().innerText().catch(() => "");
  const first = await title();
  await part("next").first().click();
  await until(() => vm(m, `cat "${release("briefing").replace("release.json", "adding.json")}" 2>/dev/null || true`).includes('"delivery-target"'), 2 * 60_000, "its first answer is not kept", 1000);
  if (installed(m, "briefing")) throw new Error("Briefs is added before the list of what is installed was confirmed");
  // The page is left here, as a person closes a window. Added again: the first question is not asked twice.
  await open(m, "#charts/briefing");
  await open(m, "#charts/briefing/add");
  const again = await until(async () => await title() || null, 60_000, "the add opened again shows no screen", 500);
  if (again === first) throw new Error(`the add opened again asks "${first}" again`);
  if (await answerAdd(m, "briefing", ["No audio brief"]) !== "install") throw new Error("the add opened again does not come to its list");
  await part("install").first().click();
  await until(() => installed(m, "briefing"), 2 * 60_000, "the install confirmed is not kept", 500);
  // Left a second time, while it installs: the server goes on with what asks nothing (POST /api/charts/drive). What is
  // left, still there after 5 minutes, is resumed from the chart's own page.
  const row = seen(m, '.system-todo-row[data-chart="briefing"]');
  let since;
  const stays = async () => {
    if (ready(m, "briefing", BRIEFS)) return true;
    await open(m, "#charts/briefing"); await sleep(2000);
    since = await row.count() ? since ?? Date.now() : undefined;
    return !!since && Date.now() - since > 5 * 60_000;
  };
  await until(stays, 40 * 60_000, "its install left on the way does not end, and the page of Briefs shows nothing to resume");
  if (ready(m, "briefing", BRIEFS)) {
    // The tablet's own record may be written just after Briefs' last one.
    await until(() => ready(m, chosen), 60_000, () => `Briefs is installed without the ${tablet()}: ${JSON.stringify(record(m, chosen).conditions?.["part-install"] ?? "no record of it")}`, 1000);
    return "left after its first answer, it goes on from there; left while it installs, it ends with no page open";
  }
  const says = (await row.first().innerText()).replace(/\s+/g, " ");
  await row.first().locator("a").click();
  // Local voice, when Briefs speaks with it, is one of them: a model of 4 GB.
  await until(async () => {
    if (ready(m, "briefing", BRIEFS)) return true;
    // The charts it needs first, in the same list: an account found on the machine is kept, each part agreed to.
    const held = seen(m, 'main [data-part="held-keep"]');
    if (await held.count()) { await held.first().click({ timeout: 5000 }).catch(() => {}); return false; }
    // Its program is missing: installed first. Then the account that was there is shown, never a sign-in.
    const signin = seen(m, "main alta-signin");
    if (await signin.count()) {
      const first = signin.locator('[data-part="install-first"]'), go = signin.getByRole("button", { name: "Install", exact: true });
      for (const b of [first, go]) if (await b.count()) { await b.first().click({ timeout: 5000 }).catch(() => {}); return false; }
      const asks = async () => await signin.count() && (await signin.first().getAttribute("data-state") === "ready" || await signin.first().getAttribute("data-wait") === "code");
      if (await asks()) { await sleep(20_000); if (await asks()) throw new Error("Resume asks for an account that was put on this VM (accounts.mjs --vm)"); }
      return false;
    }
    for (const p of ["keep", "next", "install"]) if (await part(p).count()) { await part(p).first().click({ timeout: 5000 }).catch(() => {}); return false; }
    const failed = vm(m, `python3 -c 'import json,os;c=json.load(open(os.path.expanduser("~/.local/state/alta/charts/briefing/release.json"))).get("conditions",{});print(",".join(k for k,v in c.items() if v.get("state")=="Failed"))' 2>/dev/null || true`);
    if (failed) throw new Error(`Resume ("${says}") runs ${failed}, which fails, and the page stays there: a step before it was left out`);
    await agree(m);
    return false;
  }, 90 * 60_000, `after Resume ("${says}"), the install of Briefs does not end`);
  if (!ready(m, chosen)) throw new Error(`Resume installs Briefs without the ${tablet()}`);
  return `left after its first answer, it goes on from there; left while it installs, its page says "${says}", and Resume ends the install`;
}

async function briefs(m) {
  if (!ready(m, "briefing")) await add(m, "briefing", [tablet()]);
  await change(m, "briefing", "journal-folder", FOLDER);
  const folder = vm(m, "alta-hook param briefing journal_folder");
  if (folder !== FOLDER) throw new Error(`the page keeps ${FOLDER}, but the briefs still go to ${folder}`);
  if (target(m) === "remarkable") vm(m, `rmapi mkdir ${FOLDER} >/dev/null 2>&1; true`);
  const since = Number(vm(m, "date +%s"));
  m.brief = { since };
  m.brief.said = await ask(m, "Make this morning's brief now, with the skill morning-briefing, and deliver it. Then say in one line where the PDF is.", 20 * 60_000);
  const file = brief(m, since);
  if (!file) throw new Error(`no PDF was made; the agent says: ${m.brief.said.slice(0, 250)}`);
  const pages = vm(m, `mdls -raw -name kMDItemNumberOfPages "${file}" 2>/dev/null; head -c 5 "${file}"; stat -f ' %z bytes' "${file}"`);
  if (!pages.includes("%PDF-")) throw new Error(`${file} is not a PDF`);
  m.brief.file = file;
  return `${file.split("/").pop()} made (${pages.split(" ").slice(-2).join(" ")})`;
}

async function delivery(m) {
  const file = m.brief?.file ?? brief(m, 0), to = target(m);
  if (!file) throw new Skip("no brief on this VM", "--only briefs,delivery");
  const name = file.split("/").pop();
  const folder = vm(m, "alta-hook param briefing journal_folder").replace(/^\/+/, "");
  if (to === "ipad") {
    const root = "$HOME/Library/Mobile Documents/com~apple~CloudDocs";
    if (vm(m, `test -d "${root}" && echo yes || echo no`) === "no") throw new Skip("iCloud Drive is off in this VM (it needs an Apple account)", kept("remarkable") ? "a new VM, where Briefs is added with the reMarkable" : CONNECT("remarkable"));
    if (vm(m, `cmp -s "${file}" "${root}/${folder}/${name}" && echo same || echo no`) !== "same") throw new Error(`${name} is not in iCloud Drive/${folder}`);
    return `${name} is in iCloud Drive/${folder}`;
  }
  const list = vm(m, `rmapi ls "/${folder}"`);
  const title = name.replace(/\.pdf$/, "");
  if (!list.includes(title)) throw new Error(`${name} is not on the reMarkable, in /${folder}`);
  // A brief of the same day is never written over: this one makes room for the next test.
  if (`/${folder}` === FOLDER) vm(m, `rmapi rm '${FOLDER}/${title.replaceAll("'", "'\\''")}'`);
  return `${name} was on the reMarkable, in /${folder}, then removed`;
}

async function automation(m) {
  const word = `alta${Date.now().toString(36)}`, title = `Test ${word}`;
  await open(m, "#automations/new");
  await seen(m, '[name="text"]').fill(`Write the word ${word}, and nothing else, in the file ~/alta-test/automation.txt (create the folder if it is missing).`);
  await seen(m, '[data-kind="weekly"]').click();
  await seen(m, '[name="title"]').fill(title);
  const deliver = m.page.locator('[name="deliver"]');
  if (await deliver.isChecked()) await deliver.click();
  await seen(m, '[data-part="submit-run"]').click();
  await seen(m, '[data-automation]').first().waitFor({ timeout: 60_000 });
  const id = await seen(m, '[data-automation]').first().getAttribute("data-automation");
  const status = await until(async () => {
    const s = seen(m, '[data-part="history"] [data-status]');
    const now = await s.count() ? await s.first().getAttribute("data-status") : null;
    if (now && now !== "running") return now;
    await m.page.reload(); await sleep(1500);
    return null;
  }, 6 * 60_000, "its page shows no run that ended", 5000);
  if (status !== "ok") throw new Error(`its run is ${status}: ${(await seen(m, '[data-part="history"]').innerText()).replace(/\s+/g, " ").slice(0, 200)}`);
  const wrote = vm(m, 'cat "$HOME/alta-test/automation.txt" 2>/dev/null; true');
  if (wrote.trim() !== word) throw new Error(`its run ended well, but the file holds "${wrote.slice(0, 80)}"`);
  await seen(m, '[data-part="remove"]').click();
  await seen(m, '[data-part="remove-yes"]').click();
  await until(async () => !(await text(m)).includes(title), 30_000, `${id} is still in the list`, 1000);
  return "made in the page, run, its file written, then removed";
}

async function remarkable(m) {
  if (!kept("remarkable")) throw new Skip("no reMarkable account of the tests", CONNECT("remarkable"));
  if (vm(m, "command -v rmapi || true") === "") throw new Skip("the reMarkable's tool is not on this VM: Briefs brings it", "--only briefs,remarkable");
  const name = `alta-test-${Date.now().toString(36)}`;
  vm(m, `cd "$HOME/alta-test" 2>/dev/null || { mkdir -p "$HOME/alta-test" && cd "$HOME/alta-test"; }
set -e
echo "${name}" > page.txt; /usr/sbin/cupsfilter -m application/pdf page.txt > "${name}.pdf" 2>/dev/null
rmapi mkdir ${FOLDER} >/dev/null 2>&1 || true
rmapi put "${name}.pdf" ${FOLDER} >/dev/null
rm -rf back && mkdir back && cd back && rmapi get "${FOLDER}/${name}" >/dev/null
unzip -oq *.rmdoc 2>/dev/null || unzip -oq *.zip
cmp "$(ls *.pdf | head -1)" "../${name}.pdf"
rmapi rm "${FOLDER}/${name}" >/dev/null`, { timeout: 180_000 });
  return "sent to the reMarkable, read back the same, then removed";
}

/** Signs the VM in with the Google account of the tests; false while the app has not put gog there. */
const googleIn = m => {
  const r = spawnSync(process.execPath, [ACCOUNTS, "--vm", m.vm, "--only", "google"], { encoding: "utf8" });
  if (r.status !== 0 && !/not installed there yet/.test(r.stdout)) throw new Error(`the VM did not take the Google account: ${r.stderr.trim().split("\n").at(-1)}`);
  return r.status === 0;
};

async function google(m) {
  if (!kept("google")) throw new Skip("no Google account of the tests", CONNECT("google"));
  if (!ready(m, "google")) {
    if (!googleIn(m)) {
      // The app installs its Google program first: the account goes in then, in place of a sign-in on Google's page.
      await open(m, "#charts/google/add");
      const install = seen(m, 'alta-setup [data-part="install"]:not([aria-disabled="true"])');
      await install.first().click({ timeout: 60_000 });
      await until(async () => {
        if (vm(m, "command -v gog >/dev/null && command -v alta-google >/dev/null && echo yes || echo no") === "yes") return true;
        await agree(m);
        return false;
      }, 10 * 60_000, "the app does not install its Google program");
      if (!googleIn(m)) throw new Error("gog is there, but the VM did not take the Google account");
    }
    await add(m, "google");
  }
  const state = JSON.parse(vm(m, "alta-google status --live --json", { timeout: 120_000 }));
  if (!state.connected || state.state !== "ok" || !state.services?.gmail || !state.services?.calendar) throw new Error(`Google does not answer as it should: ${state.error ?? Object.values(state.service_errors ?? {})[0] ?? state.state}`);
  // Read, and only counted: nothing of an account's mail or calendar goes to a log.
  for (const what of ["mail --max 1", "events --days 7"]) vm(m, `alta-google ${what} --json >/dev/null`, { timeout: 120_000 });
  return "added in the page, its mail and its calendar read";
}

async function telegram(m) {
  const token = kept("telegram");
  if (!token) throw new Skip("no Telegram bot of the tests", CONNECT("telegram"));
  await open(m, "#system/channels/provider/telegram");
  const have = seen(m, '[data-act="have-token"]');
  await until(async () => await have.count() || await seen(m, '[data-step="pair"][data-state="now"], [data-part="connected"]').count(), 60_000, "the page of Telegram asks nothing", 500);
  // The page asks for the token until it has read that the bot is connected already.
  const connected = seen(m, '[data-step="pair"][data-state="now"], [data-part="connected"]');
  for (let i = 0; i < 10 && !await connected.count(); i++) await sleep(1000);
  const before = !!await connected.count();
  if (!before) {
    await have.click();
    // The field is closed to the page's code: typed as a person does, with the keyboard.
    const field = seen(m, '[data-step="card"] alta-secret-field');
    await field.click();
    await m.page.keyboard.insertText(token);
    await seen(m, '[data-step="card"] alta-plan-card [data-part="action"]:not([aria-disabled="true"])').first().click();
    await until(async () => {
      const why = seen(m, '[data-step="card"] [role="alert"], [data-step="card"] [data-part="problem"], [data-step="card"] [data-part="error"]').filter({ hasText: /\S/ });
      if (await why.count()) throw new Error(`the page refuses the bot: ${(await why.first().innerText()).trim()}`);
      return seen(m, '[data-step="pair"][data-state="now"]').count();
    }, 180_000, "the bot is not connected", 1000);
  }
  const reached = m.runtime === "hermes"
    ? await until(() => JSON.parse(vm(m, 'cat "$HOME/.hermes/gateway_state.json"')).platforms?.telegram?.state === "connected", 120_000, "Hermes does not say Telegram is connected").catch(() => false)
    : (state => /telegram/i.test(state) && /"ok": ?true/.test(state))(vm(m, "openclaw channels status --probe --json", { timeout: 120_000 }));
  if (!reached) throw new Error("the page goes on, but the agent program's own probe of Telegram does not pass");
  return `${before ? "connected already" : "its token typed in the page"}, and the agent program reaches the bot (the pairing needs a person's message)`;
}

/** What a chart leaves behind once removed: nothing is expected. */
const LEFT = { briefing: 'ls "$HOME/.local/bin" | grep -E "^(briefing-|bedtime-)"; true', "local-voice": "launchctl list | grep ai.altasystem.local-voice; true" };

async function uninstall(m) {
  // Briefs first: what it uses stays while it is there.
  const charts = Object.keys(LEFT).filter(c => installed(m, c));
  if (!charts.length) throw new Skip("no chart added on this VM to remove", "--only briefs,uninstall");
  const wrong = [];
  if (charts.includes("briefing")) {
    // What Briefs uses stays while it is there: Local voice when it reads the brief aloud, else where the brief arrives.
    const { values = {} } = record(m, "briefing"), used = values["audio-channel"] !== "none" && values.audio === "local" ? "local-voice" : values["delivery-target"];
    await open(m, `#charts/${used}/remove`);
    await seen(m, "main button", { hasText: /^\s*Uninstall\s*$/ }).first().click({ timeout: 30_000 });
    const refused = seen(m, 'main .notice[role="alert"]');
    await refused.first().waitFor({ timeout: 30_000 });
    const why = (await refused.first().innerText()).trim();
    if (!/used by Briefs/.test(why)) wrong.push(`${used}, used by Briefs, is refused without its name: "${why}"`);
  }
  for (const chart of charts) {
    await open(m, `#charts/${chart}/remove`);
    await seen(m, "main button", { hasText: /^\s*Uninstall\s*$/ }).first().click({ timeout: 30_000 });
    await until(async () => {
      const refused = seen(m, 'main .notice[role="alert"]');
      if (await refused.count()) throw new Error(await refused.first().innerText());
      await agree(m);
      return !installed(m, chart);
    }, 5 * 60_000, `${chart} is still installed`);
    await sleep(5000);
    const left = vm(m, LEFT[chart]);
    if (left) wrong.push(`${chart} is removed, but this is still there: ${left.replace(/\s+/g, " ").slice(0, 200)}`);
  }
  if (wrong.length) throw new Error(wrong.join("; "));
  return `${charts.join(" and ")} removed, nothing of ${charts.length > 1 ? "them" : "it"} runs`;
}

// ---------------------------------------------------------------- the run

const freePort = () => new Promise(r => { const s = createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });

async function main(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i].slice(2);
    if (!argv[i].startsWith("--") || !["vm", "only", "out"].includes(k) || argv[i + 1] === undefined) { console.error(`unknown option ${argv[i]} (--vm NAME [--only ${STEPS.map(s => s.id).join(",")}] [--out DIR])`); return 2; }
    opts[k] = argv[i + 1];
  }
  const only = opts.only?.split(","), bad = only?.find(o => !STEPS.some(s => s.id === o));
  if (!opts.vm || bad) { console.error(bad ? `unknown step ${bad} (${STEPS.map(s => s.id).join(", ")})` : "--vm NAME is missing"); return 2; }
  const out = opts.out ?? join(process.env.HOME, ".alta-vm-test", "runs", opts.vm);
  mkdirSync(out, { recursive: true });

  const { chromium } = await import("@playwright/test");
  const m = { vm: opts.vm };
  const hs = JSON.parse(vm(m, 'cat "$HOME/.local/share/alta/server.json"'));
  // The server checks the address it is asked at: the browser keeps the VM's own port, and maps it to the tunnel's.
  const port = new URL(hs.url).port, here = await freePort();
  const tunnel = spawn(SSH, [opts.vm, "-N", "-L", `${here}:127.0.0.1:${port}`], { stdio: "ignore" });
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", args: [`--host-resolver-rules=MAP 127.0.0.1:${port} 127.0.0.1:${here}`] });
  let rows;
  try {
    m.url = hs.url; m.token = hs.token;
    m.runtime = JSON.parse(vm(m, `cat "${release("alta-os")}"`)).runtime?.id ?? "openclaw";
    m.page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
    m.page.setDefaultTimeout(20_000);
    for (let i = 0; ; i++) { try { await open(m, "#home"); break; } catch (e) { if (i > 20) throw new Error("the app's page does not open", { cause: e }); await sleep(500); } }
    const t0 = Date.now();
    rows = await playAll(STEPS.filter(s => !only || only.includes(s.id)), s => {
      if (s.only && s.only !== m.runtime) throw new Skip(`not a step of ${m.runtime}`);
      return s.run(m);
    }, async s => {
      const shot = join(out, `fail-${s.id}.png`);
      return m.page.screenshot({ path: shot }).then(() => shot, () => undefined);
    }, console.log);
    console.log(`${summary(rows)} in ${Math.round((Date.now() - t0) / 60_000)} min`);
  } finally { await browser.close(); tunnel.kill(); }
  writeFileSync(join(out, "result.json"), JSON.stringify({ vm: opts.vm, at: new Date().toISOString(), steps: rows.map(({ lost, ...r }) => r) }, null, 2) + "\n");
  return rows.some(r => r.status === "FAIL") ? 1 : 0;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2)).catch(e => { console.error(`${e.message}`); return 2; });
}
