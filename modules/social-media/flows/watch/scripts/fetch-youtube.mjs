// Reads, never writes: the public short videos of the week on the niche's keywords (YouTube Data API, search then the
// videos' figures), with the API key of the step's service in a header, never in an address or a log.
import { join } from "node:path";
import { call, done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.youtube);
const query = readJson(fileIn(input.reads.query, "query.json") ?? fail("query.json is missing.", "query.json manque."));
const words = (query.keywords ?? []).filter(k => typeof k === "string" && k.trim() && k.length <= 80).slice(0, 5);
if (!words.length) { writeJson(join(out, "youtube.json"), { error: "no keyword in the block niche", videos: [] }); done("no keyword", "aucun mot-clé"); }
const key = secret("YOUTUBE_API_KEY");
const headers = { "x-goog-api-key": key };
const lang = /^[a-z]{2}$/.test(String(query.language ?? "")) ? query.language : undefined;
const after = new Date(Date.now() - 7 * 864e5).toISOString();
const found = new Map();
for (const q of words) {
  const r = await call(`https://www.googleapis.com/youtube/v3/search?${new URLSearchParams({ part: "snippet", q, type: "video", videoDuration: "short", order: "viewCount", publishedAfter: after, maxResults: "15", ...(lang ? { relevanceLanguage: lang } : {}) })}`, { headers });
  if (!r.ok) { if (!found.size && q === words.at(-1)) fail(r.said); continue; }
  for (const it of r.data?.items ?? []) if (it.id?.videoId) found.set(it.id.videoId, { id: it.id.videoId, keyword: q, title: String(it.snippet?.title ?? "").slice(0, 200), channel: String(it.snippet?.channelTitle ?? "").slice(0, 100), publishedAt: it.snippet?.publishedAt });
}
const ids = [...found.keys()].slice(0, 50);
if (ids.length) {
  const v = await call(`https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: "statistics,contentDetails", id: ids.join(",") })}`, { headers });
  for (const it of v.ok ? v.data?.items ?? [] : []) Object.assign(found.get(it.id) ?? {}, { views: Number(it.statistics?.viewCount ?? 0), likes: Number(it.statistics?.likeCount ?? 0), comments: Number(it.statistics?.commentCount ?? 0), duration: it.contentDetails?.duration });
}
const videos = [...found.values()].map(x => ({ ...x, link: `https://youtube.com/shorts/${x.id}` })).sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 30);
writeJson(join(out, "youtube.json"), { at: new Date().toISOString(), since: after, videos });
done(`${videos.length} public YouTube Shorts read`, `${videos.length} Shorts YouTube publics lus`);
