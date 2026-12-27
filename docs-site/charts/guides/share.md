---
title: Share an agent
type: guide
description: "Make a personal chart shareable: say it in chart.json, let alta lint check that nothing personal is left in it, then package it for a public repository."
---

# Share an agent

By the end of this page, a chart you made says `"privacy": "shareable"`, `alta lint` has checked that nothing of yours is left in it, and `alta package --public` has written its archive.

Every agent starts as yours alone. A chart that says nothing is personal. A personal chart stays in a private repository, its schedules are hidden when they are exported, and it is never packaged for a public repository.

<Prereqs time="10 minutes">

- An agent chart that passes `alta lint`: the one of the [Quickstart](/start/quickstart), or a new one made with `alta chart new my-agent --kind agent`.

</Prereqs>

<Steps>

<Step title="Say it is shareable" id="shareable">

What a library reads of a chart goes in its extension, `ai.altasystem.store`. Add it to `chart.json`:

```json [chart.json]
"extensions": {
  "ai.altasystem.store": { "privacy": "shareable" }
}
```

Agent, team, module, package and skill charts may say it. On any other kind, `alta lint` reports <ErrorRef id="chart.privacy" />.

</Step>

<Step title="List your private words" id="keywords">

This step is optional. Names of clients, projects or people that must never leave your machine go in a local file, one per line. A line is a regular expression, case ignored; `#` starts a comment.

```text [~/.config/alta/privacy-keywords.txt]
# never in a shared chart
acme
project-falcon
```

`alta lint` reads the file for a shareable chart. Another file can be named with `ALTA_PRIVACY_KEYWORDS`. The file stays on your machine: it is never in a chart.

</Step>

<Step title="Lint it" id="lint">

```sh [Terminal]
alta lint my-agent
```

A shareable chart is read whole: every text of `chart.json` and every text file of its folder (the agent's files, its schedules). `alta lint` refuses:

| Rule | What it found | Fix |
|---|---|---|
| <ErrorRef id="chart.privacy-secret" /> | something that looks like a password or a key | remove it: a secret goes in a sign-in |
| <ErrorRef id="chart.privacy-token" /> | a long token-shaped string | remove it |
| <ErrorRef id="chart.privacy-home-path" /> | a path in your home folder, such as `/Users/<name>/notes` | write `~/notes` |
| <ErrorRef id="chart.privacy-email" /> | an e-mail address | remove it, or use `you@example.com` |
| <ErrorRef id="chart.privacy-keyword" /> | a word of your private keyword list | remove what is personal |

Each problem names the file and the field, never the text it found. When nothing is left, the first line of the output starts with `ok`.

</Step>

<Step title="Package it for a public repository" id="package">

```sh [Terminal]
alta package my-agent --public
```

The command lints the chart, writes `my-agent.alta.tar` and prints the archive's sha256 and the tree digest, the one a published version is pinned to.

On a personal chart, `--public` writes nothing, prints `not packaged: this chart is personal` with what to change, and exits with code 1. Without `--public`, `alta package` packages any chart, for your own use.

</Step>

</Steps>

Then publish it as any chart: [Publish a chart](/marketplace/publish).

<NextSteps :items="[
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Trust', text: 'What a chart may hold, and what it never does.', link: '/charts/concepts/trust', kind: 'concept' },
  { title: 'alta package', text: 'Its options and its output.', link: '/reference/cli/package', kind: 'reference' },
]" />
