// The chart's own videos of the last 30 days, read from the runs of the flow `post` on this machine (never from an
// agent's word): `videos` (videos.json: each post, its network, account, link and the video's file, for the hooks),
// and the accounts whose figures are read from the app's statistics screens, one list each: `tiktok` and `linkedin`
// (a LinkedIn page; a profile shows no statistics of a post to read), each item on the phone that posted it.
import { join } from "node:path";
import { done, folder, itemId, postsOnMachine, step, writeJson } from "./lib.mjs";

const input = step();
const since = Date.now() - 30 * 864e5;
const posts = postsOnMachine(input.dir, { space: input.space }).filter(p => p.state === "done" && Date.parse(p.at) >= since);
writeJson(join(folder(input.writes.videos), "videos.json"), { at: new Date().toISOString(), videos: posts.map(p => ({ run: p.run, network: p.network, handle: p.handle, at: p.at, ...(p.link ? { link: p.link } : {}), ...(p.video ? { file: p.video } : {}) })) });

/** One item per account, on the phone of its latest post. */
function accounts(networks) {
  const by = new Map();
  for (const p of posts.filter(x => networks.includes(x.network)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const id = itemId(p.network, p.handle);
    by.set(id, { id, title: `${p.handle} (${p.network})`, network: p.network, handle: p.handle, phone: p.phone, package: p.package, links: [...(by.get(id)?.links ?? []), ...(p.link ? [p.link] : [])].slice(-10) });
  }
  return [...by.values()].slice(0, 20);
}
const tiktok = accounts(["tiktok"]), linkedin = accounts(["linkedin-page"]);
writeJson(join(folder(input.writes.tiktok), "items.json"), { items: tiktok });
writeJson(join(folder(input.writes.linkedin), "items.json"), { items: linkedin });
done(`${posts.length} posts of the last 30 days; ${tiktok.length} TikTok and ${linkedin.length} LinkedIn accounts to read on their phones`, `${posts.length} publications des 30 derniers jours ; ${tiktok.length} comptes TikTok et ${linkedin.length} comptes LinkedIn à lire sur leurs téléphones`);
