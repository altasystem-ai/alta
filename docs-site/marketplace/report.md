---
title: Report a chart
type: guide
description: "Tell a repository that a chart is wrong, misleading or harmful: find where it takes reports, what to send, what happens next, and when to report privately instead."
---

# Report a chart

Every charts repository says where it takes reports. You send what you saw, with the chart's id and version; a moderator can withdraw a version, and machines then refuse to pull it. A security problem goes privately, never in a public report.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<Prereqs time="5 minutes">

- The repository the chart comes from has been added on your machine and updated once ([Add a repository](/marketplace/add-a-repository)).

</Prereqs>

<Steps>

<Step title="Is it a security problem?" id="private">

If the chart could harm someone's machine or data (it reaches hosts it does not declare, its text tells an agent to send data away, it tries to get around a check), **do not report it in public**: anyone could use it before it is withdrawn. Report it privately to the repository's maintainers. For a weakness in Alta OS itself (a check that lets something through), follow [Report a vulnerability](/contribute/security).

</Step>

<Step title="Find where the repository takes reports" id="where">

Each index carries its repository's report address in `repo.report`. Read it from the index your machine fetched:

```sh [Terminal]
node -e 'console.log(require(process.argv[1]).repo.report)' ~/.cache/alta/repos/community/index.json
```

For the example repository, that prints `https://charts.example.org/report`.

</Step>

<Step title="Say what you saw" id="what">

Include:

- the chart's id and version, and the repository's name (`alta search <id> --json` gives them);
- what you expected and what happened, in plain words;
- where it is: a field of `chart.json`, a file of the chart, a step of its install;
- for a misleading summary, the sentence and what the chart actually does.

Never paste a password, a token or a personal message into a report, even one the chart asked for.

</Step>

</Steps>

## What happens next

- A moderator reads the report. A harmful version is withdrawn first and discussed after; the repository's own rules say how fast it answers.
- A withdrawn version stays in the index, with its date and reason, so machines learn about it. `alta search` shows it as not installable, and `alta pull` refuses it with that reason.
- A chart you already installed is not removed behind your back: you decide. `alta uninstall <chart>` undoes each of its parts, in reverse order.
- In the public charts repository, the publisher is told and may appeal once, to a different moderator.

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'What is checked before a chart is listed.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Badges', text: 'Withdrawn and deprecated, and what they mean.', link: '/marketplace/badges', kind: 'concept' },
  { title: 'alta uninstall', text: 'Undo a chart, part by part.', link: '/reference/cli/uninstall', kind: 'reference' },
]" />
