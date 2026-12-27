// Reads, never writes: the campaigns of the ad account and their figures for the last 7 days and the 7 before.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { adAccount, graphGet } from "./meta.mjs";

const input = step();
const acc = readJson(fileIn(input.reads.account, "account.json") ?? fail("account.json is missing.", "account.json manque."));
const id = adAccount(acc.adAccount) ?? fail("The ad account id is not one Meta gives (act_ and digits).", "L'identifiant du compte publicitaire n'est pas un identifiant de Meta (act_ puis des chiffres).");
const token = secret("META_ADS_TOKEN");
const fields = "campaign_id,campaign_name,spend,impressions,clicks,actions,cost_per_action_type";
const account = await graphGet(token, id, { fields: "name,currency,account_status,spend_cap,amount_spent" });
if (!account.ok) fail(account.said);
const campaigns = await graphGet(token, `${id}/campaigns`, { fields: "id,name,status,objective,daily_budget,lifetime_budget", limit: "100" });
if (!campaigns.ok) fail(campaigns.said);
const week = await graphGet(token, `${id}/insights`, { level: "campaign", date_preset: "last_7d", fields, limit: "100" });
if (!week.ok) fail(week.said);
const until = new Date(Date.now() - 8 * 864e5).toISOString().slice(0, 10), since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
const before = await graphGet(token, `${id}/insights`, { level: "campaign", time_range: JSON.stringify({ since, until }), fields, limit: "100" });
writeJson(join(folder(input.writes.insights), "insights.json"), {
  at: new Date().toISOString(), account: account.data, campaigns: campaigns.data?.data ?? [],
  last7: week.data?.data ?? [], before7: before.ok ? before.data?.data ?? [] : [], before7Error: before.ok ? undefined : before.error,
});
done(`${(campaigns.data?.data ?? []).length} campaigns read`, `${(campaigns.data?.data ?? []).length} campagnes lues`);
