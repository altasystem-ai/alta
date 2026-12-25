---
title: How charts are reviewed
type: concept
description: "What happens between a pull request to the community registry and the first install: the automated checks, the status of each version, and who sets it."
---

# How charts are reviewed

By the end of this page, you can read the review status of any version in the store, and you know which checks set it and who decides. Every version of a chart in a charts repository carries one status; three of them let people install it, three block it.

The review is a signal for people choosing a chart. What protects a machine is the same for every chart: closed lists of actions, and a plan that lists every change with its undo.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

## From pull request to installable

This is the path of a chart in the store. The rules live in the community registry, next to the charts.

1. **A publisher opens a pull request** that adds `sources/<chart id>.json` (or the chart's folder under `charts/`), as in [Publish a chart](/marketplace/publish).
2. **Automated checks run on it**, with no secret. They use the tools of the registry's main branch, so a pull request never changes the rules it is checked against:
   - what may change: only the publisher's own charts and publisher file, never the index, another publisher's chart or a published version;
   - `alta lint --strict`: the schema, the closed lists, the rules of a shareable chart, and the [locality floor](/charts/concepts/locality#what-lint-can-prove);
   - the digest: the publisher's commit is fetched, the digest of the folder is recomputed and must equal the pointer's;
   - the files: text, JSON and images of the allowed types only; no executable, no archive, no link, no hidden file;
   - the text: hidden or bidirectional characters, long encoded runs, a download piped into a shell, instructions to ignore rules or send data away, a mention of a credential store, addresses of hosts the chart does not declare as services.

   A finding names the file, the line and the rule, never the text. A file of the wrong type fails the pull request; a text finding gives the version a status instead.
3. **A moderator reads it and merges.** The moderator opens the files the findings name, and compares what the chart asks for (capabilities, permissions, sign-ins, online services) with what its summary says. Nobody reviews a chart they published.
4. **The index is rebuilt** on the main branch, by the registry's own job: each pointer is fetched at its commit, each version no moderator has decided is audited again, then the index is built with `alta repo index`, signed, and served at `registry.altasystem.ai`. A pull request never edits the index, and when the job fails the previous index stays.

## The statuses

| Status | Installable | Set by |
|---|---|---|
| `pass` | Yes | The automated checks, when they find nothing, or a moderator |
| `warn` | Yes, shown with a note | The automated checks, for a soft finding (an undeclared host, a long encoded run), or a moderator |
| `review` | Yes, shown with a note | A moderator who read the version and keeps a reservation |
| `pending` | **No** | The automated checks, while a finding waits for a moderator |
| `error` | **No** | The automated checks, when the files cannot be audited |
| `malicious` | **No** | A moderator |

A moderator's decision always wins over the automated status. A finding that asks for a reading (hidden characters, a download piped into a shell) keeps the version `pending` until a moderator records `pass`, `warn`, `review` or `malicious`.

`alta search` shows why a version cannot be installed, and `alta pull` refuses it with the same sentence. Under an installable version, it adds `the review left a warning` for `warn` and `a maintainer has yet to read it` for `review`.

A version can also be **withdrawn** later, with a reason: it stays in the index so machines learn about it, and `alta pull` refuses it before downloading anything.

Alta's own charts are pointers to Alta's repository, listed by a moderator. Their status is `pass`, set by Alta, their author.

## What a review does not do

- It is not what keeps a machine safe: a chart runs nothing. It names actions Alta OS already knows, and the owner sees each one first.
- It does not replace your own judgement: the badge, the services and the plan are in front of you before you install. See [Badges](/marketplace/badges).
- It does not catch everything: the text audit is a set of heuristics. It misses what a careful author hides, and it flags honest sentences.
- It does not watch a chart after install: what an agent does at run time is bounded by its permissions, which its runtime enforces.

## Where it stands

- The store reviews every version this way today. The moderators' steps are in the registry's [REVIEWING.md](https://github.com/altasystem-ai/registry/blob/main/REVIEWING.md).
- One check is written and not run: an install against fake programs with the network off, for a chart that says `local` or `local-first`.
- A review is not signed today: the index names who decided (`audit.by`), and carries no signature of the reviewer.
- A charts repository you [run yourself](/marketplace/run-a-repository) sets statuses in its `moderation.json`; everything it lists stays `pending` until it does.

<NextSteps :items="[
  { title: 'Badges', text: 'Official, verified, community: who checked what.', link: '/marketplace/badges', kind: 'concept' },
  { title: 'Report a chart', text: 'When a chart is wrong or harmful.', link: '/marketplace/report', kind: 'guide' },
  { title: 'Run a charts repository', text: 'Set the statuses of your own index.', link: '/marketplace/run-a-repository', kind: 'guide' },
]" />
