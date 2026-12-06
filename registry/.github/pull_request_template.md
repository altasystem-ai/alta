## What this pull request lists

- Chart id and version:
- Kept here (`charts/<id>/`) or pointed at (`sources/<id>.json`):
- First chart of this publisher (adds `publishers/<id>.json`)? yes / no

## Evidence

Paste what these printed on your machine:

```
alta lint --strict <chart folder>
alta package <chart folder>        # the tree digest, for sources/<id>.json
```

## What changed since the last version

(Also in the chart's `changes` field: it is shown to the people who update.)

## Checklist

- [ ] The chart is mine, or I may share it under its licence.
- [ ] `external.services` lists every online service it talks to, and `locality` says what is true.
- [ ] No secret, token, personal data or home path in any file.
- [ ] I read PUBLISHING.md and MODERATION.md.
