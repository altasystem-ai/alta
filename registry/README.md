# Alta community charts

This repository lists charts that people outside Alta publish: agents, skills, quest packs and the like, each one a
folder with a `chart.json` that says what an agent needs. Installing a chart runs none of its files: it names actions
from closed lists that Alta's own code defines, and the machine checks the chart again before it installs it.

> **Alpha.** The marketplace is in alpha: this layout, the index format and the review process can still change.

## Use it

`alta` knows this repository from the start, as the repository named `alta`, with the public key of its index:

```sh
alta repo update alta       # fetch the index and check its signature
alta search notes           # search it, offline
alta pull note-keeper       # download one chart and check its digests against the index
alta install note-keeper    # print the install plan; add --yes to run it (needs Alta OS running)
```

`alta repo update` refuses an index whose signature is missing or does not hold, and keeps the one fetched before.
Only when `alta repo list` no longer shows `alta`, add it again with the key
([MODERATION.md](MODERATION.md#the-index-key)):

```sh
curl -fsSLO https://raw.githubusercontent.com/altasystem-ai/registry/main/index-key.pub
alta repo add alta https://registry.altasystem.ai/index.json --key index-key.pub
```

Nothing talks to this repository unless you type `alta repo update` or `alta pull`. No install count, no telemetry.

## What a listing tells you

Every version in the index says where it comes from (a git address and a full commit), its tree digest, its licence,
what it needs outside your machine (`locality` and its online services), what it may do on your machine
(capabilities), a risk level computed from the chart, and how far it was checked:

| Badge | Means | Backed by |
|---|---|---|
| Community | passed the automated checks; nobody at Alta read it | pinned commit and digest, audit status |
| Verified | the publisher's identity was checked and a moderator read this version | publisher tier `verified` and a signed review |
| Withdrawn | taken down by a moderator, with a reason | `withdrawn` in the index |
| Deprecated | replaced by another chart, or no longer kept | `deprecated`, `replacedBy` |

Official charts, written by Alta, are in Alta's own repository, not here. No badge here says "safe": a check is a
signal, and what protects your machine is the closed lists every chart is held to.

Audit statuses: `pass`, `warn` and `review` can be installed (`warn` and `review` are shown next to the version);
`pending`, `error` and `malicious` cannot, and `alta pull` says why.

## Layout

| Path | What it holds | Who changes it |
|---|---|---|
| `charts/<id>/` | a chart kept in this repository | its publisher, by pull request |
| `sources/<id>.json` | a pointer to a chart kept in its publisher's repository: `{ git, commit, ref?, path?, sha256 }` | its publisher, by pull request |
| `publishers/<id>.json` | a publisher: `{ id, name, url?, tier, github, keys? }` | the publisher adds it; a moderator sets the tier |
| `moderation.json` | review decisions and withdrawals: `{ "<id>@<version>": { audit?, withdrawn? }, "<id>": { deprecated?, replacedBy?, aliases? } }` | moderators |
| `repo.json` | this repository's block of the index | moderators |
| `CODEOWNERS` | who reviews what; one line per chart ties it to its publisher | moderators |
| `tools/` | the checks the pull requests and the index run | moderators |
| `index.json`, `index.json.sig`, `archives/` | built and signed on the main branch by CI, served by Cloudflare Pages (project `alta-charts`, https://registry.altasystem.ai); never in a pull request | CI only |

The format is `alta.index/0.1`, described in Alta's standards (`docs/standards/alta-index-0.1.md` in Alta's
repository).

## Documents

- [PUBLISHING.md](PUBLISHING.md): list your chart, update it, what the checks look for.
- [REVIEWING.md](REVIEWING.md): for moderators: the checks, the statuses, what to read, how to decide.
- [MODERATION.md](MODERATION.md): the rules: ids, badges, reports, withdrawal, appeals.

## Report a chart

Use the "Report a chart" issue form. A chart that can take over a machine or leak data can be reported privately
(Security tab, "Report a vulnerability"). A moderator reads every report within one working day.
