# Pointers

One file per chart kept in its publisher's repository: `sources/<chart id>.json`, holding
`{ "git": "https://…", "commit": "<40 hex>", "ref": "<tag or branch, optional>", "path": "<folder, optional>", "sha256": "<tree digest>" }`.
`alta publish <chart folder>` prints this block.
See [PUBLISHING.md](../PUBLISHING.md#two-ways-to-list-a-chart).

A pointer may also lead to an Agent Plugin alone: a folder that holds `plugin.json` and no `chart.json`. The file is
named after the plugin, its publisher is the plugin's `author.name`. Two things a plugin has no field for go in the
pointer: `versions`, the exact version of each package its servers leave open, and `changes`, what changed from the second
version on (`{ "en": "…", "fr": "…" }`).
