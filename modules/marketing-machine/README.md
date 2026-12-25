# marketing-machine: the marketing of a space

A team chart (`kind: "team"`, installed once per space, `space.requires: ["lead"]`): `marketer` works for the space's
lead (the chart `team-lead`, or any chart that holds the role `lead`), and `ads-analyst` (value `ads-review`) reads the
Meta ads and answers no other agent. One recipe per mission:
a skill, a flow, a source, an event and a switch (a boolean value). A mission turned off installs nothing that runs.

```sh
alta lint --strict modules/marketing-machine
alta install modules/marketing-machine --space <space>   # the plan first; --yes runs it, once the space has a lead
```

## What the chart ships

| | |
|---|---|
| `agents/marketer/` | the marketer (`SOUL.md`, `IDENTITY.md`, `AGENTS.md`): knowledge, thread and event tools, files of its workspace; no web, no online MCP server, no command, no `channel.send` |
| `agents/ads-analyst/` | value `ads-review`: reads the campaigns with the read tools of Meta's ads MCP server and writes the weekly review; no thread, no channel, no web, no command |
| `mcp.meta-ads` | value `ads-review`: Meta's ads MCP server (`https://mcp.facebook.com/ads`, a user access token as a bearer, kept in the runtime's secret store); the ads analyst alone may call it, its read tools only |
| `skills/<mission>/` | how the agent does each mission's agent steps |
| `flows/seo-audit/` | value `seo-audit` (on): once a month, the site's source and its Search Console figures read (through the machine's Google connection, read only: the chart's sign-in `search-console` allows Search Console on it once, chart `google-tools`; nothing is exported by hand), the audit written, fixes proposed; the owner keeps some (`ask: "pick"`), and only those are written on a new branch of the site's git folder (pushed to the synced branch of a Lovable site, never by force) |
| `flows/blog-daily/` | value `blog-daily` (on): a draft with a search aim each working day, in every language the block site names; the same morning the owner keeps some drafts (`ask: "pick"`) and only those are written in the site's git folder, on a branch (pushed to the synced branch of a Lovable site) |
| `flows/site-publish/` | value `lovable` (off): once kept articles or fixes reached the Lovable project, the owner keeps or leaves "publish" (`ask: "pick"`), and only then the project is published through Lovable's API |
| `flows/ai-visibility/` | value `ai-visibility` (on): a fixed list of questions sent each week to OpenAI, Anthropic and Perplexity through their APIs (paid by use, a key each), the answers that cite the brand counted |
| `flows/ads-review/` | value `ads-review` (off): the spend and results of each Meta campaign over seven days, read, with an opinion on each |
| `flows/ads-create/` | value `ads-create` (off): an ad created paused in the Meta ad account; it goes online only when the owner keeps it, on an account with a spending limit |
| `flows/marketing-week/` | always: on `chart.team-lead.report.requested`, the part of the week for the lead's report |

The social media accounts (posting, their figures, the watch of the niche) are the work of the chart
[`social-media`](../social-media/README.md).

## The contract with the lead

The ids `team-lead` publishes, which `tests/marketing-machine.test.ts` keeps:

- **Blocks it reads**, scope `space`: `offer`, `audience`, `positioning`, `goals`, `voice`, `material`. Its own blocks,
  scope `chart`: `marketing-machine/budget` (the monthly ad budget, the Meta ad account) and
  `marketing-machine/site` (the site's address, the git folder of its source, its articles' folder, the Search
  Console property, the GA4 property id). A flow that needs a block waits for it (`requires.blocks`): proposed to start, confirmed before
  anything is written to the site.
- **Documents** it writes: `marketing-machine.week`, `.seo-audit`, `.article`, `.ai-visibility`, `.ai-measurement`, `.ads-review`,
  `.ad-draft`.
- **Threads**: it answers `role:lead`, with the tasks `article`, `page-fix` and `ad` (a plain question is an ask), and
  may open an ask with `role:lead`.
- **Events**: `chart.marketing-machine.report.ready` (facts `week`, `file`), `audit.ready`, `article.drafted`,
  `article.published` and `fixes.applied` (fact `to`: `synced` when the work was sent to the synced branch, `branch` when
  it waits on a branch of the folder; never said when nothing was written), `site.published`, `ads.review-ready`,
  `ad.drafted`, `visibility.ready`.

