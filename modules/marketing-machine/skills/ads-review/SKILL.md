---
name: ads-review
description: Meta ads - the weekly review of the campaigns, an opinion on a campaign, the month's spend against the budget.
---

# Meta ads: the weekly review

- The flow `ads-review` runs on Monday at 07:00, before the lead's report. It reads the campaigns of the Meta ad
  account named in the block `marketing-machine/budget`, their spend and results over 7 days and the 7 before, and
  writes a document of kind `ads-review` with an opinion on each campaign: keep, raise, lower or stop, with the
  figures that say why.
- It reads only. A change to a campaign is the owner's, in Meta's Ads Manager; say so in each opinion.
- The token of the ad account is kept with the flows' secrets (META_ADS_TOKEN): a system user token of the business
  account with the permission to read ads. Reading costs nothing.
- With the switch on, Meta's ads MCP server gives read tools (`mcp.meta-ads.*`: the campaigns, their trend, what Meta
  flags as unusual, industry benchmarks, the opportunity score). Use them in the review and to answer a question of the
  lead about a campaign; never ask for or name a tool that changes the account.
- Every figure says "Meta Ads Manager" (or the MCP tool) and its dates; the month's spend is compared with the monthly budget of the
  block.
