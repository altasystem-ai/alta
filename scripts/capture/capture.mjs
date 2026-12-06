#!/usr/bin/env node
// Scripted, reproducible captures of the static demo (lot DM, PLAN-V4 §6.3), for the landings, the posts and the
// briefs. No human step: the script builds the static demo (or takes a built one), serves it on 127.0.0.1, drives
// Chrome with Playwright and writes raw captures.
//
//   node scripts/capture/capture.mjs [--demo DIR] [--out DIR] [--lang en,fr] [--only loop,quest,level,tour,universes,run]
//                                    [--fps 30] [--no-encode] [--keep-frames]
//
// Shots (one folder per language under --out, default scripts/capture/out/):
//   loop       loop-10s.mp4: ten seconds of the map, the camera going round the team (seamless loop)
//   quest      quest-done.mp4 and quest-done.png: a quest validated by the player (a real tick, the real effect)
//   level      level-up.mp4 and level-up.png: a level reached by the player (same)
//   tour       tour-<role>.png and tour.mp4: the avatar walks to each agent and opens it
//   universes  universe-<id>.png: the same state under every universe
//   run        full-run.mp4, full-run.json, full-run-end.png: a full run (the guide, then every step a player can
//              tick in the demo), timed. The time is measured on the fake (the static demo): labelled "non réel".
//
// Reproducible: a fixed viewport, a fixed seed for Math.random, a fixed clock start; the loop, the two effects and the
// tour are rendered frame by frame on a paused clock (Playwright's clock for timers and animation frames, the Web
// Animations API for CSS), so the same sources give the same frames. The full run plays in real time (Chrome's
// screencast, then ffmpeg); Playwright's own video recorder is not used (it needs a download).
// Every request outside the demo's own files is refused and listed in the manifest (there must be none).
// Encoding to mp4 uses ffmpeg when it is on the PATH; without it the frames are kept as PNG.

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_OUT = join(HERE, "out");
export const SHOTS = ["loop", "quest", "level", "tour", "universes", "run"];
export const VIEWPORT = { width: 1600, height: 900 };
export const SEED = 20261205;
/** The fake clock starts here, so dates shown in the game (daily resets) are the same at every run. */
export const CLOCK_START = "2026-12-01T09:00:00Z";
/** How the full-run timer is labelled, wherever it is written. */
export const RUN_LABEL = { fr: "non réel : mesuré sur la démo statique (faux), le vrai temps viendra de H7", en: "not real: measured on the static demo (the fake); the real time comes from H7" };

/** A seeded Math.random, set before the game loads (mulberry32). */
export const seedScript = seed => `(() => { let a = ${seed} >>> 0; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();`;

/** In the page: CSS animations and transitions follow the paused clock (each starts when first seen). */
const SYNC_ANIMATIONS = `(() => {
  const now = performance.now(), seen = (window.__capAnims ??= new WeakMap());
  for (const a of document.getAnimations()) {
    if (!seen.has(a)) { seen.set(a, now); a.pause(); }
    a.currentTime = now - seen.get(a);
  }
})()`;

/** The primary control the game draws in the quest panel's step to do now (I did it, It is done). */
const TICK = '#rail [data-part="step"][aria-current="step"] [data-part="game-body"] [data-part="controls"] [data-variant="primary"]:not(:disabled)';
const OPEN_IN_RAIL = '#window [data-part="open-in-rail"]';

export function parseArgs(argv) {
  const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
  const only = opt("--only", SHOTS.join(",")).split(",").filter(Boolean);
  const bad = only.filter(s => !SHOTS.includes(s));
  if (bad.length) throw new Error(`unknown shot: ${bad.join(", ")} (shots: ${SHOTS.join(", ")})`);
  return {
    demo: opt("--demo", null), out: resolve(opt("--out", DEFAULT_OUT)), langs: opt("--lang", "en,fr").split(",").filter(Boolean),
    only, fps: Number(opt("--fps", "30")), encode: !argv.includes("--no-encode"), keepFrames: argv.includes("--keep-frames"),
  };
}

/** ffmpeg on the PATH, or null. */
export function findFfmpeg() {
  const r = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  return r.status === 0 ? "ffmpeg" : null;
}

function encode(ffmpeg, framesDir, fps, file) {
  const r = spawnSync(ffmpeg, ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(framesDir, "f%04d.png"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart", file], { stdio: "inherit" });
  return r.status === 0;
}

/** Everything the page did not take from the demo's own files. */
function guard(context, base, journal) {
  return context.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(base + "/") || url === base) return route.continue();
    if (url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
    journal.outside.push(url);
    return route.abort();
  });
}

