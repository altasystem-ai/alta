// Says the event chart.video-editor.video.ready to the owner's server, with the facts the agent that asked needs: the
// absolute path of the video, its duration, the brief it answers (the thread's id, else the run's), whether it is made
// with AI (the networks' label), whether its subtitles are burnt, and the document of the workspace that records it.
// Facts only: never a text of the video. The same run says it once (its id is the run's).
import { join } from "node:path";
import { done, emit, fail, fileIn, folder, readJson, spaceOf, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.announced);
const d = readJson(fileIn(input.reads.delivered, "delivered.json") ?? fail("delivered.json is missing."));
let document;
const rec = fileIn(input.reads.recorded, "document.json");
if (rec) { try { const j = readJson(rec); if (/^d-[0-9]{8}-[a-z0-9]{6}$/.test(j.document ?? "")) document = j.document; } catch { /* left out */ } }
const data = {
  file: d.file, duration: d.duration, brief: d.brief, aiMade: !!d.aiMade, captions: !!d.captions, run: d.run,
  ...(d.thread ? { thread: d.thread } : {}), ...(document ? { document } : {}),
};
const space = input.space ?? process.env.ALTA_SPACE;
const said = await emit("chart.video-editor.video.ready", data, { id: `video-editor.${d.run}.video.ready`, ...(space ? { space: spaceOf(input) } : {}) });
writeJson(join(out, "event.json"), { name: "chart.video-editor.video.ready", data, said: said.ok, ...(said.ok ? { id: said.id } : { error: said.error }) });
if (!said.ok) fail(`The event video.ready could not be said: ${said.error}. The video is kept at ${d.file}.`);
done(`said video.ready: ${d.file}`);
