---
name: ai-visibility
description: Visibility of the brand in AI assistants' answers - the weekly check, its list of questions, the trend, and the engines' own figures.
---

# Visibility in AI answers

- The flow `ai-visibility` runs on Wednesday at 08:00: it puts a fixed list of questions (20 at most) to ChatGPT,
  Claude and Perplexity through their APIs and counts the answers that cite the brand, against the weeks before. It
  writes a document of kind `ai-visibility`.
- Each assistant needs its own paid API key, kept with the flows' secrets (OPENAI_API_KEY, ANTHROPIC_API_KEY,
  PERPLEXITY_API_KEY). The run does not start while one is missing: say which. About 20 questions a week costs a few
  cents per assistant.
- The list stays the same from week to week so that weeks compare. Change it only when the owner or the lead asks,
  and say so in the next document.
- An answer obtained through an API is not always the one the assistant's app gives, and a change shows over weeks:
  say both whenever a figure is quoted.
- A question where a competitor is cited and the company is not is a subject for the blog queue.

## The engines' own figures

The weekly check asks the assistants. The engines also publish what they did with the site, for free, in their own
dashboards. Those figures are the reference: the weekly check only explains them.

| Where | What it shows | What it asks of the owner |
| --- | --- | --- |
| Google Search Console, Performance, the Generative AI report | clicks and impressions of the site's links in AI Overviews and AI Mode, by page, country, device and date | a verified property; the report appears once the site has enough of these impressions. **Read by the flow `seo-audit`** each month when Search Console is allowed on the Google connection |
| Bing Webmaster Tools, AI Performance | the citations in Copilot and Bing's AI answers, the searches the AI ran before citing the site (grounding queries), the site's share of the citations; under Topics Portfolio, Opportunity Queries: the AI answers that cite other sites and not this one | a verified site; Opportunity Queries appear once the site has enough data |
| Microsoft Clarity, Dashboards, AI Visibility, Citations | the pages cited, the share of the citations against the other sites cited for the same searches, the visits that come from an AI answer | Clarity's tag on the site, the domain verified |
| ChatGPT's business hub (chatgpt.com/business-hub, a beta, not open in every market) | how often ChatGPT refers to the site: a mention counts only when it links to the site | the business claimed there, when the market allows it |
| The site's analytics (GA4: a channel group for ChatGPT, Perplexity, Gemini, Claude, Copilot as referrers) | visits and sales that come from an AI assistant | the channel group created once; **the visits by source are read by the flow `seo-audit`** when the block site names the GA4 property and Analytics is allowed on the Google connection |

- **Measure first.** Before the first change to the site that aims at AI answers (a fix kept from the audit, an
  article written for a question), look for a document of kind `ai-measurement`. When there is none, say so once to the
  owner, with the table above and what each line asks of them, and write what they answer (kind `owner.said`). A change
  made before any measure cannot be judged afterwards: say it, do not block the work on it.
- **Search Console and GA4 are read by the flow `seo-audit`**, read only, through the machine's Google connection,
  once the owner allowed them on the Mac (`alta-google connect --search-console --analytics`) and wrote the
  properties in the block `marketing-machine/site`. The audit writes what it read as an `ai-measurement` document
  itself. The others (Bing, Clarity, ChatGPT's business hub) are not read directly: the owner sets each one up in their
  own account and gives an export (a CSV or a screen's figures) in the conversation. Never ask for a password, never
  sign in for them.
- **Write what is given** as a document of kind `ai-measurement`, `about: ["positioning"]`: the source, the period, the
  date of the export, the figures as given, and the same figures of the document before when there is one. The first
  one is the baseline: title it "Baseline" and keep its date in every later comparison.
- **Opportunity Queries** (Bing) and the questions of the weekly check where a competitor is cited and the company is
  not are subjects for the blog queue: add them with the page of the site that should answer, or "no page yet".
- **Search Console keeps 16 months.** When the audit reads it each month, its documents keep each month; ask once for
  a full export of the Performance report, for the history before the first reading. Without that reading, ask for
  it once a quarter and write its period in an `ai-measurement` document, so the history before that is not lost.
- A figure from a dashboard is the engine's own count in its own product: name the dashboard with every figure, never
  add figures of two engines together, and never call a share a rank.
