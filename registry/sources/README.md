# Pointers

One file per chart kept in its publisher's own git repository: `sources/<chart id>.json`. The file is named after
the chart's id. A chart listed here is not also kept in `charts/`.

```json
{
  "git": "https://github.com/<you>/<your-repository>",
  "commit": "<the full 40-character commit>",
  "path": "<the folder of the chart>",
  "sha256": "<the tree digest, 64 characters>"
}
```

| Field | Value |
|---|---|
| `git` | the `https://` address of a public repository, with no user name or password |
| `commit` | the full commit, 40 characters in lower case: never a branch, a tag or a short commit |
| `path` | the folder of the chart in that repository. Leave it out when `chart.json` is at the root |
| `ref` | optional: the tag that sits on the commit, for readers |
| `sha256` | the tree digest of the folder at that commit |

`alta publish <chart folder>` prints this block under `pointer for a charts repository`. The checks of a pull request
fetch the commit, look for `chart.json` at `path`, and compare the folder's tree digest with `sha256`.

Every step, and what to do when a check fails: [PUBLISHING.md](../PUBLISHING.md#with-a-pointer).
