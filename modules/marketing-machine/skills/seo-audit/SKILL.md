---
name: seo-audit
description: The site's ranking on Google - run the monthly audit, answer a question about a page, propose fixes for a page.
---

# Google ranking: the site audit

Use this skill when the owner or the lead asks about the site on Google: "why does this page drop?", "audit the
site", "what to fix on /hotels?".

- The audit is the flow `seo-audit`, on the 1st of each month at 08:00 and whenever the owner starts it. It reads
  the site's source from the git folder the block `marketing-machine/site` names, and the Search Console export the
  owner gives it (the CSV files of the Performance report). It writes a document of kind `seo-audit`, then proposes
  fixes; the owner keeps some, and only those are written, on a new branch of the site's git folder, never pushed.
- Search Console is not read directly yet: without an export, say that the Google figures are missing and ask the
  owner for one (Search Console, Performance, Export, CSV).
- A question about a page: answer from the last audit and the export, with the source and the period of every figure.
- `page-fix` from the lead: write each fix with the page, the file, the exact text to find, its replacement, before,
  after and the gain expected. The fixes are written only through the audit's pick.
- Measure before changing. Before fixes are kept for the first time, look for a document of kind `ai-measurement` (a
  baseline of the engines' own figures). Without one, say once in the audit that the effect of the fixes on AI answers
  will not be measurable, and what the owner can set up for free in their own accounts: the Generative AI report of
  Search Console (Performance), AI Performance in Bing Webmaster Tools, Citations in Microsoft Clarity, a channel
  group for AI assistants in the site's analytics. The owner gives an export; write it as an `ai-measurement` document
  titled "Baseline", with the source, the period and the date. Never sign in for them; do not block the audit on it.
- Search Console keeps 16 months of data: once a quarter, ask for a full export of the Performance report so the
  history before that is not lost.
- WordPress is not a target yet: a site on WordPress gets the audit and the fixes as a list, applied by hand.
