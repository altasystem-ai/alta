#!/usr/bin/env node
// Renders build/icon.svg to build/icon.png (1024 × 1024, transparent corners), the icon electron-builder turns into
// the app's .icns. Run it after changing the SVG: node scripts/app-icon.mjs
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const svg = readFileSync(join(ROOT, "build", "icon.svg"), "utf8");
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
await page.locator("svg").screenshot({ path: join(ROOT, "build", "icon.png"), omitBackground: true });
await browser.close();
console.log("wrote build/icon.png");
