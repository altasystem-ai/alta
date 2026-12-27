---
title: Report a chart
type: guide
description: "Tell the store or another charts repository that a chart is wrong or harmful: where to report, what to send, what happens next, and when to stay private."
---

# Report a chart

By the end of this page, your report is in front of a moderator of the charts repository the chart comes from, with what they need to act. A moderator can withdraw a version; machines then refuse to pull it. A security problem goes privately, never in a public report.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

<Prereqs time="5 minutes">

- The chart's id and its version, as `alta search` shows them.
- For a chart of the store: a GitHub account, to fill in the report form of the community registry.
- For a chart of another charts repository: that repository added on your machine and updated once ([Add a repository](/marketplace/add-a-repository)).

</Prereqs>

<Steps>

<Step title="Decide whether the report is public" id="private">

If the chart could harm someone's machine or data (it reaches hosts it does not declare, its text tells an agent to send data away, it tries to get around a check), **do not describe it in public**: anyone could use it before it is withdrawn.

| The problem is in | Report it |
|---|---|
| A chart of the store | Privately: the **Security** tab of the community registry, then **Report a vulnerability**. Only moderators read it. |
| A chart of another charts repository | Privately, to its maintainers. |
| Alta OS itself (a check that lets something through) | [Report a vulnerability](/contribute/security). |

Anything else is a public report: a chart that does not do what its summary says, a service it does not declare, a misleading name.

</Step>

<Step title="Find where the repository takes reports" id="where">

Every index carries its repository's report address in `repo.report`. Read it from the index your machine fetched. For the store, the repository is `alta`:

```sh [Terminal]
node -e 'console.log(require(process.argv[1]).repo.report)' ~/.cache/alta/repos/alta/index.json
```

For the store, it prints the address of the [Report a chart form](https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml) of the community registry. For another repository, replace `alta` with its name in `alta repo list`.

If the command answers `Cannot find module`, the index was never fetched: run `alta repo update alta` first.

</Step>

<Step title="Say what you saw" id="what">

The store's form asks for:

- **Chart id** and **Version**. Leave the version empty when every version is concerned. `alta search <id> --json` gives both, with the repository's name.
- **What is wrong**, from a list: harmful or hidden behaviour, a network use the chart does not declare, personal data or a secret, a chart that pretends to be someone else, a licence problem, a chart that does not work as its summary says or asks for more than it needs, a request about your own chart (deprecate, rename, withdraw), something else.
- **What you saw**: which file, which step, what happened. Describe a harmful instruction; quoting it in full is not needed.

Never paste a password, a token or a personal message into a report, even one the chart asked for.

</Step>

</Steps>

## What happens next in the store

The rules are those of the community registry, written in its [MODERATION.md](https://github.com/altasystem-ai/registry/blob/main/MODERATION.md):

1. A moderator reads every report within one working day.
2. Harmful content is withdrawn first and discussed after. A withdrawal names the versions and gives a reason.
3. A withdrawn version stays in the index, so machines learn about it at their next `alta repo update`. `alta search` shows it as not installable, and `alta pull` refuses it with the reason, before downloading anything.
4. Nothing is removed from a machine. A chart already installed stays until its owner runs `alta uninstall <chart>`, which undoes each of its parts in reverse order.
5. The publisher is told, with the reason, and may appeal once within 30 days. A different moderator decides.

Another charts repository sets its own rules and its own delays.

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'What is checked before a chart is listed.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Badges', text: 'Withdrawn and deprecated, and what they say.', link: '/marketplace/badges', kind: 'concept' },
  { title: 'alta uninstall', text: 'Undo a chart, part by part.', link: '/reference/cli/uninstall', kind: 'reference' },
]" />
