// Creates the prepared ad in the Meta ad account, every object PAUSED: the campaign, the ad set, the creative, the
// ad. It refuses an account without a spending limit. It writes the pick's one item: put this ad online.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { adAccount, graphGet, graphPost } from "./meta.mjs";

const input = step();
const spec = readJson(fileIn(input.reads.spec, "ad.json") ?? fail("ad.json is missing."));
const id = adAccount(spec.adAccount) ?? fail("The ad account id is not one Meta gives (act_ and digits).");
const daily = Number(spec.dailyBudget), total = Number(spec.maxTotal), monthly = Number(spec.monthlyBudget);
if (!Number.isInteger(daily) || daily <= 0) fail("The daily budget is not a whole amount above zero.");
if (!Number.isInteger(total) || total < daily) fail("The most the ad may spend is missing.");
if (Number.isFinite(monthly) && monthly > 0 && total > monthly) fail("The ad would spend more than the monthly budget.");
const end = new Date(spec.endTime);
if (Number.isNaN(end.getTime()) || end <= new Date() || end - Date.now() > 92 * 864e5) fail("The end date is missing, past, or more than three months away.");
if (!/^\d{5,20}$/.test(String(spec.pageId ?? ""))) fail("The Facebook page id is missing.");
if (!/^https:\/\//.test(String(spec.link ?? "")) || !/^https:\/\//.test(String(spec.imageUrl ?? ""))) fail("The ad's link and image must be https addresses.");

const token = secret("META_ADS_TOKEN");
const account = await graphGet(token, id, { fields: "currency,account_status,spend_cap,amount_spent" });
if (!account.ok) fail(account.error);
if (!(Number(account.data?.spend_cap) > 0)) fail("The ad account has no spending limit: set one in Meta's Billing settings, then start again.");

const PAUSED = "PAUSED";
const created = {};
const step1 = await graphPost(token, `${id}/campaigns`, { name: String(spec.name).slice(0, 200), objective: spec.objective || "OUTCOME_TRAFFIC", status: PAUSED, special_ad_categories: "[]" });
if (!step1.ok) fail(step1.error);
created.campaign = step1.data.id;
const step2 = await graphPost(token, `${id}/adsets`, {
  name: String(spec.name).slice(0, 200), campaign_id: created.campaign, status: PAUSED, daily_budget: String(daily), end_time: end.toISOString(),
  billing_event: "IMPRESSIONS", optimization_goal: "LINK_CLICKS", bid_strategy: "LOWEST_COST_WITHOUT_CAP", targeting: JSON.stringify(spec.targeting ?? {}) });
if (!step2.ok) fail(`${step2.error} (campaign ${created.campaign} stays paused)`);
created.adset = step2.data.id;
const step3 = await graphPost(token, `${id}/adcreatives`, {
  name: String(spec.name).slice(0, 200),
  object_story_spec: JSON.stringify({ page_id: String(spec.pageId), link_data: { link: spec.link, message: String(spec.message ?? ""), name: String(spec.headline ?? ""), picture: spec.imageUrl } }) });
if (!step3.ok) fail(`${step3.error} (campaign ${created.campaign} stays paused)`);
created.creative = step3.data.id;
const step4 = await graphPost(token, `${id}/ads`, { name: String(spec.name).slice(0, 200), adset_id: created.adset, creative: JSON.stringify({ creative_id: created.creative }), status: PAUSED });
if (!step4.ok) fail(`${step4.error} (campaign ${created.campaign} stays paused)`);
created.ad = step4.data.id;

const out = folder(input.writes.created);
const money = n => `${(n / 100).toFixed(2)} ${spec.currency ?? account.data?.currency ?? ""}`.trim();
writeJson(join(out, "created.json"), { account: id, ...created, status: PAUSED, dailyBudget: daily, maxTotal: total, endTime: end.toISOString() });
writeJson(join(out, "items.json"), { items: [{ id: "online", title: `Put online: ${String(spec.name).slice(0, 60)} · ${money(daily)} a day · at most ${money(total)}`.slice(0, 120), file: "created.json" }] });
done(`ad ${created.ad} created, paused`);
