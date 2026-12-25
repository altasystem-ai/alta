---
name: ads-create
description: Meta ads - prepare an ad, created paused; it goes online only when the owner keeps it.
---

# Meta ads: preparing an ad

- An ad starts as an `ad-draft` document: who it is for, the text, the link, the image (from `material`), the daily
  budget, the end date and the most it may spend. Then say the event `ad.drafted` with `file` (the document's id):
  the flow `ads-create` prepares it, creates it PAUSED in the Meta ad account, and asks the owner. It goes online only
  when the owner keeps it there, by the step after that answer. Iris has no tool that reaches Meta.
- The spending limit is a setting of the ad account itself (Meta, Billing, Account spending limit). Ask the owner to
  set it and to say it in the block `marketing-machine/budget`; the flow refuses an account without one, both when
  it creates the ad and when it puts it online.
- An ad never spends more than the monthly budget of the block, after what the last review says was spent. The flow
  counts it with the ads it put online and that have not ended; one paused by hand at Meta counts until its end.
- The token of the ad account is kept with the flows' secrets (META_ADS_TOKEN): a system user token that can manage
  ads. The marketer holds no tool of Meta's ads MCP server: an agent that answers the lead never reaches the ad
  account. Creating and putting online stay script steps after the owner's pick.
- Putting online also checks that what is left under the account's spending limit holds the most the ad may spend.
- The lead's task `ad` is answered this way, with a note saying the ad will be created paused.
