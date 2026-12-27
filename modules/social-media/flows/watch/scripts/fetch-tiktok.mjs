// Reads, never writes: TikTok Creative Center's public pages (the trending hashtags and songs of a country), as a
// browser with no account reads them. Only these hosts, no token, no sign-in. The pages carry their data as JSON in
// the page (Next.js' __NEXT_DATA__); what cannot be read is said, never guessed.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.tiktok);
const query = readJson(fileIn(input.reads.query, "query.json") ?? fail("query.json is missing.", "query.json manque."));
const region = /^[A-Z]{2}$/.test(String(query.region ?? "")) ? query.region : "US";
const BASE = "https://ads.tiktok.com/business/creativecenter/inspiration/popular";
const PAGES = { hashtags: `${BASE}/hashtag/pc/en?region=${region}&period=7`, songs: `${BASE}/music/pc/en?region=${region}&period=7` };

/** A page that could not be read: `error` for the files of the run, `said` for the people, in the two languages. */
const refusal = (en, fr) => ({ error: en, said: { en, fr } });
/** The JSON a public page carries, or a refusal. */
async function page(url) {
  let res;
  try { res = await fetch(url, { headers: { accept: "text/html" }, signal: AbortSignal.timeout(60_000) }); } catch (e) { return refusal(`no answer from ads.tiktok.com (${e.name})`, `pas de réponse de ads.tiktok.com (${e.name})`); }
  if (!res.ok) return refusal(`ads.tiktok.com answered ${res.status}`, `ads.tiktok.com a répondu ${res.status}`);
  const html = await res.text();
  const m = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(html);
  if (!m) return refusal("the page carries no data to read", "la page ne porte aucune donnée à lire");
  try { return { data: JSON.parse(m[1]) }; } catch { return refusal("the page's data is not JSON", "les données de la page ne sont pas du JSON"); }
}
/** Every object of a tree that has one of the keys, at most n. */
function find(tree, keys, n = 30) {
  const got = [];
  const walk = x => {
    if (got.length >= n || !x || typeof x !== "object") return;
    if (!Array.isArray(x) && keys.some(k => typeof x[k] === "string")) got.push(x);
    for (const v of Object.values(x)) walk(v);
  };
  walk(tree);
  return got;
}
const h = await page(PAGES.hashtags);
const s = await page(PAGES.songs);
const hashtags = h.data ? find(h.data, ["hashtagName", "hashtag_name"]).map(x => ({ hashtag: x.hashtagName ?? x.hashtag_name, posts: x.publishCnt ?? x.publish_cnt ?? null, views: x.videoViews ?? x.video_views ?? null, rank: x.rank ?? null })) : [];
const songs = s.data ? find(s.data, ["title"]).filter(x => x.author !== undefined || x.songId !== undefined || x.clip_id !== undefined).map(x => ({ title: String(x.title).slice(0, 120), author: x.author ?? null, rank: x.rank ?? null })) : [];
if (h.error && s.error) fail(`TikTok Creative Center could not be read: ${h.said.en}`, `TikTok Creative Center n'a pas pu être lu : ${h.said.fr}`);
writeJson(join(out, "tiktok.json"), { at: new Date().toISOString(), region, pages: PAGES, hashtags, songs, ...(h.error ? { hashtagsError: h.error } : {}), ...(s.error ? { songsError: s.error } : {}) });
done(`${hashtags.length} trending hashtags and ${songs.length} songs read on TikTok Creative Center (${region})`, `${hashtags.length} hashtags en vogue et ${songs.length} musiques lus sur TikTok Creative Center (${region})`);
