# Alta charts

This is the registry of Alta: the GitHub repository that feeds the **store**, the public listing of charts at
https://registry.altasystem.ai. It lists Alta's own charts and those of the community. A chart is a folder with a `chart.json` that says what an agent needs. Installing a
chart runs none of its files: it names actions from closed lists that Alta's own code defines.

> **Alpha.** The store is in alpha: this layout, the index format (`alta.index/0.1`) and the review process can still
> change. Charts here are free; paid charts are not open.

| You want to | Start here |
|---|---|
| **Install** a chart | [Install a chart](#install-a-chart), or browse the store at https://registry.altasystem.ai |
| **Publish** a chart | [Publish in five steps](#publish-in-five-steps), then [PUBLISHING.md](PUBLISHING.md) |
| **Moderate** this repository | [REVIEWING.md](REVIEWING.md) for what to do, [MODERATION.md](MODERATION.md) for the rules |
| **Report** a chart | [Report a chart](#report-a-chart) |

## Install a chart

`alta` knows this repository from the start, as the repository named `alta`, with the public key of its index. You
need the `alta` command (`npm install --global @altasystem/cli`, Node 20 or later) and, for the last line, Alta OS
running on your machine.

```sh
alta repo update            # fetch the index and check its signature
alta search notes           # search the index, offline
alta pull note-keeper       # download one chart and check its digests against the index
alta install note-keeper    # print the install plan; add --yes to run it
```

What to look at:

- `alta repo update` ends its line with `(signature verified with the key of alta)` the first time and each time the
  index changed, and answers `up to date` otherwise. An index whose signature is missing or does not hold is refused,
  and the index fetched before is kept.
- `alta pull` prints `archive sha256 and tree digest match the index; alta lint passes`. If one check fails, nothing
  is kept. A version that is not installable is refused with the reason (see [audit statuses](#audit-statuses)).
- `alta install` goes through the server of Alta OS on your machine. Without `--yes` it changes nothing. If it answers
  `no server of this machine is running`, open the Alta OS app first.

Only `alta repo update` and `alta pull` reach this repository. Their one identifying header is
`User-Agent: alta-cli/<version>`. Installing a chart sends nothing here.

The same path with every option and its output: https://docs.altasystem.ai/marketplace/find-and-install.

### When you need the index key

The four commands above need no key file: `alta` ships with the key. Fetch `index-key.pub` only in these cases:

| Case | What to do |
|---|---|
| `alta repo list` no longer shows `alta` (someone ran `alta repo remove alta`) | add it again with the key: the block below |
| A pinned issue announces a new key, and `alta repo update` answers `the signature does not hold` | remove `alta`, then add it again with the new key: the block below |
| You want to check an index file yourself, offline | [MODERATION.md](MODERATION.md#the-index-key) gives the command |

```sh
curl -fsSLO https://raw.githubusercontent.com/altasystem-ai/registry/main/index-key.pub
alta repo remove alta       # skip this line when alta repo list does not show alta
alta repo add alta https://registry.altasystem.ai/index.json --key index-key.pub
alta repo update alta
```

`alta repo add --key` records the key; `alta repo update` then checks `index.json.sig` with it before anything is
cached. A repository added without `--key` cannot check a signed index: `alta repo update` refuses it and says to add
it again with `--key`.

## Publish in five steps

You list a chart with one pull request. `evening-walk` stands for your chart's folder and id, `your-id` for your
publisher id.

1. **Make the chart pass on your machine.** Its `author` is you, and it says `"privacy": "shareable"` in
   `extensions["ai.altasystem.store"]` (a chart of kind `content` says no `privacy`).

   ```sh
   alta lint --strict evening-walk     # must end with: 1 checked, 0 errors, 0 warnings
   ```

2. **Fork this repository** and, the first time, add `publishers/your-id.json`:

   ```json
   { "id": "your-id", "name": "Your name", "tier": "community", "github": "your-github-login" }
   ```

3. **List the chart**, one way only:
   - a pointer: the chart stays in your git repository, and you add `sources/evening-walk.json`, the block that
     `alta publish evening-walk` prints under `pointer for a charts repository`;
   - kept here: you copy the folder to `charts/evening-walk/`.
4. **Open the pull request** from your fork and fill its template. The checks run on it: what may change, lint,
   digest, file types and a text audit.
5. **A moderator reads it and merges.** The index is rebuilt and signed on the main branch; the store and
   `alta search evening-walk` show the chart after the next `alta repo update`.

Every step with its file contents, what each check answers and what to do when one fails:
[PUBLISHING.md](PUBLISHING.md).

## What a listing tells you

Every version in the index says where it comes from (a git address and a full commit), its tree digest, its licence,
what it needs outside your machine (`locality` and its online services), what it may do on your machine
(capabilities), a risk level computed from the chart, and how far it was checked.

### Badges

| Badge | Means | Backed by |
|---|---|---|
| Official | written by Alta, and part of Alta OS | publisher tier `official`, a pointer to Alta's own repository, and the signature of the index |
| Community | passed the automated checks; nobody at Alta read it | pinned commit and digest, audit status |
| Verified | the publisher's identity was checked and a moderator read this version | publisher tier `verified` and a signed review of the version, both in the index |
| Withdrawn | taken down by a moderator, with a reason | `withdrawn` in the index |
| Deprecated | replaced by another chart, or no longer kept | `deprecated`, `replacedBy` |

No badge here says "safe": a check is a signal. The Verified badge is not shown on any version yet: the index does not
list signed reviews in this version of the tools ([MODERATION.md](MODERATION.md#verified-publishers)). Alta's
own charts come with Alta OS and are listed here too, so that a new version of one reaches a machine without a new
version of Alta OS ([MODERATION.md](MODERATION.md#altas-own-charts)).

### Audit statuses

| Status | `alta pull` | What `alta search` adds under the chart |
|---|---|---|
| `pass` | downloads it | nothing |
| `warn` | downloads it | `the review left a warning` |
| `review` | downloads it | `a maintainer has yet to read it` |
| `pending` | refuses it | `not installable: its review is not finished: nothing is installable while a review is pending` |
| `error` | refuses it | `not installable: its review failed to run: it stays blocked until a review passes` |
| `malicious` | refuses it | `not installable: the review found it harmful: it is blocked` |

A withdrawn version, and a chart deprecated with nothing to replace it, are refused the same way, with their reason.
`alta search` lists a chart at its newest installable version, and `alta pull <id>` downloads that one: the
`not installable` line appears when the chart has no installable version.

Who sets each status: [MODERATION.md](MODERATION.md#audit-statuses). What the badges promise, at length:
https://docs.altasystem.ai/marketplace/badges.

## Layout

| Path | What it holds | Who changes it |
|---|---|---|
| `charts/<id>/` | a chart kept in this repository | its publisher, by pull request |
| `sources/<id>.json` | a pointer to a chart kept in its publisher's repository: `{ git, commit, ref?, path?, sha256 }` | its publisher, by pull request |
| `publishers/<id>.json` | a publisher: `{ id, name, url?, tier, github, keys? }` | the publisher adds it; a moderator sets the tier |
| `moderation.json` | review decisions and withdrawals: `{ "<id>@<version>": { audit?, withdrawn? }, "<id>": { deprecated?, replacedBy?, aliases? } }` | moderators |
| `repo.json` | this repository's block of the index | moderators |
| `CODEOWNERS` | who reviews what; one line per chart ties it to its publisher | moderators |
| `index-key.pub` | the public key of the index ([MODERATION.md](MODERATION.md#the-index-key)) | the repository's owner |
| `tools/`, `.github/workflows/` | the checks of a pull request (`pr.yml`) and the build of the index (`index.yml`) | moderators |
| `pages/` | the page and the headers of the store | moderators |
| `index.json`, `index.json.sig`, `archives/` | built and signed on the main branch by CI, served at https://registry.altasystem.ai (the index is cached five minutes); never in a pull request | CI only |

The format is `alta.index/0.1`, described in Alta's standards (`docs/standards/alta-index-0.1.md` in Alta's
repository). This repository is one **charts repository**; anyone can host another with the same layout:
https://docs.altasystem.ai/marketplace/run-a-repository.

## Documents

- [PUBLISHING.md](PUBLISHING.md): list your chart, update it, what each check answers, what to do when one fails.
- [REVIEWING.md](REVIEWING.md): for moderators: the steps of a review, the statuses, reports, the index.
- [MODERATION.md](MODERATION.md): the rules: ids, badges, what is not allowed, reports, withdrawal, appeals, the
  index key.
- [CONTRIBUTING.md](CONTRIBUTING.md): what this repository takes, and where everything else goes.

## Report a chart

Use the [Report a chart](https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml) issue form:
the chart's id, its version, what you saw. A chart that can take over a machine or leak data can be reported
[privately](https://github.com/altasystem-ai/registry/security/advisories/new) (Security tab, "Report a
vulnerability"). A moderator reads every report within one working day. What happens next:
[MODERATION.md](MODERATION.md#reports-and-withdrawal).
