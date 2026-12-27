// After the owner's pick, before anything goes on a phone: the accounts kept, held by the cadence (at most so many
// posts a day per account, counted from the runs of this flow on the machine, never from an agent's word), then the
// wait for the hour the owner kept (24 hours at most). Writes one list per network (`tiktok`, `instagram`, `youtube`,
// `linkedin`: items.json, the steps that publish run once per item of it, on the item's phone) and `plan` (plan.json:
// what was kept, what the cadence refused and why).
import { mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { LISTS, NETWORKS, accountKey, done, fail, fileIn, folder, localDay, postsOnMachine, readJson, step, writeJson } from "./lib.mjs";

/** The most posts a day per account: the flow's input `per-day` lowers it, never raises it. */
export const MAX_PER_DAY = 2;
/** How late a post may still go once its hour came while the computer slept. */
const LATE_MS = 60 * 60_000;

const input = step();
const targets = readJson(fileIn(input.reads.targets, "targets.json") ?? fail("targets/targets.json is missing: the step propose writes it.", "targets/targets.json manque : c'est l'étape propose qui l'écrit."));
const picked = readJson(fileIn(input.reads.kept, "picked.json") ?? fail("kept/picked.json is missing: the owner's pick.", "kept/picked.json manque : le choix du propriétaire."));
const perDay = Math.min(MAX_PER_DAY, Math.max(1, ({ one: 1, two: 2 })[input.inputs?.["per-day"]] ?? MAX_PER_DAY));
const aiMade = String(input.inputs?.["ai-made"] ?? "") === "true";

// picked.json (alta-flow §5.4): the items kept, each { id, title, file? }, in the order of items.json.
const ids = new Set((picked.picked ?? []).map(x => x?.id));
const kept = (targets.targets ?? []).filter(it => ids.has(it.id));

// The hour: today at HH:MM, local time; once it is past, now. The wait is held here, before any phone is touched.
const [h, m] = String(kept[0]?.at ?? "00:00").split(":").map(Number);
const when = new Date();
when.setHours(h, m, 0, 0);
const wait = when.getTime() - Date.now();
if (wait > 24 * 3600_000) fail("The hour is more than a day away.", "L'heure est à plus d'un jour.");
// Looked at again every half minute: a timer stands still while the computer sleeps, the clock does not.
while (Date.now() < when.getTime()) await new Promise(r => setTimeout(r, Math.min(30_000, when.getTime() - Date.now())));
if (wait > 0 && Date.now() - when.getTime() > LATE_MS) fail(`The computer was asleep at ${kept[0].at}, the hour kept for this post: nothing was published. Trying the step again publishes it now.`, `L'ordinateur était en veille à ${kept[0].at}, l'heure gardée pour cette publication : rien n'a été publié. Relancer l'étape publie maintenant.`);

// Several videos kept for the same hour wake their runs at the same minute: one run at a time counts the posts and
// writes its lists, so that the next one sees them. A lock a stopped run left is taken over after a minute.
const lock = join(dirname(dirname(input.dir)), ".social-media-post.lock");
for (;;) {
  try { mkdirSync(lock); break; } catch (e) { if (e.code !== "EEXIST") throw e; }
  try { if (Date.now() - statSync(lock).mtimeMs > 60_000) rmSync(lock, { recursive: true, force: true }); } catch { /* just released */ }
  await new Promise(r => setTimeout(r, 100));
}
process.on("exit", () => rmSync(lock, { recursive: true, force: true }));

// The cadence, counted once the hour has come: every post of the day of each account, published, going, planned or
// failed (a failed step may have posted), in every run of this flow on the machine but this one.
const today = localDay(Date.now());
const others = postsOnMachine(input.dir, { space: input.space }).filter(p => p.run !== input.run && localDay(p.at) === today);
const lists = Object.fromEntries(LISTS.map(l => [l, []]));
const refused = [], over = [];
const refuse = (id, en, fr) => { refused.push({ id, why: en }); over.push({ en, fr }); };
for (const it of kept) {
  const net = NETWORKS[it.network];
  if (!net) { refuse(it.id, `unknown network ${it.network}`, `réseau inconnu ${it.network}`); continue; }
  const count = others.filter(p => p.key === accountKey(it.network, it.handle)).length;
  if (count >= perDay) { 
    refuse(it.id, `${net.name} ${it.handle} already has ${count} post${count > 1 ? "s" : ""} today (at most ${perDay} a day)`, `${net.name} ${it.handle} a déjà ${count} publication${count > 1 ? "s" : ""} aujourd'hui (${perDay} par jour au plus)`);
    continue;
  }
  lists[net.list].push({ ...it, aiMade });
}
for (const l of LISTS) writeJson(join(folder(input.writes[l]), "items.json"), { items: lists[l] });
const plan = { at: new Date().toISOString(), perDay, aiMade, kept: LISTS.flatMap(l => lists[l].map(x => x.id)), refused };
writeJson(join(folder(input.writes.plan), "plan.json"), plan);
const n = plan.kept.length;
done(`${n} post${n === 1 ? "" : "s"} to publish${over.length ? `; refused by the cadence: ${over.map(w => w.en).join("; ")}` : ""}`, `${n} publication${n > 1 ? "s" : ""} à faire${over.length ? ` ; refusé par la cadence : ${over.map(w => w.fr).join(" ; ")}` : ""}`);
