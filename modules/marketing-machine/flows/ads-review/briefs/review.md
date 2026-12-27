Write this week's review of the Meta ads.

Read `account/account.json` and `insights/insights.json`: the campaigns of the account, their status and budget, and
for the last 7 days and the 7 before, their spend, impressions, clicks, results and cost per result, as Meta counts
them. Read the profile (`goals`, `offer`) and the last ads reviews (`knowledge.search`, kind
`marketing-machine.ads-review`).

Then look deeper with Meta's ads MCP server, read only: the trend of each campaign
(`mcp.meta-ads.ads_insights_performance_trend`), what Meta flags as unusual (`ads_insights_anomaly_signal`), how the
account stands against its industry (`ads_insights_industry_benchmark`) and Meta's opportunity score
(`ads_get_opportunity_score`). Name the tool behind each figure it gives. When the server does not answer, write the
review from the two files alone and say so.

For each campaign: keep, raise, lower or stop, in one sentence, with the figures that say why and the comparison
with the week before. Say how the month's spend stands against the monthly budget of the block. Say plainly that
nothing was changed in the account: a change is the owner's, in Meta's Ads Manager.

Write the document with `knowledge.write`, kind `ads-review`, `about: ["goals", "marketing-machine/budget"]`. Every
figure says "Meta Ads Manager, <dates>". Write the same text in `report/report.md`. End with
`{"note":{"en":"<n> campaigns, <spend> spent in 7 days","fr":"<n> campagnes, <spend> dépensés en 7 jours"}}`.
