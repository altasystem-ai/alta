// Reads, never writes: the posts of the last 7 days of the company's Instagram professional account, and their figures.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { graphGet } from "./meta.mjs";

const input = step();
const out = folder(input.writes.instagram);
const acc = readJson(fileIn(input.reads.accounts, "accounts.json") ?? fail("accounts.json is missing."));
const ig = String(acc.instagramUserId ?? "");
if (!/^\d{5,25}$/.test(ig)) { writeJson(join(out, "posts.json"), { error: "no Instagram account in the block budget", posts: [] }); done("no Instagram account"); }
const token = secret("INSTAGRAM_TOKEN");
const since = Math.floor((Date.now() - 7 * 864e5) / 1000);
const media = await graphGet(token, `${ig}/media`, { fields: "id,caption,media_type,timestamp,like_count,comments_count,permalink", since: String(since), limit: "50" });
if (!media.ok) fail(media.error);
const posts = [];
for (const m of media.data?.data ?? []) {
  const ins = await graphGet(token, `${m.id}/insights`, { metric: "reach,saved,shares" });
  posts.push({ ...m, caption: String(m.caption ?? "").slice(0, 300), insights: ins.ok ? Object.fromEntries((ins.data?.data ?? []).map(x => [x.name, x.values?.[0]?.value ?? x.total_value?.value ?? null])) : null });
}
const profile = await graphGet(token, ig, { fields: "username,followers_count,media_count" });
writeJson(join(out, "posts.json"), { at: new Date().toISOString(), account: profile.ok ? profile.data : null, posts });
done(`${posts.length} Instagram posts read`);
