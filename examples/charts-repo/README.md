# A charts repository (example)

The layout of a repository that lists charts for `alta repo add` ([alta.index/0.1](../../docs/standards/alta-index-0.1.md)):

| Path | What it holds |
|---|---|
| `repo.json` | the repository: id, title, address of its `index.json`, tier, where to report a chart, its git address |
| `charts/night-reading/` | a chart kept in the repository itself |
| `sources/sky-notes.json`, `sources/tea-timer.json` | pointers to charts kept in their authors' repositories: address, full commit, tree digest |
| `checkouts/` | the content of each pointer at its commit (a CI clones them; kept here so the example builds offline) |
| `publishers/` | one file per publisher |
| `moderation.json` | review results: `tea-timer` has none, so it stays pending and nothing installs it |
| `index.json` | what `alta repo index` writes from the above |

Rebuild the index:

```sh
alta repo index examples/charts-repo --checkouts examples/charts-repo/checkouts --commit 3333333333333333333333333333333333333333
```

Add `--archives <https address>` to write each chart's archive next to the index, for `alta pull`.

Then sign it again (the signature covers the exact bytes of `index.json`):

```sh
node examples/charts-repo/sign-fixture.mjs
```

| Path | What it holds |
|---|---|
| `index.json.sig` | the index's signature (a DSSE envelope, [alta.attestation/0.1](../../docs/standards/alta-attestation-0.1.md)) |
| `repo-key.pub` | the public key that checks it: `alta repo add <name> <url> --key repo-key.pub`, or `alta verify index.json --key repo-key.pub` |
| `sign-fixture.mjs` | signs with a key made in a temporary folder and deleted right after: nobody holds the private key of this example |

A real repository keeps its private key in its CI's secrets and signs with `alta repo sign index.json --key <file>`.