async function ready(page) {
  await page.waitForFunction(() => window.__world?.eval && window.__staticDemo);
}

/** Opens one page of the demo in a new context. `save`: a save put in the browser first. */
async function open(env, { query = "nointro", save = null, clock = true } = {}) {
  const context = await env.browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, locale: env.lang === "fr" ? "fr-FR" : "en-US" });
  await guard(context, env.base, env.journal);
  await context.addInitScript(seedScript(SEED));
  if (save) await context.addInitScript(s => { localStorage.setItem("world.save", s); }, save);
  const page = await context.newPage();
  page.on("pageerror", e => env.journal.errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") env.journal.errors.push(m.text()); });
  if (clock) await page.clock.install({ time: new Date(CLOCK_START) });
  await page.goto(`${env.base}/?${query}`);
  await ready(page);
  return { context, page };
}

async function close(env, { context, page }) {
  const shim = await page.evaluate(() => window.__staticDemo).catch(() => null);
  if (shim?.refused?.length) env.journal.refused.push(...shim.refused);
  await context.close();
}

/**
 * Records the page in real time (Chrome's screencast, JPEG frames with their time). `stop()` writes `<name>.mp4` with
 * the real durations (ffmpeg), or keeps the frames. For the shot that cannot run on a paused clock (the full run).
 */
async function screencast(env, page, name) {
  const dir = join(env.dir, `${name}.frames`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page);
  const shots = [];
  let stopped = false;
  cdp.on("Page.screencastFrame", f => {
    if (stopped) return;
    const file = `f${String(shots.length).padStart(5, "0")}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(f.data, "base64"));
    shots.push({ file, at: f.metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, maxWidth: VIEWPORT.width, maxHeight: VIEWPORT.height, everyNthFrame: 1 });
  return async () => {
    stopped = true;
    await cdp.send("Page.stopScreencast").catch(() => {});
    if (!shots.length) return [];
    // A list for ffmpeg's concat demuxer: each frame for as long as it stayed on screen.
    const lines = shots.flatMap((s, i) => [`file '${s.file}'`, `duration ${Math.max(0.001, (shots[i + 1]?.at ?? s.at + 0.5) - s.at).toFixed(3)}`]);
    lines.push(`file '${shots.at(-1).file}'`);
    writeFileSync(join(dir, "list.txt"), lines.join("\n") + "\n");
    const file = join(env.dir, `${name}.mp4`);
    const ok = !!env.ffmpeg && spawnSync(env.ffmpeg, ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"),
      "-vf", `fps=${env.fps},format=yuv420p`, "-c:v", "libx264", "-crf", "20", "-movflags", "+faststart", file], { stdio: "inherit" }).status === 0;
    if (ok && !env.keepFrames) rmSync(dir, { recursive: true, force: true });
    return ok ? [`${name}.mp4`] : [`${name}.frames/ (${shots.length} JPEG)`];
  };
}

/** Renders `frames` frames on the paused clock; `each(i)` runs before each frame. Returns the frame folder. */
async function frames(env, page, name, count, each = null) {
  const dir = join(env.dir, `${name}.frames`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const dt = 1000 / env.fps;
  for (let i = 0; i < count; i++) {
    if (each) await each(i);
    await page.clock.runFor(dt);
    await page.evaluate(SYNC_ANIMATIONS);
    await page.screenshot({ path: join(dir, `f${String(i).padStart(4, "0")}.png`) });
  }
  return dir;
}

function finish(env, dir, name, keyFrame = null) {
  const files = [];
  if (keyFrame !== null) {
    const key = join(dir, `f${String(keyFrame).padStart(4, "0")}.png`);
    if (existsSync(key)) { copyFileSync(key, join(env.dir, `${name}.png`)); files.push(`${name}.png`); }
  }
  const ok = env.ffmpeg && encode(env.ffmpeg, dir, env.fps, join(env.dir, `${name}.mp4`));
  if (ok) files.push(`${name}.mp4`);
  if (ok && !env.keepFrames) rmSync(dir, { recursive: true, force: true });
  else files.push(`${name}.frames/ (${readdirSync(dir).length} PNG)`);
  return files;
}

const pause = async page => { const now = await page.evaluate(() => Date.now()); await page.clock.pauseAt(now + 20); };
const state = page => page.evaluate(() => {
  const w = window.__world, sel = document.querySelector("#window .qcard.sel"), tabs = [...document.querySelectorAll("#window .branchTabs button")];
  return { level: w.eval.level, xp: w.eval.xp, done: w.eval.views.filter(v => v.status === "done").length, save: localStorage.getItem("world.save") ?? "{}",
    uid: sel?.dataset.uid ?? null, tab: tabs.findIndex(b => b.classList.contains("on")) };
});

/**
 * Plays the quest log like a player: every step that can be ticked, quest by quest, branch by branch. `stop(before,
 * after, tick)` is called after each tick; when it returns true the walk stops. Returns the number of ticks.
 */
async function tickAll(page, stop = () => false, limit = 200) {
  const journal = async t => {
    if (await page.locator("#window").isHidden()) await page.keyboard.press("l");
    await page.locator("#window .branchTabs button").nth(t).click();
  };
  const visited = new Set();
  let ticks = 0;
  await journal(0);
  const tabCount = await page.locator("#window .branchTabs button").count();
  for (let t = 0; t < tabCount && ticks < limit; t++) {
    await journal(t);
    for (let guard = 0; guard < 120 && ticks < limit; guard++) {
      const next = await page.evaluate(seen => [...document.querySelectorAll("#window .qcard:not(.done):not(.locked)")].map(c => c.dataset.uid).find(u => !seen.includes(u)) ?? null, [...visited]);
      if (!next) break;
      visited.add(next);
      await page.locator(`#window .qcard[data-uid="${next}"]`).first().click();
      // Its step to do now is done in the quest panel: tick there while it offers a tick.
      if (!(await page.locator(OPEN_IN_RAIL).count())) continue;
      await page.locator(OPEN_IN_RAIL).click();
      for (let n = 0; n < 12 && ticks < limit; n++) {
        const tick = page.locator(TICK).first();
        if (!(await tick.count())) break;
        const step = await tick.evaluate(b => b.closest('[data-part="step"]')?.dataset.step ?? null);
        const before = { ...(await state(page)), uid: next, tab: t };
        await tick.click();
        ticks++;
        await page.waitForTimeout(450); // the save is written after 250 ms
        if (stop(before, await state(page), { ...before, step })) return ticks;
      }
      await journal(t);
    }
  }
  return ticks;
}

