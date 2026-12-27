# Pointers

One file per chart kept in its publisher's repository: `sources/<chart id>.json`, holding
`{ "git": "https://…", "commit": "<40 hex>", "ref": "<tag or branch, optional>", "path": "<folder, optional>", "sha256": "<tree digest>" }`.
`alta publish <chart folder>` prints this block.
See [PUBLISHING.md](../PUBLISHING.md#two-ways-to-list-a-chart).
