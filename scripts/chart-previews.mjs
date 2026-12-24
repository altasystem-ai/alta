#!/usr/bin/env node
// The previews of the Briefs chart (modules/briefing/previews/*.png), made as a brief is: each sample of previews/src/ (one
// per language: `morning.json`, `morning.fr.json`) is laid out by `alta-output` from the chart's folder, and the first page
// of its PDF is rasterised by pdftoppm. Fictional content, no owner data. Run it after changing brief.css, the chart's
// `output` or a sample: `node scripts/chart-previews.mjs` (ALTA_CHROME: another browser than Google Chrome).
// `--all <dir>`: every page of each, in that folder, to look at them.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const ROOT = join(import.meta.dirname, ".."), MOD = join(ROOT, "modules/briefing"), all = process.argv[2] === "--all" ? process.argv[3] : undefined;
const work = mkdtempSync(join(tmpdir(), "alta-previews-"));
try {
  for (const f of readdirSync(join(MOD, "previews/src")).filter(n => n.endsWith(".json")).sort()) {
    const name = f.slice(0, -5), [edition, language = "en"] = name.split("."), home = join(work, name);
    const run = (...a) => execFileSync(join(ROOT, "engine/scripts/run/alta-output"), [...a, "--from", MOD], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, HOME: home, XDG_STATE_HOME: "" } });
    mkdirSync(join(home, ".local/share/alta/preferences"), { recursive: true });
    writeFileSync(join(home, ".local/share/alta/preferences/briefing.md"), `---\n${JSON.stringify({ editions: { [edition]: { language } } })}\n---\n`);
    const to = /to (\S+\.json)$/m.exec(run("start", "briefing", edition))[1];
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, readFileSync(join(MOD, "previews/src", f)));
    const pdf = JSON.parse(run("make", "briefing", edition, "--json")).made.page;
    execFileSync("pdftoppm", ["-png", "-r", "110", "-f", "1", "-l", "1", "-singlefile", pdf, join(work, name)]);
    if (all) { mkdirSync(all, { recursive: true }); execFileSync("pdftoppm", ["-png", "-r", "80", pdf, join(all, name)]); copyFileSync(pdf, join(all, `${name}.pdf`)); }
    renameSync(join(work, `${name}.png`), join(MOD, "previews", `${name}.png`));
    console.log(`modules/briefing/previews/${name}.png`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
