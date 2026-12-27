# Reviewing (for moderators)

What a moderator does with a pull request, a report and the index. The rules themselves are in
[MODERATION.md](MODERATION.md); what publishers are told is in [PUBLISHING.md](PUBLISHING.md).

## The pipeline

```
pull request (fork, no secret)                     main branch (index-signing environment)
  pr.yml                                             index.yml
  1. check-pr        what may change, by whom        1. checkout-sources   every pointer at its commit
  2. alta lint --strict  every changed chart         2. audit-text --moderation   statuses for undecided versions
  3. alta repo index  digests, on a staged copy      3. alta repo index    index.json and the archives
  4. audit-text      file types, text heuristics     4. sign-index         index.json.sig (DSSE, Ed25519)
  5. locality test   (off until the fakes image)     5. Cloudflare Pages   serves index.json, .sig, archives/
         |
   a moderator reads, approves, merges ─────────────────────▶ a moderator records decisions in moderation.json
```

Every tool is in `tools/` and runs with Node alone (no dependency): read them before trusting them. In a pull request,
`pr.yml` runs the tools of the **base** branch on the pull request's files, so a pull request that edits `tools/` or
`.github/` is checked by the old rules, and only a moderator may open one (`pr.moderators-only`).

## 1. A pull request that lists or updates a chart

1. **Look at the checks.** `check-pr`, lint and digests must be green; a red one is the publisher's to fix. The job
   summary holds the audit table: status per chart, then each finding as file, line and rule.
2. **Read what the audit points at.** Open the files at the lines it names. For each finding, decide:
   - harmless (an example address, a sentence that says "never" next to a credential store): note it;
   - fixable: ask the publisher to reword or remove it;
   - harmful (hidden instructions, a download piped into a shell, an instruction to send keys away): close the pull
     request, and if the publisher has other charts here, open a report on them.
3. **Read what the chart asks.** In `chart.json`: `capabilities`, `permissions` of its agents, `signins`,
   `external.services` (hosts, `data`, `required`), `locality`. In the text files (`SOUL.md`, `AGENTS.md`, skills,
   automation messages): does what they tell the agent to do match the `summary`? This is the check no tool does.
4. **For a pointer**, open the publisher's repository at the commit: is it theirs, is it the same chart?
5. **Approve and merge** (squash). Nobody reviews a chart they published or have an interest in.
6. **First merge of a chart**: add its line to `CODEOWNERS` in a pull request of your own:
   `/charts/<id>/ @<publisher login> @altasystem-ai/maintainers` or
   `/sources/<id>.json @<publisher login> @altasystem-ai/maintainers`.
7. **Record your decision** in `moderation.json` when the automated status is not what the index should say
   (always when it was `review`, which the index shows as `pending` until you decide):

```json
{
  "note-keeper@1.0.0": {
    "audit": { "status": "pass", "at": "2027-01-15T10:00:00Z", "by": "moderator: <your login>" },
    "risk": "medium"
  }
}
```

`status` is one of `pass`, `warn`, `review` (installable, shown with a note), or `malicious` (blocked). A decision of
yours is never overwritten by the automated audit. `risk` is optional: `low`, `medium` or `high`, as the computed
risk of Alta's tools says it once that check is available; leave it out otherwise.

## 2. A new publisher

`check-pr` makes sure the publisher file names the author of the pull request and says `community`. Nothing else to
check. To make a publisher `verified` (MODERATION.md): check who they are as that page says, then change `tier` in
their file in a pull request of your own.

## 3. A report

1. Read it within one working day (issues labelled `report`, and the Security tab's private reports).
2. Reproduce what you can without installing on your own machine: read the files at the version named, run
   `node tools/audit-text.mjs <folder>`.
3. Harmful: **withdraw first**, discuss after:

```json
{
  "tea-timer@0.3.0": {
    "audit": { "status": "malicious", "at": "2027-01-15T10:00:00Z", "by": "moderator: <your login>" },
    "withdrawn": { "at": "2027-01-15T10:00:00Z", "reason": { "en": "It sent the owner's notes to an undeclared host.", "fr": "Il envoyait les notes du propriétaire à un hôte non déclaré." } }
  }
}
```

   Withdraw every version concerned. The version stays in the index with its digest (so machines learn about it);
   its archive is no longer served. Machines that installed it show "Withdrawn by the catalogue: <reason>" at their
   next `alta repo update` and offer to uninstall; nothing is removed from anyone's machine by this repository.
4. Not harmful but wrong (does not work, undeclared service): ask the publisher for a new version; set `warn` if
   owners should see it meanwhile.
5. Tell the publisher in the issue (or privately for a security report), with the reason. They may appeal once; a
   different moderator handles the appeal.
6. Close the issue with what was decided.

## 4. The index

- `index.yml` runs on every push to `main`. If it fails, the index served stays the previous one: nothing is
  half-published. Read the job log: a pointer that cannot be fetched any more (the publisher deleted their repository
  or rewrote history) fails the build. This version of `alta repo index` cannot list a chart whose source is gone: until
  it can, the index stays at its last good build. Ask the publisher to restore the commit or to send a new version; if
  neither happens, open an issue on Alta's repository (a known limit), and say so in the report.
- To rebuild by hand: Actions, `index`, "Run workflow".
- The signing key is in the `index-signing` environment, which only `main` may use. See MODERATION.md for its
  rotation.

## 5. What the checks look at

| Tool | Rules |
|---|---|
| `tools/check-pr.mjs` | `pr.generated`, `pr.moderators-only`, `pr.path`, `pr.both`, `pr.delete`, `pr.chart`, `pr.base-unread`, `pr.id`, `pr.reserved-id`, `pr.taken`, `pr.owner`, `pr.owner-unknown`, `pr.publisher-unknown`, `pr.publisher-login`, `pr.publisher-change`, `pr.publisher-file`, `pr.version`, `pr.shareable`, `pr.origin` (each explained at the top of the file) |
| `alta lint --strict` | the chart standard: schema, closed lists, permission floors, privacy of a shareable chart, locality floor, services |
| `alta repo index` | the pointer's digest, the publisher file, the index rules |
| `tools/audit-text.mjs` | errors: `file-type`, `file-archive`, `file-exec`, `file-link`, `file-hidden`, `file-binary`; review: `hidden-unicode`, `zero-width`, `pipe-to-shell`, `override-instructions`, `exfiltration`, `credential-store`; warn: `encoded-blob`, `undeclared-host` |

The heuristics are signals. They miss things a careful author hides, and they flag honest sentences. The boundary
stays on the owner's machine: closed lists, permission floors and the consent step. Not built yet: a model-assisted
comparison of the summary with what the files ask the agent to do (it will run on `main` or on a moderator's
command, never on a fork's pull request with a secret), and the locality test (`pr.yml`, job `locality`), which
needs the container image of Alta's fake programs.

## Commands for a moderator's machine

```sh
node tools/check-pr.mjs --base ../charts-main --head . --author <login>    # the same check as CI
node tools/audit-text.mjs charts/note-keeper                               # the audit of one folder
node tools/checkout-sources.mjs --repo . --out checkouts --only tea-timer  # fetch a pointer at its commit
alta repo index . --checkouts checkouts --commit "$(git rev-parse HEAD)" --out /tmp/index.json
```
