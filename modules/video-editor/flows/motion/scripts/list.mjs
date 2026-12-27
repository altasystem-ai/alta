// Lists what the agent fills in: the templates of the chart (their fields and how long each lasts) and the files of
// the music folder. Writes templates.json and one copy of each template, <id>.json, for the agent to read.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { motionTotal, templateProblems } from "./motion.mjs";
import { done, fail, ffmpegTools, folder, musicFiles, probe, readJson, round, settingsOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.templates);
const settings = settingsOf(input.reads.settings, "look");
const { ffprobe } = ffmpegTools();
const dir = fileURLToPath(new URL("../templates/", import.meta.url));
const list = [];
for (const name of readdirSync(dir).filter(n => n.endsWith(".json")).sort()) {
  const t = readJson(join(dir, name));
  const p = templateProblems(t);
  if (p.length) fail(`The template ${name} of the chart is not valid: ${p[0]}`, `Le modèle ${name} du chart n'est pas valide : ${p[0]}`);
  writeJson(join(out, `${t.id}.json`), t);
  const full = Object.fromEntries(Object.keys(t.fields).map(k => [k, "x"]));
  list.push({ id: t.id, title: t.title, summary: t.summary, fields: t.fields, seconds: motionTotal(t, { fields: full }), file: `${t.id}.json` });
}
const music = (settings.music ? musicFiles(settings.music) : []).map(file => {
  const p = probe(ffprobe, join(settings.music, file));
  return p?.audio ? { file, duration: round(p.duration, 1) } : undefined;
}).filter(Boolean);
writeJson(join(out, "templates.json"), { templates: list, music, colors: settings.colors });
done(`${list.length} templates${music.length ? `, ${music.length} music files` : ""}`, `${list.length} modèles${music.length ? `, ${music.length} fichiers de musique` : ""}`);