/** Finds, from an empty save, the tick that validates a quest and the tick that gains a level (with the save before). */
async function explore(env) {
  const p = await open(env, { clock: false });
  const found = {};
  await tickAll(p.page, (before, after, tick) => {
    if (!found.quest && after.done > before.done) found.quest = tick;
    if (!found.level && after.level > before.level) found.level = tick;
    return !!(found.quest && found.level);
  });
  await close(env, p);
  return found;
}

/** Replays one found tick on a paused clock and renders its effect frame by frame. */
async function effect(env, name, tick, seconds = 3.4, key = 0.9) {
  if (!tick) return { name, skipped: "no tick of the demo gives it" };
  const p = await open(env, { save: tick.save });
  const { page } = p;
  await page.keyboard.press("l");
  await page.locator("#window .branchTabs button").nth(Math.max(0, tick.tab)).click();
  await page.locator(`#window .qcard[data-uid="${tick.uid}"]`).first().click();
  // The step is done in the quest panel; the journal closes on the way: the effect plays over the map.
  await page.locator(OPEN_IN_RAIL).click();
  const button = page.locator(`#rail [data-part="step"][data-step="${tick.step}"] [data-part="game-body"] [data-part="controls"] [data-variant="primary"]`).first();
  await button.waitFor();
  await pause(page);
  await page.clock.runFor(200);
  await button.dispatchEvent("click");
  const dir = await frames(env, page, name, Math.round(seconds * env.fps));
  const after = await state(page);
  await close(env, p);
  return { name, quest: tick.uid, step: tick.step, level: after.level, files: finish(env, dir, name, Math.round(key * env.fps)) };
}

async function loop(env) {
  const p = await open(env);
  const { page } = p;
  // The circle the camera goes round: through the agents, around the core.
  const ring = await page.evaluate(() => {
    const w = window.__world, cam = w.cam;
    const pts = w.state.entities.filter(e => e.kind === "agent").map(e => w.screenOf(e.id)).filter(Boolean)
      .map(s => ({ x: cam.x + (s.x - innerWidth / 2) / cam.zoom, y: cam.y + (s.y - innerHeight / 2) / cam.zoom + 25 }));
    const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length, cy = pts.reduce((a, q) => a + q.y, 0) / pts.length;
    const r = pts.reduce((a, q) => a + Math.hypot(q.x - cx, q.y - cy), 0) / pts.length;
    return { cx, cy, r: r * 0.55 };
  });
  const count = Math.round(10 * env.fps), pre = Math.round(2 * env.fps);
  const at = i => { const a = (2 * Math.PI * i) / count; return { x: ring.cx + ring.r * Math.cos(a), y: ring.cy + ring.r * 0.7 * Math.sin(a) }; };
  const place = i => page.evaluate(([x, y]) => { const a = window.__world.avatar; a.x = x; a.y = y; }, [at(i).x, at(i).y]);
  await pause(page);
  // A lap before recording, so the camera is already following: the last frame joins the first.
  for (let i = -pre; i < 0; i++) { await place(count + i); await page.clock.runFor(1000 / env.fps); }
  const dir = await frames(env, page, "loop-10s", count, place);
  await close(env, p);
  return { name: "loop-10s", seconds: 10, fps: env.fps, files: finish(env, dir, "loop-10s", 0) };
}

