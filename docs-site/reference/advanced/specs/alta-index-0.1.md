---
title: "alta.index/0.1: the chart repository index"
type: "reference"
---

# alta.index/0.1: the chart repository index

<p class="generated-note">Generated from <a href="https://github.com/altasystem-ai/alta/blob/main/docs/standards/alta-index-0.1.md"><code>docs/standards/alta-index-0.1.md</code></a> · <code>npm run docs:gen</code></p>

Code: [`core/charts/index-format.ts`](/reference/advanced/core-api/charts-index-format) (types, `checkIndex`, `installable`, `searchIndex`, `catalogOf`),
[`core/charts/repos.ts`](/reference/advanced/core-api/charts-repos) (`alta.repos/0.1`, `checkRepos`, `checkRepoUrl`), `tools/cli/src/{repos,search,pull,net,index-build}.ts`
(the commands), [`server/lib/market.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/market.mjs) and [`server/routes/market.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/routes/market.mjs) (what the machine's server lists). Tests:
[`tests/index-format.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/index-format.test.ts), [`tests/index-plugin.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/index-plugin.test.ts), [`tests/cli-repos.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/cli-repos.test.ts), [`tests/market-api.test.ts`](https://github.com/altasystem-ai/alta/blob/main/tests/market-api.test.ts). Fixture and template:
[`examples/charts-repo/`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo).

Status: **alpha**. This format can still change before its 1.0; a change follows the versioning rules of the project and is announced in the changelog.

A **repository** is a place charts come from that is not this machine. Its **index** (`index.json`) lists, per chart,
every version with its digest, where its archive is, where its source is, what it needs outside the machine and
whether a review let it through. A machine keeps a list of the repositories its owner added, fetches their indexes
only when asked (`alta repo update`), searches them offline (`alta search`) and downloads one chart only when asked
(`alta pull`). Installing stays what it is: the machine's server, its plan cards and the owner's yes
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §15).

It follows Helm's chart repository (`index.yaml`: every version of every chart, with its digest and its URLs) and
Artifact Hub's repository metadata (who publishes, where to report), in JSON, with what an agent package needs to be
judged before install: locality, services, capabilities, an audit status.

## 1. Relation to `alta.catalog/0.2`

The index does **not** replace the catalog. The catalog stays the single-version view a machine installs from
(one entry per chart). `catalogOf(index, pins?)` (pure) derives a catalog from an index: for each chart, the pinned
version if one is given, else the newest **installable** version (section 4); charts with no installable version are
left out, and so is a chart whose pinned version is not installable. Paid versions keep their amount and currency (from
`pricing`); the charts of an official publisher in an official repository get `origin: "alta"`, the others `origin: "community"` with their source.

## 2. Format

```
Index {
  schema: "alta.index/0.1"
  generatedAt: ISO date
  repo: { id: ^[a-z][a-z0-9-]{1,31}$, title: Text, url: https URL, tier: "official" | "community",
          report: https URL }                      where a problem with a chart is reported
  publishers: { "<publisher id>": { name, url?, tier: "official" | "verified" | "community",
                keys?: [ { id, alg: "ed25519", public: base64, revoked?: ISO date } ] } }
  charts: { "<chart id>": {
    publisher: "<publisher id>"
    kind, title: Text, summary: Text, categories?, keywords?, icon?: https URL, homepage?: https URL
    deprecated?: boolean, replacedBy?: "<chart id>", aliases?: ["<old id>"]
    versions: [ {                                  newest first, semver order
      version, created: ISO date
      digest: sha256 hex                           the chart tree digest (alta.tree/1), the same as `alta package`
      archive?: { url: https URL, sha256, size }   the deterministic archive of `alta package --public`
      source: { git, commit, ref?, path? }         as a chart's source, plus the folder in the repository
      license, price: "free" | "paid"
      pricing?: { model: "one-time" | "subscription", amount: number, currency: ISO 4217, interval?: "month" | "year" }
      locality?: "local" | "local-first" | "cloud"
      localityRange?: { best, worst }              over every value choice
      localityCheck: "declared" | "linted" | "tested"
      services: [ { id, name, hosts, phase, required, account } ]
      needs?: [ { id, kind, providers, local, optional?, sites? } ]   kind: a need kind of the chart; providers: those it
                                                   may take; local: one of them runs on the machine
      plugin?: {                                    only on a chart that is one Agent Plugin (section 2a)
        skills: string[], servers: string[]
        left: [ { what: "manifest" | "skill" | "mcp" | "server" | "hooks" | "extension" | "other", name, msg: Text } ]
      }
      capabilities: string[]
      risk?: "low" | "medium" | "high" | "critical"  computed from the chart by `alta repo index` (riskOf), never declared
      support: Support                             copied from the chart (platform.md)
      resources?, requires?                        copied from the chart
      audit: { status: "pass" | "review" | "warn" | "malicious" | "pending" | "error", at?: ISO date, by?: string }
      attestations?: [ { type: "publish" | "review" | "provenance", url: https URL, keyid?: string } ]
      changes?: Text
      withdrawn?: { at: ISO date, reason: Text }
    } ]
  } }
}
```

`Text` is `{ en, fr }`, as in a chart. `locality`, `services` and `localityRange` describe what a chart needs outside
the machine (the `locality` and `external` fields of [alta-chart-extensions-0.2](alta-chart-extensions-0.2)); the index **copies** them
from the chart and says how far they were checked in `localityCheck`:

| `localityCheck` | Means |
|---|---|
| `declared` | copied from what the author wrote |
| `linted` | recomputed by the index builder from the chart's closed lists (the locality floor) |
| `tested` | the chart was installed against the fakes with the network off and its `ready` proofs held |

`alta repo index` writes `linted`: it recomputes the level from what the chart names (its locality floor and the
services that apply to its default values) and lists the less local of that and the declared level (a chart that
passes `alta lint` never declares more local than its floor), and it computes `localityRange` over every choice of
values. A content chart (data only, alta-chart §3) is `local`, `linted`, by construction. A chart without
`locality` is "not declared" (`localityCheck: declared`, no `locality`): it is shown that way and never matches a
locality filter.

`services`, `needs`, `capabilities`, `locality` and `risk` are those of the chart **with its plugins**
([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §10b): the address of a plugin's MCP server is a service of the version.

## 2a. A plugin

A chart that is one [Agent Plugin](alta-plugin-0.1) and nothing else (kind `skill`, one entry in `plugins`, no
skill, server, agent or part of its own) says so in each version, in `plugin`:

- `skills` and `servers`: what Alta takes, by the names they have in the plugin;
- `left`: what Alta leaves out, each with what it is, its name and one sentence in English and in French
  ([alta-plugin-0.1](alta-plugin-0.1) §2).

`alta repo index` writes it from the plugin's files; nobody declares it. A page that lists charts shows a plugin as
such, and shows what is left out. A chart that gives plugins to agents of its own is a chart: it has no `plugin`.

## 3. Rules (`checkIndex`)

`checkIndex` returns plain problem strings, like `checkCatalog`. `alta lint` reads an `index.json` (and a machine's
`repos.json`, `alta.repos/0.1`) like any content file: each problem gets its rule (`index.schema`, `index.repo`,
`index.publisher`, `index.version`, `index.digest`, `index.locality`, `index.plugin`, `index.audit`…, and `repos.*`), its field and its
fix on the errors page. The JSON schemas are `alta.index.schema.json` and `alta.repos.schema.json`.

- `schema` is `alta.index/0.1`; `generatedAt` an ISO date; `repo` complete, its `url` and `report` https.
- Chart ids follow the chart id pattern and each appears once; publisher ids `^[a-z0-9][a-z0-9-]{1,38}$`; every chart
  names a listed publisher; `replacedBy` and `aliases` are chart ids.
- Versions are semver, unique, in **descending** semver order; `digest` is 64 hex; `archive.sha256` 64 hex and
  `archive.size` a positive integer; `source.commit` a full 40-hex commit.
- Every URL is https and carries no user name or password. (A test machine accepts `http://127.0.0.1` when
  `ALTA_TEST_HTTP=1` is set; nothing else.)
- `price: "paid"` or any `pricing` is refused in an index whose `repo.tier` is `community`: paid charts are not open
  yet. A paid version has a `pricing`; a free one has none. A `subscription` says its `interval`.
- A chart id that starts with `alta-`, `core-`, `openclaw-`, `claude-` or `official-` is refused, unless its publisher
  and the repository are `official`.
- A version after the first of a chart needs `changes`.
- `plugin` only on a chart of kind `skill`, with its three lists; each thing left out has its sentence in `en` and `fr`.
- The tier of a chart is the tier of its publisher; a publisher of tier `official` only in a repository of tier
  `official`.
- Closed values: `kind` (the chart kinds), `locality`, `localityCheck`, `risk`, `audit.status`, `pricing.model`,
  `pricing.interval`, `attestations[].type`, `services[].phase`, `services[].account`.
- A key of a `publishers` entry is `alg: "ed25519"` with a base64 public key.

## 4. Installable

`installable(chart, version)` (pure) says whether a version may be pulled and installed, and if not, the sentence that
says why:

| Case | Refused with |
|---|---|
| `withdrawn` | `withdrawn by the repository on <date>: <reason>` |
| `audit.status` is `pending` | "its review is not finished: nothing is installable while a review is pending" |
| `audit.status` is `error` | "its review failed to run: it stays blocked until a review passes" |
| `audit.status` is `malicious` | "the review found it harmful: it is blocked" |
| the chart is `deprecated` without `replacedBy` | "deprecated by its publisher, with nothing to replace it" |

`pass`, `review` and `warn` are installable; `review` and `warn` are shown next to the version. A pending review blocks
install: the hole of installing while a scan is still running is closed by construction.

The machine's server asks it again of a chart already pulled, from the cached index of its repository: a version
withdrawn or blocked since is listed as not installable, with the sentence above, and is refused at an install, an
update and a rollback ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §16).

