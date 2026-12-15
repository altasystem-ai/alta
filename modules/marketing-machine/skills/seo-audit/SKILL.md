---
name: seo-audit
description: The site's ranking on Google - run the monthly audit, answer a question about a page, propose fixes for a page.
---

# Google ranking: the site audit

Use this skill when the owner or the lead asks about the site on Google: "why does this page drop?", "audit the
site", "what to fix on /hotels?".

- The audit is the flow `seo-audit`, on the 1st of each month at 08:00 and whenever the owner starts it. It reads
  the site's source from the git folder the block `marketing-machine/site` names, and the site's Search Console
  figures. It writes a document of kind `seo-audit`, then proposes fixes; the owner keeps some, and only those are
  written, on a new branch of the site's git folder. On a Lovable site (the block names the branch it syncs with
  GitHub), that branch receives them, and the flow `site-publish` asks the owner before the site online changes;
  otherwise nothing is pushed.
- **Search Console is read by the flow itself**, read only, when the machine's Google connection allows it: the last
  28 days and the 28 before (queries, pages, clicks, impressions, CTR, positions), the generative AI report (AI
  Overviews, AI Mode) when Google gives it for the property, and, when the block names a GA4 property and the
  connection allows Analytics, the visits by source with the AI assistants marked. No export is needed then.
- What it needs, once: the property (and the GA4 property id, for the visits) written in the block
  `marketing-machine/site`, and Search Console allowed on the Google connection. The owner does it on the Mac with
  `alta-google connect --search-console --analytics` (Google's page opens; read-only scopes). Never sign in for them.
- When Google cannot be read (not connected, Search Console not allowed, no property, a property the account cannot
  read), the audit works from an export the owner gives (Search Console, Performance, Export, CSV) and says why
  Google was not read and what to do; without either, it says the Google figures are missing.
- A question about a page: answer from the last audit (its figures read from Google, or the export), with the source
  and the period of every figure.
- `page-fix` from the lead: write each fix with the page, the file, the exact text to find, its replacement, before,
  after and the gain expected. The fixes are written only through the audit's pick.
- Measure before changing. Before fixes are kept for the first time, look for a document of kind `ai-measurement` (a
  baseline of the engines' own figures). When the audit reads Search Console's generative AI report or the visits
  from AI assistants through Google, it writes that document itself: the first one is titled "Baseline", the next
  ones compare with it. Without one, say once in the audit that the effect of the fixes on AI answers will not be
  measurable, and what the owner can set up for free in their own accounts: Search Console on the Google connection
  (above), AI Performance in Bing Webmaster Tools, Citations in Microsoft Clarity, a channel group for AI assistants
  in the site's analytics; for those the flow does not read, the owner gives an export, written as an
  `ai-measurement` document with the source, the period and the date. Do not block the audit on it.
- Search Console keeps 16 months of data. With Search Console read each month, each audit keeps that month's figures;
  once, ask for a full export of the Performance report so the history before the first reading is not lost. Without
  it, ask for that export once a quarter.
- WordPress is not a target yet: a site on WordPress gets the audit and the fixes as a list, applied by hand.
- A Lovable site is changed through its GitHub repository only: the marketer never asks Lovable's own agent to edit
  the project.
