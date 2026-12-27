# Publish a chart

By the end of this page, your chart is listed in the store at https://registry.altasystem.ai: anyone finds it with
`alta search` and downloads it with `alta pull`. You get there with one pull request to this repository. Automated
checks answer in the pull request, then a moderator merges it.

The whole path, for a chart whose folder and id are `evening-walk`:

```sh
alta lint --strict evening-walk      # must end with: 1 checked, 0 errors, 0 warnings
alta publish evening-walk            # reads git, sends nothing: prints the pointer
```

Then one pull request from your fork: `publishers/<your id>.json` the first time, and either the pointer
`sources/evening-walk.json` or the folder `charts/evening-walk/`.

The rules a moderator applies are in [MODERATION.md](MODERATION.md). Everything you need to do is on this page.

## Before you start

- [ ] **The `alta` command**: `npm install --global @altasystem/cli` (Node 20 or later). The checks run the version
      pinned as `ALTA_CLI_VERSION` in `.github/workflows/pr.yml`; `alta version` prints yours.
- [ ] **A GitHub account.** Its login goes in your publisher file, and it must be the author of your pull requests.
- [ ] **A chart you may share**: yours, or one whose licence lets you publish it. It is free: paid charts are not
      open in this repository.
- [ ] **An id that is not taken**: lower-case letters, digits and dashes, starting with a letter, 2 to 41
      characters. The folder that holds `chart.json` is named after it, also in your own repository.
- [ ] **For a pointer**: a public git repository that holds the chart, reachable over `https://` without a password.

Reserved ids, for charts and for publishers: anything starting with `alta-`, `core-`, `openclaw-`, `claude-` or
`official-`, and the names `alta`, `alta-system`, `altasystem`, `openclaw`, `anthropic`, `claude`, `official`,
`moderators`, `tests`, `docs`, `index`. An id that was listed here before stays taken, also after a withdrawal.

## 1. Choose how the chart is listed

| | A pointer | Kept here |
|---|---|---|
| Where the files live | in your own git repository | in this repository, in `charts/<id>/` |
| What your pull request adds | one file, `sources/<id>.json` | the folder `charts/<id>/` |
| Choose it when | you keep the chart in a repository of yours | the chart is small and has no repository of its own |
| A new version is | a new `commit` and `sha256` in the pointer | a change to the folder |
| The index records as its source | your repository, at the commit of the pointer | this repository, at the commit of the merge |

Either way, the name of the folder or of the file is the chart's `id`. A chart is listed one way only.

## 2. Make the chart pass on your machine

