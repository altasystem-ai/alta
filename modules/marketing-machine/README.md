# marketing-machine: the marketing member of a space

An agent chart (`kind: "agent"`, installed once per space, `space.requires: ["lead"]`): one agent, `marketer`, that
works for the space's lead (the chart `team-lead`, or any chart that holds the role `lead`). One recipe per mission:
a skill, a flow, a source, an event and a switch (a boolean value). A mission turned off installs nothing that runs.

```sh
alta lint --strict modules/marketing-machine
alta install modules/marketing-machine --space <space>   # the plan first; --yes runs it, once the space has a lead
```

## What the chart ships

| | |
|---|---|
| `agents/marketer/` | the marketer (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): knowledge, thread and event tools, files of its workspace; no web, no command, no `channel.send` |
| `skills/<mission>/` | how the agent does each mission's agent steps |
| `flows/seo-audit/` | value `seo-audit` (on): once a month, the site's source and its Search Console figures read (through the machine's Google connection, read only, when Search Console is allowed on it: `alta-google connect --search-console --analytics`, chart `google-tools`; else an export the owner gives), the audit written, fixes proposed; the owner keeps some (`ask: "pick"`), and only those are written on a new branch of the site's git folder, never pushed |
| `flows/blog-daily/` | value `blog-daily` (on): a draft with a search aim each working day; on Friday the owner keeps some drafts (`ask: "pick"`) and only those are written in the site's git folder, on a branch |
| `flows/ai-visibility/` | value `ai-visibility` (on): a fixed list of questions sent each week to OpenAI, Anthropic and Perplexity through their APIs (paid by use, a key each), the answers that cite the brand counted |
| `flows/ads-review/` | value `ads-review` (off): the spend and results of each Meta campaign over seven days, read, with an opinion on each |
| `flows/ads-create/` | value `ads-create` (off): an ad created paused in the Meta ad account; it goes online only when the owner keeps it, on an account with a spending limit |
| `flows/social-performance/` | value `social-performance` (off): the week's posts and figures of the Instagram and TikTok accounts |
| `flows/social-watch/` | value `social-watch` (off): the latest public posts of the competitors named in the block `budget` |
| `flows/week/` | always: on `chart.team-lead.report.requested`, the part of the week for the lead's report |

## The contract with the lead

The ids `team-lead` publishes, which `tests/marketing-machine.test.ts` keeps:

- **Blocks it reads**, scope `space`: `offer`, `audience`, `positioning`, `goals`, `voice`, `material`. Its own blocks,
  scope `chart`: `marketing-machine/budget` (the monthly ad budget, the accounts, the competitors) and
  `marketing-machine/site` (the site's address, the git folder of its source, its articles' folder, the Search
  Console property, the GA4 property id). A flow that needs a block waits for it (`requires.blocks`): proposed to start, confirmed before
  anything is written to the site.
- **Documents** it writes: `marketing-machine.week`, `.seo-audit`, `.article`, `.ai-visibility`, `.ai-measurement`, `.ads-review`,
  `.ad-draft`, `.social-performance`, `.social-watch`.
- **Threads**: it answers `role:lead`, with the tasks `article`, `page-fix` and `ad` (a plain question is an ask), and
  may open an ask with `role:lead`.
- **Events**: `chart.marketing-machine.report.ready` (facts `week`, `file`), `audit.ready`, `article.drafted`,
  `article.published`, `ads.review-ready`, `ad.drafted`, `watch.ready`, `visibility.ready`, `social.ready`.

## Every write and every spend is a step

The agent has no tool that reaches the network or the site. What reaches outside is a script step of a flow, after a
step the owner answers: the fixes and the articles the owner keeps are written on a branch of the site's git folder (a
worktree of its own, the owner's checkout untouched, never pushed), and an ad is created paused and put online only
when the owner keeps it. The keys (Meta, the AI assistants' APIs) are secrets of the flows' services, typed in the
app, never in a file of the chart.

## Google's figures

The step `read-google` of `seo-audit` runs `alta-google` (chart `google-tools`) with a constant argv, read only:
`status`, `searchconsole sites`, `searchconsole query` (the last 28 days and the 28 before; the generative AI report
with `--scope generative-ai`), `analytics sources`. It needs nothing from the chart's install: when the program is
missing, Google is not connected, Search Console is not allowed on the connection (`alta-google connect
--search-console --analytics` on the Mac), no property is named, or Google refuses the property, it says why in
`source.json` and the audit works from the owner's export as before. Bing Webmaster Tools, Clarity and ChatGPT's
business hub are not read: the owner gives an export (document kind `ai-measurement`).

## Limits of this version

- The marketer's name is the chart's (Iris): no field gives an agent of an agent chart a name chosen at install.
- The site to write to is a git folder only, named in the block `site` (WordPress is not done).
- Meta is reached through its Graph API with a token pasted in the app (the format has no OAuth sign-in for an MCP
  server); Meta's ads MCP server is not used.
- No setting publishes an article or puts an ad online without the owner: the owner's pick is always asked (the
  brief's "publish directly" and "not paused" settings are left out on purpose).
- The flows start on schedules and events, which needs Inngest (module `flows-inngest`).

## Tests

`tests/marketing-machine.test.ts`: lint with no warning, the contract with the lead, the install plan with each
mission on and off, the consent and its risk, the flows, the guard rails held outside the agent's words, and the
scripts run in a temporary home against a fake git folder and a fake network. `tests/space-team-e2e.test.ts`: the
chart with `team-lead` in two spaces, from the install to the removal.
