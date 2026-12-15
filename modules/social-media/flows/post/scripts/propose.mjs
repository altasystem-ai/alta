// What the owner is asked: one item per account the agent prepared, built here from its draft so that every title says
// the same words for the same thing (the network, the account, the phone that holds it, the hour), never the agent's
// own wording. Writes `targets`: items.json (what the pick shows: id, title, file), targets.json (what each item is:
// network, account, phone, app, hour, the index of its text), one caption file per item (the page shows it), and
// covers.json, the only texts the phone steps may type, one per item, exactly as the owner reads them.
import { join } from "node:path";
import { HANDLE, NETWORKS, PHONE, done, fail, fileIn, folder, itemId, readJson, step, writeJson } from "./lib.mjs";
import { writeFileSync } from "node:fs";

const input = step();
const out = folder(input.writes.targets);
const draft = readJson(fileIn(input.reads.draft, "draft.json") ?? fail("draft.json is missing: the step prepare writes it."));
const at = String(draft.at ?? "").trim();
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) fail(`draft.json: at is the hour of the post, HH:MM (${at || "missing"}).`);
const posts = Array.isArray(draft.posts) ? draft.posts : [];
if (!posts.length) fail("draft.json names no post.");
if (posts.length > 20) fail("draft.json: 20 posts at most.");

const items = [], targets = [], texts = [], seen = new Set();
for (const [i, p] of posts.entries()) {
  const at_ = `posts[${i}]`;
  const net = NETWORKS[p?.network];
  if (p?.network === "facebook") fail(`${at_}: Facebook goes with an Instagram account (its field facebook), never alone.`);
  if (!net) fail(`${at_}: network is one of ${Object.keys(NETWORKS).join(", ")}.`);
  if (typeof p.handle !== "string" || !HANDLE.test(p.handle.trim())) fail(`${at_}: handle is the account's name.`);
  if (typeof p.phone !== "string" || !PHONE.test(p.phone)) fail(`${at_}: phone is the id or name of the phone that holds the account.`);
  if (!net.packages.includes(p.package)) fail(`${at_}: package is the app of ${net.name}: ${net.packages.join(" or ")}.`);
  if (p.facebook !== undefined && (p.network !== "instagram" || typeof p.facebook !== "string" || !HANDLE.test(p.facebook))) fail(`${at_}: facebook is the page linked to an Instagram account, on an Instagram post only.`);
  const tags = Array.isArray(p.hashtags) ? p.hashtags : [];
  if (tags.some(t => typeof t !== "string" || !/^#[\p{L}\p{N}_]{1,60}$/u.test(t))) fail(`${at_}: each hashtag is # then letters, digits or _.`);
  const text = [String(p.caption ?? "").trim(), tags.join(" ")].filter(Boolean).join("\n\n");
  if (!text || text.length > 2200) fail(`${at_}: the caption and its hashtags hold 1 to 2200 characters.`);
  const id = itemId(p.network, p.handle);
  if (seen.has(id)) fail(`${at_}: the account ${p.handle} on ${net.name} is named twice.`);
  seen.add(id);
  const handle = p.handle.trim();
  const fb = p.facebook ? ` and Facebook ${p.facebook.trim()}` : "";
  items.push({ id, title: `${net.name} · ${handle}${fb} · ${p.phone} · ${at}`.slice(0, 120), file: `${id}.md` });
  targets.push({
    id, network: p.network, handle, phone: p.phone, package: p.package, ...(p.facebook ? { facebook: p.facebook.trim() } : {}), at, cover: texts.length,
  });
  texts.push(text);
  writeFileSync(join(out, `${id}.md`), `${net.name} · ${handle}${fb}\nPhone: ${p.phone} · ${at}\n\n${text}\n`);
}
writeJson(join(out, "items.json"), { items });
writeJson(join(out, "targets.json"), { targets });
writeJson(join(out, "covers.json"), { texts });
done(`${items.length} account${items.length > 1 ? "s" : ""} proposed at ${at}`);
