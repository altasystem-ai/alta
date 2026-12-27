// Reads, never writes: the figures of the last 30 days of each video of the channel the token belongs to (YouTube
// Analytics: views, average view duration and percentage, likes, shares, subscribers gained), and their titles
// (YouTube Data). The token of the step's service, in a header, never in an address or a log.
import { join } from "node:path";
import { call, done, folder, secret, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.youtube);
const token = secret("YOUTUBE_TOKEN");
const day = t => new Date(t).toISOString().slice(0, 10);
const q = new URLSearchParams({
  ids: "channel==MINE", startDate: day(Date.now() - 30 * 864e5), endDate: day(Date.now()),
  metrics: "views,averageViewDuration,averageViewPercentage,likes,shares,subscribersGained", dimensions: "video", sort: "-views", maxResults: "50",
});
const auth = { authorization: `Bearer ${token}` };
const r = await call(`https://youtubeanalytics.googleapis.com/v2/reports?${q}`, { headers: auth });
if (!r.ok) { writeJson(join(out, "youtube.json"), { error: r.error, videos: [] }); done(`YouTube not read: ${r.said.en}`, `YouTube n'a pas été lu : ${r.said.fr}`); }
const cols = (r.data?.columnHeaders ?? []).map(c => c.name);
const rows = (r.data?.rows ?? []).map(row => Object.fromEntries(cols.map((c, i) => [c, row[i]])));
const ids = rows.map(x => x.video).filter(v => /^[A-Za-z0-9_-]{6,20}$/.test(String(v))).slice(0, 50);
const titles = {};
if (ids.length) {
  const v = await call(`https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: "snippet,contentDetails", id: ids.join(",") })}`, { headers: auth });
  for (const it of v.ok ? v.data?.items ?? [] : []) titles[it.id] = { title: String(it.snippet?.title ?? "").slice(0, 200), publishedAt: it.snippet?.publishedAt, duration: it.contentDetails?.duration };
}
writeJson(join(out, "youtube.json"), { at: new Date().toISOString(), period: `${q.get("startDate")} to ${q.get("endDate")}`, videos: rows.map(x => ({ ...x, ...(titles[x.video] ?? {}), link: `https://youtube.com/shorts/${x.video}` })) });
done(`${rows.length} YouTube videos read`, `${rows.length} vidéos YouTube lues`);
