# Moderation

The rules of this repository: who may list what, what the badges mean, how a chart is reported, withdrawn and
appealed. How a moderator applies them is in [REVIEWING.md](REVIEWING.md); how a publisher lists a chart is in
[PUBLISHING.md](PUBLISHING.md).

## Read this first

| You are | Read |
|---|---|
| A publisher | [Ids](#ids), [What is not allowed](#what-is-not-allowed), [Verified publishers](#verified-publishers), [Appeals](#appeals) |
| Someone who found a problem in a chart | [Reports and withdrawal](#reports-and-withdrawal) |
| Someone who reads a listing | [Badges](#badges), [Audit statuses](#audit-statuses), [The index key](#the-index-key) |
| A moderator | this whole page, then [REVIEWING.md](REVIEWING.md) |

The numbers of this page, in one place:

| Rule | Value |
|---|---|
| A report is read | within one working day |
| Harmful content | withdrawn first, discussed after |
| An appeal | once, within 30 days, read by a different moderator |
| The account of a verified publisher | at least 90 days old |
| A new index key | published next to the old one for 30 days |
| A change to these rules | open for comments at least 7 days, merged by a different moderator |

## Who decides

| | Does | Never |
|---|---|---|
| **Moderators** | merge pull requests, record review decisions in `moderation.json`, withdraw charts, verify publishers | review, withdraw or verify a chart or a publisher they belong to or have an interest in: another moderator does |
| **Publishers** | list and update their own charts and their own publisher file, by pull request | anything else |

Moderators are listed in `CODEOWNERS` (the `/publishers/` line) and in the repository variable `CHARTS_MODERATORS`.
A decision is taken by one moderator; an appeal by a different one.

In their own publisher file, a publisher changes `name`, `url` and `keys`. A moderator changes `id`, `github` and
`tier`.

## Ids

- A chart id is lower-case letters, digits and dashes, starts with a letter, and is 2 to 41 characters long. It is
  first come, first served, and recorded with its publisher. A publisher id is lower-case letters, digits and dashes,
  2 to 39 characters long.
- Reserved, for charts and for publishers: ids starting with `alta-`, `core-`, `openclaw-`, `claude-`, `official-`,
  and the names `alta`, `alta-system`, `altasystem`, `openclaw`, `anthropic`, `claude`, `official`, `moderators`,
  `tests`, `docs`, `index`.
- An id stays reserved after its chart is withdrawn, so that nobody takes it over to reach the machines that
  installed it.
- A moderator may refuse an id that misleads (a well-known product's name for a chart that is not theirs) or
  reassign one after a trademark claim that holds; both are written in the pull request or the issue.

## Badges

Few, each backed by data that anyone can check. Never the word "safe".

| Badge | Means | Backed by |
|---|---|---|
| Official | written by Alta, and part of Alta OS | publisher tier `official`, a pointer to Alta's own repository, and the signature of the index |
| Community | passed the automated checks; nobody at Alta read it | pinned commit and digest, audit status |
| Verified | the publisher's identity was checked, and a moderator read this version | publisher `tier: "verified"`, and a signed review on the version |
| Withdrawn | taken down by a moderator, with a reason | `withdrawn` in the index |
| Deprecated | replaced, or no longer kept | `deprecated`, `replacedBy` |

### Alta's own charts

The publisher `alta` is the only one of tier `official`. Its charts are written, read and tested in Alta's own
repository, and listed here by pointers (`sources/<id>.json`) to `modules/<id>` of `altasystem-ai/alta`. They may hold
programs, and their ids may start with a reserved prefix. Only a moderator lists or moves them (`pr.official`).

To publish the versions merged there since the last time, and open a pull request with the result:

```sh
node tools/point-alta.mjs --alta "$(command -v alta)"
```

An id added after the options lists that chart for the first time. A chart whose files changed under the same version
is refused: its version goes up in Alta's repository first.

Alta OS reads such a chart in place of the one it carries when its version is higher, and only when this index is
signed with Alta's key. A chart of anyone else is never read for an id of Alta's.

### Verified publishers

A publisher asks in an issue. A moderator checks, and writes in the issue what was checked (never the documents
themselves):

1. the publisher's account on the code host is at least 90 days old and has the charts' source repositories;
2. their website (`url`) names that account, or holds a file the moderator asked for;
3. for an organisation: the domain of `url` is theirs (a DNS TXT record or a file at a path the moderator chose).

Then the moderator sets `"tier": "verified"` in the publisher file. The store then shows "verified publisher" under
the publisher's name.

Each version of a verified publisher still needs a moderator's reading before it carries the Verified badge:
`audit.by` names the moderator, and the badge is shown when the index lists a signed review of the version. The index
build does not list signed reviews in this version of the tools, so no version carries the badge today.

A verified publisher who breaks these rules goes back to `community`.

## Audit statuses

Each version has one status. It says how far the version was checked and whether it can be installed.

| Status | Installable | Set by | When |
|---|---|---|---|
| `pass` | yes | the automated checks, or a moderator | nothing found |
| `warn` | yes, shown with a note | the automated checks, or a moderator | soft findings: an address whose host the chart does not declare, a long encoded run |
| `review` | yes, shown with a note | a moderator | the moderator read it and keeps a reservation |
| `pending` | no | the automated checks | a finding waits for a moderator |
| `error` | no | the automated checks | a file cannot be read as text or as an image, or is of a type a chart may not hold |
| `malicious` | no | a moderator | the version is harmful |

A moderator's decision in `moderation.json` always wins over the automated status. The words `alta` prints for each
status are in [README.md](README.md#audit-statuses); when a moderator writes which one is in
[REVIEWING.md](REVIEWING.md#record-the-decision).

## What is not allowed

A chart is refused or withdrawn when it does one of these. The right column names what the checks see of it; the
rest is a moderator's reading.

| A chart is refused or withdrawn when it | What the checks see |
|---|---|
| does something harmful or hidden: instructions to ignore the owner or the rules, to read credential stores, to send data or secrets to anyone, hidden or invisible text, downloads piped into a shell | the text audit flags each of these for a moderator (status `review`) |
| talks to online services it does not declare, or claims a `locality` that is not true | the lint refuses a `locality` more local than what the chart names allows (`chart.locality-floor`) and a network use that no declared service covers (`external.undeclared`); the text audit flags an address whose host is not declared (`undeclared-host`) |
| holds personal data, a secret, or someone else's content without the right to share it | the lint refuses secrets, tokens, e-mail addresses and home paths in a shareable chart (`chart.privacy-…`) |
| impersonates a person, a company or another chart, or uses a name or mark it has no right to | reserved ids are refused (`pr.reserved-id`) |
| asks for more than it needs to do what its summary says | nothing: no tool compares a chart with its summary |
| is paid (paid charts are not open in this repository) | the index step refuses a paid chart |

## Reports and withdrawal

1. Anyone reports with the
   [Report a chart](https://github.com/altasystem-ai/registry/issues/new?template=report-chart.yml) issue form, or
   [privately](https://github.com/altasystem-ai/registry/security/advisories/new) through the Security tab.
2. A moderator reads every report **within one working day**.
3. Harmful content is **withdrawn first and discussed after**. A withdrawal names the versions and gives a reason in
   English and French.
4. Withdrawn versions stay in the index, with their digest, so that machines learn about them. `alta pull` refuses a
   withdrawn version and prints `withdrawn by the repository on <date>: <reason>`; the store shows it with the
   Withdrawn badge and the same reason.
5. This repository never removes anything from anyone's machine. A chart that is already installed stays installed:
   its owner removes it with `alta uninstall <id>`.
6. The publisher is told in the issue (privately for a security report), with the reason.

Two things the tools do not do today: the index build still writes the archive of a chart's current version when
that version is withdrawn, and `alta repo update` says nothing about a withdrawn version that is already installed
([REVIEWING.md](REVIEWING.md#3-a-report)).

## Appeals

A publisher may appeal a refusal or a withdrawal **once**, in the issue or by a new issue that links it, within 30
days. A different moderator reads the chart again and decides; the decision and its reason are written in the issue.
A withdrawal for harmful content stays in place while the appeal is read.

## The index key

| | |
|---|---|
| The key | Ed25519. Its private half is kept in the `index-signing` environment, usable from `main` only |
| What signs | `alta repo sign`, on the main branch. The signature is `index.json.sig`, served next to `index.json` (format `alta.attestation/0.1`) |
| The public half | the file `index-key.pub` at the root of this repository: the raw 32 bytes in base64 |
| Key id | `ed25519:42c1dda7b7a8c181` |
| Who checks it | `alta`, each time `alta repo update` fetches the index: it ships with this key for the repository named `alta`. For a repository added by hand, `alta repo add --key` records the key |

To check an index yourself, offline once the three files are fetched:

```sh
curl -fsSLO https://registry.altasystem.ai/index.json
curl -fsSLO https://registry.altasystem.ai/index.json.sig
curl -fsSLO https://raw.githubusercontent.com/altasystem-ai/registry/main/index-key.pub
alta verify index.json --key index-key.pub
```

`alta verify` answers `verified: index.json` when the signature is the key's and covers these exact bytes, and
`not verified: index.json` with the reason otherwise (exit code 1). A verified index says who signed it; it does not
say that its charts are harmless.

- **Rotation**: a new key is created by the repository's owner, its public half published next to the old one for 30
  days, then the old one is removed from the environment.
- **A leaked key**: the owner removes it from the environment at once, publishes the new public key, and says in a
  pinned issue from which date indexes signed with the old key must not be trusted.

What to do on a machine when the key changes: [README.md](README.md#when-you-need-the-index-key).

## Changes to these rules

By pull request from a moderator, open for comments at least 7 days, merged by a different moderator. Publishers are
told in a pinned issue.
