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
const draft = readJson(fileIn(input.reads.draft, "draft.json") ?? fail("draft.json is missing: the step prepare writes it.", "draft.json manque : c'est l'étape prepare qui l'écrit."));
const at = String(draft.at ?? "").trim();
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) fail(`draft.json: at is the hour of the post, HH:MM (${at || "missing"}).`, `draft.json : at est l'heure de la publication, HH:MM (${at || "absente"}).`);
const posts = Array.isArray(draft.posts) ? draft.posts : [];
if (!posts.length) fail("draft.json names no post.", "draft.json ne nomme aucune publication.");
if (posts.length > 20) fail("draft.json: 20 posts at most.", "draft.json : 20 publications au plus.");

const items = [], targets = [], texts = [], seen = new Set();
for (const [i, p] of posts.entries()) {
  const at_ = `posts[${i}]`;
  const net = NETWORKS[p?.network];
  if (p?.network === "facebook") fail(`${at_}: Facebook goes with an Instagram account (its field facebook), never alone.`, `${at_} : Facebook va avec un compte Instagram (son champ facebook), jamais seul.`);
  if (!net) fail(`${at_}: network is one of ${Object.keys(NETWORKS).join(", ")}.`, `${at_} : network est l'un de ${Object.keys(NETWORKS).join(", ")}.`);
  if (typeof p.handle !== "string" || !HANDLE.test(p.handle.trim())) fail(`${at_}: handle is the account's name.`, `${at_} : handle est le nom du compte.`);
  if (typeof p.phone !== "string" || !PHONE.test(p.phone)) fail(`${at_}: phone is the id or name of the phone that holds the account.`, `${at_} : phone est l'identifiant ou le nom du téléphone qui porte le compte.`);
  if (!net.packages.includes(p.package)) fail(`${at_}: package is the app of ${net.name}: ${net.packages.join(" or ")}.`, `${at_} : package est l'application de ${net.name} : ${net.packages.join(" ou ")}.`);
  if (p.facebook !== undefined && (p.network !== "instagram" || typeof p.facebook !== "string" || !HANDLE.test(p.facebook))) fail(`${at_}: facebook is the page linked to an Instagram account, on an Instagram post only.`, `${at_} : facebook est la page liée à un compte Instagram, sur une publication Instagram seulement.`);
  const tags = Array.isArray(p.hashtags) ? p.hashtags : [];
  if (tags.some(t => typeof t !== "string" || !/^#[\p{L}\p{N}_]{1,60}$/u.test(t))) fail(`${at_}: each hashtag is # then letters, digits or _.`, `${at_} : chaque hashtag est # puis des lettres, des chiffres ou _.`);
  const text = [String(p.caption ?? "").trim(), tags.join(" ")].filter(Boolean).join("\n\n");
  if (!text || text.length > 2200) fail(`${at_}: the caption and its hashtags hold 1 to 2200 characters.`, `${at_} : la légende et ses hashtags font de 1 à 2200 caractères.`);
  const id = itemId(p.network, p.handle);
  if (seen.has(id)) fail(`${at_}: the account ${p.handle} on ${net.name} is named twice.`, `${at_} : le compte ${p.handle} sur ${net.name} est nommé deux fois.`);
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
done(`${items.length} account${items.length > 1 ? "s" : ""} proposed at ${at}`, `${items.length} compte${items.length > 1 ? "s" : ""} proposé${items.length > 1 ? "s" : ""} à ${at}`);