The whole format of `chart.json` is on [one page](https://docs.altasystem.ai/reference/advanced/specs/alta-chart-0.2).
This repository asks for this. The right column names the check that reads it.

| Field | Must say | Read by |
|---|---|---|
| `schema` | `"alta.chart/0.2"` | lint (`chart.schema`) |
| `name` | the name of its folder, and of `charts/<id>/` or `sources/<id>.json` here: it is the id of the chart | lint (`chart.id`), `pr.id`, `pr.reserved-id`, `pr.taken` |
| `version` | three numbers, such as `1.0.0`; for an update, a higher one than the version listed | lint (`chart.version`), `pr.version` |
| `author` | `{ "name": "…" }`. Your publisher id is made from that name: `Quiet Lab` gives `quiet-lab` (step 3) | `pr.publisher-unknown`, `pr.publisher-login` |
| `license` | an SPDX identifier such as `MIT` or `Apache-2.0` | lint (`chart.license-spdx`) |

And in its `extensions`, where the fields of the store and of Alta OS are:

| Field | Must say | Read by |
|---|---|---|
| `ai.altasystem.store`: `privacy` | `"shareable"`, except on a pack and on a chart of kind `content`, which have none. It turns on the privacy rules: no secret, token, e-mail address, home path or word of your private keyword list in any file | `pr.shareable`, lint (`chart.privacy-…`) |
| `ai.altasystem.store`: `changes` | from the second version on: what changed, as `{ "en": "…", "fr": "…" }` | `pr.changes` |
| `ai.altasystem.engine`: `external.services` | every online service the chart talks to: its name, its hosts, when (`phase`), what data leaves the machine (`data`) | lint, text audit (`undeclared-host`) |

A chart never says who reviewed it, who publishes it or where its files come from: this repository says it, in its
index. How local a chart is (`local`, `local-first`, `cloud`) is worked out from what it names. Say the truth in
`external.services`: a text that sends people or the agent to a host the chart does not declare is flagged by the text
audit and shown next to the version.

The folder holds only:

- text files in UTF-8: `.md`, `.txt`, `.json`, and files named `LICENSE`, `NOTICE` or `COPYING`;
- images whose bytes are what their name says: `.png`, `.webp`, `.jpg`, `.jpeg`.

No script, no executable bit, no archive, no symbolic link, no hidden file (a name that starts with a dot).
`chart.json` and each text file stay under 256 KB, the folder under 20 MB. A chart is data; Alta runs only its own
code.

Run the lint the checks run:

```sh
alta lint --strict evening-walk
```

```text
ok   evening-walk (chart)
1 checked, 0 errors, 0 warnings
```

The last line is the one that matters: `0 errors, 0 warnings`. With `--strict`, a warning fails too.

## 3. Add your publisher file

The first time, your pull request also adds `publishers/<your id>.json`:

```json
{
  "id": "your-id",
  "name": "Your name or your group's",
  "url": "https://your-site.example.org",
  "tier": "community",
  "github": "your-github-login"
}
```

| Field | Value |
|---|---|
| `id` | the file name: lower-case letters, digits and dashes, 2 to 39 characters, not reserved. It is the name of your charts' `author`, in that form: `Quiet Lab` gives `quiet-lab` |
| `name` | the name the store shows. Required |
| `url` | optional: your site, in `https://` |
| `tier` | `community`. A moderator sets `verified` after checking who you are ([MODERATION.md](MODERATION.md#verified-publishers)); you never set it yourself |
| `github` | the login that opens your pull requests. The checks refuse a chart whose publisher file names another login than the author of the pull request |
| `keys` | optional: your Ed25519 public keys, `[{ "id": "…", "alg": "ed25519", "public": "<base64>" }]`. The index lists them, so that `alta verify --repo alta` can check an attestation you signed with `alta attest` |

No e-mail address anywhere in the file: the index is public. Later you may change `name`, `url` and `keys` yourself;
`id`, `github` and `tier` are changed by a moderator.

## 4. List the chart

Work in a fork of this repository.

### With a pointer

Run `alta publish` once more, after your last push. It prints the pointer of the commit that holds the final
`chart.json`, under `pointer for a charts repository (sources/evening-walk.json):`.

```sh
alta publish evening-walk
```

Save that block as `sources/evening-walk.json` in your fork:

```json
{
  "git": "https://github.com/<you>/<your-repository>",
  "commit": "<the full 40-character commit>",
  "path": "evening-walk",
  "sha256": "<the tree digest, 64 characters>"
}
```

| Field | Value | Refused when |
|---|---|---|
| `git` | the `https://` address of your repository | it is not `https://`, or it carries a user name or a password |
| `commit` | the full commit, 40 characters in lower case | it is a branch, a tag or a short commit: what was checked is what people get |
| `path` | the folder of the chart in your repository, named after the id. Leave it out when `chart.json` is at the root | it is absolute, or leaves the repository |
| `ref` | optional: the tag that sits on the commit, for readers | |
| `sha256` | the tree digest of the folder at that commit | it is not the digest the checks compute from the commit |

`alta package evening-walk` prints the same tree digest when the folder holds no file outside git. It also writes
`evening-walk.alta.tar` in the current folder: do not commit it.

### Kept here

From the root of your fork, copy the chart's folder (here, one that sits next to the fork) under `charts/`, named
after the id:

```sh
cp -r ../evening-walk charts/evening-walk
```

For a chart kept here, the index records this repository and the commit of the merge as its source.

### A pack: a whole service in one install

A pack says `"kind": "bundle"` in `extensions["ai.altasystem.engine"]`. Its only content is `requires.charts`, beside
it: 2 to 12 charts of this repository (kept here or pointed at from it), each with a version range. It copies nothing:
each member keeps its own folder, role, settings and updates, and is installed as its own instance after the pack's one
agreement. It has no agent, no plugin and no `privacy`. A member may be `"optional": true`.

A pack is kept here or pointed at like any chart. The check of the pull request refuses a member that is not in this
repository, is withdrawn, is another pack, or has no version in the range (`pr.bundle-member`). An example is
`charts/sales-team-pack/`; the guide is
[Bundle a whole service](https://docs.altasystem.ai/charts/guides/bundle).

## 5. Open the pull request

Open it from your fork. It holds only these files; anything else is refused:

| Case | Files in the pull request |
|---|---|
| A first chart, with a pointer | `publishers/<your id>.json`, `sources/<id>.json` |
| A first chart, kept here | `publishers/<your id>.json`, `charts/<id>/…` |
| A new version | `sources/<id>.json`, or the changed files of `charts/<id>/` |

The template asks for the chart's id and version, how it is listed, what changed for a new version, and the output
of `alta lint --strict` and `alta publish`.

If you cannot open a pull request, the "Submit a chart" issue form asks for the same pointer: a moderator opens the
pull request for you, and the same checks run on it.

## 6. Read the checks

One job runs, named `ownership, lint, digests, audit`. It has no secret and a read-only token. It runs the tools of
this repository's base branch on your files, and reads those files as data: nothing in them is run.

| Step | The question it answers | Refuses when |
|---|---|---|
| Fetch the pointers | Can the chart be fetched at its commit? | the pointer is malformed, the commit cannot be fetched, or no `chart.json` is at `path` |
| What may change, and by whom | Does the author change only what is theirs? | the pull request touches another publisher's chart or file, `index.json`, its signature, the archives, or the repository's own files; a chart is deleted; the files of a listed chart change without a higher version; a new id is reserved or was used before; the chart's publisher file is missing or names another login |
| Lint, strict | Does the chart follow the standard? | `alta lint --strict` finds an error or a warning: schema, closed lists, permission floors, privacy rules, locality floor |
| Digests and the index entry | Is the content at `commit` the content of the pointer, and can the index list it? | the tree digest at `commit` is not the pointer's `sha256`; the publisher file has no `name`; the chart is paid |
| Text audit | Are the files of an allowed type? Does a text need a moderator's reading? | a file is not text or an allowed image, is executable, a link, an archive, hidden, or not UTF-8. A finding in a text never refuses: it sets a status |

How you know it worked: every step is green, and the job summary shows your chart with its audit status.

### The text audit

The audit reads every text file and gives the version one status, written in the job summary:

| Status | When | What happens |
|---|---|---|
| `pass` | nothing found | listed as Community once merged |
| `warn` | an `http://` or `https://` address whose host the chart does not declare, or a long encoded run (base64, hex) | listed; the warning is shown next to the version |
| `review` | hidden or bidirectional Unicode, zero-width characters, a download piped into a shell, an instruction to ignore rules or to send secrets away, a mention of a credential store (SSH keys, keychains) | a moderator reads the files before merging. Once merged, the version is `pending` (not installable) until a moderator records a decision |
| `error` | a file of a type the audit refuses | the check fails: fix the files |

A host counts as declared when it is in `external.services`, is the host of the chart's `homepage` or `author.url`,
or belongs to a provider one of its needs may take. The example names (`example.com`,
`example.org`, `example.net`, `localhost`, and names ending in `.example`, `.invalid` or `.test`) are always fine.

A finding names the file, the line and the rule. It never quotes the text, so the report can be read in public:

```text
review note-keeper (3 files)
       agents/keeper/AGENTS.md:7 undeclared-host (warn): an address whose host is not declared in external.services
       agents/keeper/AGENTS.md:8 credential-store (review): a mention of a credential store (SSH keys, keychains, cloud credentials, browser logins)
```

You can run the same audit before you open the pull request, from a clone of this repository (Node alone, no
dependency):

```sh
node tools/audit-text.mjs <chart folder>
```

## If a check fails

Open the red step of the job: each line names a rule or a file. The table lists the message, then the fix.

| Check | Message or status | Fix |
|---|---|---|
| `alta publish`, on your machine | `problem: the repository has uncommitted changes: commit them first` | commit, then run it again |
| `alta publish` | `problem: this commit is not on any remote branch yet (as last fetched): push it first` | `git push`, then run it again |
| `alta publish` | `problem: the remote … has no https address the import can clone without credentials` | use a public repository with an `https://` address |
| Fetch the pointers | `git: https only`, `git: no user name or password in the address` | write the plain `https://` address of a public repository |
| Fetch the pointers | `commit: a full commit (40 hex characters)` | write the full commit in lower case (`git rev-parse HEAD`), never a branch or a tag |
| Fetch the pointers | `sha256: the tree digest (64 hex characters)` | copy the `sha256` that `alta publish` prints |
| Fetch the pointers | `path: a folder inside the repository` | write a relative folder, without `..` |
| Fetch the pointers | `git could not fetch <commit>: …` | push the commit; the repository must be public |
| Fetch the pointers | `no chart.json at <path> of that commit` | fix `path`, or leave it out when `chart.json` is at the root |
| What may change | `pr.moderators-only` | take out every file that is not `charts/<id>/…`, `sources/<id>.json` or `publishers/<your id>.json` |
| What may change | `pr.generated` | take `index.json`, `index.json.sig` and `archives/` out: CI writes them on the main branch |
| What may change | `pr.path` | name the folder or the file after the chart id; only chart folders go in `charts/`, only `sources/<id>.json` in `sources/` |
| What may change | `pr.both` | list the chart one way: remove `charts/<id>/` or `sources/<id>.json` |
| What may change | `pr.delete` | put the chart back: a chart is never deleted. Ask for a withdrawal ([below](#deprecate-rename-or-withdraw-your-chart)) |
| What may change | `pr.chart` with `no readable chart.json` | fix the JSON of `charts/<id>/chart.json` |
| What may change | `pr.chart` with `no checkout of the pointer at its commit` | fix the pointer: see the rows "Fetch the pointers" |
| What may change | `pr.id` | make `"name"` in `chart.json` equal the folder or the file name |
| What may change | `pr.reserved-id`, `pr.taken` | choose another id: this one is reserved, or was listed before |
| What may change | `pr.owner` | the chart belongs to another publisher: only its publisher or a moderator changes it |
| What may change | `pr.owner-unknown` | say so in the pull request: a moderator adds the chart's `CODEOWNERS` line first |
| What may change | `pr.publisher-unknown` | add `publishers/<id>.json`, or fix `author.name` in `chart.json` |
| What may change | `pr.publisher-login` | open the pull request with the login your publisher file names in `github` |
| What may change | `pr.publisher-change` | keep the chart's `author.name`; say in the pull request why it should change: a moderator does it |
| What may change | `pr.publisher-file` | the file's `id` is its file name, its `github` is your login, its `tier` is `community`; leave `id`, `github` and `tier` as they are in a file already merged |
| What may change | `pr.version` | raise `version` in `chart.json`: a version that was published never changes |
| What may change | `pr.changes` | say in `chart.json` what the new version changes: `"changes": { "en": "…", "fr": "…" }` in `extensions["ai.altasystem.store"]` |
| What may change | `pr.shareable` | write `"privacy": "shareable"` in `extensions["ai.altasystem.store"]` |
| What may change | `pr.official` | only Alta's own charts are official: leave the publisher `alta` alone |
| What may change | `pr.origin` | remove `origin` from `extensions["ai.altasystem.engine"]` |
| What may change | `pr.bundle-member` | a pack lists only charts of this repository that are not withdrawn, are not packs themselves, and have a version in the range it gives |
| Lint | `FAIL <folder> (chart)`, then one problem per line with its rule in brackets | each problem prints a `fix:` line and a `docs:` link: apply the fix and run `alta lint --strict` again |
| Lint | `[chart.id]` | name the folder after the `name` of the chart, also in your own repository |
| Lint | `[chart.schema]` | write the chart in the format `alta.chart/0.2` ([step 2](#2-make-the-chart-pass-on-your-machine)) |
| Lint | `[external.undeclared]` | list every online service in `external.services` |
| Lint | `[chart.privacy-secret]`, `[chart.privacy-token]`, `[chart.privacy-email]`, `[chart.privacy-home-path]` | remove what the rule names from the file or the field it names |
| Digests and the index entry | `the checkout's tree digest is <A>, the pointer says <B>` | run `alta publish` after your last push and copy its pointer again. Keep `.DS_Store`, `node_modules` and `*.alta.tar` out of git: the digest leaves them out |
| Digests and the index entry | `publisher <id>: name needed` | add `name` to your publisher file |
| Digests and the index entry | `paid charts are not open yet (a community repository lists free charts only)` | take `price` out |
| Text audit | status `error`, rules `file-type`, `file-archive`, `file-exec`, `file-link`, `file-hidden`, `file-binary` | remove the file, or make it an allowed one: take the executable bit off (`chmod -x`), replace a link by the file, save a text as UTF-8 |
| Text audit | status `review` | not a failure. Most findings go away by rewording ("the agent never reads `~/.ssh`" still mentions it: say "the agent reads only its own notes"), or by removing an invisible character your editor left. Otherwise a moderator reads the file |
| Text audit | status `warn` | not a failure. Declare the host in `external.services`, or remove the address |
| After the merge | the store shows the version as `pending` | a `review` finding waits for a moderator's decision: nothing to do |
| After the merge | the new version does not appear after ten minutes | the index build stopped; a moderator sees it. Nothing to do |

## Update a chart

1. Change the chart and raise `version` in `chart.json`. Any change to a listed chart needs a higher version, even
   one character of a text: a version that was published never changes.
2. Write `changes`, in English and French: `"changes": { "en": "…", "fr": "…" }`, in
   `extensions["ai.altasystem.store"]`. The people who update read it. It is required from the second version on.
3. With a pointer: commit, push, run `alta publish` again, and replace `commit` and `sha256` in `sources/<id>.json`.
   Kept here: change the files in `charts/<id>/`.
4. Open a pull request. The same checks run.

A new version that asks for more than the one installed (a capability, a tool, a sign-in, an online service, a host,
a kind of data, a less local `locality`) shows its owner the consent step again at the upgrade.

## Deprecate, rename or withdraw your chart

Say so in an issue (the "Report a chart" form, on your own chart) or in a pull request on the chart; a moderator
writes it in `moderation.json` (`deprecated`, `replacedBy`, `aliases`, or `withdrawn` with a reason). Nothing is
deleted from the index, so that machines that installed the chart learn about it.

| You ask for | What the index says | What owners get |
|---|---|---|
| Deprecated, replaced by another chart | `deprecated`, `replacedBy` | the chart stays installable, with the Deprecated badge |
| Deprecated, with nothing to replace it | `deprecated` | `alta pull` refuses it: `deprecated by its publisher, with nothing to replace it` |
| Withdrawn | `withdrawn`, with the date and the reason | `alta pull` refuses the version, with the reason |

## After the merge

1. On the main branch, CI fetches every pointer at its commit and audits every version no moderator has decided.
2. It builds `index.json` with `alta repo index`, writes the archives, signs the index and serves it.
3. Once that build has finished, the store and `alta repo update` see the new index within five minutes: the index
   is cached that long.
4. After the first merge of a chart, a moderator adds its line to `CODEOWNERS`: you are then asked to review any
   change someone else proposes to it.

How you know it worked: the store shows your chart with its version, and on any machine:

```sh
alta repo update
alta search evening-walk
```

Your version is installable when its status is `pass`, `warn` or `review`.

## Where to go next

- [MODERATION.md](MODERATION.md): the rules, what is not allowed, reports and appeals.
- [REVIEWING.md](REVIEWING.md): what a moderator does with your pull request.
- The same task on the documentation site, with `alta publish` step by step:
  https://docs.altasystem.ai/marketplace/publish.
