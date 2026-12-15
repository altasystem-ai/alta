---
title: How decisions are made
type: concept
description: "Who decides what in Alta OS, how a disagreement is settled, and how a contributor becomes a maintainer."
---

# How decisions are made

By the end of this page, you know who holds which role, what happens when people disagree, and how you can become a maintainer. Most changes go ahead by lazy consensus: a maintainer proposes, and if no maintainer objects, it lands.

Alta OS is a young project with one company behind it; the rules say so plainly and leave room to grow.

## Roles

| Role | Who | What they do |
|---|---|---|
| **Owner** | Alta System, the company that started the project | Appoints the first maintainers, breaks ties, decides licence and trademark questions, runs the official catalog |
| **Maintainers** | Listed per area in [MAINTAINERS.md](https://github.com/altasystem-ai/alta/blob/main/MAINTAINERS.md) | Review and merge in their area, triage issues, run releases, shepherd RFCs |
| **Contributors** | Anyone who opens an issue, a pull request or an RFC | Propose changes |
| **Publishers** | Authors of charts listed in the store or in another charts repository | Own their charts: update them, withdraw them, appeal a moderation decision |
| **Moderators** | Maintainers of the community registry, the charts repository behind the store | Review submitted charts, set their audit status, withdraw a chart, handle reports |

## How a decision is made

- **Lazy consensus.** A proposal (a pull request, an issue) goes ahead if no maintainer objects within a reasonable time: a few days for code, two weeks for a change to a standard.
- **An objection says what would lift it.** Maintainers look for agreement in the open, on the issue or the pull request.
- **Ties.** If maintainers cannot agree, the owner decides for now, and writes the reason where the discussion happened. This tie-break is meant to move to a small steering group once there are maintainers from outside the owner.
- **Security fixes** may be merged without the usual wait, and discussed after disclosure.

A change to a standard follows its own, slower path: see [Propose a change to a standard](/contribute/standards).

## Review

A maintainer of the area reviews each pull request. Changes to security-sensitive code (executors, sign-ins, the server's HTTP and secrets code, the engine installer and hooks, the CI files, the lock file, the fakes) need a second maintainer. An automated reviewer may comment when a maintainer asks; it never approves or merges.

## Becoming a maintainer

- Anyone with a steady record of good contributions in an area can be nominated by a maintainer, or can ask. Reviews count as much as code.
- The maintainers of the area discuss it; with no objection after a week, the owner adds you to the maintainers and to the code owners of the area.
- After six months without activity, a maintainer is asked whether they want to stay. Anyone can step down at any time and is then listed as emeritus.
- A maintainer can be removed for a breach of the [Code of Conduct](https://github.com/altasystem-ai/alta/blob/main/CODE_OF_CONDUCT.md) or a repeated abuse of merge rights, by the owner, after hearing them.

The rules in full, and how they change: [GOVERNANCE.md](https://github.com/altasystem-ai/alta/blob/main/GOVERNANCE.md). Changing them takes a pull request, two weeks of comment and the owner's approval.

<NextSteps :items="[
  { title: 'Open a first pull request', text: 'From a branch to a merged change.', link: '/contribute/pull-request', kind: 'guide' },
  { title: 'Propose a change to a standard', text: 'The RFC process, step by step.', link: '/contribute/standards', kind: 'guide' },
  { title: 'How charts are reviewed', text: 'What moderators check before a chart is installable.', link: '/marketplace/review', kind: 'concept' },
]" />
