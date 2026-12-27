// Reads, never writes: the posts of the last 30 days of the Instagram professional accounts and of the Facebook pages
// the block names, and their figures (Meta's Graph API, insights). Each account that cannot be read says why.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { graphGet } from "./meta.mjs";

const input = step();
const out = folder(input.writes.meta);
const acc = readJson(fileIn(input.reads.accounts, "accounts.json") ?? fail("accounts.json is missing.", "accounts.json manque."));
const ig = (acc.instagram ?? []).filter(a => /^\d{5,25}$/.test(String(a.userId ?? ""))).slice(0, 10);
const fb = (acc.facebook ?? []).filter(a => /^\d{5,25}$/.test(String(a.pageId ?? ""))).slice(0, 10);
if (!ig.length && !fb.length) { writeJson(join(out, "meta.json"), { error: "no Instagram or Facebook account with its id in the block accounts", instagram: [], facebook: [] }); done("no Instagram or Facebook account", "aucun compte Instagram ni Facebook"); }
const token = secret("INSTAGRAM_TOKEN");
const since = Math.floor((Date.now() - 30 * 864e5) / 1000);
const flat = data => Object.fromEntries((data ?? []).map(x => [x.name, x.values?.[0]?.value ?? x.total_value?.value ?? null]));

const instagram = [];
for (const a of ig) {
  const media = await graphGet(token, `${a.userId}/media`, { fields: "id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink", since: String(since), limit: "50" });
  if (!media.ok) { instagram.push({ handle: a.handle, error: media.error }); continue; }
  const posts = [];
  for (const m of media.data?.data ?? []) {
    const reel = m.media_product_type === "REELS";
    const ins = await graphGet(token, `${m.id}/insights`, { metric: reel ? "reach,saved,shares,views,ig_reels_avg_watch_time,ig_reels_video_view_total_time" : "reach,saved,shares,views" });
    posts.push({ ...m, caption: String(m.caption ?? "").slice(0, 300), insights: ins.ok ? flat(ins.data?.data) : null });
  }
  const profile = await graphGet(token, a.userId, { fields: "username,followers_count,media_count" });
  instagram.push({ handle: a.handle, account: profile.ok ? profile.data : null, posts });
}
const facebook = [];
for (const a of fb) {
  const reels = await graphGet(token, `${a.pageId}/video_reels`, { fields: "id,description,created_time,permalink_url", since: String(since), limit: "50" });
  if (!reels.ok) { facebook.push({ page: a.name, error: reels.error }); continue; }
  const posts = [];
  for (const r of reels.data?.data ?? []) {
    const ins = await graphGet(token, `${r.id}/video_insights`, { metric: "blue_reels_play_count,post_impressions_unique,post_video_avg_time_watched" });
    posts.push({ ...r, description: String(r.description ?? "").slice(0, 300), insights: ins.ok ? flat(ins.data?.data) : null });
  }
  facebook.push({ page: a.name, posts });
}
writeJson(join(out, "meta.json"), { at: new Date().toISOString(), instagram, facebook });
const n = [...instagram, ...facebook].reduce((s, x) => s + (x.posts?.length ?? 0), 0);
done(`${n} Instagram and Facebook posts read`, `${n} publications Instagram et Facebook lues`);