## 5. Search (`searchIndex`)

`searchIndex(index, { words?, locality?, kind?, tier?, plugin?, free?, fits? })` (pure) returns one hit per chart, with its
newest version, the newest installable version, and the reason when none is installable. Filters:

- `words`: every word is found in the id, the title, the summary (English or French) or the keywords;
- `locality`: `local` matches a chart whose newest version says `local`, or whose `localityRange.best` is `local`
  (shown as "local possible"); `local-first` matches `local-first` (or a range whose best is `local-first`); `cloud`
  matches `cloud`. A chart that does not declare it matches no locality filter;
- `plugin`: `true` keeps the plugins (the newest version has `plugin`), `false` the other charts;
- `kind`, `tier` (the publisher's), `free` (price `free`), `fits` (a `Host`: `supports` of [platform](platform)).

## 6. Signature

A remote index is served with a detached signature `index.json.sig` next to it: a DSSE envelope whose in-toto subject
is `index.json` with the sha256 of the index's bytes, signed with Ed25519 by the repository's key
([alta-attestation-0.1](alta-attestation-0.1) §5). `alta repo sign <index.json> --key <private key file>` writes it.
`alta repo update` checks it against the public key given to `alta repo add --key` before anything is cached: a bad,
missing or foreign signature is refused and the previous cache is kept. A repository added without `--key` has
nothing to check a signature with, so its index is refused, unless it was added with `--insecure-unsigned` (printed at
every use; then the signature is stored and said "present, not checked"). `alta repo update` says "verified" only
after the check held. An index whose `generatedAt` is earlier than the one already cached is refused too, its
signature good or not: an old index, signed in its time, would bring back versions withdrawn since.

## 7. Machine files

The base folder is the home folder; `ALTA_HOME` replaces it (tests), else `ALTA_USER_HOME` (the home folder the server
uses in place of yours, tests).

| File | Schema | Written by |
|---|---|---|
| `~/.config/alta/repos.json`, mode 0600 | `alta.repos/0.1`: `{ schema, repos: [ { name, url, added, key?: { alg: "ed25519", public }, unsigned?: true } ] }` | `alta repo add`, `alta repo remove` |
| `~/.cache/alta/repos/<name>/index.json` (+ `index.json.sig`, `meta.json`: date, ETag, signature state) | `alta.index/0.1` | `alta repo update` |
| `~/.local/share/alta/charts/<repo>/<id>/` | a chart folder, its digest checked | `alta pull` |
| `~/.local/share/alta/charts/local/<id>/` | a copy of a chart folder of the owner's, `alta lint` passed | `alta install <folder>`, `alta upgrade <folder>` |

With no `repos.json` yet, a machine knows one repository: `alta`, `https://registry.altasystem.ai/index.json` (the
catalogue Alta runs). It is listed and removable like any other; nothing is fetched until `alta repo update`.

A repository name is `^[a-z][a-z0-9-]{1,31}$`, and not one of the names of the local folders (`modules`, `agents`,
`engine`, `local`). `alta repo remove` moves the cache folder to `~/.local/share/archive/<date>/`: nothing is deleted.
A pulled chart is offered by `alta install` like any other, with the same admission checks; which folder an id is read
from when several hold it is said in [alta-chart-extensions-0.2](alta-chart-extensions-0.2) §16. `local` has no index: `alta search` lists
its charts like those of a folder of this machine.

## 7a. Alta's own charts

A chart Alta OS carries is updated from the registry without a new version of the app. The machine's server takes a
pulled chart for Alta's own only when all of this holds, checked on this machine each time it reads its catalog
(`altaCharts`, [`server/lib/market.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/market.mjs)), whatever the repository is called here:

- the cached index is signed with Alta's index key, the one the server carries (`DEFAULT_REPO`, [`core/charts/repos.ts`](/reference/advanced/core-api/charts-repos));
- the index is `official` and lists the chart under a publisher whose tier is `official`;
- it lists the pulled version as installable (section 4): neither withdrawn nor blocked;
- the pulled files have the digest the index lists for that version.

Such a chart is read in place of the carried one when its version is higher, and an installed release is updated to it
like any update ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14). Another author's repository that lists an id of Alta's is
shown with the version not installable, is not pulled by the update of the page, and is never read for that id.

## 8. Network

`alta repo update` and `alta pull` reach a repository through `tools/cli/src/net.ts`, which the commands that talk to
the machine's own server use too. A remote GET:

- https only (http only for `127.0.0.1` with `ALTA_TEST_HTTP=1`), no user name or password in an address;
- no redirect to another host (at most 3 redirects, same host and scheme);
- at most 8 MB for an index and 20 MB for a chart archive (the chart size limit), a timeout of 30 s;
- `If-None-Match` with the stored ETag;
- the only identifying header is `User-Agent: alta-cli/<version>`; nothing about the person or the machine.

These requests carry no telemetry: no install counts, and nothing that says which charts are installed (the server
brings in every chart of the list, never the installed ones alone). (The usage telemetry of Alta is separate, and off
until you turn it on.) A machine talks to a repository when its owner types `alta repo update` or `alta pull`, when they
press "Update the catalog" in the page of the machine, and when its server reads the catalog by itself (section 9a).

## 9. Pull

`alta pull <id>[@<version>] [--repo <name>]`:

1. finds the chart in the cached indexes (two repositories with the same id: `--repo` is required);
2. picks the version given, or the newest installable one; a version that is not installable is refused with its
   sentence (section 4);
3. downloads the archive (no git clone in this version), checks its sha256 against `archive.sha256`;
4. unpacks it into a temporary folder (every path must be plain and relative), recomputes the tree digest and
   compares it with `digest`;
5. lints the folder (`checkChart`, the same as `alta lint`) and checks its id and version match the index, and that a
   chart of `origin` `alta` has an `official` publisher there;
6. writes a file that begins with `#!` with the right to run (the archive keeps no rights: it is the same on every
   machine), so that the scripts of a module run as they do in its folder;
7. moves it to `~/.local/share/alta/charts/<repo>/<id>/`; a folder already there goes to the archive first.

Any failure leaves nothing behind.

## 9a. The update from the page

An owner without the `alta` command updates the catalog from the Charts page of the machine. The server carries the
command (`tools/cli/bin/alta.mjs`; the Mac app runs its build, `tools/cli/dist/alta.js`) and runs it on the owner's
press, with a constant argv ([`server/lib/catalog-update.mjs`](https://github.com/altasystem-ai/alta/blob/main/server/lib/catalog-update.mjs)):

1. `alta repo update`: each repository's index, its signature checked (section 6);
2. `alta pull <id>@<version> --repo <name>` for each chart of the cached indexes whose newest installable version is
   not pulled here (section 4); each id, version and repository name is checked against its pattern first.

`GET /api/market/update` answers the plan the page shows before the press (the repositories, when each was updated,
how many charts are not pulled yet, the folders it writes) and the progress of an update (`state`: `idle`, `running`,
`done`, `failed`). `POST /api/market/update` starts one (capability `install`; 409 while one runs). It writes only the
files of section 7 (`~/.cache/alta/repos/`, `~/.local/share/alta/charts/<repo>/`) and installs nothing: a chart pulled
is added from the catalog with its own agreement, like any other. The charts already installed then take their new
version, by the rules of the automatic updates ([alta-chart-extensions-0.2](alta-chart-extensions-0.2) §14).

**The server's own reading.** A server started with the `install` capability does the same by itself before each round
of the automatic updates (a while after it starts, then every six hours), so that a chart's new version reaches the
machine without a new version of the app. It reads one repository after the other (`alta repo update <name>`), and only
the ones whose index is signed: a repository added with `--insecure-unsigned` is read when the owner asks. A repository
that does not answer is read again at the next round, and nothing is shown as failed. `ALTA_UPDATES=off` in the server's
environment turns it off, with the app's own check. A demo server never reads one.

## 10. A charts repository

The layout a charts repository follows (template: [`examples/charts-repo/`](https://github.com/altasystem-ai/alta/tree/main/examples/charts-repo)):

```
repo.json                          { id, title, url, tier, report, git? }: the index's repo block
charts/<chart id>/                 a chart kept in the repository itself (small charts, official ones)
sources/<chart id>.json            or a pointer: { git, commit, ref?, path?, sha256 } to the author's repository
                                   (for a plugin alone, also versions?, changes?)
publishers/<publisher id>.json     { id, name, url?, tier, github: "<login>", keys: [...] }
moderation.json                    review results and withdrawals: { "<id>@<version>": { audit?, withdrawn? } },
                                   and per chart: { "<id>": { deprecated?, replacedBy?, aliases? } }
index.json, index.json.sig         generated on the main branch by CI only; a change that touches them is refused
```

`alta repo index <folder> [--out <file>] [--archives <url>] [--checkouts <dir>] [--commit <sha>] [--previous <index>]`
builds `index.json` from such a folder:

- a chart of `charts/<id>/` gets its source from `repo.json`'s `git` and `--commit`; a pointer of `sources/<id>.json`
  is read from `--checkouts <dir>/<id>/` (the content at that commit, cloned by the CI beforehand) and its tree digest
  must equal the pointer's `sha256`;
- a folder that holds a `plugin.json` and no `chart.json` is an Agent Plugin alone: the chart listed is the one Alta
  makes of a plugin (`chartOfPlugin`, [`core/plugins/chart.ts`](/reference/advanced/core-api/plugins-chart)), with the plugin's files unchanged in `plugins/plugin/`.
  Its id is the plugin's name (`plugin-<name>` when a chart could not have it), which is the name of the folder or of
  the pointer; its publisher is the plugin's `author.name` as an id. `digest` and `archive` are those of that chart;
  `sha256` of the pointer stays the digest of the plugin's own files. The pointer may add what the plugin cannot say:
  `versions`, the exact version of each package it leaves open, and `changes`, what changed (en and fr). A link that
  leaves the plugin's folder is refused. With `--previous`, a plugin of `charts/<id>/` that did not change keeps the
  commit it was listed at, and so its digest;
- `--archives <base url>` writes the deterministic archive of each chart next to the index and records its URL,
  sha256 and size;
- the chart's publisher is its `publisher.id` if it has one, else its `author`;
- a chart of `origin` `alta` is refused, unless its publisher and the repository are `official`;
- `locality` and `localityRange` are recomputed from the chart (`localityCheck: linted`, section 2), the services of
  `external` are copied, `risk` is computed (never read from `moderation.json`);
- `audit` is `{ "status": "pending" }` unless `moderation.json` says otherwise, so nothing is installable until a
  review step says so;
- `--previous` keeps the older versions of an earlier index.

## 11. What it is not

- Not a package manager for code: archives hold chart folders (data), nothing in them is run.
- Not a store front: price and payment are described elsewhere; a community repository cannot list a paid chart.
- Not a trust boundary by itself: the boundary stays the closed lists, the permissions floor and the consent step.
