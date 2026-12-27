# GitHub settings (proposed)

Settings the contribution flow ([CONTRIBUTION-FLOW.md](CONTRIBUTION-FLOW.md)) expects. As of
2026-12-27 the repository is public, merges are squashed and merged branches are deleted; none of the rulesets is applied. The
owner applies the rest, by hand or with the API. Rulesets are in
[github-rulesets.proposed.json](github-rulesets.proposed.json), one object per ruleset, each in the shape of the
"create a repository ruleset" REST endpoint (`POST /repos/{owner}/{repo}/rulesets`).

## Pull requests and merging

| Setting | Value | Why |
|---|---|---|
| Allow merge commits | off | Linear history. |
| Allow squash merging | on, default message "pull request title and description" | One commit per pull request; the title is the changelog line. |
| Allow rebase merging | off | One way to merge. |
| Always suggest updating pull request branches | on | Fewer stale branches. |
| Automatically delete head branches | on | Tidy. |
| Allow auto-merge | on | Needed for the merge queue. |
| Merge queue on `main` | on, through the `main` ruleset (squash, all-green grouping, up to 5 entries) | Each pull request is tested on top of the others before it lands. |

## Rulesets (from the JSON file)

- **main**: no deletion, no force push, linear history; a pull request with 1 approval, a code owner's review, stale
  approvals dismissed on push, the latest push approved by someone other than its author, conversations resolved,
  squash only; required checks `ci-ok`, `cla`, `security-approvals` (from GitHub Actions); merge queue. No bypass
  actor: add the owner as a bypass actor "for pull requests only" if an emergency path is wanted.
- **release tags**: tags `v*` and `@altasystem/*` cannot be moved or deleted.
- **signed commits on main**: written, `disabled`. Turn it on if commit signing is wanted; squash merges made by
  GitHub are signed by GitHub.

Note: a required check that is skipped counts as passed. While the repository is private the workflows skip
(see `CI_ON_PRIVATE` below), so the ruleset can be applied before the opening without blocking merges.

## Actions

| Setting | Value | Why |
|---|---|---|
| Actions permissions | allow actions by GitHub and verified creators, plus `anthropics/claude-code-action`, `changesets/action` | Everything else is a pinned download in a script. |
| Require actions to be pinned to a full-length commit SHA | on | Already true of every workflow; the setting makes it a rule for future ones. |
| Workflow permissions (default `GITHUB_TOKEN`) | read repository contents | Each workflow asks for more where needed. |
| Allow GitHub Actions to create and approve pull requests | on for create (the "Version packages" pull request), never approve | The version job opens a pull request. |
| Fork pull request workflows from outside collaborators | require approval for all external contributors | A maintainer reads the workflow diff before any outside run: one of the lanes has a self-hosted Mac. |
| Send write tokens or secrets to fork pull request workflows | off | The core of fork safety. |

## Variables and secrets (names only)

| Name | Kind | Value when on | Used by |
|---|---|---|---|
| `CI_ON_PRIVATE` | variable | `true` to run the pull-request workflows while the repository is private | `ci.yml`, `cla.yml`, `labeler.yml`, `review-gate.yml`, `docs-preview.yml` |
| `CLA_CHECK_ENABLED` | variable | `true` to run the CLA check (`cla`) on pull requests; leave unset until `CLA.md` has been read by a lawyer | `cla.yml` |
| `DOCS_DEPLOY_ENABLED` | variable | `true` to let `docs-deploy` publish the docs site on a push to `main`; leave unset until the Cloudflare project and the `docs-deploy` environment exist | `docs-deploy.yml` |
| `AI_REVIEW_ENABLED` | variable | `true` | `ai-review.yml` |
| `ANTHROPIC_API_KEY` | secret (repository, not environment) | an API key with a spending limit | `ai-review.yml` |
| `MAX_OPEN_PRS_PER_AUTHOR` | variable | a number (default 5) | `labeler.yml` |

No npm token: publishing uses trusted publishing (see [RELEASE-PROCESS.md](RELEASE-PROCESS.md)).

## Environments

- **docs-deploy**: deployment branches `main` only; the two Cloudflare secrets. Used by `docs-deploy.yml`.

## Labels to create

`area:engine`, `area:agents`, `area:game`, `area:core`, `area:sdk-cli`, `area:ui-kit`, `area:cloud`, `area:desktop`,
`docs`, `ci`, `dependencies`, `spec-change`, `security-sensitive`, `size/XS`, `size/S`, `size/M`, `size/L`,
`size/XL`, `first-contribution`, `too-many-prs`, `ai-review`, `bug`, `enhancement`, `needs-triage`.

## Teams and code owners

Create the team `maintainers` in the organisation (or replace `@altasystem-ai/maintainers` in `.github/CODEOWNERS`
with people) and give it write access. CODEOWNERS only takes effect for owners who have write access.

## Security

| Setting | Value |
|---|---|
| Private vulnerability reporting | on (the `SECURITY.md` route) |
| Dependency graph, Dependabot alerts, Dependabot security updates | on |
| Dependabot version updates | raise `open-pull-requests-limit` in `.github/dependabot.yml` (0 today) |
| Secret scanning and push protection | on |
| Code scanning | optional (CodeQL default setup) |

## Before the first outside pull request

1. Apply the rulesets and the settings above.
2. Create the labels and the team.
3. Decide the open-pull-request cap and set `MAX_OPEN_PRS_PER_AUTHOR`.
4. Decide whether the AI review is on; if yes, store the API key and set `AI_REVIEW_ENABLED`.
5. Open a test pull request from a fork (a one-line docs change) and watch: labels, CI lanes, `cla` (set `CLA_CHECK_ENABLED` to `true` first),
   `security-approvals` skipped, then a second one that touches `.github/` to see the two-approval rule.
