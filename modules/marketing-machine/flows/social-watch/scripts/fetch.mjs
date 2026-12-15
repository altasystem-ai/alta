// Reads, never writes: the public profile and latest posts of each competitor's Instagram business account, through
// the company's own professional account (business discovery). A personal account cannot be read; it is said.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { graphGet } from "./meta.mjs";

const input = step();
const list = readJson(fileIn(input.reads.list, "list.json") ?? fail("list.json is missing."));
const ig = String(list.instagramUserId ?? "");
if (!/^\d{5,25}$/.test(ig)) fail("The company's Instagram account id is missing.");
const token = secret("INSTAGRAM_TOKEN");
const out = [];
for (const c of (list.competitors ?? []).slice(0, 10)) {
  const user = String(c.instagram ?? "").replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(user)) { out.push({ name: c.name, error: "no Instagram user name" }); continue; }
  const r = await graphGet(token, ig, { fields: `business_discovery.username(${user}){username,followers_count,media_count,media.limit(12){caption,media_type,timestamp,like_count,comments_count,permalink}}` });
  if (!r.ok) { out.push({ name: c.name, instagram: user, error: r.error }); continue; }
  const b = r.data?.business_discovery ?? {};
  out.push({ name: c.name, instagram: user, followers: b.followers_count ?? null, media: b.media_count ?? null,
    posts: (b.media?.data ?? []).map(m => ({ ...m, caption: String(m.caption ?? "").slice(0, 300) })) });
}
if (out.length && out.every(x => x.error)) fail(`No competitor could be read: ${out[0].error}`);
writeJson(join(folder(input.writes.posts), "posts.json"), { at: new Date().toISOString(), competitors: out });
done(`${out.filter(x => !x.error).length} of ${out.length} competitors read`);