## Every write and every spend is a step

No agent has a tool that writes to the site or spends. The one that answers the lead reaches no online service; the one
that reads Meta's ads MCP server, with read tools only (`risk.mcp-online`), answers no thread: another chart's words
never reach a tool that acts outside. What reaches outside is a script step of a flow, after a step the owner answers: the fixes and the
articles the owner keeps are written on a branch of the site's git folder (a worktree of its own, the owner's checkout
untouched); an ad is created paused and put online only when the owner keeps it, and only when what is left under the
ad account's spending limit holds the most it may spend, and the ads online together stay under the monthly budget. The
keys (Meta, Lovable, the AI assistants' APIs) are secrets of the flows' services, typed in the app, never in a file of the chart.

## A site built with Lovable

Lovable keeps a project's source in a GitHub repository and syncs one branch both ways (Project settings, Git, usually
`main`). The block `site` then names the git folder of a clone of that repository, the articles' folder in it, the
synced branch and the Lovable project's id. With the branch named:

1. `blog-daily` and `seo-audit` start their branch from the synced branch as the remote has it now, commit the kept
   work, and push it to that branch with the owner's own git credentials, never by force: a branch that moved in the
   meantime refuses the push, the step fails and the commit stays on its local branch
   (the step taken up again starts from the branch as it is then, on a new local branch). Lovable shows the change.
2. The site online does not change on a push. With the switch `lovable` on, `site-publish` starts on
   `article.published` or `fixes.applied` once the work was sent to the synced branch, asks the owner
   (one item, "publish"), and only when it is kept calls
   `POST https://api.lovable.dev/v1/projects/<id>/publish` with a workspace API key (`LOVABLE_API_KEY`, Business
   plan), then follows the deployment until it ends.

The Lovable site has to show the Markdown files of the articles' folder once (a request made to Lovable when the blog
is set up, for example: "read every Markdown file of `src/content/blog` and give each one a page at `/blog/<slug>`").
The marketer never asks Lovable's own agent to edit the project.

## Google's figures

The step `read-google` of `seo-audit` runs `alta-google` (chart `google-tools`) with a constant argv, read only:
`status`, `searchconsole sites`, `searchconsole query` (the last 28 days and the 28 before; the generative AI report
with `--scope generative-ai`), `analytics sources`. It needs nothing from the chart's install: when the program is
missing, Google is not connected, Search Console is not allowed on the connection (the sign-in `search-console`), no
property is named, or Google refuses the property, it says why in `source.json` and the audit reads the site only,
saying what unblocks it; it never asks for a Search Console export. It also reads the 16 months Search Console keeps,
day by day (`history.csv`). Bing Webmaster Tools, Clarity and ChatGPT's
business hub are not read: the owner gives an export (document kind `ai-measurement`).

## Limits of this version

- The marketer's name is the chart's (Iris): no field gives an agent of a chart a name chosen at install.
- A question of the lead about a campaign is answered from the last weekly review, not live.
- The site to write to is a git folder, pushed to the synced branch of a Lovable project when the block names one
  (WordPress is not done).
- Meta's writes (create paused, put online) go through its Graph API from script steps, with a token kept with the
  flows' secrets; its ads MCP server gives the ads analyst read tools only, with a user access token pasted once (the
  format has no OAuth sign-in for an MCP server).
- Lovable publishes only through its API, which needs a Business plan; on another plan, the owner publishes from the
  Lovable editor.
- No setting publishes an article or puts an ad online without the owner: the owner's pick is always asked (the
  brief's "publish directly" and "not paused" settings are left out on purpose).
- The flows start on schedules and events, which needs Inngest (module `flows-inngest`).

## Tests

`tests/marketing-machine.test.ts`: lint with no warning, the contract with the lead, the install plan with each
mission on and off, the consent and its risk, the flows, the guard rails held outside the agent's words, and the
scripts run in a temporary home against a fake git folder and a fake network. `tests/space-team-e2e.test.ts`: the
chart with `team-lead` in two spaces, from the install to the removal.
