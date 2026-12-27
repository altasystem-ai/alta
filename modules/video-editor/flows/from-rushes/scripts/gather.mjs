// Gathers what the agent chooses from: the rushes the index kept that are still in the rushes folder (their size,
// duration, shots and words with times), and the files of the music folder. Writes catalog.json, and one text per rush,
// <rush id>.md, its words in lines with their times, for the agent to read.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, ffmpegTools, folder, musicFiles, probe, round, settingsOf, step, storedRushes, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.catalog);
const settings = settingsOf(input.reads.settings, "rushes");
const { ffprobe } = ffmpegTools();
const rushes = storedRushes(input, settings.rushes);
if (!rushes.length) fail("No rush of the rushes folder is indexed yet: the flow index-rushes indexes them; start it, then this one again.", "Aucun rush du dossier des rushes n'est encore indexé : le flow index-rushes les indexe ; le lancer, puis relancer celui-ci.");

for (const r of rushes) {
  const lines = [`# ${r.name}`, "", `${r.duration} s · ${r.width}x${r.height} · ${r.audio ? "with sound" : "no sound"}${r.created ? ` · filmed ${r.created}` : ""}`, "",
    "Shots (seconds):", ...r.shots.map(([s, e], i) => `- shot ${i + 1}: ${s} → ${e}`), "", "Words (seconds, start → end):"];
  if (!r.transcribed) lines.push(`(not transcribed: ${r.why ?? "unknown"})`);
  else if (!r.words.length) lines.push("(no words)");
  else {
    let cur = [];
    const flush = () => { if (cur.length) lines.push(`- ${cur[0][1]} → ${cur[cur.length - 1][2]}: ${cur.map(w => w[0]).join(" ")}`); cur = []; };
    r.words.forEach((w, i) => { cur.push(w); const n = r.words[i + 1]; if (!n || n[1] - w[2] > 0.8 || /[.!?…]$/.test(w[0]) || cur.length >= 12) flush(); });
  }
  writeFileSync(join(out, `${r.id}.md`), `${lines.join("\n")}\n`);
}
const music = (settings.music ? musicFiles(settings.music) : []).map(file => {
  const p = probe(ffprobe, join(settings.music, file));
  return p?.audio ? { file, duration: round(p.duration, 1) } : undefined;
}).filter(Boolean);
writeJson(join(out, "catalog.json"), {
  duration: settings.duration,
  rushes: rushes.map(r => ({ file: r.name, id: r.id, duration: r.duration, width: r.width, height: r.height, audio: r.audio, shots: r.shots.length, words: r.words.length, transcribed: r.transcribed, ...(r.created ? { created: r.created } : {}), text: `${r.id}.md` })),
  music,
});
done(`${rushes.length} rushes to choose from${music.length ? `, ${music.length} music files` : ""}`, `${rushes.length} rushes au choix${music.length ? `, ${music.length} fichiers de musique` : ""}`);