/** The avatar walks to each agent and opens it, on the paused clock: tour.mp4, and a still per agent. */
async function tour(env) {
  const p = await open(env);
  const { page } = p;
  const files = [];
  const roles = await page.evaluate(() => window.__world.state.entities.filter(e => e.kind === "agent" || e.kind === "core").map(e => ({ id: e.id, role: e.role ?? e.id })));
  await pause(page);
  const dir = join(env.dir, "tour.frames");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let n = 0;
  const frame = async () => {
    await page.clock.runFor(1000 / env.fps);
    await page.evaluate(SYNC_ANIMATIONS);
    const file = join(dir, `f${String(n++).padStart(4, "0")}.png`);
    await page.screenshot({ path: file });
    return file;
  };
  for (const { id, role } of roles) {
    const at = await page.evaluate(i => window.__world.screenOf(i), id);
    if (!at) continue;
    await page.mouse.click(at.x, at.y);
    // Walk (at most 4 s), then hold on the open panel for 1.5 s.
    for (let i = 0; i < 4 * env.fps && await page.evaluate(() => !!window.__world.target); i++) await frame();
    let last = "";
    for (let i = 0; i < 1.5 * env.fps; i++) last = await frame();
    const still = `tour-${String(role).replace(/[^a-z0-9-]/gi, "_")}.png`;
    copyFileSync(last, join(env.dir, still));
    files.push(still);
    await page.keyboard.press("Escape");
  }
  await close(env, p);
  const ok = !!env.ffmpeg && encode(env.ffmpeg, dir, env.fps, join(env.dir, "tour.mp4"));
  if (ok && !env.keepFrames) rmSync(dir, { recursive: true, force: true });
  files.push(ok ? "tour.mp4" : `tour.frames/ (${n} PNG)`);
  return { name: "tour", files };
}

async function universes(env) {
  const p = await open(env, { clock: false });
  const { page } = p;
  const files = [];
  const n = await page.locator("#switch button").count();
  for (let i = 0; i < n; i++) {
    const b = page.locator("#switch button").nth(i);
    const id = await b.getAttribute("data-universe");
    await b.click();
    await page.waitForFunction(u => window.__world.universe === u, id);
    await page.waitForTimeout(3000); // the title of the universe fades out first
    await page.screenshot({ path: join(env.dir, `universe-${id}.png`) });
    files.push(`universe-${id}.png`);
  }
  await close(env, p);
  return { name: "universes", files };
}

/** Plays the guide from the first line to the end (the same moves as tests/e2e/guide.spec.ts). */
async function playGuide(page) {
  let named = false;
  const tried = new Set();
  for (let i = 0; i < 300 && await page.locator("#guide").isVisible(); i++) {
    if (await page.locator("#cut").isVisible()) {
      const skip = page.locator("#cutSkip");
      if (await skip.isVisible()) await skip.click().catch(() => {});
      const go = page.locator(".cutRecap button.primary");
      if (await go.isVisible()) await go.click().catch(() => {});
      continue;
    }
    const next = page.locator("#gBtns button.primary");
    if (await next.isEnabled().catch(() => false)) { await next.click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(60); continue; }
    // The step to do now is in the quest panel: a name the guide asks, a choice, or its primary control.
    const now = page.locator('#rail [data-part="step"][aria-current="step"]');
    const input = now.locator('[data-part="beat-value"]').first();
    if (!named && await input.isVisible().catch(() => false)) { named = true; await input.fill("Nova"); await now.locator('[data-part="beat-send"]').first().click(); continue; }
    const beat = await page.locator("#gStep").textContent();
    const at = beat + "/" + ((await now.count()) ? await now.first().getAttribute("data-step") : "");
    const hit = now.locator('[data-part="choice"]:not([aria-disabled="true"]), [data-part="game-body"] [data-part="controls"] [data-variant="primary"]:not(:disabled)').first();
    if (await hit.count() && !tried.has(at)) { tried.add(at); await hit.click({ timeout: 1500 }).catch(() => {}); continue; }
    const later = page.locator("#gBtns button:not(.primary)");
    if (await later.count()) { await later.click({ timeout: 1500 }).catch(() => {}); continue; }
    await page.waitForTimeout(200);
  }
  return !(await page.locator("#guide").isVisible());
}

