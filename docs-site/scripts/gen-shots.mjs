#!/usr/bin/env node
// The screenshots of the docs, taken from the real game: the quickstart's pack, created by `alta world new`, served by
// `alta world dev`, captured in Chrome (docs-world/public/shots/). Run by hand after a change of the game's look
// (`npm run docs:shots`); not part of the build, which needs no browser.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WORLD_SITE } from "./lib.mjs";
import { PACK, alta, startDev } from "./gen-quickstart.mjs";

const { chromium } = await import("playwright");
const dir = mkdtempSync(join(tmpdir(), "alta-shots-"));
const out = join(WORLD_SITE, "public/shots");
mkdirSync(out, { recursive: true });
let dev;
const browser = await chromium.launch({ channel: "chrome" });
try {
  alta(["world", "new", "quest-pack", PACK], dir);
  dev = await startDev(PACK, dir, 8899);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: "dark" });
  await page.goto(`${dev.url}&nointro`, { waitUntil: "networkidle" });
  await page.getByText("My First Pack: first steps").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  // The tracked quests, where the pack's quest appears: the part of the screen the quickstart talks about (measured:
  // the quest panel's width moves them).
  const t = await page.locator("#tracker").boundingBox();
  const x = Math.max(0, Math.round((t?.x ?? 700) - 24));
  await page.screenshot({ path: join(out, "quickstart-game.png"), clip: { x, y: 60, width: Math.min(1280 - x, 580), height: 330 } });
  console.log("shots: wrote public/shots/quickstart-game.png");
} finally {
  await browser.close();
  await dev?.stop();
  rmSync(dir, { recursive: true, force: true });
}
