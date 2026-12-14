// Puts the ad online only when the owner kept it in the pick before this step, and only while the ad account has a
// spending limit. Left, the ad stays paused and nothing is called.
import { join } from "node:path";
import { done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";
import { adAccount, graphGet, graphPost } from "./meta.mjs";

const input = step();
const out = folder(input.writes.online);
const answer = readJson(fileIn(input.reads.answer, "picked.json") ?? fail("picked.json is missing: the owner's answer was not kept."));
const created = readJson(fileIn(input.reads.created, "created.json") ?? fail("created.json is missing."));
if (!(answer.picked ?? []).some(x => x?.id === "online")) { writeJson(join(out, "online.json"), { online: false, ad: created.ad }); done("left paused: nothing put online"); }

const id = adAccount(created.account) ?? fail("The ad account id is not one Meta gives.");
const token = secret("META_ADS_TOKEN");
const account = await graphGet(token, id, { fields: "spend_cap,amount_spent" });
if (!account.ok) fail(account.error);
if (!(Number(account.data?.spend_cap) > 0)) fail("The ad account has no spending limit any more: the ad stays paused.");
for (const [what, oid] of [["campaign", created.campaign], ["ad set", created.adset], ["ad", created.ad]]) {
  if (!/^\d{5,25}$/.test(String(oid ?? ""))) fail(`The ${what} id is missing: the ad stays paused.`);
  const r = await graphPost(token, String(oid), { status: "ACTIVE" });
  if (!r.ok) fail(`${r.error} (the ${what} could not be put online)`);
}
writeJson(join(out, "online.json"), { online: true, ad: created.ad, at: new Date().toISOString() });
done(`ad ${created.ad} online`);
