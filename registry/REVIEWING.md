# Reviewing (for moderators)

What a moderator does with a pull request, a new publisher, a report and the index. The rules themselves are in
[MODERATION.md](MODERATION.md); what publishers are told is in [PUBLISHING.md](PUBLISHING.md).

## Read this first

| You have | Go to |
|---|---|
| A pull request that lists or updates a chart | [1. A pull request](#1-a-pull-request-that-lists-or-updates-a-chart) |
| A status, a withdrawal or a deprecation to write in `moderation.json` | [Record the decision](#record-the-decision) |
| A publisher's first pull request, or a publisher who asks to be verified | [2. A new publisher](#2-a-new-publisher) |
| A report | [3. A report](#3-a-report) |
| An index build that failed, or a merged version that does not appear | [4. The index](#4-the-index) |
| A check whose answer needs explaining | [5. What the checks look at](#5-what-the-checks-look-at) |

Three rules of [MODERATION.md](MODERATION.md) apply to every step:

- Nobody reviews, withdraws or verifies a chart or a publisher they belong to or have an interest in. Another
  moderator does.
- A report is read within one working day.
- Harmful content is withdrawn first and discussed after.

New here? Read MODERATION.md, then section 1 below, then the comment at the top of each file of `tools/`.

## The pipeline

```
pull request (no secret, read-only token)            main branch (environment index-signing)
  pr.yml                                               index.yml
  1. checkout-sources    the changed pointers          1. checkout-sources         every pointer at its commit
  2. check-pr            what may change, by whom      2. audit-text --moderation  statuses for undecided versions
  3. alta lint --strict  every changed chart           3. alta repo index          index.json and the archives
  4. alta repo index     digests, on a staged copy     4. alta repo sign           index.json.sig (DSSE, Ed25519)
  5. audit-text          file types, text heuristics   5. Cloudflare Pages         the store, the index, archives/
         |
   a moderator reads, approves, merges ───────────────▶ a moderator records decisions in moderation.json
```

Every tool is in `tools/` and needs Node alone, with no package to install (`checkout-sources.mjs` also calls `git`):
read them before trusting them. In a pull request, `pr.yml` checks out the base branch next to the pull request and
runs `base/tools/…` on the pull request's files. A pull request that edits `tools/` is therefore checked by the tools
of the base branch, and only a moderator may open one that changes `tools/`, `.github/` or any other file of the
repository itself (`pr.moderators-only`).

The statuses that step 2 of `index.yml` computes live only in that build. `moderation.json` in the repository holds
what moderators wrote.

## 1. A pull request that lists or updates a chart

For a chart of Alta's own, see [MODERATION.md](MODERATION.md#altas-own-charts): the check to make is that the commit is
on the main branch of `altasystem-ai/alta`. A commit of a fork can be fetched under the same address.

1. **Look at the checks.** Every step of the job `ownership, lint, digests, audit` must be green. A red one is the
   publisher's to fix: [PUBLISHING.md](PUBLISHING.md#if-a-check-fails) gives the fix for each message. The job
   summary holds the audit table: a status per chart, then each finding as file, line and rule.
2. **Read what the audit points at.** Open the files at the lines it names. For each finding, decide:

   | The finding is | For example | Do |
   |---|---|---|
   | harmless | an example address; a sentence that says "never" next to a credential store | note it in your review |
   | fixable | a wording the publisher can change | ask the publisher to reword or remove it |
   | harmful | hidden instructions, a download piped into a shell, an instruction to send keys away | close the pull request; if the publisher has other charts here, open a report on them |

3. **Read what the chart asks.** In `chart.json`: the `tools` of its agents and its `needs`, then in
   `extensions["ai.altasystem.engine"]` the `parts`, the `signins`, the tools it adds to its agents and
   `external.services` (`hosts`, `data`, `required`); in `plugins/`, each `mcp.json`. In the text files (`SOUL.md`,
   `AGENTS.md`, skills, prompts): does what they tell the agent to do match the `description`? This is the check no tool
   does.
   What a chart may not do or hold: [MODERATION.md](MODERATION.md#what-is-not-allowed).
4. **For a pointer**, open the publisher's repository at the commit: is it theirs, is it the same chart?
5. **For a new version**, read `changes` in `chart.json`: what changed, in English and in French.
6. **Approve and merge** (squash). Nobody reviews a chart they published or have an interest in.
7. **First merge of a chart**: add its line to `CODEOWNERS` in a pull request of your own, written as one of:

   ```
   /charts/<id>/ @<publisher login> @altasystem-ai/maintainers
   /sources/<id>.json @<publisher login> @altasystem-ai/maintainers
   ```

   `check-pr` reads this line to know who may change the chart. It matches the path exactly as written above.
8. **Record your decision** in `moderation.json` when the automated status is not what the index should say. Always
   do it when the status was `review`: the index lists that version as `pending`, which nobody can install, until
   you decide.

### Record the decision

`moderation.json` holds one entry per version you decided, and one per chart you deprecated:

| Key | Holds | What it does |
|---|---|---|
| `<id>@<version>` | `audit`: `{ "status", "at", "by" }` | sets the status of that version |
| `<id>@<version>` | `withdrawn`: `{ "at", "reason": { "en", "fr" } }` | withdraws that version ([3. A report](#3-a-report)) |
| `<id>` | `deprecated`: `true`; `replacedBy`: a chart id; `aliases`: the chart's former ids | deprecates the chart, names the chart that replaces it |

```json
{
  "note-keeper@1.0.0": {
    "audit": { "status": "pass", "at": "2027-01-15T10:00:00Z", "by": "moderator: <your login>" }
  }
}
```

Which status to write:

| Status | Write it when | Installable | What owners read |
|---|---|---|---|
| `pass` | what the audit pointed at is harmless, and you keep no reservation | yes | nothing |
| `warn` | the chart is not harmful but something is wrong, and owners should see it until a new version comes | yes | `alta search`: `the review left a warning`. The store: "The automated audit raised a warning; it can be installed." |
| `review` | you read it and keep a reservation | yes | `alta search`: `a maintainer has yet to read it`. The store: "The automated audit asked a moderator to read it; it can be installed." |
| `malicious` | it is harmful. Withdraw it as well | no | `the review found it harmful: it is blocked` |

You do not write the two other statuses. The index build writes `pending` for a version whose automated status is
`review` and that has no decision. The automated audit writes `error` for a file it refuses, and the checks of a
pull request fail on it.

What to know before you write an entry:

- **A decision covers one version.** A new version has no entry: the automated audit gives it a status again.
- **The automated audit never changes an entry that has `audit`.** Your decision wins.
- **`at` is an ISO date, `by` names you**, as `moderator: <your login>`.
- **Do not write `risk`.** The index build computes it from the chart and reads no `risk` from `moderation.json`.
- **The notes are the tools' words.** For `review`, they tell owners that a reading is still to come, not that
  you keep a reservation.
- **A chart deprecated without `replacedBy` is no longer installable.** `alta pull` answers
  `deprecated by its publisher, with nothing to replace it`.

## 2. A new publisher

`check-pr` makes sure the publisher file is named after its `id`, that the id is not reserved, that `github` is the
author of the pull request and that `tier` is `community`. The index step, which runs when the pull request holds a
chart, refuses a file without `name`. Nothing else is asked of you; you may refuse an id that misleads
([MODERATION.md](MODERATION.md#ids)).

To make a publisher `verified`: check who they are as [MODERATION.md](MODERATION.md#verified-publishers) says, then
change `tier` in their file in a pull request of your own. What changes then: the store shows "verified publisher"
under the publisher's name, and `alta search --tier verified` finds their charts. The Verified badge on a version
also needs a signed review listed in the index, and `alta repo index` does not list one: no version shows that badge
today.

## 3. A report

1. **Read it within one working day**: the issues labelled `report`, and the private reports of the Security tab.
2. **Reproduce what you can without installing on your own machine**: read the files at the version named, and run
   `node tools/audit-text.mjs <folder>`.
3. **Harmful: withdraw first, discuss after.** Withdraw every version concerned:

   ```json
   {
     "tea-timer@0.3.0": {
       "audit": { "status": "malicious", "at": "2027-01-15T10:00:00Z", "by": "moderator: <your login>" },
       "withdrawn": { "at": "2027-01-15T10:00:00Z", "reason": { "en": "It sent the owner's notes to an undeclared host.", "fr": "Il envoyait les notes du propriétaire à un hôte non déclaré." } }
     }
   }
   ```

   The reason is public and is read by owners: say what the chart did, in English and in French.
4. **Not harmful but wrong** (it does not work, it talks to a service it does not declare): ask the publisher for a
   new version; set `warn` if owners should see it meanwhile.
5. **Tell the publisher** in the issue (privately for a security report), with the reason. They may appeal once; a
   different moderator handles the appeal ([MODERATION.md](MODERATION.md#appeals)).
6. **Close the issue** with what was decided.

What a withdrawal does, once the index is rebuilt:

| Where | What happens |
|---|---|
| The index | the version stays listed, with its digest, the date and the reason, so that machines learn about it |
| `alta pull` | refuses the version before it downloads anything: `<id> <version> is not installable: withdrawn by the repository on <date>: <reason>` |
| `alta search` | lists the chart at its newest installable version; when it has none, prints `not installable:` and the reason of its newest version under it |
| The store | shows the Withdrawn badge, and "Withdrawn by the repository on <date>: <reason>" on the version |
| A machine that installed it | nothing changes: this repository never removes anything from anyone's machine. `alta repo update` says nothing about what is installed; the owner removes the chart with `alta uninstall <id>` |
| The archive | not removed by a withdrawal: `alta repo index` writes the archive of each chart's current version, withdrawn or not |

## 4. The index

`index.yml` runs on every push to `main`, and by hand, while the repository variable `CHARTS_INDEX_ENABLED` is `true`.
The site is published by its last step: if any step fails, the index served stays the previous one, and nothing is
half-published.

When it fails, read the job log:

| The log says | Cause | Do |
|---|---|---|
| `sources/<id>.json: git could not fetch <commit>: …` | the publisher deleted their repository or rewrote its history | ask the publisher to restore the commit or to send a new version. `alta repo index` has no way to list a chart whose source is gone: the index stays at its last good build meanwhile. If neither happens, open an issue on Alta's repository (a known limit), and say so in the report |
| `a version after the first needs changes (en and fr)` | a new version was merged without `changes` | ask the publisher for a higher version that has `changes`: a published version never changes. The index stays at its last good build meanwhile |
| `CHARTS_ARCHIVES_URL is not set` | the repository variable is missing | set it to the `https://` address the archives are served from |

- To rebuild by hand: Actions, `index`, "Run workflow".
- The signing key is in the `index-signing` environment, which only `main` may use. Its rotation:
  [MODERATION.md](MODERATION.md#the-index-key).
- The build publishes the store page (`pages/`), `index.json`, `index.json.sig` and `archives/`. `pages/_headers`
  lets the index be cached for five minutes.
- The build writes the archive of each chart's current version. An older version stays listed from the index served
  before (the repository variable `CHARTS_INDEX_URL`), with the `archive` block it had there.

## 5. What the checks look at

| Tool | Rules |
|---|---|
| `tools/check-pr.mjs` | `pr.generated`, `pr.moderators-only`, `pr.path`, `pr.both`, `pr.delete`, `pr.chart`, `pr.base-unread`, `pr.id`, `pr.reserved-id`, `pr.taken`, `pr.owner`, `pr.owner-unknown`, `pr.publisher-unknown`, `pr.publisher-login`, `pr.publisher-change`, `pr.publisher-file`, `pr.version`, `pr.changes`, `pr.shareable`, `pr.origin`, `pr.official`, `pr.bundle-member` (each explained at the top of the file) |
| `alta lint --strict` | the chart standard: schema, closed lists, permission floors, privacy rules of a shareable chart, services. A warning fails too |
| `alta repo index` | the pointer's digest, the publisher file, the index rules |
| `tools/audit-text.mjs` | errors: `file-type`, `file-archive`, `file-exec`, `file-link`, `file-hidden`, `file-binary`; review: `hidden-unicode`, `zero-width`, `pipe-to-shell`, `override-instructions`, `exfiltration`, `credential-store`; warn: `encoded-blob`, `undeclared-host` |

Who the checks treat as a moderator: the logins of the `/publishers/` line of `CODEOWNERS`, and those of the
repository variable `CHARTS_MODERATORS` (`check-pr` cannot expand a team). For a moderator, `check-pr` skips
`pr.moderators-only`, `pr.delete`, `pr.owner`, `pr.owner-unknown`, `pr.publisher-login`, `pr.publisher-change` and
the checks of a publisher file, so that a moderator can change the repository's own files and act for a publisher.
Every other rule still applies.

The heuristics are signals. They miss things a careful author hides, and they flag honest sentences. The boundary
stays on the owner's machine: closed lists, permission floors and the consent step.

Two checks do not exist:

- a model-assisted comparison of the description with what the files ask the agent to do. One rule for it is already
  set: on `main` or on a moderator's command, never on a fork's pull request with a secret;
- the locality test (`pr.yml`, job `locality`). It needs a container image of Alta's fake programs, which does not
  exist, and stays off until the repository variable `LOCALITY_TEST_ENABLED` is `true`.

## Commands for a moderator's machine

Run them from a clone of this repository. `../charts-main` stands for a second clone at the base branch.

```sh
# the same check as CI. When the pull request changes a pointer, add --checkouts <dir> (the pointer fetched
# at its commit) and --base-checkouts <dir> (the version it replaces)
node tools/check-pr.mjs --base ../charts-main --head . --author <login> --moderators <login,login>

# the audit of one folder
node tools/audit-text.mjs charts/note-keeper

# fetch one pointer at its commit, into checkouts/tea-timer
node tools/checkout-sources.mjs --repo . --out checkouts --only tea-timer

# the index, from this folder
alta repo index . --checkouts checkouts --commit "$(git rev-parse HEAD)" --out /tmp/index.json

# the statuses the index build would write: always give --out
node tools/audit-text.mjs --moderation . --checkouts checkouts --out /tmp/moderation.json
```

Without `--out`, the last command rewrites `moderation.json` in place, and an automated status written there is then
kept like a decision. `checkouts/` and `site/` are ignored by git.
