// Reads, never writes: the latest videos of the company's TikTok account and their figures (TikTok's Display API).
import { join } from "node:path";
import { call, done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.tiktok);
const acc = readJson(fileIn(input.reads.accounts, "accounts.json") ?? fail("accounts.json is missing."));
if (acc.tiktok !== true) { writeJson(join(out, "videos.json"), { error: "no TikTok account in the block budget", videos: [] }); done("no TikTok account"); }
const token = secret("TIKTOK_TOKEN");
const fields = "id,title,create_time,share_url,view_count,like_count,comment_count,share_count";
const r = await call(`https://open.tiktokapis.com/v2/video/list/?fields=${fields}`, { method: "POST", headers: { authorization: `Bearer ${token}` }, body: { max_count: 20 } });
if (!r.ok) fail(r.error);
const week = Date.now() / 1000 - 7 * 86400;
const videos = (r.data?.data?.videos ?? []).map(v => ({ ...v, title: String(v.title ?? "").slice(0, 300), thisWeek: v.create_time >= week }));
writeJson(join(out, "videos.json"), { at: new Date().toISOString(), videos });
done(`${videos.length} TikTok videos read`);
