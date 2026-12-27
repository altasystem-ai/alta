<!--
A pull request here lists a chart, or publishes a new version of one.
Every step, what each check answers and what to do when one fails:
https://github.com/altasystem-ai/registry/blob/main/PUBLISHING.md
It changes only charts/<id>/, sources/<id>.json and your own publishers/<id>.json: the checks refuse any other file.
-->

## What this pull request lists

- Chart id and version:
- Listed with a pointer (`sources/<id>.json`) or kept here (`charts/<id>/`):
- A new chart, or a new version of a listed chart:
- First chart of this publisher (the pull request adds `publishers/<id>.json`): yes / no

## What changed since the last version

For a new version only. The chart's `changes` field says the same, in English and in French: the people who update read it, and the index build stops without it.

## Evidence

Paste what these two commands printed on your machine:

```text
alta lint --strict <chart folder>
alta publish <chart folder>
```

## For the moderator

Optional. What the text audit may point at, and why it is there: an address, a mention of a credential store, a long encoded run.

## Checklist

- [ ] The chart is mine, or its licence lets me share it.
- [ ] `alta lint --strict` ends with `0 errors, 0 warnings`.
- [ ] `external.services` lists every online service the chart talks to.
- [ ] No file holds a secret, a token, personal data or a home path.
- [ ] I read [PUBLISHING.md](https://github.com/altasystem-ai/registry/blob/main/PUBLISHING.md) and [MODERATION.md](https://github.com/altasystem-ai/registry/blob/main/MODERATION.md).
