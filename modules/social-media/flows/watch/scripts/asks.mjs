// What Eden is asked, from the ideas the owner kept: one request per idea, written here from the idea's own fields so
// that the thread says exactly what the owner picked (the hook, the subject, the length, the networks), and with the
// task the idea's kind names: `video` (cut from the team's rushes) or `motion` (motion design from a template).
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, step, writeJson } from "./lib.mjs";

const NETWORKS = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube Shorts", "linkedin-profile": "LinkedIn", "linkedin-page": "LinkedIn page" };
const input = step();
const ideas = readJson(fileIn(input.reads.ideas, "ideas.json") ?? fail("ideas/ideas.json is missing: the step report writes it.", "ideas/ideas.json manque : c'est l'étape report qui l'écrit.")).ideas ?? [];
const titles = new Map((readJson(fileIn(input.reads.ideas, "items.json") ?? fail("ideas/items.json is missing.", "ideas/items.json manque.")).items ?? []).map(i => [i?.id, i?.title]));
// picked.json (alta-flow §5.4): the items kept, each { id, title, file? }, in the order of items.json.
const picked = new Set((readJson(fileIn(input.reads.chosen, "picked.json") ?? fail("chosen/picked.json is missing: the owner's pick.", "chosen/picked.json manque : le choix du propriétaire.")).picked ?? []).map(x => x?.id));
const asks = [];
for (const idea of ideas.filter(i => picked.has(i?.id))) {
  const it = { ...idea, title: titles.get(idea.id) };
  const task = it.kind === "motion" ? "motion" : "video";
  const seconds = Math.min(90, Math.max(5, Math.round(Number(it.duration) || 30)));
  const nets = (Array.isArray(it.networks) ? it.networks : []).filter(n => NETWORKS[n]);
  const hook = String(it.hook ?? "").trim().slice(0, 300), subject = String(it.subject ?? it.title ?? "").trim().slice(0, 500);
  if (!hook || !subject) continue;
  asks.push({
    idea: it.id, to: "video-editor/editor", task, subject: String(it.title ?? subject).slice(0, 120),
    text: [`Hook: ${hook}`, `Subject: ${subject}`, `Duration: ${seconds} seconds`, `Networks: ${(nets.length ? nets : Object.keys(NETWORKS).slice(0, 3)).map(n => NETWORKS[n]).join(", ")}`, ...(it.reference ? [`Reference: ${String(it.reference).slice(0, 300)}`] : [])].join("\n"),
  });
}
writeJson(join(folder(input.writes.asks), "asks.json"), { asks });
done(`${asks.length} request${asks.length === 1 ? "" : "s"} for Eden`, `${asks.length} demande${asks.length > 1 ? "s" : ""} pour Eden`);
