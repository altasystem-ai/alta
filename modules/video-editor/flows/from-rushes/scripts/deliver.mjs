// Puts the video the owner kept where the other charts of the space read it: the instance's folder,
// ~/.local/share/alta/spaces/<space>/charts/video-editor/videos/<date>-<run>.mp4, with its frame. Runs only after the
// owner's yes (the review's verdict): a video sent back is never delivered. Writes delivered.json: its absolute path,
// duration, size, whether its subtitles are burnt and whether it is made with AI, and the brief it answers.
import { chmodSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, fileIn, folder, instanceHome, readJson, step, today, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.delivered);
const renderFile = fileIn(input.reads.video, "render.json") ?? fail("render.json is missing: the video was not rendered.", "render.json manque : la vidéo n'a pas été rendue.");
const r = readJson(renderFile);
const video = fileIn(input.reads.video, "video.mp4") ?? fail("video.mp4 is missing.", "video.mp4 manque.");
const thread = typeof input.inputs?.thread === "string" && /^th-[a-z0-9]{12}$/.test(input.inputs.thread.trim()) ? input.inputs.thread.trim() : undefined;
const run = String(input.run ?? "run").replace(/[^a-z0-9-]/gi, "").slice(0, 64) || "run";
const dir = folder(join(instanceHome(input), "videos"));
const name = `${today()}-${run}`;
const file = join(dir, `${name}.mp4`);
copyFileSync(video, file);
chmodSync(file, 0o644);
const frame = fileIn(input.reads.video, "frame.png");
if (frame) copyFileSync(frame, join(dir, `${name}.png`));
writeJson(join(out, "delivered.json"), {
  file, ...(frame ? { frame: join(dir, `${name}.png`) } : {}),
  duration: r.duration, width: r.width, height: r.height, captions: !!r.captions, aiMade: !!r.aiMade, kind: r.kind,
  brief: thread ?? run, ...(thread ? { thread } : {}), run,
});
done(`kept: ${file}`, `gardée : ${file}`);
