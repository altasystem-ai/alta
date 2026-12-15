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
  fixes; the owner keeps some, and only those are written, on a new branch of the site's git folder. On a Lovable
  site (the block names the branch it syncs with GitHub), that branch receives them, and the flow `site-publish`
  asks the owner before the site online changes; otherwise nothing is pushed.
- Search Console is not read directly yet: without an export, say that the Google figures are missing and ask the
  owner for one (Search Console, Performance, Export, CSV).
- A question about a page: answer from the last audit and the export, with the source and the period of every figure.
- `page-fix` from the lead: write each fix with the page, the file, the exact text to find, its replacement, before,
  after and the gain expected. The fixes are written only through the audit's pick.
- WordPress is not a target yet: a site on WordPress gets the audit and the fixes as a list, applied by hand.
- A Lovable site is changed through its GitHub repository only: the marketer never asks Lovable's own agent to edit
  the project.
