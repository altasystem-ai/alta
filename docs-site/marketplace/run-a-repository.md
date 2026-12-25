---
title: Run a charts repository
type: guide
description: "Host a list of charts for a team or a community: the folders of a charts repository, the review statuses, and alta repo index, which builds the index."
---

# Run a charts repository

By the end of this page, you have built and signed the index of a charts repository, ready to serve over https. A charts repository is a git repository with a known layout: from it, `alta repo index` builds `index.json` and the archive of every chart, and anyone adds the address with `alta repo add`.

Here you build the index of the example charts repository. The store is built the same way: [the community registry](https://github.com/altasystem-ai/registry) is a working charts repository to read, with its checks and its rules.

> **Alpha.** The store is in alpha: charts repositories, the index format and the review process can still change.

<Prereqs time="10 minutes">

- The `alta` command: [install the CLI](/start/install).
- A copy of [`examples/charts-repo`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo), or your own repository with the same folders.
- Somewhere to serve static files over https.

</Prereqs>

<Steps>

<Step title="Know the layout" id="layout">

| Path | Holds |
|---|---|
| `repo.json` | The repository: its id, its title, the address of its `index.json`, its tier, where to report a chart |
| `charts/<id>/` | A chart kept in the repository itself |
| `sources/<id>.json` | A pointer to a chart kept in its author's repository: address, full commit, digest |
| `publishers/<id>.json` | Who publishes: name, address, tier, handle on the host |
| `moderation.json` | The review status of each version, and withdrawals |
| `index.json`, `index.json.sig` | Built from the above by your repository's own job, never edited by hand |

<!-- example: examples/charts-repo/repo.json -->
```json [repo.json]
(drawn from the example)
```

</Step>

<Step title="Set the review statuses" id="moderation">

Every version is `pending` until `moderation.json` gives it a status: nothing is installable before a review. Here two charts passed; the third chart of the example, `tea-timer`, has no entry and stays pending.

<!-- example: examples/charts-repo/moderation.json -->
```json [moderation.json]
(drawn from the example)
```

The statuses and what they allow: [How charts are reviewed](/marketplace/review#the-statuses).

</Step>

<Step title="Build the index" id="index">

A pointer's chart is read from `--checkouts <folder>/<id>/`: its content at the pointed commit, which your job clones first (the example keeps them in `checkouts/` so it builds offline). Its digest must equal the pointer's. `--commit` is the commit of your repository, for the charts kept in it. `--archives` writes each chart's archive next to the index, with the address machines will download it from.

```sh [Terminal]
alta repo index . --checkouts checkouts --commit 3333333333333333333333333333333333333333 --archives https://charts.example.org/archives --out public/index.json
```

<!-- example: docs-site/.generated/marketplace/repo-index.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the first line: the number of charts and of archives written. The command also runs the rules of `alta lint` on every chart. When a chart, a pointer or a publisher file has a problem, it lists each one after `no index written:` and writes no index.

One chart of the index, as machines read it: every version with its digest, its archive, its source, what it needs online and its review status.

<!-- example: docs-site/.generated/marketplace/index-sky-notes.json -->
```json [public/index.json: charts.sky-notes]
(drawn from the CLI)
```

Three fields are computed, never copied from the author. `locality` is recomputed from what the chart names (its services and its needs, at the worst case of the providers a need may take), and `localityCheck: "linted"` says so. `risk` is computed from what the chart asks for. `audit` comes from `moderation.json`. Keep older versions with `--previous <old index.json>`.

A folder of `charts/`, or a checkout, may hold an Agent Plugin alone: a `plugin.json` and no `chart.json`. The index lists it as a chart, marked `plugin`, with what is taken of it and what is left out. Its folder or pointer has the plugin's name, and its publisher is the plugin's author. When the plugin leaves the version of a package open, write that version in its pointer: `"versions": { "npm:some-package": "1.2.3" }`. From its second version, the pointer also says what changed, in `changes`.

</Step>

<Step title="Sign and serve" id="serve">

Sign the index with the repository's Ed25519 private key. The key stays in a file only you can read (`chmod 600`), outside the repository; `alta` reads it from that file and never prints it. Make one once with OpenSSL 3 or later (the LibreSSL that comes with macOS has no Ed25519: use Homebrew's `openssl`): `mkdir -p -m 700 ~/keys`, then `openssl genpkey -algorithm ed25519 -out ~/keys/charts.key`, and its public half with `openssl pkey -in ~/keys/charts.key -pubout -out repo-key.pub`.

```sh [Terminal]
alta repo sign public/index.json --key ~/keys/charts.key
```

<!-- example: docs-site/.generated/marketplace/repo-sign.txt -->
```text [Output]
(drawn from the CLI)
```

Look at the `key:` line: it is the id of the key that signed.

Serve `public/` over https: `index.json`, `index.json.sig` next to it, and `archives/`. Publish `repo-key.pub` next to the index and on your repository's page: people give it to `alta repo add --key`, and their machines refuse any index it did not sign.

Build and sign only from your default branch, in a job no pull request can trigger, so a pull request can never change what machines download. The format: [the index specification](/reference/advanced/specs/alta-index-0.1#_6-signature).

</Step>

</Steps>

## Rules your index must follow

- Every address is `https://`, with no user name or password; `repo.report` too.
- A version after the first of a chart says what changed (`changes`).
- A community repository lists free charts only.
- A publisher's tier is `official` only in an official repository.

The whole format: [the index specification](/reference/advanced/specs/alta-index-0.1).

<NextSteps :items="[
  { title: 'How charts are reviewed', text: 'The checks to run on every pull request.', link: '/marketplace/review', kind: 'concept' },
  { title: 'Add a repository', text: 'What a person does with your address.', link: '/marketplace/add-a-repository', kind: 'guide' },
  { title: 'alta repo', text: 'Every option of alta repo index.', link: '/reference/cli/repo', kind: 'reference' },
]" />
