// Puts the ad online only when the owner kept it in the pick before this step, and only while the ad account has a
// spending limit whose part left holds the most the ad may spend, with what the ads already online may still spend, and
// while all of them together stay under the monthly budget. Left, the ad stays paused and nothing is called.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { adAccount, graphGet, graphPost } from "./meta.mjs";
import { adsOnline } from "./online.mjs";

const input = step();
const out = folder(input.writes.online);
const answer = readJson(fileIn(input.reads.answer, "picked.json") ?? fail("picked.json is missing: the owner's answer was not kept.", "picked.json manque : la réponse du propriétaire n'a pas été gardée."));
const created = readJson(fileIn(input.reads.created, "created.json") ?? fail("created.json is missing.", "created.json manque."));
if (!(answer.picked ?? []).some(x => x?.id === "online")) { writeJson(join(out, "online.json"), { online: false, ad: created.ad }); done("left paused: nothing put online", "laissée en pause : rien n'a été mis en ligne"); }

const id = adAccount(created.account) ?? fail("The ad account id is not one Meta gives.", "L'identifiant du compte publicitaire n'est pas un identifiant de Meta.");
const token = secret("META_ADS_TOKEN");
const account = await graphGet(token, id, { fields: "spend_cap,amount_spent" });
if (!account.ok) fail(account.said);
if (!(Number(account.data?.spend_cap) > 0)) fail("The ad account has no spending limit any more: the ad stays paused.", "Le compte publicitaire n'a plus de limite de dépenses : la publicité reste en pause.");
// What is left under the account's limit must hold the most this ad may spend, as the owner saw it in the pick.
const most = Number(created.maxTotal);
if (!Number.isInteger(most) || most <= 0) fail("The most the ad may spend is missing: the ad stays paused.", "Il manque ce que la publicité peut dépenser au plus : elle reste en pause.");
// Another ad may have gone online since this one was created.
const online = adsOnline(input, id);
if (!(most + online.most <= Number(created.monthlyBudget))) fail("With the ads already online, this ad would spend more than the monthly budget: the ad stays paused.", "Avec les publicités déjà en ligne, celle-ci dépasserait le budget du mois : elle reste en pause.");
const left = Number(account.data.spend_cap) - Number(account.data?.amount_spent ?? 0);
if (!(left >= most + online.still)) fail("What is left under the ad account's spending limit is less than the most this ad may spend, with the ads already online: the ad stays paused.", "Ce qui reste sous la limite de dépenses du compte publicitaire est inférieur à ce que cette publicité peut dépenser, avec celles déjà en ligne : elle reste en pause.");
for (const [what, oid] of [
  [{ en: "campaign", of: "de la campagne" }, created.campaign], [{ en: "ad set", of: "de l'ensemble de publicités" }, created.adset], [{ en: "ad", of: "de la publicité" }, created.ad],
]) {
  if (!/^\d{5,25}$/.test(String(oid ?? ""))) fail(`The ${what.en} id is missing: the ad stays paused.`, `L'identifiant ${what.of} manque : la publicité reste en pause.`);
  const r = await graphPost(token, String(oid), { status: "ACTIVE" });
  if (!r.ok) fail(`${r.said.en} (the ${what.en} could not be put online)`, `${r.said.fr} (mise en ligne ${what.of} impossible)`);
}
writeJson(join(out, "online.json"), { online: true, ad: created.ad, at: new Date().toISOString() });
done(`ad ${created.ad} online`, `publicité ${created.ad} en ligne`);
