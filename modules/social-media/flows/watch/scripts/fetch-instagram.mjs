// Reads, never writes: the public posts of the Instagram business accounts the block niche names (business
// discovery) and the top public posts of its hashtags (hashtag search), through the company's own Instagram
// professional account. A personal account cannot be read: it is said. The token in a header, never in an address.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { graphGet } from "./meta.mjs";

const input = step();
const out = folder(input.writes.instagram);
const query = readJson(fileIn(input.reads.query, "query.json") ?? fail("query.json is missing.", "query.json manque."));
const ig = String(query.instagramUserId ?? "");
if (!/^\d{5,25}$/.test(ig)) { writeJson(join(out, "instagram.json"), { error: "no Instagram professional account of the company in the block accounts", accounts: [], hashtags: [] }); done("no Instagram account to read through", "aucun compte Instagram par lequel lire"); }
const token = secret("INSTAGRAM_TOKEN");
const post = m => ({ caption: String(m.caption ?? "").slice(0, 300), media_type: m.media_type, timestamp: m.timestamp, like_count: m.like_count ?? null, comments_count: m.comments_count ?? null, permalink: m.permalink });
const accounts = [];
for (const raw of (query.accounts ?? []).slice(0, 10)) {
  const user = String(raw ?? "").replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(user)) { accounts.push({ instagram: raw, error: "not an Instagram user name" }); continue; }
  const r = await graphGet(token, ig, { fields: `business_discovery.username(${user}){username,followers_count,media_count,media.limit(12){caption,media_type,timestamp,like_count,comments_count,permalink}}` });
  if (!r.ok) { accounts.push({ instagram: user, error: r.error }); continue; }
  const b = r.data?.business_discovery ?? {};
  accounts.push({ instagram: user, followers: b.followers_count ?? null, posts: (b.media?.data ?? []).map(post) });
}
const hashtags = [];
for (const raw of (query.hashtags ?? []).slice(0, 5)) {
  const tag = String(raw ?? "").replace(/^#/, "");
  if (!/^[\p{L}\p{N}_]{1,60}$/u.test(tag)) continue;
  const id = await graphGet(token, "ig_hashtag_search", { user_id: ig, q: tag });
  const hid = id.ok ? id.data?.data?.[0]?.id : null;
  if (!hid) { hashtags.push({ hashtag: tag, error: id.ok ? "unknown hashtag" : id.error }); continue; }
  const top = await graphGet(token, `${hid}/top_media`, { user_id: ig, fields: "caption,media_type,timestamp,like_count,comments_count,permalink", limit: "15" });
  hashtags.push({ hashtag: tag, ...(top.ok ? { posts: (top.data?.data ?? []).map(post) } : { error: top.error }) });
}
writeJson(join(out, "instagram.json"), { at: new Date().toISOString(), accounts, hashtags });
done(`${accounts.filter(a => !a.error).length} accounts and ${hashtags.filter(h => !h.error).length} hashtags read on Instagram`, `${accounts.filter(a => !a.error).length} comptes et ${hashtags.filter(h => !h.error).length} hashtags lus sur Instagram`);
