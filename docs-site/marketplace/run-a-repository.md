---
title: Run a charts repository
type: guide
description: "Host a list of charts for your team or your community: the folders of a charts repository, the review statuses, and alta repo index, which builds the index and the archives machines download."
---

# Run a charts repository

A charts repository is a git repository with a known layout. From it, `alta repo index` builds `index.json` and the archive of every chart; you serve both over https, and anyone can add your repository with `alta repo add`. Here you build the index of the example repository that ships with Alta OS.

> **Alpha.** The marketplace is in alpha: repositories, the index format and the review process can still change.

<Prereqs time="10 minutes">

- The `alta` command: [install the CLI](/start/install).
- A copy of [`examples/charts-repo`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo), or your own repository with the same folders.
- Somewhere to serve static files over https.

</Prereqs>

<Steps>

<Step title="Know the layout" id="layout">

| Path | Holds |
|---|---|
| `repo.json` | the repository: its id, its title, the address of its `index.json`, its tier, where to report a chart |
| `charts/<id>/` | a chart kept in the repository itself |
| `sources/<id>.json` | a pointer to a chart kept in its author's repository: address, full commit, digest |
| `publishers/<id>.json` | who publishes: name, address, tier, handle on the host |
| `moderation.json` | the review status of each version, and withdrawals |
| `index.json`, `index.json.sig` | built from the above by your repository's own job, never edited by hand |

<!-- example: examples/charts-repo/repo.json -->
```json [repo.json]
(drawn from the example)
```

</Step>

<Step title="Set the review statuses" id="moderation">

Every version is `pending` until `moderation.json` gives it a status: nothing is installable before a review. Here two charts passed and `tea-timer` is still pending.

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

One chart of the index, as machines read it: every version with its digest, its archive, its source, what it needs online and its review status.

<!-- example: docs-site/.generated/marketplace/index-sky-notes.json -->
```json [public/index.json: charts.sky-notes]
(drawn from the CLI)
```

`locality` and the services are copied from each chart, and `localityCheck: "declared"` says so. Keep older versions with `--previous <old index.json>`.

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

Serve `public/` over https: `index.json`, `index.json.sig` next to it, and `archives/`. Publish `repo-key.pub` next to the index and on your repository's page: people give it to `alta repo add --key`, and their machines refuse any index it did not sign. Build and sign only from your default branch, in a job no pull request can trigger, so a pull request can never change what machines download. The format: [the index specification](/reference/advanced/specs/alta-index-0.1#_6-signature).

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
