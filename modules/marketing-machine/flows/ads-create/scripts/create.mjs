// Creates the prepared ad in the Meta ad account, every object PAUSED: the campaign, the ad set, the creative, the
// ad. It refuses an account without a spending limit, and an ad that goes past the monthly budget together with the ads
// already online. It writes the pick's one item, put this ad online, with the ad as Meta was given it (ad.txt).
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { adAccount, graphGet, graphPost } from "./meta.mjs";
import { adsOnline } from "./online.mjs";

/** The currencies Meta counts in whole units, not in hundredths (Marketing API, Currencies: offset 1). */
const WHOLE = new Set(["CLP", "COP", "CRC", "HUF", "IDR", "ISK", "JPY", "KRW", "PYG", "TWD", "VND"]);

const input = step();
const spec = readJson(fileIn(input.reads.spec, "ad.json") ?? fail("ad.json is missing.", "ad.json manque."));
const id = adAccount(spec.adAccount) ?? fail("The ad account id is not one Meta gives (act_ and digits).", "L'identifiant du compte publicitaire n'est pas un identifiant de Meta (act_ puis des chiffres).");
const daily = Number(spec.dailyBudget), monthly = Number(spec.monthlyBudget);
if (!Number.isInteger(daily) || daily <= 0) fail("The daily budget is not a whole amount above zero.", "Le budget par jour n'est pas un montant entier au-dessus de zéro.");
if (!Number.isInteger(monthly) || monthly <= 0) fail("The monthly budget is not a whole amount above zero.", "Le budget par mois n'est pas un montant entier au-dessus de zéro.");
const end = new Date(spec.endTime);
if (Number.isNaN(end.getTime()) || end <= new Date() || end - Date.now() > 92 * 864e5) fail("The end date is missing, past, or more than three months away.", "La date de fin manque, est passée ou est à plus de trois mois.");
// The most the ad may spend is counted here, from what Meta is given: the daily budget, each day begun until the end.
const total = daily * Math.ceil((end - Date.now()) / 864e5);
if (total > monthly) fail("The ad would spend more than the monthly budget.", "La publicité dépasserait le budget du mois.");
if (total + adsOnline(input, id).most > monthly) fail("With the ads already online, the ad would spend more than the monthly budget.", "Avec les publicités déjà en ligne, celle-ci dépasserait le budget du mois.");
if (!/^\d{5,20}$/.test(String(spec.pageId ?? ""))) fail("The Facebook page id is missing.", "L'identifiant de la page Facebook manque.");
if (!/^https:\/\//.test(String(spec.link ?? "")) || !/^https:\/\//.test(String(spec.imageUrl ?? ""))) fail("The ad's link and image must be https addresses.", "Le lien et l'image de la publicité doivent être des adresses https.");

const token = secret("META_ADS_TOKEN");
const account = await graphGet(token, id, { fields: "currency,account_status,spend_cap,amount_spent" });
if (!account.ok) fail(account.said);
if (!(Number(account.data?.spend_cap) > 0)) fail("The ad account has no spending limit: set one in Meta's Billing settings, then start again.", "Le compte publicitaire n'a pas de limite de dépenses : en fixer une dans les réglages de facturation de Meta, puis recommencer.");
const currency = String(account.data?.currency ?? "");
if (!/^[A-Z]{3}$/.test(currency)) fail("Meta did not say the ad account's currency.", "Meta n'a pas donné la devise du compte publicitaire.");
if (spec.currency !== currency) fail(`The ad is prepared in ${spec.currency ?? "no currency"} and the ad account is in ${currency}: prepare it again in ${currency}.`, `La publicité est préparée en ${spec.currency ?? "aucune devise"} et le compte publicitaire est en ${currency} : la préparer à nouveau en ${currency}.`);

const PAUSED = "PAUSED";
const name = String(spec.name).slice(0, 200), targeting = JSON.stringify(spec.targeting ?? {});
const link = { link: spec.link, message: String(spec.message ?? ""), name: String(spec.headline ?? ""), picture: spec.imageUrl };
const created = {};
const step1 = await graphPost(token, `${id}/campaigns`, { name, objective: spec.objective || "OUTCOME_TRAFFIC", status: PAUSED, special_ad_categories: "[]" });
if (!step1.ok) fail(step1.said);
created.campaign = step1.data.id;
const step2 = await graphPost(token, `${id}/adsets`, {
  name, campaign_id: created.campaign, status: PAUSED, daily_budget: String(daily), end_time: end.toISOString(),
  billing_event: "IMPRESSIONS", optimization_goal: "LINK_CLICKS", bid_strategy: "LOWEST_COST_WITHOUT_CAP", targeting });
if (!step2.ok) fail(`${step2.said.en} (campaign ${created.campaign} stays paused)`, `${step2.said.fr} (la campagne ${created.campaign} reste en pause)`);
created.adset = step2.data.id;
const step3 = await graphPost(token, `${id}/adcreatives`, {
  name,
  object_story_spec: JSON.stringify({ page_id: String(spec.pageId), link_data: link }) });
if (!step3.ok) fail(`${step3.said.en} (campaign ${created.campaign} stays paused)`, `${step3.said.fr} (la campagne ${created.campaign} reste en pause)`);
created.creative = step3.data.id;
const step4 = await graphPost(token, `${id}/ads`, { name, adset_id: created.adset, creative: JSON.stringify({ creative_id: created.creative }), status: PAUSED });
if (!step4.ok) fail(`${step4.said.en} (campaign ${created.campaign} stays paused)`, `${step4.said.fr} (la campagne ${created.campaign} reste en pause)`);
created.ad = step4.data.id;

const out = folder(input.writes.created);
const money = n => `${WHOLE.has(currency) ? n : (n / 100).toFixed(2)} ${currency}`;
writeJson(join(out, "created.json"), { account: id, ...created, status: PAUSED, dailyBudget: daily, maxTotal: total, monthlyBudget: monthly, endTime: end.toISOString() });
// The ad as Meta was given it: what the owner reads before it goes online.
writeFileSync(join(out, "ad.txt"), [
  link.message, "", `Headline: ${link.name}`, `Link: ${link.link}`, `Image: ${link.picture}`, "",
  `Audience: ${JSON.stringify(spec.targeting ?? {}, null, 2)}`, "", `Budget: ${money(daily)} a day, at most ${money(total)}`, `End: ${end.toISOString()}`, `Facebook page: ${spec.pageId}`, "",
].join("\n"));
writeJson(join(out, "items.json"), { items: [{ id: "online", title: `Put online: ${String(spec.name).slice(0, 60)} · ${money(daily)} a day · at most ${money(total)}`.slice(0, 120), file: "ad.txt" }] });
done(`ad ${created.ad} created, paused`, `publicité ${created.ad} créée, en pause`);