async function fullRun(env) {
  const p = await open(env, { query: "guide", clock: false });
  const { page } = p;
  const label = RUN_LABEL[env.lang] ?? RUN_LABEL.en;
  // The label is on the video too: the timer of this run is not a real one.
  await page.evaluate(text => {
    const d = document.createElement("div");
    d.id = "captureLabel"; d.textContent = text;
    Object.assign(d.style, { position: "fixed", right: "12px", bottom: "10px", zIndex: "99999", font: "12px sans-serif", color: "#fff", background: "rgba(180,40,40,.75)", padding: "4px 8px", borderRadius: "6px", pointerEvents: "none" });
    document.body.append(d);
  }, label);
  const start = await state(page);
  const stop = await screencast(env, page, "full-run");
  const t0 = Date.now();
  const guided = await playGuide(page);
  const guideMs = Date.now() - t0;
  const ticks = await tickAll(page);
  const ms = Date.now() - t0;
  await page.waitForTimeout(3500); // the last effects, on the video only
  const end = await state(page);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(env.dir, "full-run-end.png") });
  const video = await stop();
  await close(env, p);
  const result = {
    label, real: false, measuredOn: "static demo (fake), played by the capture script", ms, guideMs, guideFinished: guided, ticks,
    from: { level: start.level, xp: start.xp, done: start.done }, to: { level: end.level, xp: end.xp, done: end.done },
  };
  writeFileSync(join(env.dir, "full-run.json"), JSON.stringify(result, null, 2) + "\n");
  return { name: "full-run", ...result, files: [...video, "full-run.json", "full-run-end.png"] };
}

/** Runs the captures. Returns the manifest (also written to <out>/manifest.json). */
export async function capture(o) {
  const { chromium } = await import("@playwright/test");
  let built = null;
  let demo = o.demo;
  if (!demo) {
    const { buildTemp } = await import("../demo-build.mjs");
    built = await buildTemp({ quiet: true });
    demo = built.out;
  }
  if (!existsSync(join(demo, "index.html"))) throw new Error(`${demo}: not a built static demo (node scripts/demo-build.mjs)`);
  const server = await serve(demo);
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
  const ffmpeg = o.encode ? findFfmpeg() : null;
  const manifest = { schema: "alta.captures/0.1", viewport: VIEWPORT, seed: SEED, clockStart: CLOCK_START, fps: o.fps, encoder: ffmpeg ? "ffmpeg (libx264)" : "none (PNG frames)", langs: {} };
  try {
    for (const lang of o.langs) {
      const dir = join(o.out, lang);
      mkdirSync(dir, { recursive: true });
      const journal = { outside: [], refused: [], errors: [] };
      const env = { browser, base: server.base, lang, dir, fps: o.fps, ffmpeg, keepFrames: o.keepFrames, journal };
      const shots = [];
      const found = o.only.includes("quest") || o.only.includes("level") ? await explore(env) : {};
      for (const s of o.only) {
        if (s === "loop") shots.push(await loop(env));
        if (s === "quest") shots.push(await effect(env, "quest-done", found.quest));
        if (s === "level") shots.push(await effect(env, "level-up", found.level));
        if (s === "tour") shots.push(await tour(env));
        if (s === "universes") shots.push(await universes(env));
        if (s === "run") shots.push(await fullRun(env));
        if (!o.quiet) console.log(`${lang} ${s}: ${JSON.stringify(shots.at(-1).files ?? shots.at(-1).skipped)}`);
      }
      manifest.langs[lang] = { shots, outside: journal.outside, refused: journal.refused, errors: journal.errors };
    }
  } finally {
    await browser.close();
    await server.close();
    built?.dispose();
  }
  manifest.requests = server.hits.filter(h => h.status !== 200);
  writeFileSync(join(o.out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return manifest;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const o = parseArgs(process.argv.slice(2));
  const m = await capture(o);
  const bad = Object.values(m.langs).flatMap(l => [...l.outside, ...l.refused]);
  console.log(`captures: ${o.out}`);
  if (bad.length) { console.error(`requests outside the demo or refused writes: ${bad.join(", ")}`); process.exit(1); }
}
