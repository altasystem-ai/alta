#!/usr/bin/env node
// The previews of the Briefs chart (modules/briefing/previews/*.png), made by the module itself: each sample body of
// previews/src/ (one per language: `morning.html`, `morning.fr.html`) goes through briefing-render.sh --no-upload, and the
// first page of its PDF is rasterised by pdftoppm. Fictional content, no owner data. Run it after changing brief.css,
// briefing-render.sh or a sample: `node scripts/chart-previews.mjs` (ALTA_CHROME: another browser than Google Chrome).
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const MOD = join(import.meta.dirname, "../modules/briefing");
const work = mkdtempSync(join(tmpdir(), "alta-previews-"));
try {
  for (const f of readdirSync(join(MOD, "previews/src")).filter(n => n.endsWith(".html")).sort()) {
    const name = basename(f, ".html"), dir = join(work, name), body = join(dir, "body.html");
    mkdirSync(dir);
    copyFileSync(join(MOD, "previews/src", f), body);
    const pdf = execFileSync("zsh", [join(MOD, "briefing-render.sh"), "--no-upload", body, name],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, BRIEFING_LANG: name.split(".")[1] ?? "en" } }).trim();
    execFileSync("pdftoppm", ["-png", "-r", "110", "-f", "1", "-l", "1", "-singlefile", pdf, join(dir, name)]);
    renameSync(join(dir, `${name}.png`), join(MOD, "previews", `${name}.png`));
    console.log(`modules/briefing/previews/${name}.png`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
