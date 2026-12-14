#!/usr/bin/env node
// The previews of the Briefs chart (modules/briefing/previews/*.png), made by the module's own page: each sample body of
// previews/src/ is wrapped as briefing-render.sh wraps a brief (brief.css, A5), printed to PDF by Google Chrome (as the
// module does), and its first page rasterised by pdftoppm. Fictional content, no owner
// data. Run it after changing brief.css or a sample: `node scripts/chart-previews.mjs`.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { chromium } from "playwright";

const ROOT = join(import.meta.dirname, "..");
const MOD = join(ROOT, "modules/briefing");
const css = readFileSync(join(MOD, "brief.css"), "utf8");
const work = mkdtempSync(join(tmpdir(), "alta-previews-"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  for (const f of readdirSync(join(MOD, "previews/src")).filter(n => n.endsWith(".html")).sort()) {
    const name = basename(f, ".html");
    // The same document as briefing-render.sh's full.html.
    const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><style>\n${css}\n</style><body>\n${readFileSync(join(MOD, "previews/src", f), "utf8")}\n</body></html>\n`;
    const full = join(work, `${name}.html`), pdf = join(work, `${name}.pdf`);
    writeFileSync(full, html);
    await page.goto(`file://${full}`);
    await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true });
    execFileSync("pdftoppm", ["-png", "-r", "110", "-f", "1", "-l", "1", "-singlefile", pdf, join(work, name)]);
    renameSync(join(work, `${name}.png`), join(MOD, "previews", `${name}.png`));
    console.log(`modules/briefing/previews/${name}.png`);
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
